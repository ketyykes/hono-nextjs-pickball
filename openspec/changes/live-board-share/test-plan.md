# Test Plan: live-board-share

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **真紅燈**：寫測試當下（實作前）執行必定失敗，預期失敗內容見各列與 design D13。
> **regression guard**：行為已存在，照實寫「加入即綠／不改即綠」。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：E2E spec 在實作期間撰寫，任何角色都不執行 `playwright test`（`--list` 除外），由 coordinator 在合併前一次執行。

單檔指令（cwd 必須在 repo 內，每個指令以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && ` 開頭；`--run` 前不可加 `--`）：

- 核心：`pnpm --filter ./packages/pickball-core test --run test/matchmaker/live-board.test.ts test/api/live-board.test.ts`
- 後端：`pnpm --filter ./hono-pickball test --run test/live-share-schema.test.ts test/live-board-token.test.ts test/matchmaker-live-share.test.ts test/live-board-public.test.ts test/expected-user-guard.test.ts test/user-data-tables.test.ts`
- 前端：`pnpm --filter ./nextjs-pickball test --run <相對 nextjs-pickball 的路徑…>`

## 測試替身約定

只描述測試環境，不描述實作。

**禁用鍵名清單**（三層測試各自在檔內寫死，不從實作匯入）：
`rating`、`restCount`、`id`、`gender`、`gamesPlayed`、`isActive`、`createdAt`、`completedAt`、`doublesComposition`、`playerRatings`、`targetScore`、`scoringMode`、`timer`、`seenSignatures`、`format`、`userId`、`email`、`tokenHash`、`token_hash`。

- 核心只掃 `board` 之內，`expiresAt` 為允許鍵。
- 強度分數一律取互不相同的非整數（例：2.37、3.18、4.81、5.06、6.13、6.92、7.59、1.44、2.85），數值掃描才不會與序號、場地號或比分相撞。

**核心**
- `test/matchmaker/live-board.test.ts` 以檔內 `makePlayer(overrides)` 建構完整 `Player`，比照 `nextjs-pickball/lib/matchmaker/roster.test.ts:7-20` 的欄位。
- 回合以 `createRound` 產生後再改寫場次的 `status`、`scores`、`winner`，確保結構合法；計分中場次只改 `status` 為 `scoring`。
- 一致性測試以固定的 `newMatchId` 與 `now` 呼叫 `createRound`，不用亂數。

**後端**
- 一律以 `exports.default.fetch()` 送請求（後端 `CLAUDE.md`）；登入與預期帳號標頭沿用 `test/helpers/matchmaker-fixtures.ts` 的 `seedAndSignIn` 與 `test/helpers/session.ts`。
- 名單與回合以 fixtures 的 `seedRound`、既有參賽者寫入 helper 預置。
- 分享列以 `env.DB.prepare(...)` 直接插入（過期、撤銷情境），或呼叫 `POST /api/matchmaker/live-share` 取得真實分享碼。
- 公開端點的請求**不帶** cookie 與 `X-Expected-User-Id`。
- auth 停用情境以 `app.request(path, init, { ...env, ENVIRONMENT: undefined, DB: undefined })` 注入，比照 `scoreboard-current.test.ts`。
- `live-share-schema.test.ts` 比照 `test/d1-schema.test.ts` 的 `sync_version_floors` 寫法：先插入 `user` 列，再對新表插入、讀回、違反約束。

**前端 lib**
- `poller.test.ts` 使用 `vi.useFakeTimers()` 與 `advanceTimersByTimeAsync`。可見性以注入的 `isHidden()`／`subscribe(listener)` 替身控制，不碰真的 `document`。讀取函式為回傳預設結果的 `vi.fn`。
- `board-api.test.ts`、`share-api.test.ts` 以 `vi.stubGlobal("fetch", fetchMock)`，斷言 method、URL、標頭、`credentials` 與 body，比照 `lib/sync/round-api.test.ts`。
- `share-cache.test.ts` 每個 it 前清空 `sessionStorage` 與 `localStorage`。
- `qr.test.ts` 直接呼叫 `qrMatrix`，以矩陣座標斷言定位圖形。

**元件與頁面**
- `LiveBoardView.test.tsx`／`.en.test.tsx` 以 `@testing-library/react` 渲染純呈現元件，傳入看板狀態物件。文案由 `@/messages/zh-TW.json`、`@/messages/en.json` 取得；英文用 `setTestLocale("en")`，比照 `components/matchmaker/PlayerCard.en.test.tsx`。
- `LiveShareSection.test.tsx`／`.en.test.tsx`：
  - mock `@/hooks/useSession`（ready、authEnabled、user 為 `{ id: "u1", … }`；訪客為 user `null`；auth 停用為 `authEnabled: false`；未定為 `status: "loading", signedInHint: true`），比照 `app/[locale]/matchmaker/page.errors.test.tsx:81-88`。
  - `fetch` 以依序回應的替身。
  - `navigator.clipboard.writeText` 以 `vi.fn` 替身。
  - 時間以 `vi.useFakeTimers({ toFake: ["Date"] })` 固定。
- `app/[locale]/live/metadata.test.ts` 比照 `app/[locale]/metadata.test.ts` 呼叫 `generateMetadata({ params })`。

**E2E**
- 文案一律 `import` `@/messages/*.json` 取得。
- 主持人以 `test.use({ storageState })` 登入（比照 `tests/e2e/user-data/round-sync.spec.ts` 第 1～80 行），`beforeEach` 呼叫 `clearTestAccountUserData()`。
- 名單以帶 `expectedUserHeaders` 的 API 預置。
- 未登入的看板以 `browser.newContext({ storageState: { cookies: [], origins: [] } })` 開啟。
- 等待用 `expect.poll` 或 `toBeVisible({ timeout })`，不用固定 `waitForTimeout`。

## live-board

### Requirement: 看板輸出只含白名單欄位

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 看板投影只輸出白名單欄位，遞迴掃描不含禁用鍵名與強度分數值 | 看板投影只輸出白名單欄位 | 9 人雙打 2 場地（1 完成 1 計分中）→ schema 解析成功；遞迴鍵名不含禁用清單；遞迴數值不含任何強度分數與隊伍合計 | 真紅燈（`../../src/matchmaker/live-board` 不存在）；資料外露的第一道防線 | unit |
| 看板以看板內序號引用參賽者，輸出不含參賽者 id | 看板以看板內序號引用參賽者 | `players` 依名單順序；`teams`、`resting` 皆為有效索引且對到正確姓名；所有字串值 ≠ 任何參賽者 id | 真紅燈；id 外露是隱性外洩 | unit |
| 本輪中已離開名單的參賽者以 null 呈現，暫停出場且不在本輪者不輸出 | 已離開名單與暫停出場的參賽者 | X → 末端 `{name:null,colorFrom:null,colorTo:null}` 且被引用；Y 不在 `players`；Z 在 `players` 與場次、不在 `nextUp` | 真紅燈；邊界 | unit |
| 計分中場次輸出為 pending 且不帶比分，已完成場次輸出比分與勝方 | 計分中與已完成場次的輸出 | scoring／pending → `pending`、`null`、`null`；completed → `completed`、`{12,10}`、`teamA` | 真紅燈；避免外露未完成的分槽比分 | unit |
| 沒有回合時 round 為 null，下一輪預估標為 unknown | 沒有回合時的看板 | `round` 為 `null`；3 位皆在 `players`；每層 `outlook` 為 `unknown` | 真紅燈；邊界 | unit |
| 看板與分享的回應契約拒絕多出的欄位，分享碼須為 43 字元 base64url | 看板與分享的回應契約 | 多 `rating` 的參賽者 → 失敗；42 字元與含 `+` 的分享碼 → 失敗；合法資料 → 成功 | 真紅燈（`../../src/api/live-board` 不存在）；strict 契約是後端與前端共用的閘 | unit |

### Requirement: 下一輪預估依產生下一輪的實際排序分層

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 下一輪預估依休息次數由多到少分層，層內依名單順序且不受強度分數影響 | 依休息次數分層且層內依名單順序 | 休息 2,0,2,1,0,0 → `[0,2]`、`[3]`、`[1,4,5]`；強度反序後結果相同 | 真紅燈；層內順序是防止強度排名外露的關鍵 | unit |
| 下一輪預估依本輪對戰方式與場地數標示 play、partial 與 rest | 依出場人數標示各層 | 雙打 1 場地 → play、play、partial；單打 1 場地 → play、rest、rest | 真紅燈 | unit |
| 下一輪預估與 createRound 實際選出的出場名單一致，含上一輪休息者尚未結算的情況 | 預估與 createRound 實際選人一致 | 新一輪出場者 ⊇ play 層、∩ rest 層 = ∅、⊆ play ∪ partial | 真紅燈；鎖住「晚一輪結算」的時序 | unit |

### Requirement: 分享碼的產生與雜湊

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 分享碼為 43 字元 base64url 且每次產生皆不同 | 分享碼的格式與唯一 | 100 個皆符合 `^[A-Za-z0-9_-]{43}$` 且互不相同 | 真紅燈（`../src/live-board/token` 不存在） | unit |
| 分享碼的雜湊為 64 字元小寫十六進位且相同輸入得相同結果 | 分享碼的雜湊 | 同輸入同結果、不同輸入不同結果、符合 `^[0-9a-f]{64}$`、≠ 分享碼 | 真紅燈 | unit |

### Requirement: 主持人的分享端點

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 建立分享回傳 43 字元分享碼與 12 小時後的到期時間，資料表只存其雜湊 | 建立分享 | 200、schema 解析成功、`expiresAt − createdAt` = 12h；資料列 `token_hash` = 雜湊且無欄位等於分享碼 | 真紅燈（路由不存在回 404）；golden path | integration |
| 重新建立分享取代原本的雜湊與到期時間，每位使用者仍只有一列 | 重新建立分享 | T2 ≠ T1；列數 1；`token_hash` 為 T2 雜湊；`version` +1 | 真紅燈 | integration |
| 查詢分享在未建立、有效與過期時分別回 null、建立與到期時間、null | 查詢分享 | 依序 `{share:null}`、時間與建立回應相同、`{share:null}`；body 無 `token`／`tokenHash` | 真紅燈 | integration |
| 撤銷分享刪除該列，重複撤銷仍回 204 | 撤銷分享 | 兩次 204；列數 0 | 真紅燈 | integration |
| auth 停用且無 DB binding 時三個分享端點皆回 404 | auth 停用時分享端點回 404 | 三者 404 | 授權四類之一；路由未建立前同為 404，**加入即綠，照實標 regression guard** | integration |
| 未登入呼叫三個分享端點皆回 401 | 未登入呼叫分享端點回 401 | 三者 `401 {error:"UNAUTHORIZED"}` | regression guard：sub-app 的 `use("*")` 在路由比對前執行，路由尚不存在時也回 401，**加入即綠，照實標註** | integration |
| B 的 cookie 讀不到也撤銷不了 A 的分享 | 只能存取本人的分享 | B GET → null；B DELETE → 204；A 的列不變 | 真紅燈 | integration |

### Requirement: 公開看板端點

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 有效分享碼不帶 cookie 也能讀到本輪對戰、休息名單與下一輪預估 | 有效分享碼讀取看板 | 200；schema 解析成功；與 `projectLiveBoard(A 的資料)` 相同 | 真紅燈（路由不存在回 404）；golden path | integration |
| 無效、格式不符、過期、已撤銷、已被取代、不存在的分享碼與無法解析或過大的 body 皆回相同的 404 | 各種無效請求回相同的 404 | 9 種請求皆 404 且 body 逐字 `{"error":"LIVE_BOARD_UNAVAILABLE"}` | 真紅燈（現為 Hono 預設 404 純文字，body 不符）；防列舉 | integration |
| auth 停用且無 DB binding 時公開端點回相同的 404 | auth 停用時公開端點回相同的 404 | 404 且 body 逐字相同 | 真紅燈（body 不符） | integration |
| 公開端點只回分享碼所屬主持人的資料，不含其他使用者的姓名 | 公開端點不外洩他人資料 | 姓名集合 = A 的；不含 B 的姓名、兩人的 user id 與 email | 真紅燈；跨帳號外洩 | integration |
| 公開端點的回應遞迴掃描不含禁用鍵名與強度分數值 | 公開端點的回應不含強度分數 | HTTP body 鍵名與數值掃描通過；文字不含 `rating` | 真紅燈；第二道防線 | integration |
| 公開端點的成功與失敗回應皆帶 no-store、noindex 與 no-referrer 標頭 | 公開端點的快取與索引標頭 | 兩個回應皆帶三個標頭 | 真紅燈 | integration |

### Requirement: 看板頁的路由與不被索引

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 看板頁 metadata 兩語系皆為 noindex 與 no-referrer 並取 liveBoard 標題 | 看板頁的 metadata | title = 兩語系 `liveBoard.metaTitle`；`robots` noindex；`referrer` `no-referrer`；無 `openGraph` | 真紅燈（`./page` 不存在，TS2307） | unit |
| 沒有分享碼的看板頁顯示連結無法使用且帶 noindex | 沒有分享碼的看板頁 | 顯示 `liveBoard.unavailableTitle`；robots noindex；referrer no-referrer；無 `POST /api/live-board` | E2E 驗收（合併前 gate） | e2e |
| （指令驗收 C6）build 路由表 `/[locale]/live` 為 ● | 看板頁為靜態產出 | 路由表 `/[locale]/live` ●，其餘不變 | 靜態產出不得退化 | integration |

### Requirement: 看板頁的讀取與輪詢

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 看板網址把分享碼放在 fragment，解析時拒絕格式不符的分享碼 | 分享碼放在 fragment | 網址為 `<origin>/live#T`、`<origin>/en/live#T`；只有 `#T` 解析成功 | 真紅燈（模組不存在） | unit |
| 讀取看板以 POST 送出分享碼、不帶 cookie 與預期帳號標頭，並依回應分類 | 讀取看板的請求與分類 | 5 次皆 POST、body、`credentials:"omit"`、無守衛標頭；結果 ok、unavailable、failed×3 | 真紅燈 | unit |
| 看板每 10 秒輪詢一次，頁面隱藏時暫停、恢復可見時立即讀取 | 輪詢間隔與頁面可見性 | 啟動 1 次、30 秒內 3 次；隱藏 0 次；恢復立即 1 次 | 真紅燈；負載控制 | unit |
| 讀取失敗時依 20、40、60 秒退避並在成功後回到 10 秒，連結無法使用時停止輪詢 | 失敗退避與停止 | 間隔 20、40、60、60、10；unavailable 後 10 分鐘 0 次 | 真紅燈 | unit |
| 主持人產生新一輪後看板在一個輪詢週期內更新 | E2E 看板在一個輪詢週期內更新 | 15 秒內顯示第 2 輪的 `liveBoard.roundTitle` | E2E 驗收（合併前 gate） | e2e |

### Requirement: 看板頁的唯讀呈現

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 看板呈現本輪各場地、休息名單、已完成比分與下一輪預估，不顯示強度分數 | 看板呈現本輪內容 | 回合序號、兩場地、八個姓名、比分與勝方、休息、預估標題與說明與三層標籤；`null` 姓名顯示 `leftRoster`；無強度字樣 | 真紅燈（模組不存在） | unit |
| 沒有回合時顯示尚未產生本輪並說明下一輪無法預估 | 沒有回合時的看板頁 | `noRound` 與 `nextUp.unknown`；無場地 | 真紅燈 | unit |
| 連結無法使用時只顯示失效說明，讀取失敗時保留上次內容並顯示重試提示 | 連結無法使用與讀取失敗 | unavailable 只有失效說明；retrying 有上次場地與 `retrying` | 真紅燈 | unit |
| 主持人建立分享後未登入的裝置看得到本輪對戰 | E2E 未登入的裝置看得到本輪對戰 | 看板顯示回合序號、各場地姓名與休息名單；看板頁請求無 session cookie | E2E 驗收（合併前 gate） | e2e |
| 撤銷分享後看板顯示連結無法使用 | E2E 撤銷後看板失效 | 15 秒內顯示 `unavailableTitle` | E2E 驗收（合併前 gate） | e2e |
| 看板頁面 HTML 與公開 API 回應不含強度分數 | E2E 頁面與 API 不含強度分數 | HTML 與 API 文字皆不含任何強度分數字串與 `rating` | E2E 驗收（合併前 gate）；第三道防線 | e2e |

### Requirement: 看板頁依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 英文看板顯示英文文案且不含中日韓字元 | 英文看板元件 | 文案 = `en.json` 的 `liveBoard`；無 CJK | 真紅燈（模組不存在） | unit |
| 英文看板頁顯示英文文案且不含中日韓字元 | E2E 英文看板頁 | heading 與 `<title>` = en 值；可見文字與 title 無 CJK | E2E 驗收（合併前 gate） | e2e |

### Requirement: 分享連結的前端呼叫與暫存

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 分享 API 以預期帳號標頭呼叫查詢、建立與撤銷 | 分享 API 的請求 | GET、POST、DELETE 正確路徑，皆帶 `X-Expected-User-Id: U`；結果皆 ok | 真紅燈（模組不存在） | unit |
| 分享連結暫存只在同一帳號與同一建立時間時取回，撤銷後清除 | 分享連結的暫存 | 只有 (U, C) 取回；清除後 `null`；key 為 `matchmaker:live-share:v1` 且 localStorage 不變 | 真紅燈 | unit |
| 剩餘時間以分鐘無條件捨去，已過期時為 0 | 剩餘時間 | 11:59、0:00:59（不足 1 分鐘視為過期）、0:00（過期）、0:00（過期） | 真紅燈 | unit |
| 看板連結的 QR 矩陣為正方形且三個角有定位圖形 | QR 矩陣 | 正方形、邊長符合版本公式、三角定位圖形、決定性 | 真紅燈（模組不存在）；D8 核准才寫 | unit |

## match-stage

### Requirement: 對戰頁的分享即時看板入口

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 訪客、auth 停用與儲存模式未定時不顯示分享即時看板入口 | 非雲端模式不顯示分享入口 | 三種情況 `container` 皆空、無 `fetch` | 真紅燈（模組不存在）；訪客 DOM 不變 | unit |
| 建立分享前顯示公開範圍說明，確認後才建立並顯示連結、QR code 與到期時間 | 建立分享前顯示公開範圍說明 | 渲染時 0 次 fetch；開啟後 1 次 GET 並顯示說明；建立後顯示連結、複製、QR（`role="img"`）、到期文案、兩個按鈕 | 真紅燈；隱私說明必須先於建立 | unit |
| 重新開啟時同一帳號且同一分享才重顯連結，否則提示重新產生 | 重新開啟對話框時的連結重顯 | 同 `createdAt` 重顯；不同則顯示 `hiddenLink` | 真紅燈 | unit |
| 停止分享需再確認，確認後呼叫撤銷並回到未分享狀態 | 停止分享需再確認 | 取消 → 無 DELETE；確認 → 1 次 DELETE、回未分享、暫存清除 | 真紅燈 | unit |
| 訪客的對戰頁不顯示分享即時看板入口 | E2E 訪客的對戰頁不顯示分享入口 | 無 trigger 按鈕；無 `/api/matchmaker/live-share` 請求 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 分享即時看板依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 英文介面的分享即時看板對話框顯示英文文案 | 英文介面的分享對話框 | 文案 = `en.json` 的 `matchStage.liveShare`；無 CJK | 真紅燈（模組不存在） | unit |

## user-data-sync

### Requirement: 看板分享端點納入預期帳號守衛，公開看板端點不屬使用者資料路由

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 列舉出的使用者資料路由恰與守衛樣本表一致 | 守衛樣本表含看板分享端點且不含公開看板端點 | 列舉 = 樣本鍵、20 條；含三條分享端點、不含 `POST /api/live-board` | 真紅燈（樣本 20、列舉 17） | integration |
| 每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變 | 看板分享端點在預期帳號不符時回 401 且資料不變 | 三條新樣本皆 401 `ACCOUNT_MISMATCH`；快照不變 | regression guard：matchmaker sub-app 的 `use("*")` 守衛在路由比對前執行，路由尚不存在時也回 401，照實標註；本組的紅燈來自上一列 | integration |

## backend-database

### Requirement: 看板分享資料表由 migration 建立

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| matchmaker_live_shares 可由 migration 建立並寫入讀回 | 看板分享資料表可寫入並讀回 | 讀回 = 寫入 | 真紅燈（`no such table`）；設定層的覆蓋義務 | integration |
| matchmaker_live_shares 每位使用者只能有一列 | 看板分享資料表每位使用者只有一列 | A 第二列失敗；B 成功 | 真紅燈 | integration |
| matchmaker_live_shares 的 token_hash 不可重複 | 看板分享資料表的雜湊不可重複 | 重複雜湊失敗 | 真紅燈 | integration |
| 刪除使用者時其 matchmaker_live_shares 一併刪除 | 刪除使用者時連帶刪除其看板分享 | 刪除後 0 列 | 真紅燈 | integration |
| USER_DATA_TABLES 恰為 auth 以外的所有資料表 | 看板分享資料表列入 USER_DATA_TABLES | 雙向比對相等 | regression guard（3.2 同時加表與清單後不改即綠；若只加表未加清單會紅） | integration |
| 每張使用者資料表皆有 user_id、version 與 updated_at 且 user_id 參照 user 並 cascade | 看板分享資料表列入 USER_DATA_TABLES | 新表符合慣例 | regression guard | integration |

## i18n

### Requirement: 看板頁的翻譯範圍

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| live 範圍恰為 liveBoard，其他範圍不含 liveBoard | 看板頁的翻譯範圍只有 liveBoard | `live` = `["liveBoard"]`；其他範圍不含；`matchmaker` 不變 | 真紅燈（`CLIENT_NAMESPACES.live` 為 `undefined`，tsc TS2339） | unit |

### Requirement: client 元件只收到所需的 namespace（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| （閱讀驗收 C12）`client-namespaces.ts` 恰八個範圍 | 登記的範圍 | 範圍總數 8、`live` 傳入位置為 `app/[locale]/live/page.tsx` | 規則改動以閱讀驗收（主 spec 原樣） | unit |
| client namespace 登記表列出的 namespace 都存在於翻譯檔 | 登記表的 namespace 都存在 | `liveBoard` 存在於兩語系 | regression guard（既有測試，不改即綠） | unit |
| 其餘 13 個 Scenario 的既有 it（原樣複製自主 spec） | pickMessages 只保留指定的 namespace；頁面 HTML 不含其他路由的翻譯；首頁不含登入頁與同步提示的翻譯；errors 只登記在對戰分配範圍；errors 翻譯只進入對戰分配區段的頁面；計分板範圍含計分板與錄影的翻譯；計分板與錄影的翻譯只進入計分板頁；對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面；歷史、統計與資料頁的翻譯只進入對戰分配區段的頁面；首頁與互動體驗頁的範圍；首頁與互動體驗頁的 HTML 只含該頁的翻譯；quiz 範圍只含 quiz namespace；測驗翻譯只進入測驗頁 | 斷言不變；`live` 範圍新增後仍通過 | regression guard（MODIFIED 只改「登記的範圍」的數目與清單，其餘原樣；不新增、不改測試） | unit／e2e |

### Requirement: 兩個語系的公開頁開放搜尋索引並宣告語系對應（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 各頁 generateMetadata 不回傳 openGraph | 各頁不覆蓋 Open Graph | `PAGE_GENERATORS` 含 `live` 後仍通過 | regression guard（擴充既有 guard，7.2 加一列） | unit |
| 全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系 | 全站預設 metadata 不設 robots 並帶 Open Graph 語系 | layout 不變 | regression guard | unit |
| 其餘 3 個 Scenario 的既有 it／test（原樣複製自主 spec） | Open Graph 語系對照；中間件回應帶 hreflang；端到端的索引與語系宣告 | 斷言不變；本 change 不改 layout、中間件與 `seo.ts` | regression guard（MODIFIED 只在本文加 `/live`；`/live` 的 noindex 由 live-board「看板頁的 metadata」與 E2E「沒有分享碼的看板頁顯示連結無法使用且帶 noindex」驗收） | unit／e2e |

## dev-workflow

### Requirement: 看板分享的遠端 migration 與公開端點驗收記載於 README

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| （指令驗收 C9）README 含看板分享的遠端步驟 | README 記載看板分享的遠端步驟 | grep 命中 migration 編號、`/api/live-board`、`LIVE_BOARD_UNAVAILABLE`、`no-store`、500 說明；`wrangler.jsonc` 無 diff | 文件；不適用 TDD | integration |

## 後端 API 授權覆蓋表

| 端點 | 未登入 | 他人資料 | auth 停用 | 預期帳號缺少或不符 |
|---|---|---|---|---|
| `GET /api/matchmaker/live-share` | 未登入呼叫三個分享端點皆回 401 | B 的 cookie 讀不到也撤銷不了 A 的分享 | auth 停用且無 DB binding 時三個分享端點皆回 404 | 每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變；缺少或空白的預期帳號標頭使使用者資料路由回 401 ACCOUNT_MISMATCH 且資料不變 |
| `POST /api/matchmaker/live-share` | 同上 | 同上（B 建立的分享只寫 B 的列，A 不變；斷言於同一 it） | 同上 | 同上 |
| `DELETE /api/matchmaker/live-share` | 同上 | 同上 | 同上 | 同上 |
| `POST /api/live-board`（公開） | 不適用：設計上不需登入，見「有效分享碼不帶 cookie 也能讀到本輪對戰、休息名單與下一輪預估」 | 公開端點只回分享碼所屬主持人的資料，不含其他使用者的姓名 | auth 停用且無 DB binding 時公開端點回相同的 404 | 不適用：列為非使用者資料路徑，見「列舉出的使用者資料路由恰與守衛樣本表一致」 |

## 指令驗收（記入 tasks 紀錄）

| 代號 | 項目 | 指令（皆以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && ` 開頭） | 通過條件 |
|---|---|---|---|
| C1 | 排序零修改 | `git diff main -- packages/pickball-core/src/matchmaker/candidates.ts packages/pickball-core/src/matchmaker/allocation.ts packages/pickball-core/src/matchmaker/round.ts` | 空 |
| C2 | 設定零修改 | `git diff main -- hono-pickball/wrangler.jsonc nextjs-pickball/wrangler.jsonc nextjs-pickball/middleware.ts nextjs-pickball/playwright.config.ts pnpm-workspace.yaml` | 空 |
| C3 | 相依 | `git diff main -- '**/package.json' package.json pnpm-lock.yaml` | D8 核准：只有 `nextjs-pickball/package.json` 的 `"uqr": "0.1.3"` 與 lockfile 的 uqr 條目；選 C：空 |
| C4 | 既有測試只改三檔 | `git diff main --name-only --diff-filter=M -- '*.test.ts' '*.test.tsx'` | 恰為 design「既有測試與設定檔變動清單」的三檔 |
| C5 | migration 無漂移 | `pnpm --filter ./hono-pickball db:generate` 後 `git status --porcelain -- hono-pickball/drizzle` | 無新檔；migration 檔名含 `matchmaker_live_shares` |
| C6 | 靜態產出 | `pnpm build` 的前端路由表 | `/[locale]/live` 為 ●（zh-TW、en）；其餘 ●／ƒ 與 1.1 相同 |
| C7 | 本機 migration | `pnpm --filter ./hono-pickball db:migrate:local`；`pnpm --dir hono-pickball exec wrangler d1 execute DB --local --env local --command "SELECT name FROM sqlite_master WHERE type='table' AND name='matchmaker_live_shares'"` | exit 0；列出該表 |
| C8 | E2E 載入 | `pnpm --filter ./nextjs-pickball exec playwright test --list` | 1.1 值 +15 tests、+2 files；`specs/live-board.spec.ts` 的 2 個 test 各在五個瀏覽器 project；`user-data/live-board.spec.ts` 5 個只在 `user-data` |
| C9 | README | `grep -n "matchmaker_live_shares\|/api/live-board\|LIVE_BOARD_UNAVAILABLE\|no-store" README.md` | 各至少 1 筆；含 500 說明；C2 為空 |
| C10 | E2E 不含寫死中文 | `node -e` 以 TypeScript AST 或正則列出兩個 E2E 檔字串字面量中的 CJK | 0 筆（test 名稱與註解除外） |
| C11 | 公開端點不建立 auth | `git grep -n "createAuth\|localAuth\|getCookie\|requireSession" -- hono-pickball/src/routes/live-board.ts hono-pickball/src/live-board/` | 空 |
| C12 | 閱讀驗收 | 閱讀 `nextjs-pickball/i18n/client-namespaces.ts` | 恰八個範圍，`live: ["liveBoard"]` |
| C13 | 不用 innerHTML、不重用含強度的元件 | `git grep -n "dangerouslySetInnerHTML\|CourtCard\|PlayerTile\|RestingPanel" -- nextjs-pickball/components/live-board nextjs-pickball/components/matchmaker/LiveShare*` | 空 |
| C14 | 驗收錨點 | 對 delta 每個「驗收」的 it／test 名稱在其檔案中計數 | 每個恰 1 次（`expected-user-guard` 與 `user-data-tables` 的既有 it 除外，仍為 1 次） |

## Checklist

- [x] 每個 Requirement 至少一個測試列。
- [x] 每個 Scenario 至少一個測試列（含 E2E 與指令驗收）。
- [x] 每列皆有 Tier。
- [x] 真紅燈與 regression guard 照實標註；E2E 不在實作期間執行。
