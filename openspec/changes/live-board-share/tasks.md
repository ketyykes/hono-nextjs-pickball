# Tasks: live-board-share

> **TDD 分層**（design「Decision D13」）
> - **真紅燈**：2.1、3.1、4.1、5.1、6.1、7.1、8.2、9.1。寫完測試後先在 shell 執行並看到失敗，記下失敗訊息摘要與 failed／passed 數再 commit；失敗原因須為「功能不存在或值不符」。
> - 其餘列照實標 **regression guard**（不改即綠）、**設定層**、**E2E 驗收（合併前 gate）**、**不適用 TDD** 或 **驗收（指令）**。
> - **SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
>
> **帶型別錯誤的 RED**：6.1、7.1、8.2、9.1 的 RED commit 有 TS2307／TS2339 等前端型別錯誤（root `CLAUDE.md`「Hooks」所述的合法 RED），各自 MUST 與其 GREEN 在同一次派工內連續完成；leader 不得停在兩者之間，因為主 repo 的 Stop hook 會擋。其餘每個 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0，核心與後端另跑各自的 `typecheck`（2.1、3.1、4.1、5.1 的核心／後端測試型別錯誤不在 Stop hook 範圍，但其 GREEN 之後兩者的 `typecheck` 必須 exit 0）。
>
> **逐 task 一個 commit**：RED 用 `test:`、GREEN 用 `feat:`、REFACTOR 用 `refactor:`（skipped 則不 commit）、相依用 `build:`、文件用 `docs:`、紀錄用 `chore:`；`test:` 與 `feat:` 不合併。commit 不加任何 footer。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --filter ./nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（12.6）。
>
> **指令執行方式**
> - 一律在 repo 內執行：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && <指令>`（同一個 shell 呼叫內）。在 repo 外的 cwd 執行 pnpm，會被 corepack 換成 12.9.1 而失敗。
> - 單檔測試：`pnpm --filter ./<workspace> test --run <path…>`（`--run` 前不可加 `--`）。
> - 重負載（全套單元測試、全套 lint、build、preview、dev server）一次只跑一個、前景執行；單檔或單目錄 vitest 不算。
>
> **標註**：`真紅燈`；`regression guard`；`設定層`；`E2E 驗收（合併前 gate）`；`不適用 TDD`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact 與 execution-plan 各組範圍。
> - 不改 `wrangler.jsonc`（兩個 workspace）、`middleware.ts`、`playwright.config.ts`、`pnpm-workspace.yaml`、`candidates.ts`、`allocation.ts`、`round.ts`、`CourtCard.tsx`、`PlayerTile.tsx`、`RestingPanel.tsx`。
> - 相依只有 §8 的 `uqr@0.1.3`，且**只在 design D8 核准後**。
> - D1 migration 只跑 `--local`；**禁止任何遠端 CF 操作，不 push**。
>
> **授權改動的既有測試**（design「既有測試與設定檔變動清單」），其他既有測試因改動轉紅時停下回報：
> 1. `packages/pickball-core/test/module-boundary.test.ts`：`CORE_MODULES` 加兩項。
> 2. `hono-pickball/test/expected-user-guard.test.ts`：補三個樣本、`setupAccounts` 為 A、B 各插一列分享、`NON_USER_DATA_PATHS` 加 `/api/live-board`、17 改為 20。
> 3. `nextjs-pickball/app/[locale]/layout.metadata.test.ts`：`PAGE_GENERATORS` 加看板頁一列。
>
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：建立基線並回填 environment.md。
  - 確認分支為 `change/live-board-share`、`git status --porcelain` 為空；`pnpm install` 後 porcelain 仍為空。
  - 確認 P0 `windows-test-compat` 與 P5 `session-rest-baseline` 皆已在 `main` 且已封存（`ls openspec/changes/archive | grep -E "windows-test-compat|session-rest-baseline"` 各 1 筆）。
  - 確認 design D8（QR 相依）已有使用者裁決，記下結論；未裁決不得開始 §2。
  - 依序（一次一個、前景）執行：
    - `pnpm test`：記錄前端、後端、核心三組的檔數與測試數。
    - `pnpm -r exec tsc --noEmit`。
    - `pnpm --filter ./packages/pickball-core typecheck`。
    - `pnpm --filter ./hono-pickball typecheck`。
    - `pnpm lint`：記錄 errors／warnings。
    - `pnpm --filter ./nextjs-pickball exec playwright test --list`：記錄總數與各 project 數量（runbook 的 `main` 值 `1144 tests in 53 files` 已被先合併的 change 改變，以實測為準）。
  - 回填 environment.md「Verification」，含 `git rev-parse HEAD` 的完整 SHA；commit（`chore:`）。
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**。
  1. `git log --oneline 8b244fc9..main` 若有新 commit，以 `git diff 8b244fc9 main --stat` 確認以下檔案的變動，並逐列核對 design「Context」1～25 列的行號與內容：
     - proposal Impact 所列檔案。
     - `openspec/specs/{match-stage,user-data-sync,backend-database,i18n,dev-workflow}/spec.md`。
     - `hono-pickball/drizzle/`、`hono-pickball/src/db/schema.ts`、`hono-pickball/test/expected-user-guard.test.ts`。
     - `nextjs-pickball/i18n/client-namespaces.ts`、`app/[locale]/matchmaker/page.tsx`。
  2. 預期 P5 合併後：守衛樣本為 17 條、`CORE_MODULES` 為 27 項。不同時停下回報 coordinator（數字寫在 delta 與 tasks）。
  3. `ls hono-pickball/drizzle/*.sql` 的最大編號：預期為 `0004`，則本 change 產生 `0005`；不同時把預期編號記入 design Open Questions 5，由 coordinator 校正 README 與 delta 的字樣後再繼續。
  4. 確認 test-plan 列出的新檔皆不存在；`messages/zh-TW.json` 沒有 `liveBoard` 與 `matchStage.liveShare`。
  5. `DO_NOT_TRACK=1 openspec validate live-board-share --strict` valid；`DO_NOT_TRACK=1 openspec validate --specs --strict` 的 WARNING 數記入紀錄。
  - 任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果記入 design.md Open Questions，commit（`docs:`）。

## 2. 核心契約與投影（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：新增兩個核心測試檔（it 名稱逐字）。
  - `packages/pickball-core/test/matchmaker/live-board.test.ts`，8 個 it：
    - 「看板投影只輸出白名單欄位，遞迴掃描不含禁用鍵名與強度分數值」
    - 「看板以看板內序號引用參賽者，輸出不含參賽者 id」
    - 「本輪中已離開名單的參賽者以 null 呈現，暫停出場且不在本輪者不輸出」
    - 「計分中場次輸出為 pending 且不帶比分，已完成場次輸出比分與勝方」
    - 「沒有回合時 round 為 null，下一輪預估標為 unknown」
    - 「下一輪預估依休息次數由多到少分層，層內依名單順序且不受強度分數影響」
    - 「下一輪預估依本輪對戰方式與場地數標示 play、partial 與 rest」
    - 「下一輪預估與 createRound 實際選出的出場名單一致，含上一輪休息者尚未結算的情況」
  - `packages/pickball-core/test/api/live-board.test.ts`，1 個 it：「看板與分享的回應契約拒絕多出的欄位，分享碼須為 43 字元 base64url」。
  - 禁用鍵名清單與非整數強度分數依 test-plan「測試替身約定」，寫死在測試檔內。
  - 執行 `pnpm --filter ./packages/pickball-core test --run test/matchmaker/live-board.test.ts test/api/live-board.test.ts`。**預期**兩個 suite 皆因 `../../src/matchmaker/live-board`、`../../src/api/live-board` 模組解析失敗，0 個 it 執行。
  - 記錄後 commit（`test:`）。
- [x] 2.2 GREEN：依 delta「看板輸出只含白名單欄位」「下一輪預估依產生下一輪的實際排序分層」與 design D6、D7 實作。
  - 新增 `packages/pickball-core/src/api/live-board.ts`，匯出：
    - 常數 `LIVE_BOARD_TOKEN_PATTERN`、`LIVE_SHARE_TTL_MS`（12 小時）、`LIVE_BOARD_READ_BODY_LIMIT_BYTES`（1024）、`LIVE_BOARD_UNAVAILABLE`。
    - strict schema `LiveBoardSchema`、`LiveBoardResponseSchema`、`LiveShareSchema`、`LiveShareGetResponseSchema`、`LiveShareCreateResponseSchema`、`LiveBoardUnavailableBodySchema`，以及對應型別。
  - 新增 `packages/pickball-core/src/matchmaker/live-board.ts`：`projectLiveBoard({ players, round, expiresAt })`。只用 `import type` 匯入 `Player`、`Round`；以 `sortCandidates` 的排序鍵與 `countPlaying` 計算分層與標示；不修改輸入。
  - `test/module-boundary.test.ts` 的 `CORE_MODULES` 加 `"api/live-board"`、`"matchmaker/live-board"`（授權改動，只加這兩行）。
  - 驗收：
    - 2.1 兩檔 9 passed。
    - `pnpm --filter ./packages/pickball-core test` 全綠。
    - 核心 `typecheck` exit 0；`pnpm -r exec tsc --noEmit` exit 0。
  - commit（`feat:`）。
- [x] 2.3 REFACTOR：檢查以下兩點；有改動則 2.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - `players` 索引表的建立是否只走一次名單。
  - `outlook` 分配是否與 `countPlaying` 的語意一致（名額 0 時為 `unknown`）；註解說明「層內依名單順序是為了不透露強度排名」「預估與晚一輪結算一致」。

## 3. 資料表與 migration（B 組）

Depends on: §1

- [x] 3.1 RED（真紅燈，`hono-test-writer`）：新增 `hono-pickball/test/live-share-schema.test.ts`，4 個 it（逐字）。
  - 「matchmaker_live_shares 可由 migration 建立並寫入讀回」
  - 「matchmaker_live_shares 每位使用者只能有一列」
  - 「matchmaker_live_shares 的 token_hash 不可重複」
  - 「刪除使用者時其 matchmaker_live_shares 一併刪除」
  - 比照 `test/d1-schema.test.ts` 的 `sync_version_floors` 寫法。
  - 執行 `pnpm --filter ./hono-pickball test --run test/live-share-schema.test.ts`。**預期 4 failed**（`no such table: matchmaker_live_shares`）。
  - 記錄後 commit（`test:`）。
- [x] 3.2 GREEN（設定層）：依 delta「看板分享資料表由 migration 建立」與 design D2 實作。
  - `hono-pickball/src/db/schema.ts` 新增 `matchmakerLiveShares`（欄位、PK、FK cascade、`token_hash` unique 依 D2）。
  - 執行 `pnpm --filter ./hono-pickball db:generate --name matchmaker_live_shares`，產生的 SQL 與 `meta/` 原樣 commit，不得手改。
  - `packages/pickball-core/src/api/user-data-tables.ts` 加 `"matchmaker_live_shares"`。
  - 驗收：
    - 3.1 4 passed。
    - `test/user-data-tables.test.ts` 兩個 it「USER_DATA_TABLES 恰為 auth 以外的所有資料表」「每張使用者資料表皆有 user_id、version 與 updated_at 且 user_id 參照 user 並 cascade」不改即綠（regression guard，照實標註）。
    - 再執行一次 `db:generate` 不產生新檔（C5）。
    - `pnpm --filter ./hono-pickball db:migrate:local` exit 0（C7）。
    - `pnpm --filter ./hono-pickball test` 全綠（`local-import*`、`expected-user-guard` 不改即綠）；後端與核心 `typecheck` exit 0。
  - commit（`feat:`）。
- [x] 3.3 REFACTOR：檢查 schema 宣告與既有表的註解風格一致（說明「每位使用者一列」「只存雜湊」）；有改動則 3.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。

## 4. 分享碼與主持人分享端點（C 組）

Depends on: §2、§3

- [x] 4.1 RED（真紅燈，`hono-test-writer`）：新增兩個後端測試檔，並修改守衛測試（授權改動）。
  - `hono-pickball/test/live-board-token.test.ts`，2 個 it：
    - 「分享碼為 43 字元 base64url 且每次產生皆不同」
    - 「分享碼的雜湊為 64 字元小寫十六進位且相同輸入得相同結果」
  - `hono-pickball/test/matchmaker-live-share.test.ts`，7 個 it：
    - 「建立分享回傳 43 字元分享碼與 12 小時後的到期時間，資料表只存其雜湊」
    - 「重新建立分享取代原本的雜湊與到期時間，每位使用者仍只有一列」
    - 「查詢分享在未建立、有效與過期時分別回 null、建立與到期時間、null」
    - 「撤銷分享刪除該列，重複撤銷仍回 204」
    - 「auth 停用且無 DB binding 時三個分享端點皆回 404」
    - 「未登入呼叫三個分享端點皆回 401」
    - 「B 的 cookie 讀不到也撤銷不了 A 的分享」
  - `hono-pickball/test/expected-user-guard.test.ts`（只改以下四處）：
    - `SAMPLES` 加 `GET`／`POST`／`DELETE /api/matchmaker/live-share`（無 body），排在 `POST /api/matchmaker/reset` 之前。
    - `setupAccounts` 為兩位帳號各插一列 `matchmaker_live_shares`（不同的 `token_hash`）。
    - `NON_USER_DATA_PATHS` 加 `/api/live-board`。
    - `toHaveLength(17)` 改為 `toHaveLength(20)`。
  - 執行 `pnpm --filter ./hono-pickball test --run test/live-board-token.test.ts test/matchmaker-live-share.test.ts test/expected-user-guard.test.ts`。**預期**：
    - token 檔 suite 因 `../src/live-board/token` 模組解析失敗。
    - 主持人端點檔：「auth 停用…」「未登入…」2 個 passed（regression guard，sub-app 的 `use("*")` 先於路由比對，照實標註），其餘 5 failed（404）。
    - 守衛檔：「列舉出的使用者資料路由恰與守衛樣本表一致」failed（列舉 17、樣本 20）；其餘 5 個 passed（含「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」「未登入回 UNAUTHORIZED、停用回 404，皆優先於帳號守衛」「非使用者資料路由不要求預期帳號標頭」；同上理由，照實標註）。
  - 記錄後 commit（`test:`）。
- [x] 4.2 GREEN：依 delta「分享碼的產生與雜湊」「主持人的分享端點」與 design D3、D5 實作。
  - 新增 `hono-pickball/src/live-board/token.ts`：`generateShareToken()`、`hashShareToken(token)`。
  - 新增 `hono-pickball/src/live-board/share-repository.ts`：
    - `getLiveShare(db, userId, now)`。
    - `createLiveShare(db, userId, tokenHash, now)`：單一 upsert，`version + 1`。
    - `deleteLiveShare(db, userId)`。
  - `hono-pickball/src/routes/matchmaker.ts` 加 `.get`、`.post`、`.delete("/live-share")`，回應以核心 schema 型別為準。
  - 驗收：
    - 4.1 三檔全綠（token 2、主持人端點 7、守衛 6）。
    - `pnpm --filter ./hono-pickball test` 全綠；後端與核心 `typecheck` exit 0。
    - C11 為空。
  - commit（`feat:`）。
- [x] 4.3 REFACTOR：檢查以下兩點；有改動則 4.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - 時間轉 ISO 字串的方式與既有 repository 一致。
  - upsert 與刪除都只以 `c.var.user.id` 為條件；註解說明「分享碼只在建立回應出現一次」。

## 5. 公開看板端點（D 組）

Depends on: §4

- [x] 5.1 RED（真紅燈，`hono-test-writer`）：新增 `hono-pickball/test/live-board-public.test.ts`，6 個 it（逐字）。
  - 「有效分享碼不帶 cookie 也能讀到本輪對戰、休息名單與下一輪預估」
  - 「無效、格式不符、過期、已撤銷、已被取代、不存在的分享碼與無法解析或過大的 body 皆回相同的 404」
  - 「auth 停用且無 DB binding 時公開端點回相同的 404」
  - 「公開端點只回分享碼所屬主持人的資料，不含其他使用者的姓名」
  - 「公開端點的回應遞迴掃描不含禁用鍵名與強度分數值」
  - 「公開端點的成功與失敗回應皆帶 no-store、noindex 與 no-referrer 標頭」
  - 執行 `pnpm --filter ./hono-pickball test --run test/live-board-public.test.ts`。**預期 6 failed**：路由不存在，Hono 預設回 404 純文字，body 與標頭皆不符。
  - 記錄後 commit（`test:`）。
- [x] 5.2 GREEN：依 delta「公開看板端點」與 design D4 實作。
  - 新增 `hono-pickball/src/live-board/board-reader.ts`：`readSharedBoard(db, tokenHash, now)`，一個 `db.batch()` 三個查詢，回傳 `{ expiresAt, players, round } | null`。
  - 新增 `hono-pickball/src/routes/live-board.ts`：`liveBoardRoutes`，依 D4 的處理順序實作。
  - `hono-pickball/src/index.ts`：在既有 `app.route` 之後加 `app.route("/api/live-board", liveBoardRoutes)`，附註解說明它是唯一不需登入的資料路由。
  - 驗收：
    - 5.1 6 passed。
    - `pnpm --filter ./hono-pickball test` 全綠（`expected-user-guard` 的列舉不含 `/api/live-board`）；後端與核心 `typecheck` exit 0。
    - C11 為空。
  - commit（`feat:`）。
- [x] 5.3 REFACTOR：檢查以下兩點；有改動則 5.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - 統一回應只由一個函式產生。
  - 不碰 D1 的兩個早退在查詢之前；`onError` 不記錄請求 body。

## 6. 前端看板資料層（E 組）

Depends on: §2

- [x] 6.1 RED（真紅燈）：新增三個前端測試檔（it 名稱逐字）。
  - `nextjs-pickball/lib/live-board/share-url.test.ts`，1 個 it：「看板網址把分享碼放在 fragment，解析時拒絕格式不符的分享碼」。
  - `nextjs-pickball/lib/live-board/board-api.test.ts`，1 個 it：「讀取看板以 POST 送出分享碼、不帶 cookie 與預期帳號標頭，並依回應分類」。
  - `nextjs-pickball/lib/live-board/poller.test.ts`，2 個 it：
    - 「看板每 10 秒輪詢一次，頁面隱藏時暫停、恢復可見時立即讀取」
    - 「讀取失敗時依 20、40、60 秒退避並在成功後回到 10 秒，連結無法使用時停止輪詢」
  - 執行 `pnpm --filter ./nextjs-pickball test --run lib/live-board/`。**預期**三個 suite 皆因模組解析失敗。
  - 記錄後 commit（`test:`）。tsc 預期有 TS2307。
- [x] 6.2 GREEN：依 delta「看板頁的讀取與輪詢」與 design D10 實作。
  - 新增 `lib/live-board/share-url.ts`：`liveBoardUrl(origin, path, token)`、`parseShareToken(hash)`。
  - 新增 `lib/live-board/board-api.ts`：`fetchLiveBoard(token)`。
  - 新增 `lib/live-board/poller.ts`：`createLiveBoardPoller(options)`，計時器與可見性皆注入。
  - 三者不匯入 next-intl 與 React。
  - 驗收：
    - 6.1 三檔 4 passed。
    - `pnpm --filter ./nextjs-pickball test --run lib/ i18n/` 全綠（含寫死漢字守門）。
    - tsc exit 0；改動檔 ESLint 0 errors。
  - commit（`feat:`）。
- [x] 6.3 REFACTOR：檢查輪詢器的退避表是否為單一常數、「同時最多一個請求在途」是否有註解；有改動則 6.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。

## 7. 看板頁（F 組）

Depends on: §6

- [x] 7.1 RED（真紅燈）：新增四個前端測試檔（it 名稱逐字）。
  - `nextjs-pickball/components/live-board/LiveBoardView.test.tsx`，3 個 it：
    - 「看板呈現本輪各場地、休息名單、已完成比分與下一輪預估，不顯示強度分數」
    - 「沒有回合時顯示尚未產生本輪並說明下一輪無法預估」
    - 「連結無法使用時只顯示失效說明，讀取失敗時保留上次內容並顯示重試提示」
  - `nextjs-pickball/components/live-board/LiveBoardView.en.test.tsx`，1 個 it：「英文看板顯示英文文案且不含中日韓字元」。
  - `nextjs-pickball/app/[locale]/live/metadata.test.ts`，1 個 it：「看板頁 metadata 兩語系皆為 noindex 與 no-referrer 並取 liveBoard 標題」。
  - `nextjs-pickball/i18n/client-namespaces-live.test.ts`，1 個 it：「live 範圍恰為 liveBoard，其他範圍不含 liveBoard」。
  - 文案一律取自 `@/messages/*.json` 的 `liveBoard.*`；key 尚不存在時讀到 `undefined`，屬預期紅燈的一部分。
  - 執行 `pnpm --filter ./nextjs-pickball test --run components/live-board/ app/[locale]/live/ i18n/client-namespaces-live.test.ts`。**預期**：
    - 元件兩檔與 metadata 檔的 suite 因模組解析失敗。
    - namespace 檔 1 failed（`live` 為 `undefined`）。
  - 記錄後 commit（`test:`）。tsc 預期有 TS2307、TS2339。
- [x] 7.2 GREEN：依 delta「看板頁的路由與不被索引」「看板頁的唯讀呈現」「看板頁依語系呈現」「看板頁的翻譯範圍」與 design D10、「使用者可見文案」實作。
  - `messages/zh-TW.json`、`en.json` 新增 `liveBoard` namespace，key 與值逐字照 design。
  - `i18n/client-namespaces.ts` 加 `live: ["liveBoard"]`，附一行說明註解。
  - `i18n/page-metadata.ts` 的 `PageNamespace` 加 `"liveBoard"`。
  - 新增 `components/live-board/LiveBoardView.tsx`（純呈現）與 `LiveBoardClient.tsx`（容器：讀 hash、`hashchange`、輪詢器、`visibilitychange`；不適用 TDD，E2E 驗收）。
  - 新增 `app/[locale]/live/page.tsx`（不適用 TDD）：`generateMetadata` 依 D10；`setRequestLocale`；巢狀 provider 傳 `CLIENT_NAMESPACES.live`。
  - `app/[locale]/layout.metadata.test.ts`（授權改動）：import 看板頁的 `generateMetadata`，`PAGE_GENERATORS` 加 `["live", …]`。
  - 驗收：
    - 7.1 四檔 6 passed。
    - 既有「各頁 generateMetadata 不回傳 openGraph」「全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系」「client namespace 登記表列出的 namespace 都存在於翻譯檔」不改斷言即綠（regression guard）。
    - `pnpm --filter ./nextjs-pickball test --run components/ app/ messages/ i18n/ lib/` 全綠（含 key 一致、不含 CJK、寫死漢字守門、各頁不覆蓋 Open Graph）。
    - tsc exit 0；改動檔 ESLint 0 errors；C13 為空。
  - commit（`feat:`）。
- [x] 7.3 REFACTOR：檢查以下兩點；有改動則 7.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - 場地卡與休息名單的子元件是否重複。
  - `null` 姓名的中性色是否集中定義；容器的 effect 清理（計時器、兩個事件監聽）是否完整。

## 8. QR code 相依（G 組；**僅在 design D8 核准方案 A 時執行**，否則整組註記「依 D8 裁決不執行」）

Depends on: §6

- [x] 8.1 不適用 TDD：加入相依。
  - `pnpm --filter ./nextjs-pickball add uqr@0.1.3 --save-exact`。
  - 驗收：
    - `git diff --stat` 只有 `nextjs-pickball/package.json` 與 `pnpm-lock.yaml`。
    - `pnpm-workspace.yaml` 不變。
    - `node_modules/uqr/package.json` 的 `scripts` 沒有 `install`／`postinstall`／`preinstall`。
    - 以 Read 讀 `nextjs-pickball/node_modules/uqr/dist/index.d.mts`，確認 `encode(data, { ecc, border })` 回傳 `{ size, data: boolean[][] }`，結論記入本 task。
  - commit（`build:`）。
- [x] 8.2 RED（真紅燈）：新增 `nextjs-pickball/lib/live-board/qr.test.ts`，1 個 it：「看板連結的 QR 矩陣為正方形且三個角有定位圖形」。
  - 執行 `pnpm --filter ./nextjs-pickball test --run lib/live-board/qr.test.ts`。**預期** suite 因 `./qr` 模組解析失敗。
  - 記錄後 commit（`test:`）。tsc 預期有 TS2307。
- [x] 8.3 GREEN：新增 `lib/live-board/qr.ts`：`qrMatrix(text)`，包 `uqr` 的 `encode`（`ecc: "M"`、`border: 2`），回傳 `boolean[][]`。
  - 驗收：8.2 1 passed；tsc exit 0；ESLint 0 errors。
  - commit（`feat:`）。

## 9. 主持人分享入口（H 組）

Depends on: §4、§7、§8（§8 不執行時只依賴 §4、§7）

- [x] 9.1 RED（真紅燈）：新增五個前端測試檔（it 名稱逐字）。
  - `nextjs-pickball/lib/live-board/share-api.test.ts`，1 個 it：「分享 API 以預期帳號標頭呼叫查詢、建立與撤銷」。
  - `nextjs-pickball/lib/live-board/share-cache.test.ts`，1 個 it：「分享連結暫存只在同一帳號與同一建立時間時取回，撤銷後清除」。
  - `nextjs-pickball/lib/live-board/expiry.test.ts`，1 個 it：「剩餘時間以分鐘無條件捨去，已過期時為 0」。
  - `nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，4 個 it：
    - 「訪客、auth 停用與儲存模式未定時不顯示分享即時看板入口」
    - 「建立分享前顯示公開範圍說明，確認後才建立並顯示連結、QR code 與到期時間」
    - 「重新開啟時同一帳號且同一分享才重顯連結，否則提示重新產生」
    - 「停止分享需再確認，確認後呼叫撤銷並回到未分享狀態」
  - `nextjs-pickball/components/matchmaker/LiveShareSection.en.test.tsx`，1 個 it：「英文介面的分享即時看板對話框顯示英文文案」。
  - 文案一律取自 `@/messages/*.json` 的 `matchStage.liveShare.*`。
  - 執行 `pnpm --filter ./nextjs-pickball test --run lib/live-board/share-api.test.ts lib/live-board/share-cache.test.ts lib/live-board/expiry.test.ts components/matchmaker/LiveShareSection`。**預期**五個 suite 皆因模組解析失敗。
  - 記錄後 commit（`test:`）。tsc 預期有 TS2307，以及讀取不存在 key 的型別錯誤。
- [x] 9.2 GREEN：依 delta「分享連結的前端呼叫與暫存」「對戰頁的分享即時看板入口」「分享即時看板依語系呈現」與 design D11、「使用者可見文案」實作。
  - `messages/zh-TW.json`、`en.json` 的 `matchStage` 加 `liveShare`，key 與值逐字照 design。
  - 新增 `lib/live-board/share-api.ts`、`share-cache.ts`、`expiry.ts`。
  - 新增 `components/matchmaker/LiveShareQr.tsx`（`<svg>` 加 `<rect>`、`role="img"`、`aria-label`）。
  - 新增 `components/matchmaker/LiveShareSection.tsx`（依 D11 的狀態；停止分享用 `components/ui/alert-dialog.tsx`）。
  - `app/[locale]/matchmaker/page.tsx`：在匯出區的包裝 div 之後加入 `<LiveShareSection />`（元件自帶 `data-print="hide"` 外層），附註解說明「只在雲端模式渲染、載入時不發請求」。
  - 驗收：
    - 9.1 五檔 8 passed。
    - `pnpm --filter ./nextjs-pickball test --run components/matchmaker/ app/ messages/ i18n/ lib/` 全綠（`page.test.tsx`、`page.errors.test.tsx` 不改即綠）。
    - tsc exit 0；改動檔 ESLint 0 errors；C13 為空。
  - commit（`feat:`）。
- [x] 9.3 REFACTOR：檢查以下兩點；有改動則 9.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - 對話框狀態是否以單一 reducer 或判別聯集表達。
  - 開啟期間每 60 秒更新剩餘時間的計時器是否在關閉時清除；`useId` 產生的 `aria-describedby` 是否正確。

## 10. E2E spec（I 組）

Depends on: §5、§7、§9

- [x] 10.1 E2E 驗收（合併前 gate）：新增兩個 E2E 檔，test 名稱逐字。
  - `nextjs-pickball/tests/e2e/specs/live-board.spec.ts`，2 個 test：
    - 「沒有分享碼的看板頁顯示連結無法使用且帶 noindex」
    - 「訪客的對戰頁不顯示分享即時看板入口」
  - `nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，5 個 test：
    - 「主持人建立分享後未登入的裝置看得到本輪對戰」
    - 「主持人產生新一輪後看板在一個輪詢週期內更新」
    - 「撤銷分享後看板顯示連結無法使用」
    - 「看板頁面 HTML 與公開 API 回應不含強度分數」
    - 「英文看板頁顯示英文文案且不含中日韓字元」
  - 文案一律取自 `@/messages/*.json`，不寫死中文或英文字面量；未登入 context 依 test-plan「測試替身約定」建立。
  - **不執行**。驗收：
    - `pnpm --filter ./nextjs-pickball exec playwright test --list` 為 1.1 值 **+15 tests、+2 files**（C8）。
    - C10 為 0 筆。
    - tsc exit 0；兩檔 ESLint 0 errors。
  - commit（`test:`）。

## 11. 文件（J 組）

Depends on: §5、§9

- [x] 11.1 不適用 TDD：更新 root `README.md`「正式站上線步驟」，其餘文字不動；commit（`docs:`）。
  - 第 2 步驗收「首次上線 apply 列出 `0000`～`0004`」改為列到本 change 的 migration（預期 `0005`），並補一句「看板分享需要 `matchmaker_live_shares`」。
  - 第 5 步加一段 curl：
    - 對 `https://nextjs-pickball.wedsatcoming.workers.dev/api/live-board` 以 `POST`、`Content-Type: application/json`、body `{"token":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"}`（43 個 `A`）。
    - 預期 `404`、body `{"error":"LIVE_BOARD_UNAVAILABLE"}`、標頭含 `cache-control: no-store`。
    - **回 500 代表遠端 migration 未套用**，回第 2 步。
  - 驗收：C9。
- [x] 11.2 不適用 TDD：更新 `hono-pickball/CLAUDE.md`，其餘文字不動；commit（`docs:`）。
  - 「預期帳號守衛」段的「（目前 17 條）」改為「（目前 20 條）」（若 1.2 實測基線不同，以實測加 3）。
  - 名單 API 端點清單後補一段 `GET／POST／DELETE /live-share`（建立或取代、只存雜湊、12 小時）。
  - 新增一段「唯一不需登入的資料路由 `POST /api/live-board`」：不掛 `localAuth`、統一 404、三個回應標頭、不得新增第二條公開路由而不更新守衛測試。
- [x] 11.3 不適用 TDD：更新 `packages/pickball-core/CLAUDE.md`，其餘文字不動；commit（`docs:`）。
  - 「matchmaker/* 的 N 個純邏輯模組」加 1。
  - 「`CORE_MODULES`（目前 N 項）」加 2（以 1.2 實測基線為準）。
  - `api/*` 契約清單補 `api/live-board`。
- [x] 11.4 不適用 TDD：更新 `nextjs-pickball/CLAUDE.md`，其餘文字不動；commit（`docs:`）。
  - 「`extra` 只接受 `robots`（`login`、`health` 傳 …）」補上 `live`，並註明看板頁另加 `referrer`。
  - 多語系節補一句 client 範圍 `live`。

## 12. 驗收

Depends on: §10、§11

- [x] 12.1 驗收（指令）：`pnpm -r exec tsc --noEmit`、核心與後端 `typecheck` 皆 exit 0；`pnpm lint` 的 errors／warnings 與 1.1 相同。
- [x] 12.2 驗收（指令）：`pnpm test` 三個 workspace 全綠，數量與 1.1 相比：
  - 前端檔數 **+13**、測試數 **+19**（§8 不執行時 +12／+18）。
  - 後端檔數 **+4**、測試數 **+19**。
  - 核心檔數 **+2**、測試數 **+9**。
- [x] 12.3 驗收（指令）：test-plan「指令驗收」C1～C14 逐列執行並記錄（C6 於 12.4）。
- [x] 12.4 驗收（指令）：build 驗證。
  - 確認 :3005／:8787 無本 repo 的 listener，`rm -rf nextjs-pickball/.next`。
  - `pnpm build` exit 0（三個 workspace；後端含 `wrangler deploy --dry-run`）。
  - C6：前端路由表 `/[locale]/live` 為 ●，其餘 ●／ƒ 與 1.1 前的 `main` 相同。
  - build 後再清 `.next`，porcelain 為空。
- [x] 12.5 驗收（指令）：delta 與 Review 結論。
  - `DO_NOT_TRACK=1 openspec validate live-board-share --strict` 通過，且 0 WARNING。
  - 以 `DO_NOT_TRACK=1 openspec show live-board-share --json --deltas-only` 量測 18 條 delta 本文皆 ≤ 500（propose 值見 environment.md）。
  - Stage 1（sonnet）、Stage 2（opus，含 A、C、D、F、H 組的外露審查）各組結論與 Final（opus）結論記於本 task 後方。
  - 本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）。
- [x] 12.6 E2E 驗收（合併前 gate，coordinator）：
  - 在 verify 收斂後的最新 HEAD 清 `.next`、`pnpm --filter ./hono-pickball db:migrate:local`、預熱，依序（一次一個、前景）執行全瀏覽器 gate：chromium、firefox、webkit、mobile-chrome、mobile-safari、i18n、user-data、recording。
  - 特別確認：
    - 兩個新 E2E 檔全過。
    - `tests/e2e/user-data/round-sync.spec.ts`、`tests/e2e/specs/match-stage.spec.ts`、`tests/e2e/i18n/seo.spec.ts` 全過（鄰近行為）。
  - 依 runbook「整批完成判準」比對中文頁可見文字：以 `git worktree add <repo 外暫存目錄> main` 建立對照複本，用完 `git worktree remove`。訪客頁面應**無差異**（新頁 `/live` 除外；測驗首題隨機、health 時間戳與延遲除外）。
  - 失敗時先判斷是否為產品錯誤；疑似負載造成者，對失敗段重跑，並以同負載對照 `main`。
  - 數字記入本 task 紀錄。
- [x] 12.7 preview（coordinator）：最終 HEAD 清 `.next` 後執行 `pnpm --filter ./nextjs-pickball preview`（workerd）。
  - `/live`、`/en/live`、`/matchmaker`、`/en/matchmaker` 皆 200。
  - 轉發層標頭檢查需要 service binding 的目標：先以 `pnpm dev:api` 起後端（與 preview 同時運行是 service binding 的必要條件，不算違反「重負載一次一個」），再 `curl -s -i -X POST -H 'Content-Type: application/json' -d '{"token":"x"}' <preview 網址>/api/live-board`，應回 404，標頭含 `cache-control: no-store`、`x-robots-tag: noindex`、`referrer-policy: no-referrer`（確認轉發層未改寫）。不符時停下回報。
  - 結束後清 `.next`。
- [x] 12.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（最多四輪）。各輪數字記入本 task，處置記入 design「Verify 處置紀錄」。
- [ ] 12.9 合併封存（coordinator）：
  - `--no-ff` 合併後 archive。
  - 封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 為 0 ERROR，WARNING 與封存前相同（delta 已帶 `## Purpose`，新 capability 不產生佔位 WARNING；propose 模擬 150 → 150）。
  - archive 輸出預期為 `+ 16, ~ 2, - 0, → 0`（propose 時 scratchpad 模擬）。
  - 六個主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」；`openspec/specs/live-board/spec.md` 的 Purpose 應為 delta 所帶的一句，不是佔位文字。
  - `docs/i18n-runbook-l1-l9.md`「術語表」追加 design「新增翻譯用語」七列。
  - runbook「狀態快照」與「各棒紀錄」更新後 commit。
  - **使用者手動執行（不在 apply 範圍）**：
    1. 依 README「正式站上線步驟」第 2 步執行遠端 migration 與 `list`。
    2. push。
    3. 確認先 hono-pickball 後 nextjs-pickball 的部署皆成功。
    4. 執行第 5 步新增的 `POST /api/live-board` curl 驗收。

## apply 紀錄（coordinator 回填）

**執行方式與偏離**
- A～J 組各由一個全新 sonnet Implementer 依序執行。B、C、D 組的 RED 與 GREEN 由同一個一般 Implementer 在同一次派工完成，未使用 `hono-test-writer`：RED 本身有 tsc 錯誤（Stop hook 擋 tsc 失敗），RED+GREEN 必須同一次派工。所有 RED 都是真紅燈（模組／路由／資料表不存在），沒有 mutation。
- 2.1：`4673569e` 為紅燈；`b3c35921` 另以 `test:` commit 修正測試內假分享碼長度（48→43），模組當時本來就不存在，紅燈原因不受影響。
- 6.2：`69fa619b` 內修正了自己 RED 測試的計時算術（`advanceTimersByTimeAsync(3 * 60_000)` → `4 * 60_000`，斷言未動），併入 `feat:` commit。
- 4.1／D 組：守衛樣本增為 20 條（派工單曾誤寫 18，實作依 tasks 的 20）。
- 3.3、4.3、6.3、7.3、9.3：REFACTOR 檢查後無壞味道，註記 skipped（無 commit）；2.3 為 `b521fb36`、5.3 為 `1cf8e7d1`（移除未使用的匯入）。
- 7.1：第一個 it 用 3 個場地（含一場平手），比 spec 的 GIVEN 多一場；it 名稱未動。
- 8.1：commit 類型為 `build:`（依 tasks）；`pnpm add` 順帶寫入 `glob@12.0.0`、`po-parser@2.2.0` 的 `deprecated:` 行屬 registry 中繼資料漂移，已手動移除，lockfile 只剩 uqr 條目。
- 11.1～11.4 合併為單一 `docs:` commit `a369bada`，未逐 task 拆開；`nextjs-pickball/CLAUDE.md` 的改動超出 11.4 指定字句（路由、目錄、E2E 清單），Stage 1 審查後放行。
- 12.x 的 Stage 2 與 Final 修正見下表；Stage 2 後的 12 個 commit 與 Final 後的 11 個 commit 不對應單一 task 編號。

**Stage 2／Final 追加的測試（登記為 regression guard 或後補真紅燈；it 名稱不在 delta 錨點，屬追加）**
| commit | 性質 | 內容 |
|---|---|---|
| `ddae3e42`→`dee676e0` | 真紅燈 | 看板「更新於」以瀏覽器本地時區顯示（M1） |
| `50e105d3`→`9ce2dac8` | 真紅燈 | 引用不存在序號時略過（NOTE4） |
| `82e96bc9`→`2005c466` | 真紅燈 | 休息名單與隊員依名單順序遞增（S1；原「看板以看板內序號引用參賽者…」it 由位置比對改為姓名集合比對，delta 已同步） |
| `83522f2a`→`82f251cb`、`e416224b` | 真紅燈 | 建立在途時關閉再重開仍可取回；開啟期間過期重讀（S2、S5） |
| `2a6e8c48` | regression guard | 損壞資料列回 500 且帶三標頭；bodyLimit 與 auth 停用的 404 帶三標頭（S3） |
| `cbfb64e3` | regression guard | 輪詢器在途、停止、隱藏邊界、read 拋例外（S4） |
| `66dd591d`→`213b29ed` | 真紅燈 | 分享對話框 401 呼叫 `session.refresh()` |
| `f4a1aabb`→`dfc5db41` | 真紅燈 | 不足 1 分鐘即到期時重開顯示未分享（含 hidden） |
| `f40cac1b`→`8d3b65eb` | 真紅燈 | 對話框開啟期間換帳號重設畫面 |
| `3be69f45`→`75c4187e` | 真紅燈 | 更新於以 24 小時制顯示；`LiveBoardView.timezone.test.tsx` 期望值同步（該項天生綠燈，紅燈來自新增的精確比對 it） |
| `4ad12357`→`bff2cd80` | 真紅燈 | 載入中重試時只有單一 `role="status"` |
| `957c3edf` | E2E（未實跑） | 公開 API 回應的禁用鍵名遞迴掃描，清單與核心／後端 19 鍵逐字相同 |

**剩餘時間規格修正**：delta「剩餘時間」Scenario 原寫 59 秒 `expired` 為 `false`，RED 測試（`7174492a`）斷言為 `true`；`8926f155` 將 delta 改為與實作一致（不足 1 分鐘視為過期）。這是**規格修正**，不是 TDD 紅燈；test-plan 已同步。

**驗收數字（以 HEAD 實測為準，取代各 task 內的預估值）**
- 核心 17 檔／53 個（基線 15／43，+2／+10）；後端 34 檔／271 個（基線 30／250，+4／+21）；前端 295 檔／1743 個（基線 281／1706，+14／+37，含 Final 修正後）。
- `playwright test --list`：1209 tests／64 files（基線 1194／62，+15／+2）。
- `pnpm lint`：0 errors／2 warnings（與基線相同）。
- `openspec validate live-board-share --strict`：0 ERROR／0 WARNING；全 spec 0 ERROR／150 WARNING（基線）；18 條 delta 皆 ≤ 500 字。

**已知限制／取捨**
- 場地序（第 1 場地通常為強度最高的一組）無法隱藏，列為已接受的剩餘風險。
- 公開端點一列損壞即整個看板 500。
- 到期重讀只涵蓋對話框開啟期間；`NextUpSection` 在名額為 0 時的文案略不精確（verify S1，後續候選）。
- 在途建立後再停止分享的理論競態（Final N5）、對戰頁被同步狀態擋下時對話框會卸載（Final N4）：可接受。

**12.1～12.5 實測（coordinator，HEAD `3693c5b0`）**：tsc／核心／後端 typecheck 皆 exit 0；lint 0 errors／2 warnings；`pnpm test` 核心 17 檔 53、前端 295 檔 1743、後端 34 檔 271 全綠；C5 `db:generate` 顯示 No schema changes、`drizzle/` 無新檔；C7 `db:migrate:local` 無待套用、本機 D1 查得 `matchmaker_live_shares`；C6 `rm -rf .next && pnpm build` exit 0，`/[locale]/live` 為 ●（`/zh-TW/live`、`/en/live`），其餘路由 ●／ƒ 與基線相同；建置後已清除 `.next`、`.open-next`。

**12.6 E2E gate（coordinator，HEAD `60df4542`，Linux，各 project 依序 `--workers=2`）**：chromium 全過；firefox 193 passed／13 skipped／1 failed（既有 `player-roster.spec.ts:111`「重整後名單仍在」，console warning 為 dev server 的 script chunk 載入失敗，負載造成），`--workers=1` 單檔重跑 6 passed；webkit 194、mobile-chrome 204、mobile-safari 194、user-data 60（含新增 5 個看板 E2E 首次實跑，全過）、recording、i18n、i18n-404、browsers-404 全過。firefox 該項未在相同負載下與 `main` 比對。看板兩支 E2E 的疑慮（`\brating\b` 誤報、15 秒逾時偏緊）實跑皆未出現。
**12.6 與 `main`（3be4b7dc）文字比對**：22 頁中 16 頁完全相同；差異 6 頁僅為預期的無關項（quiz 隨機首題、tour 計數、login 因 main worktree 無 `.dev.vars`）。`/matchmaker` 訪客視角相同（分享入口只對雲端登入模式渲染）。
**12.7 preview**：`/`、`/en`、`/matchmaker`、`/en/matchmaker`、`/live`、`/en/live` 皆 200 且標題正確；轉發層驗證：`POST /api/live-board`（格式正確的分享碼、超過 1 KiB 的 body）經 Next 轉發後皆回 404 `{"error":"LIVE_BOARD_UNAVAILABLE"}`，標頭含 `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`、`referrer-policy: no-referrer`、`x-robots-tag: noindex`；`/live` HTML 含 `robots: noindex, nofollow` 與 `referrer: no-referrer`。500 回應的標頭由後端單元測試釘住（`2a6e8c48`），preview 未實測。之後已清除 `.next`、`.open-next`，並停止自行啟動的 dev／preview 程序與 `/tmp/p3-main` worktree。
**12.8 verify**：第 1 輪 0 CRITICAL；Final 審查 0 MUST-FIX；處置見 design「Verify 處置紀錄」與上方 Final 修正表。
