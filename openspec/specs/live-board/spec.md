# live-board Specification

## Purpose

讓已登入的主持人以一條會過期、可撤銷的分享連結，把目前回合的對戰、休息名單、下一輪預估與已完成比分，以不含強度分數的唯讀看板公開給不需登入的球員，並以輪詢更新。

## Requirements

### Requirement: 看板輸出只含白名單欄位

`@pickball/core/api/live-board` SHALL 以 zod strict schema 定義公開看板的輸出 `LiveBoardResponseSchema`（`{ board }`）；`@pickball/core/matchmaker/live-board` 的純函式 `projectLiveBoard({ players, round, expiresAt })` SHALL 逐欄建構輸出，SHALL NOT 展開或回傳內部資料列。看板只含：到期時間、參賽者的姓名與兩個顏色、回合序號、各場地的序號與狀態（`pending`／`completed`，計分中視為 `pending`）、兩隊成員、已完成場次的比分與勝方、休息名單、下一輪預估。參賽者以看板內序號引用。強度分數（含隊伍合計與變動）、休息次數數值、參賽者 id、性別、雙打組成、出賽數、出場狀態、建立與完成時間、目標分數、計分方式、計時、對戰簽章與主持人帳號資訊 MUST NOT 出現。

#### Scenario: 看板投影只輸出白名單欄位

- **GIVEN** 名單 9 位出場中的參賽者，強度分數皆為互不相同的非整數（例：2.37、4.81）；目前回合為雙打 2 場地，第 1 場地已完成（11:7），第 2 場地計分中，1 位休息
- **WHEN** 以 `projectLiveBoard` 投影後以 `LiveBoardResponseSchema` 解析 `{ board }`
- **THEN** 解析成功；遞迴列出輸出的所有鍵名，不含 `rating`、`restCount`、`id`、`gender`、`gamesPlayed`、`isActive`、`createdAt`、`completedAt`、`doublesComposition`、`playerRatings`、`targetScore`、`scoringMode`、`timer`、`seenSignatures`、`format`、`userId`、`email`；遞迴列出的所有數值不含任何參賽者的強度分數與隊伍合計
- **驗收**：`packages/pickball-core/test/matchmaker/live-board.test.ts`，it 名稱「看板投影只輸出白名單欄位，遞迴掃描不含禁用鍵名與強度分數值」

#### Scenario: 看板以看板內序號引用參賽者

- **GIVEN** 同上一個 Scenario 的名單與回合
- **WHEN** 以 `projectLiveBoard` 投影
- **THEN** `players` 依名單順序排列；`teams` 與 `resting` 的每個值都是 `players` 的有效索引，且各場地每隊成員的姓名集合、休息名單的姓名集合與回合相同；`resting` 與每隊成員索引一律依名單順序遞增排列，不沿用回合內依強度排序的先後（避免由排列順序反推強度排名；場地編號本身是實體指派，無法隱藏，列為已接受的剩餘風險）；輸出的所有字串值皆不等於任何參賽者 id
- **驗收**：`packages/pickball-core/test/matchmaker/live-board.test.ts`，it 名稱「看板以看板內序號引用參賽者，輸出不含參賽者 id」

#### Scenario: 已離開名單與暫停出場的參賽者

- **GIVEN** 目前回合含一位已從名單刪除的參賽者 X；名單另有一位暫停出場且不在本輪的 Y，以及一位在本輪產生後才暫停出場的 Z
- **WHEN** 以 `projectLiveBoard` 投影
- **THEN** X 以 `{ name: null, colorFrom: null, colorTo: null }` 附加在 `players` 末端並被該場引用；Y 不出現在 `players`；Z 照常出現在 `players` 與其場次，但不出現在下一輪預估
- **驗收**：`packages/pickball-core/test/matchmaker/live-board.test.ts`，it 名稱「本輪中已離開名單的參賽者以 null 呈現，暫停出場且不在本輪者不輸出」

#### Scenario: 計分中與已完成場次的輸出

- **GIVEN** 目前回合有一場 `scoring`（分槽已有比分）、一場 `completed`（12:10，勝方 teamA）、一場 `pending`
- **WHEN** 以 `projectLiveBoard` 投影
- **THEN** `scoring` 與 `pending` 皆輸出 `status: "pending"`、`score: null`、`winner: null`；`completed` 輸出 `status: "completed"`、`score: { teamA: 12, teamB: 10 }`、`winner: "teamA"`
- **驗收**：`packages/pickball-core/test/matchmaker/live-board.test.ts`，it 名稱「計分中場次輸出為 pending 且不帶比分，已完成場次輸出比分與勝方」

#### Scenario: 沒有回合時的看板

- **GIVEN** 名單 3 位出場中的參賽者，目前回合為 `null`
- **WHEN** 以 `projectLiveBoard` 投影
- **THEN** `round` 為 `null`；`players` 含這 3 位；下一輪預估的每一層 `outlook` 皆為 `unknown`
- **驗收**：`packages/pickball-core/test/matchmaker/live-board.test.ts`，it 名稱「沒有回合時 round 為 null，下一輪預估標為 unknown」

#### Scenario: 看板與分享的回應契約

- **WHEN** 以 `LiveBoardResponseSchema` 解析多出一個 `rating` 欄位的參賽者，並以 `LiveShareCreateResponseSchema` 解析 42 字元與含 `+` 的分享碼
- **THEN** 三者皆失敗；合法的看板與 43 字元 base64url 分享碼解析成功
- **驗收**：`packages/pickball-core/test/api/live-board.test.ts`，it 名稱「看板與分享的回應契約拒絕多出的欄位，分享碼須為 43 字元 base64url」

### Requirement: 下一輪預估依產生下一輪的實際排序分層

`projectLiveBoard` 的 `nextUp` SHALL 以產生下一輪時實際使用的排序推估：只取出場中的參賽者，依**目前**休息次數由多到少分層（休息次數相同者同層），層內依名單順序，SHALL NOT 依強度分數排序或分層（避免透露強度排名）。各層依序以本輪對戰方式與場地數的出場人數（`countPlaying`）標示 `play`（整層可上場）、`partial`（只有部分可上場）或 `rest`；沒有回合或出場人數為 0 時各層皆標示 `unknown`。休息次數在產生新一輪時才結算上一輪的休息者，預估 MUST 與這個時序一致；畫面 MUST 標示為預估。

#### Scenario: 依休息次數分層且層內依名單順序

- **GIVEN** 出場中 6 位，名單順序的休息次數為 2、0、2、1、0、0，強度分數依名單順序遞增
- **WHEN** 以 `projectLiveBoard` 投影
- **THEN** `nextUp` 依序為三層，成員序號為 `[0, 2]`、`[3]`、`[1, 4, 5]`；把強度分數改為依名單順序遞減後投影，`nextUp` 完全相同
- **驗收**：`packages/pickball-core/test/matchmaker/live-board.test.ts`，it 名稱「下一輪預估依休息次數由多到少分層，層內依名單順序且不受強度分數影響」

#### Scenario: 依出場人數標示各層

- **GIVEN** 同上一個 Scenario 的三層（人數 2、1、3）
- **WHEN** 目前回合為雙打 1 場地時投影；再以單打 1 場地的回合投影
- **THEN** 雙打依序為 `play`、`play`、`partial`；單打依序為 `play`、`rest`、`rest`
- **驗收**：`packages/pickball-core/test/matchmaker/live-board.test.ts`，it 名稱「下一輪預估依本輪對戰方式與場地數標示 play、partial 與 rest」

#### Scenario: 預估與 createRound 實際選人一致

- **GIVEN** 目前回合的休息名單成員，其休息次數尚未因本輪休息而加 1（產生下一輪時才結算）
- **WHEN** 以同一份名單投影，並以同一份名單、本輪的對戰方式與場地數、本輪為 `previousRound` 呼叫 `createRound`
- **THEN** 新一輪的出場者包含所有 `play` 層成員、不含任何 `rest` 層成員，且每位出場者都屬於 `play` 或 `partial` 層
- **驗收**：`packages/pickball-core/test/matchmaker/live-board.test.ts`，it 名稱「下一輪預估與 createRound 實際選出的出場名單一致，含上一輪休息者尚未結算的情況」

### Requirement: 分享碼的產生與雜湊

後端 `hono-pickball/src/live-board/token.ts` SHALL 以 `crypto.getRandomValues` 產生 32 bytes 亂數，編碼為 43 字元、無 padding 的 base64url 作為分享碼，SHALL NOT 使用 `Math.random`。資料庫 MUST 只存分享碼的 SHA-256 小寫十六進位雜湊（`crypto.subtle.digest`）；分享碼只出現在建立分享的回應中一次，SHALL NOT 寫入資料庫或 log。查詢以雜湊對 unique 索引欄位等值比對，不在 JS 端比較分享碼字串。

#### Scenario: 分享碼的格式與唯一

- **WHEN** 連續產生 100 個分享碼
- **THEN** 每個皆符合 `^[A-Za-z0-9_-]{43}$`，且 100 個互不相同
- **驗收**：`hono-pickball/test/live-board-token.test.ts`，it 名稱「分享碼為 43 字元 base64url 且每次產生皆不同」

#### Scenario: 分享碼的雜湊

- **WHEN** 對同一個分享碼雜湊兩次，並對另一個分享碼雜湊一次
- **THEN** 前兩者相同、與第三者不同，皆符合 `^[0-9a-f]{64}$`，且不等於分享碼本身
- **驗收**：`hono-pickball/test/live-board-token.test.ts`，it 名稱「分享碼的雜湊為 64 字元小寫十六進位且相同輸入得相同結果」

### Requirement: 主持人的分享端點

matchmaker sub-app SHALL 提供 `GET`、`POST`、`DELETE /api/matchmaker/live-share`，沿用該 sub-app 的 `localAuth`、`requireSession`、`requireExpectedUser`。`POST`（無 body）為本人建立或取代分享：寫入新雜湊、到期時間為現在加 12 小時，回 `200 { token, createdAt, expiresAt }`，舊分享碼立即失效；每位使用者至多一個分享。`GET` 回 `{ share: { createdAt, expiresAt } | null }`，已過期視為 `null`，SHALL NOT 回傳分享碼或雜湊。`DELETE` 刪除本人的分享並回 204，沒有分享時亦回 204。回應 body 皆符合 `@pickball/core/api/live-board` 的 schema。

#### Scenario: 建立分享

- **GIVEN** 使用者 A 已登入且尚未分享
- **WHEN** 以 A 的 cookie 與預期帳號標頭呼叫 `POST /api/matchmaker/live-share`
- **THEN** 回 200，body 以 `LiveShareCreateResponseSchema` 解析成功，`expiresAt` 減 `createdAt` 恰為 12 小時；`matchmaker_live_shares` 中 A 的列 `token_hash` 等於該分享碼的雜湊，且整列沒有任何欄位等於分享碼
- **驗收**：`hono-pickball/test/matchmaker-live-share.test.ts`，it 名稱「建立分享回傳 43 字元分享碼與 12 小時後的到期時間，資料表只存其雜湊」

#### Scenario: 重新建立分享

- **GIVEN** A 已建立分享（分享碼 T1）
- **WHEN** A 再次呼叫 `POST /api/matchmaker/live-share` 取得 T2
- **THEN** T2 不等於 T1；A 在 `matchmaker_live_shares` 仍只有一列，`token_hash` 為 T2 的雜湊、`version` 比先前大 1，`expires_at` 不早於先前
- **驗收**：`hono-pickball/test/matchmaker-live-share.test.ts`，it 名稱「重新建立分享取代原本的雜湊與到期時間，每位使用者仍只有一列」

#### Scenario: 查詢分享

- **WHEN** A 在未分享時呼叫 `GET /api/matchmaker/live-share`；建立後再呼叫；再把該列 `expires_at` 改為過去時間後呼叫
- **THEN** 依序回 `{ share: null }`、`{ share: { createdAt, expiresAt } }`（與建立回應相同）、`{ share: null }`；三個 body 皆不含 `token` 與 `tokenHash`
- **驗收**：`hono-pickball/test/matchmaker-live-share.test.ts`，it 名稱「查詢分享在未建立、有效與過期時分別回 null、建立與到期時間、null」

#### Scenario: 撤銷分享

- **GIVEN** A 已建立分享
- **WHEN** A 呼叫 `DELETE /api/matchmaker/live-share` 兩次
- **THEN** 兩次皆回 204；第一次之後 A 在 `matchmaker_live_shares` 沒有任何列
- **驗收**：`hono-pickball/test/matchmaker-live-share.test.ts`，it 名稱「撤銷分享刪除該列，重複撤銷仍回 204」

#### Scenario: auth 停用時分享端點回 404

- **GIVEN** env 不含 `ENVIRONMENT` 也不含 `DB`，且未設定 Google
- **WHEN** 分別呼叫三個分享端點
- **THEN** 三者皆回 404
- **驗收**：`hono-pickball/test/matchmaker-live-share.test.ts`，it 名稱「auth 停用且無 DB binding 時三個分享端點皆回 404」

#### Scenario: 未登入呼叫分享端點回 401

- **WHEN** 不帶 cookie 分別呼叫三個分享端點
- **THEN** 三者皆回 `401 { "error": "UNAUTHORIZED" }`
- **驗收**：`hono-pickball/test/matchmaker-live-share.test.ts`，it 名稱「未登入呼叫三個分享端點皆回 401」

#### Scenario: 只能存取本人的分享

- **GIVEN** A 已建立分享，B 已登入且未分享
- **WHEN** B 的 cookie 呼叫 `GET`，再呼叫 `DELETE /api/matchmaker/live-share`
- **THEN** B 的 GET 回 `{ share: null }`；B 的 DELETE 回 204；之後 A 的列不變，A 的 GET 仍回原本的時間
- **驗收**：`hono-pickball/test/matchmaker-live-share.test.ts`，it 名稱「B 的 cookie 讀不到也撤銷不了 A 的分享」

### Requirement: 公開看板端點

後端 SHALL 提供不需登入的 `POST /api/live-board`（`hono-pickball/src/routes/live-board.ts`），body 為 `{ token }`；SHALL NOT 掛 `localAuth`、建立 auth 實例或讀取 cookie。處理順序：auth 停用時回統一回應且不觸碰 D1；body 超過 1 KiB、非 JSON、缺分享碼或格式不符時回統一回應且不觸碰 D1；以雜湊在一個 D1 `batch()` 內讀取未過期的分享、回合與名單，查無則回統一回應；否則回 `200 { board }`。統一回應為 `404 { "error": "LIVE_BOARD_UNAVAILABLE" }`，各原因的狀態碼與 body MUST 完全相同。每個回應（含 500）MUST 帶 `Cache-Control: no-store`、`X-Robots-Tag: noindex`、`Referrer-Policy: no-referrer`。

#### Scenario: 有效分享碼讀取看板

- **GIVEN** A 有名單、一輪回合並已建立分享（分享碼 T）
- **WHEN** 不帶 cookie、不帶預期帳號標頭，以 `{ "token": T }` 呼叫 `POST /api/live-board`
- **THEN** 回 200，body 以 `LiveBoardResponseSchema` 解析成功，`board.round.roundNumber` 與 A 的回合相同，各場地成員、休息名單與 `nextUp` 與以 A 的資料呼叫 `projectLiveBoard` 的結果相同
- **驗收**：`hono-pickball/test/live-board-public.test.ts`，it 名稱「有效分享碼不帶 cookie 也能讀到本輪對戰、休息名單與下一輪預估」

#### Scenario: 各種無效請求回相同的 404

- **GIVEN** A 曾有分享碼 T0（已被重新建立取代）、T1（到期時間已過）、T2（已撤銷）
- **WHEN** 分別以 T0、T1、T2、格式正確但不存在的分享碼、42 字元分享碼、空字串、缺 `token` 的物件、非 JSON 文字、超過 1 KiB 的 body 呼叫 `POST /api/live-board`
- **THEN** 每一個皆回 404，body 皆逐字等於 `{"error":"LIVE_BOARD_UNAVAILABLE"}`
- **驗收**：`hono-pickball/test/live-board-public.test.ts`，it 名稱「無效、格式不符、過期、已撤銷、已被取代、不存在的分享碼與無法解析或過大的 body 皆回相同的 404」

#### Scenario: auth 停用時公開端點回相同的 404

- **GIVEN** env 不含 `ENVIRONMENT` 也不含 `DB`，且未設定 Google
- **WHEN** 以格式正確的分享碼呼叫 `POST /api/live-board`
- **THEN** 回 404，body 逐字等於 `{"error":"LIVE_BOARD_UNAVAILABLE"}`（而非 500）
- **驗收**：`hono-pickball/test/live-board-public.test.ts`，it 名稱「auth 停用且無 DB binding 時公開端點回相同的 404」

#### Scenario: 公開端點不外洩他人資料

- **GIVEN** A 與 B 各有名單與回合，參賽者姓名互不重複；只有 A 建立分享
- **WHEN** 以 A 的分享碼呼叫 `POST /api/live-board`
- **THEN** 回應中的姓名恰為 A 的參賽者（依投影規則），不含 B 的任何姓名；回應文字不含 A、B 的使用者 id 與 email
- **驗收**：`hono-pickball/test/live-board-public.test.ts`，it 名稱「公開端點只回分享碼所屬主持人的資料，不含其他使用者的姓名」

#### Scenario: 公開端點的回應不含強度分數

- **GIVEN** A 的參賽者強度分數皆為互不相同的非整數，回合含一場已完成場次
- **WHEN** 以 A 的分享碼呼叫 `POST /api/live-board`，對 HTTP 回應 body 遞迴列出鍵名與數值
- **THEN** 鍵名不含「看板輸出只含白名單欄位」列出的禁用鍵名；數值不含任何強度分數與隊伍合計；回應文字不含 `rating`
- **驗收**：`hono-pickball/test/live-board-public.test.ts`，it 名稱「公開端點的回應遞迴掃描不含禁用鍵名與強度分數值」

#### Scenario: 公開端點的快取與索引標頭

- **WHEN** 分別送出有效分享碼與不存在的分享碼
- **THEN** 兩個回應皆帶 `Cache-Control: no-store`、`X-Robots-Tag: noindex`、`Referrer-Policy: no-referrer`
- **驗收**：`hono-pickball/test/live-board-public.test.ts`，it 名稱「公開端點的成功與失敗回應皆帶 no-store、noindex 與 no-referrer 標頭」

### Requirement: 看板頁的路由與不被索引

前端 SHALL 新增靜態產出的 `nextjs-pickball/app/[locale]/live/page.tsx`（`/live`、`/en/live`），分享碼放在網址 fragment（`/live#<分享碼>`），SHALL NOT 放在 path 或 query，使分享碼不送到伺服器、不進 Referer 與 Worker log。頁面 SHALL NOT 列入 navbar；`generateMetadata` MUST 以 `pageMetadata(locale, "liveBoard", { robots: { index: false, follow: false } })` 為基礎再加 `referrer: "no-referrer"`。本 change SHALL NOT 修改 `middleware.ts` 與 `playwright.config.ts`。

#### Scenario: 看板頁的 metadata

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 與 `{ locale: "en" }` 呼叫看板頁的 `generateMetadata`
- **THEN** `title` 分別等於兩語系 `liveBoard.metaTitle`；`robots` 為 `{ index: false, follow: false }`；`referrer` 為 `"no-referrer"`；不含 `openGraph`
- **驗收**：`nextjs-pickball/app/[locale]/live/metadata.test.ts`，it 名稱「看板頁 metadata 兩語系皆為 noindex 與 no-referrer 並取 liveBoard 標題」

#### Scenario: 沒有分享碼的看板頁

- **GIVEN** 前後端 dev server 皆已啟動，訪客
- **WHEN** 開啟 `/live`（不帶 fragment）
- **THEN** 顯示 `zh-TW.json` 的 `liveBoard.unavailableTitle`；`meta[name="robots"]` 含 `noindex`；`meta[name="referrer"]` 為 `no-referrer`；頁面沒有發出 `POST /api/live-board`
- **驗收**：`nextjs-pickball/tests/e2e/specs/live-board.spec.ts`，test 名稱「沒有分享碼的看板頁顯示連結無法使用且帶 noindex」（E2E 驗收，合併前 gate）

#### Scenario: 看板頁為靜態產出

- **WHEN** 清除 `nextjs-pickball/.next` 後執行 `pnpm build`
- **THEN** 路由表中 `/[locale]/live` 標示 ●，預產路徑含 zh-TW 與 en；其餘路由的 ●／ƒ 與變更前相同
- **驗收**：tasks.md 指令驗收 C6 紀錄

### Requirement: 看板頁的讀取與輪詢

`nextjs-pickball/lib/live-board/` SHALL 提供：由 fragment 解析分享碼（格式不符視為沒有分享碼、不發請求）；以 `POST /api/live-board`、`credentials: "omit"`、不帶 `X-Expected-User-Id` 讀取，並分類為 `ok`、`unavailable`（404）或 `failed`（其他狀態、網路錯誤或回應不符 schema）；以可注入計時器的輪詢器每 10 秒讀取一次，頁面隱藏時暫停、恢復可見時立即讀取，失敗時依 20、40、60 秒退避並在成功後回到 10 秒，`unavailable` 時停止。這些模組 SHALL NOT 匯入 next-intl 或 React。

#### Scenario: 分享碼放在 fragment

- **WHEN** 以分享碼 T 與看板頁路徑 `/live`、`/en/live`（由元件以 `@/i18n/navigation` 的 `getPathname` 取得後傳入）組出看板網址，並解析 `#T`、空字串、`#`、`#<42 字元>`、`#<T>x`
- **THEN** 網址依序為 `<origin>/live#T` 與 `<origin>/en/live#T`；只有 `#T` 解析出 T，其餘皆為 `null`
- **驗收**：`nextjs-pickball/lib/live-board/share-url.test.ts`，it 名稱「看板網址把分享碼放在 fragment，解析時拒絕格式不符的分享碼」

#### Scenario: 讀取看板的請求與分類

- **GIVEN** `fetch` 替身依序回 200 合法看板、404、500、200 但 body 多出 `rating` 欄位，最後拋出網路錯誤
- **WHEN** 連續呼叫五次讀取
- **THEN** 每次皆為 `POST /api/live-board`、body 為 `{"token":T}`、`credentials` 為 `"omit"`、標頭不含 `X-Expected-User-Id`；結果依序為 `ok`、`unavailable`、`failed`、`failed`、`failed`
- **驗收**：`nextjs-pickball/lib/live-board/board-api.test.ts`，it 名稱「讀取看板以 POST 送出分享碼、不帶 cookie 與預期帳號標頭，並依回應分類」

#### Scenario: 輪詢間隔與頁面可見性

- **GIVEN** 假計時器，讀取替身每次回 `ok`，頁面可見
- **WHEN** 啟動輪詢器後前進 30 秒；改為隱藏並前進 60 秒；改為可見
- **THEN** 啟動時讀取 1 次，30 秒內再讀取 3 次；隱藏期間不讀取；恢復可見時立即讀取 1 次，之後回到每 10 秒
- **驗收**：`nextjs-pickball/lib/live-board/poller.test.ts`，it 名稱「看板每 10 秒輪詢一次，頁面隱藏時暫停、恢復可見時立即讀取」

#### Scenario: 失敗退避與停止

- **GIVEN** 假計時器，讀取替身依序回 `failed`、`failed`、`failed`、`failed`、`ok`、`unavailable`
- **WHEN** 啟動輪詢器並依序前進計時器
- **THEN** 相鄰兩次讀取的間隔依序為 20、40、60、60、10 秒；回 `unavailable` 之後再前進 10 分鐘也不再讀取
- **驗收**：`nextjs-pickball/lib/live-board/poller.test.ts`，it 名稱「讀取失敗時依 20、40、60 秒退避並在成功後回到 10 秒，連結無法使用時停止輪詢」

#### Scenario: E2E 看板在一個輪詢週期內更新

- **GIVEN** 已登入的主持人有名單與第 1 輪並已建立分享；未登入的另一個瀏覽器 context 開著看板頁
- **WHEN** 主持人在對戰頁產生新一輪
- **THEN** 看板頁在 15 秒內顯示 `liveBoard.roundTitle`（第 2 輪）
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「主持人產生新一輪後看板在一個輪詢週期內更新」（E2E 驗收，合併前 gate）

### Requirement: 看板頁的唯讀呈現

看板頁 SHALL 以專用的唯讀元件（`nextjs-pickball/components/live-board/`）呈現，SHALL NOT 重用帶操作或強度分數的 `CourtCard`、`PlayerTile`、`RestingPanel`。內容為回合序號、各場地的兩隊（姓名與色塊）與狀態、已完成場次的比分與勝方、休息名單、標示為預估的下一輪預估（分層與 `play`／`partial`／`rest`／`unknown` 標籤）與最後更新時間。沒有回合時顯示尚未產生本輪；`unavailable` 時不顯示任何看板內容，只顯示連結無法使用與「看板頁的開場入口」；讀取失敗時保留上次內容並顯示重試提示。

#### Scenario: 看板呈現本輪內容

- **GIVEN** 看板資料含雙打 2 場地（一場已完成 11:7、勝方 teamA）、1 位休息、三層下一輪預估、一位 `name` 為 `null` 的參賽者
- **WHEN** 渲染看板元件
- **THEN** 畫面依序顯示回合序號、兩個場地與各自的四個姓名、已完成場次的比分與勝方標示、休息名單、下一輪預估標題與預估說明及三層標籤；`name` 為 `null` 者顯示 `liveBoard.leftRoster`；畫面不含 `matchStage`、`matchmakerLabels` 中與強度分數有關的文字
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.test.tsx`，it 名稱「看板呈現本輪各場地、休息名單、已完成比分與下一輪預估，不顯示強度分數」

#### Scenario: 沒有回合時的看板頁

- **WHEN** 以 `round` 為 `null`、各層 `outlook` 為 `unknown` 的看板資料渲染
- **THEN** 顯示 `liveBoard.noRound` 與 `liveBoard.nextUp.unknown`，不顯示任何場地
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.test.tsx`，it 名稱「沒有回合時顯示尚未產生本輪並說明下一輪無法預估」

#### Scenario: 連結無法使用與讀取失敗

- **WHEN** 以 `unavailable` 狀態渲染；再以「上次看板資料＋目前讀取失敗」狀態渲染
- **THEN** 前者顯示 `liveBoard.unavailableTitle` 與 `liveBoard.unavailableBody`，沒有場地、下一輪預估與頁首說明；後者顯示上次的場地內容與 `liveBoard.retrying`
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.test.tsx`，it 名稱「連結無法使用時只顯示失效說明，讀取失敗時保留上次內容並顯示重試提示」

#### Scenario: E2E 未登入的裝置看得到本輪對戰

- **GIVEN** 已登入的主持人有名單與一輪回合
- **WHEN** 主持人在對戰頁開啟分享對話框、建立連結；以未登入的瀏覽器 context 開啟對話框顯示的連結
- **THEN** 看板頁顯示本輪回合序號、各場地的參賽者姓名與休息名單；看板頁的請求皆未帶主持人的 session cookie
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「主持人建立分享後未登入的裝置看得到本輪對戰」（E2E 驗收，合併前 gate）

#### Scenario: E2E 撤銷後看板失效

- **GIVEN** 未登入的 context 正開著有效的看板頁
- **WHEN** 主持人在分享對話框停止分享並確認
- **THEN** 看板頁在 15 秒內顯示 `liveBoard.unavailableTitle`，場地內容消失
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「撤銷分享後看板顯示連結無法使用」（E2E 驗收，合併前 gate）

#### Scenario: E2E 頁面與 API 不含強度分數

- **GIVEN** 主持人的參賽者強度分數皆為互不相同的非整數，已建立分享
- **WHEN** 以未登入的 context 開啟看板頁並攔截 `POST /api/live-board` 的回應
- **THEN** 頁面 HTML 與 API 回應文字皆不含任何一個強度分數的字串與 `rating`；頁面可見文字不含 `matchmakerLabels.playerSummary` 的強度字樣
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「看板頁面 HTML 與公開 API 回應不含強度分數」（E2E 驗收，合併前 gate）

### Requirement: 看板頁依語系呈現

看板頁的文案 SHALL 取自 `liveBoard` namespace（zh-TW 與 en 同 key），元件 SHALL NOT 寫死語系文字；時間以 `Intl.DateTimeFormat` 依目前語系與裝置時區格式化。英文用語依術語表：即時看板為 live board、下一輪預估為 next-round estimate、已離開名單為 Left the roster。

#### Scenario: 英文看板元件

- **GIVEN** 測試語系為 `en`
- **WHEN** 以含回合、休息名單與三層預估的看板資料渲染，再以 `unavailable` 狀態渲染
- **THEN** 標題、場地、隊伍、預估說明與標籤、失效說明皆為 `en.json` 的 `liveBoard` 對應值，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.en.test.tsx`，it 名稱「英文看板顯示英文文案且不含中日韓字元」

#### Scenario: E2E 英文看板頁

- **GIVEN** 已登入的主持人以英文參賽者姓名建立名單與回合並已建立分享
- **WHEN** 以未登入的 context 開啟 `/en/live#<分享碼>`
- **THEN** 標題等於 `en.json` 的 `liveBoard.heading`，`<title>` 等於 `liveBoard.metaTitle`；可見文字與 `document.title` 不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「英文看板頁顯示英文文案且不含中日韓字元」（E2E 驗收，合併前 gate）

### Requirement: 分享連結的前端呼叫與暫存

`nextjs-pickball/lib/live-board/share-api.ts` SHALL 以 `requestJson` 帶 `X-Expected-User-Id` 呼叫三個分享端點，`expectedUserId` 取點擊當下 `useSession()` 的使用者 id。分享碼只在建立當下取得，SHALL 以 sessionStorage key `matchmaker:live-share:v1` 暫存 `{ userId, token, createdAt, expiresAt }`；只有使用者 id 與伺服器回報的 `createdAt` 皆相符時才取回，撤銷或查無分享時 MUST 清除。剩餘時間以分鐘無條件捨去，過期為 0。QR code 由 `lib/live-board/qr.ts` 依連結產生矩陣、以 SVG 元素繪製，SHALL NOT 使用 `dangerouslySetInnerHTML`。

#### Scenario: 分享 API 的請求

- **GIVEN** `fetch` 替身依序回 `{ share: null }`、建立回應、204
- **WHEN** 以使用者 id U 依序呼叫查詢、建立、撤銷
- **THEN** 依序為 `GET`、`POST`、`DELETE /api/matchmaker/live-share`，皆帶 `X-Expected-User-Id: U`；結果依序為 `ok`（`share` 為 `null`）、`ok`（含分享碼）、`ok`
- **驗收**：`nextjs-pickball/lib/live-board/share-api.test.ts`，it 名稱「分享 API 以預期帳號標頭呼叫查詢、建立與撤銷」

#### Scenario: 分享連結的暫存

- **GIVEN** 以使用者 U、建立時間 C 寫入暫存
- **WHEN** 分別以 (U, C)、(U, 另一個時間)、(另一位使用者, C) 讀取；再清除後以 (U, C) 讀取
- **THEN** 只有第一次取回分享碼；其餘皆為 `null`；寫入的 key 為 `matchmaker:live-share:v1` 且只在 sessionStorage，localStorage 不變
- **驗收**：`nextjs-pickball/lib/live-board/share-cache.test.ts`，it 名稱「分享連結暫存只在同一帳號與同一建立時間時取回，撤銷後清除」

#### Scenario: 剩餘時間

- **WHEN** 以到期時間減現在為 11 小時 59 分 59 秒、59 秒、0、負值計算剩餘時間
- **THEN** 依序為 `{ hours: 11, minutes: 59 }`、`{ hours: 0, minutes: 0 }`、`{ hours: 0, minutes: 0 }`、`{ hours: 0, minutes: 0 }`，後三者 `expired` 皆為 `true`（不足 1 分鐘即視為已過期，畫面不會顯示「剩 0 小時 0 分」卻仍標示有效）
- **驗收**：`nextjs-pickball/lib/live-board/expiry.test.ts`，it 名稱「剩餘時間以分鐘無條件捨去，已過期時為 0」

#### Scenario: QR 矩陣

- **WHEN** 以 `https://example.com/live#` 加 43 字元分享碼產生 QR 矩陣
- **THEN** 矩陣為正方形，邊長為 21 加 4 的倍數再加兩倍邊框；左上、右上、左下三個角皆為 7×7 定位圖形（外框與中央 3×3 為暗）；同一輸入兩次產生的矩陣相同
- **驗收**：`nextjs-pickball/lib/live-board/qr.test.ts`，it 名稱「看板連結的 QR 矩陣為正方形且三個角有定位圖形」

### Requirement: 看板頁的開場入口

看板頁有內容（含讀取失敗而保留上次內容）與連結無法使用時，SHALL 在內容最後提供連結「我也要安排球聚對戰」，導向目前語系的 `/matchmaker` 並使用前進過場（`nav-forward`），文案取自 `liveBoard.hostOwn`；載入中 SHALL NOT 顯示。連結 SHALL NOT 帶有分享碼或任何追蹤參數。看板的公開欄位、分享碼位置、到期時間與 noindex SHALL NOT 改變。

#### Scenario: 有內容與連結失效時提供開場入口

- **WHEN** 分別以有內容、保留上次內容、連結無法使用、載入中四種狀態渲染看板元件
- **THEN** 前三者的連結恰為 1 個，文字為「我也要安排球聚對戰」、`href` 恰為 `/matchmaker`、過場類型為 `nav-forward`，且是容器的最後一個元素；載入中沒有任何連結
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.next-step.test.tsx`，it 名稱「看板有內容與連結失效時底部提供開場入口，載入中不顯示」

#### Scenario: 英文語系的開場入口

- **GIVEN** 測試語系為 `en`
- **WHEN** 以連結無法使用的狀態渲染看板元件
- **THEN** 連結文字等於 `en.json` 的 `liveBoard.hostOwn`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.next-step.test.tsx`，it 名稱「英文語系的開場入口為英文」

#### Scenario: E2E 失效看板的入口導向對戰分配

- **GIVEN** 前後端 dev server 皆已啟動，訪客
- **WHEN** 開啟沒有分享碼的 `/live`，按「我也要安排球聚對戰」
- **THEN** 網址為 `/matchmaker` 且不帶查詢字串與 fragment
- **驗收**：`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`，test 名稱「互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面」（E2E 驗收，合併前 gate）

### Requirement: 看板頁有自己的描述且不宣告主要網址

看板連結是傳給球友的網址，貼到聊天群組時的說明 SHALL 是看板自己的用途，不是全站預設的規則與球拍介紹：`liveBoard.metaDescription` MUST 有中英兩個語系的值，並經 `pageMetadata` 輸出。描述與預覽圖 SHALL NOT 含任何參賽者資料、回合內容或分享碼；分享碼在網址 fragment，伺服器讀不到，因此所有看板連結的預覽都相同。

看板頁不被索引，SHALL NOT 宣告主要網址，也 SHALL NOT 列入網站地圖。

#### Scenario: 看板頁的描述依語系

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 與 `{ locale: "en" }` 呼叫看板頁的 `generateMetadata`
- **THEN** `description` 分別為「用手機查看球聚本輪的場地、對戰與比分，每 10 秒自動更新，不需登入。」與 `messages/en.json` 的 `liveBoard.metaDescription`，後者不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/live/metadata.test.ts`，it 名稱「看板頁依語系輸出自己的描述」

#### Scenario: 看板頁不宣告主要網址

- **WHEN** 以兩個語系呼叫看板頁的 `generateMetadata`
- **THEN** 回傳值不含 `alternates` 鍵
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「不公開的頁面、找不到頁面與 layout 不宣告主要網址」（regression guard）

#### Scenario: 看板連結的分享預覽

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以社群爬蟲的 User-Agent 且關閉 JavaScript 開啟 `/en/live`
- **THEN** `head` 內的 `og:title`、`og:description` 為英文 `liveBoard.metaTitle`、`liveBoard.metaDescription`，`og:image` 為英文版預覽圖
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載」（E2E 驗收，合併前 gate）

### Requirement: 看板頁的個人狀態

看板頁有本輪內容時，SHALL 在本輪內容之前提供「你是哪一位？」選單，選項為看板上有姓名的參賽者，依看板順序、同名只列一次；尚未產生本輪時 SHALL NOT 顯示。選定後 SHALL 顯示回合序號與本輪狀況：進行中的場地、搭檔與對手，已完成的場地，休息，或尚未排入本輪；下一輪預估不為 `unknown` 時 SHALL 一併顯示，用語與預估區塊相同。場地、休息名單與下一輪預估中的本人 SHALL 以外框與文字標示，不只靠顏色。

選單只影響本機顯示，不改變看板資料。結論 SHALL 位於持續存在的 `role="status"` 內（尚未產生本輪時即存在且為空），看板更新而結論相同時 SHALL NOT 更動其文字。文案 SHALL NOT 提及強度分數或休息次數。

#### Scenario: 在場上的人

- **GIVEN** 雙打場地 1 已完成、場地 2 進行中，單打場地 3 進行中
- **WHEN** 以各場地其中一人的名字查詢
- **THEN** 得到場地編號、是否已完成、搭檔與對手的看板內序號；單打沒有搭檔
- **驗收**：`nextjs-pickball/lib/live-board/my-status.test.ts`，it 名稱「場上的人得到場地、搭檔與對手，並標示是否已完成」

#### Scenario: 不在場上的人

- **WHEN** 以休息名單中的人、出場中但不在本輪的人，以及不在下一輪預估的人查詢
- **THEN** 前兩者的本輪狀況為休息與尚未排入，並各得到所屬層的預估；最後一位的預估為 `null`
- **驗收**：`nextjs-pickball/lib/live-board/my-status.test.ts`，it 名稱「休息與尚未排入本輪的人得到對應狀況與下一輪預估」

#### Scenario: 選單的選項

- **GIVEN** 看板含兩位同名與一位已離開名單者
- **WHEN** 取得可選的名字
- **THEN** 依看板順序，同名只有一項，不含已離開名單者
- **驗收**：`nextjs-pickball/lib/live-board/my-status.test.ts`，it 名稱「可選的名字依看板順序，同名只列一次且不含已離開名單者」

#### Scenario: 選出自己

- **GIVEN** 看板有本輪內容，尚未選名字
- **WHEN** 在選單選「李大雄」
- **THEN** 狀態顯示「第 3 輪：你在第 2 場地，搭檔是黃靜香，對手是吳胖虎和一位已離開的球友。」與下一輪預估；該場地與預估區塊的本人顯示「李大雄（你）」，其他人不變；選擇前狀態為空、沒有任何人被標示
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「選出自己後顯示場地、搭檔與對手，並在各區塊標出自己」

#### Scenario: 看板更新

- **GIVEN** 已選出自己
- **WHEN** 看板以相同內容更新、讀取失敗又恢復，再以下一輪的內容更新
- **THEN** 相同內容時狀態區沒有任何 DOM 變動；下一輪時狀態改為新的回合序號與狀況
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「看板更新後結論跟著更新，結論相同時狀態區不變動」

#### Scenario: 無法預估與資料對不上

- **WHEN** 有本輪但預估為 `unknown`，且對手的序號不在參賽者陣列內
- **THEN** 只顯示本輪狀況，對手以 `liveBoard.my.leftPlayer` 表示
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「下一輪無法預估時只顯示本輪狀況，對手資料對不上時不中斷」

#### Scenario: 尚未產生本輪

- **GIVEN** 上次選過名字
- **WHEN** 看板由沒有本輪更新為有本輪
- **THEN** 前者沒有選單、狀態區為空；後者有選單且位於回合標題之前，結論出現在同一個狀態區
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「產生本輪後才顯示選單，位於本輪內容之前」

#### Scenario: 英文語系的個人狀態

- **WHEN** 以 `en` 語系依序選出單打場上、已完成、休息與尚未排入本輪的人
- **THEN** 狀態為對應的英文句子，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「英文看板依狀況顯示英文結論」

#### Scenario: E2E 選出自己並重新整理

- **GIVEN** 主持人已產生本輪並分享，未登入的裝置以 320px 寬開啟看板
- **WHEN** 在選單選自己的名字，再重新整理
- **THEN** 結論與自己被標示的位置（場地或休息名單）一致，重新整理後相同；頁面沒有水平溢出；所有請求的網址與內容都不含該名字
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「在看板選出自己後顯示本輪狀況，重新整理仍保留且不送出名字」（E2E 驗收，合併前 gate）

### Requirement: 看板頁以名字對應本人

看板不含可識別參賽者的 id，姓名是唯一依據。同名超過一位時 SHALL 說明無法判斷，SHALL NOT 標示任何人，SHALL NOT 保存該名字；同名者減為一位時 SHALL 清除選擇，由使用者重選。所選名字不在看板上時 SHALL 說明原因，選單 SHALL 仍可改選或取消。

所選名字 SHALL 只存在該裝置的 localStorage（key `live-board:my-name:v1`），SHALL NOT 送往伺服器；儲存不可用時功能 SHALL 照常運作，只是不保留。

#### Scenario: 名字無法對應到一個人

- **WHEN** 以看板上有兩位同名的名字、以及看板上沒有的名字查詢
- **THEN** 前者回報同名與人數，後者回報找不到，皆不含序號
- **驗收**：`nextjs-pickball/lib/live-board/my-status.test.ts`，it 名稱「同名時不判定是哪一位，不在看板上時回報找不到」

#### Scenario: 名字的儲存

- **WHEN** 存入名字後讀取，存入空字串後讀取，並在 localStorage 不可用時讀寫
- **THEN** 依序為該名字、空字串、空字串；key 為 `live-board:my-name:v1`，取消後移除；不拋出例外
- **驗收**：`nextjs-pickball/lib/live-board/my-name-storage.test.ts`，it 名稱「名字存在這台裝置，取消即移除，儲存不可用時當作沒有選」

#### Scenario: 再次開啟看板

- **GIVEN** 上次選過名字
- **WHEN** 重新開啟看板，再改選「選擇你的名字」
- **THEN** 一開始就是上次的名字與結論；改選後狀態為空、儲存的名字移除
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「再次開啟看板時沿用上次的名字，取消選擇後移除」

#### Scenario: 找不到名字或同名的畫面

- **WHEN** 記住的名字不在看板上；再選一個有兩位同名的名字
- **THEN** 前者選單顯示 `liveBoard.my.missingOption` 並說明 `liveBoard.my.missing`，可取消並移除儲存的名字；後者顯示 `liveBoard.my.duplicate`；兩者都沒有任何人被標示
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「找不到名字或同名時說明原因，不標出任何人」

#### Scenario: 同名者離開

- **GIVEN** 看板有兩位「王小明」且已選該名字
- **WHEN** 其中一位離開名單；使用者再選一次「王小明」
- **THEN** 離開後選單回到「選擇你的名字」、狀態為空、沒有人被標示，名字沒有存下來；重選後顯示該位的結論
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「同名者離開後不把剩下的人當成自己，要重新選擇」

### Requirement: 看板的大螢幕模式

看板頁有內容（含讀取失敗而保留上次內容）且視窗寬至少 768px 時，SHALL 提供進入大螢幕模式的按鈕，並在旁說明畫面會顯示 QR code；SHALL 只在使用者按下後進入。大螢幕模式蓋滿整個視窗，顯示回合序號、各場地的對戰與狀態、已完成場次的比分、本輪休息、下一輪優先上場的人與看板的 QR code；沒有整層都排得進的人時 SHALL 改列可能上場的人，尚無預估時不列。QR code 的網址 SHALL 只含路徑與分享碼，SHALL NOT 帶查詢字串。畫面 SHALL NOT 顯示強度分數、進行中的比分或「你是哪一位」的個人標示。尚未產生本輪時 SHALL 顯示該說明與 QR code。更新頻率、公開欄位與連結效期不變。

#### Scenario: 大螢幕模式的內容

- **GIVEN** 看板有一場已完成、一場進行中（含一位已離開名單的人）、兩位休息的人與三層下一輪預估，裝置上已選過自己的名字，網址帶有查詢字串
- **WHEN** 按下「大螢幕模式」
- **THEN** 對話框以回合序號為名稱，依序列出各場地的兩隊；已完成的場地有比分與勝方，進行中的沒有比分；列出休息的人與優先上場的人，不列其他層；沒有個人標示；QR code 的內容為看板網址與分享碼，不含查詢字串
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「大螢幕模式列出各場地、休息與優先上場的人，並附目前網址的 QR code」

#### Scenario: 沒有優先上場的人

- **WHEN** 下一輪預估的第一層為可能上場，或全部尚無預估
- **THEN** 前者以「下一輪可能上場」為標題列出該層的人；後者沒有下一輪的區塊
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「沒有整層都排得進的人時，改列可能上場的人」

#### Scenario: 尚未產生本輪與英文

- **WHEN** 以 `en` 在尚未產生本輪與有內容的看板進入大螢幕模式
- **THEN** 前者顯示尚未產生本輪與 QR code、沒有場地；兩者的文字與無障礙名稱都不含中日韓字元
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「尚未產生本輪時仍有 QR code，英文版不含中日韓字元」

### Requirement: 大螢幕模式的進入與離開

進入時瀏覽器支援者 SHALL 切換為全螢幕，顯示期間 SHALL 嘗試讓螢幕不休眠；兩者失敗時 SHALL 照常顯示且不提示錯誤。按離開按鈕、按 Esc 或以瀏覽器方式離開全螢幕，SHALL 回到一般看板並離開全螢幕；全螢幕尚未完成就離開時，完成後 SHALL 立即離開。讀取失敗時 SHALL 保留內容並提示；連結失效時 SHALL 離開大螢幕模式並顯示既有的失效畫面。

#### Scenario: 全螢幕與常亮

- **WHEN** 分別在支援全螢幕、全螢幕被拒絕、不支援全螢幕、方法不回傳 Promise 的瀏覽器進入大螢幕模式，再離開
- **THEN** 都顯示內容並申請螢幕常亮，沒有錯誤訊息；按離開按鈕後對話框關閉、常亮釋放，支援者離開全螢幕；支援者以瀏覽器方式離開全螢幕、其他瀏覽器按 Esc 時對話框也關閉
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「進入時切換全螢幕並保持常亮，任一方式離開都一併結束，不支援時只換版面」

#### Scenario: 全螢幕尚未完成就離開

- **GIVEN** 已按下「大螢幕模式」，全螢幕的轉場還沒完成
- **WHEN** 按離開按鈕，或看板改為連結失效，之後轉場才完成
- **THEN** 對話框關閉，轉場完成後立即離開全螢幕
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「全螢幕還沒完成就離開或看板失效，完成後立即離開全螢幕」

#### Scenario: 離開後立刻重新開啟

- **GIVEN** 剛離開大螢幕模式，離開全螢幕的轉場還沒完成
- **WHEN** 重新開啟，之後才收到上一次的離開通知
- **THEN** 大螢幕模式維持開啟；這一次進入全螢幕後再離開全螢幕，對話框照常關閉
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「上一次離開全螢幕的通知晚到時，不會關掉重新開啟的大螢幕模式」

#### Scenario: 讀取失敗與連結失效

- **GIVEN** 正在大螢幕模式
- **WHEN** 看板改為讀取失敗而保留上次內容，再改為連結失效
- **THEN** 前者維持大螢幕模式並顯示重試提示；後者關閉大螢幕模式、離開全螢幕、釋放常亮並顯示失效說明
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardDisplay.test.tsx`，it 名稱「讀取失敗時保留內容並提示，連結失效時離開大螢幕模式」

#### Scenario: E2E 進入與離開

- **GIVEN** 前後端 dev server 皆已啟動，公開看板端點的回應由測試提供
- **WHEN** 進入大螢幕模式，按 Esc；在按鈕上連按兩次 Enter；再次進入後讓端點回應連結失效
- **THEN** 進入時為全螢幕；按 Esc 後、連按兩次 Enter 後都回到一般看板且不是全螢幕；連結失效後顯示失效畫面且不是全螢幕
- **驗收**：`nextjs-pickball/tests/e2e/i18n/live-board-display.spec.ts`，test 名稱「大螢幕模式可用 Esc 離開，看板失效時自動結束」（E2E 驗收，合併前 gate）

### Requirement: 大螢幕模式的版面

欄數與字級 SHALL 依場地數決定。在 1920×1080、1280×720、1024×768 的橫放視窗與 1080×1920、768×1024 的直放視窗，8 面雙打場地與 12 位休息的人 SHALL 不必捲動即可看完；內容更多時 MAY 捲動，SHALL NOT 裁掉場地或名單。場地內的長名字 SHALL 換行，最多兩行。

#### Scenario: 依場地數決定版面

- **WHEN** 以 0 至 8 面場地取得版面
- **THEN** 橫放的欄數依序為 1、1、2、2、2、3、3、4、4，直放為 1、1，其餘皆為 2；兩者的字級隨場地增加而不變大，且都有 16px 的下限
- **驗收**：`nextjs-pickball/lib/live-board/display-layout.test.ts`，it 名稱「依場地數決定大螢幕的欄數與字級」

#### Scenario: E2E 電視與平板的版面

- **GIVEN** 前後端 dev server 皆已啟動，公開看板端點的回應由測試提供，分別為 1、4、8 面雙打場地與 12 位休息的人
- **WHEN** 在 1920×1080、1280×720、1024×768、1080×1920、768×1024 進入兩個語系的大螢幕模式
- **THEN** 畫面不需捲動，每個場地、名單與 QR code 都完整在視窗內且互不重疊，場地填滿可用寬度，名字沒有被截斷；名字的字級至少 16px，QR code 邊長至少 120px；寬 767px 沒有進入的按鈕，768px 有
- **驗收**：`nextjs-pickball/tests/e2e/i18n/live-board-display.spec.ts`，test 名稱「大螢幕模式在電視與平板不必捲動就看得完」（E2E 驗收，合併前 gate）
