# Proposal: live-board-share

## Why

球聚現場只有主持人的手機看得到本輪對戰；球員要擠過來看螢幕，或靠主持人喊名字。主持人已登入（雲端模式）時，資料本來就在 D1，只缺一條**不需登入、只讀、會自己更新**的看板讓球員用自己的手機看。使用者已裁決範圍（runbook D2、D3）：

- 不需登入；顯示姓名、色塊、本輪各場地對戰、休息名單、下一輪預估與已完成場次的比分；**任何形式的強度分數都不顯示**。
- 連結 12 小時自動失效，主持人可隨時停止分享。
- 只支援雲端模式（登入的主持人），訪客不提供。
- 以約 10 秒的輪詢更新，頁面不可見時暫停；Durable Objects／WebSocket 列後續候選。

這是本專案第一條不需登入的資料讀取路徑，資料外露面與防濫用是本 change 的重點。

## What Changes

**核心套件（`@pickball/core`）**

- 新增 `api/live-board`：公開看板的 strict 輸出 schema（`LiveBoardResponseSchema`）、分享端點的回應 schema、分享碼格式與統一錯誤碼 `LIVE_BOARD_UNAVAILABLE`。
- 新增 `matchmaker/live-board`：純函式 `projectLiveBoard`，逐欄投影白名單欄位，參賽者改以看板內序號引用；下一輪預估依產生下一輪的實際排序分層，層內依名單順序、不透露強度排名。

**後端（`hono-pickball`）**

- 新增 D1 表 `matchmaker_live_shares`（每位使用者至多一列，只存分享碼的 SHA-256 雜湊），以 `db:generate` 產生 migration，列入 `USER_DATA_TABLES`。
- matchmaker sub-app 新增 `GET`／`POST`／`DELETE /api/matchmaker/live-share`（查詢、建立或取代、撤銷），沿用三道守衛。
- 新增不需登入的 `POST /api/live-board`：分享碼放在 body；auth 停用、格式不符、過期、撤銷、不存在一律回同一個 `404 { "error": "LIVE_BOARD_UNAVAILABLE" }`；每個回應帶 `no-store`、`noindex`、`no-referrer`。不建立 auth 實例。
- `expected-user-guard.test.ts` 補三個樣本（17 → 20 條），公開端點列為非使用者資料路徑。

**前端（`nextjs-pickball`）**

- 新增靜態產出的看板頁 `/live`、`/en/live`，分享碼放在網址 fragment（`/live#<分享碼>`）；noindex、no-referrer，不列入 navbar。
- 新增 `lib/live-board/`：fragment 解析、讀取與分類、可注入計時器的輪詢器（10 秒、隱藏暫停、失敗退避 20／40／60 秒）、分享 API 包裝、sessionStorage 暫存、剩餘時間、QR 矩陣。
- 新增唯讀元件 `components/live-board/`（不重用帶操作與強度分數的 `CourtCard`／`PlayerTile`／`RestingPanel`）。
- 對戰頁新增「分享即時看板」入口（只在雲端模式顯示）：建立前顯示公開範圍說明，之後顯示連結、複製、QR code、到期與剩餘時間、重新產生、停止分享（需再確認）。
- 新 namespace `liveBoard`（新增 client 範圍 `live`）與 `matchStage.liveShare` 文案，兩語系同 key。
- **新相依（待使用者核准，design D8）**：`uqr@0.1.3`（MIT、零相依、無 install script）產生 QR 矩陣。

**文件**

- README「正式站上線步驟」：遠端 migration 驗收更新到新 migration，並加公開端點的 curl 驗收。
- `hono-pickball/CLAUDE.md`、`packages/pickball-core/CLAUDE.md`、`nextjs-pickball/CLAUDE.md` 的數字與例外清單。

## Capabilities

### New Capabilities

- `live-board`：分享碼、主持人分享端點、公開看板端點、看板輸出白名單、下一輪預估、看板頁的讀取、輪詢與呈現、分享連結的前端呼叫與暫存。

### Modified Capabilities

- `match-stage`：對戰頁的分享即時看板入口與其語系呈現（ADDED）。
- `user-data-sync`：三個分享端點納入預期帳號守衛；公開看板端點是唯一不需登入的例外（ADDED）。
- `backend-database`：`matchmaker_live_shares` 由 migration 建立並列入 `USER_DATA_TABLES`（ADDED）。
- `i18n`：client 範圍由七個變八個（MODIFIED「client 元件只收到所需的 namespace」）；`/live` 與 `/login`、`/health` 同為 noindex（MODIFIED「兩個語系的公開頁開放搜尋索引並宣告語系對應」）；看板頁的翻譯範圍（ADDED）。
- `dev-workflow`：README 記載看板分享的遠端 migration 與公開端點驗收（ADDED）。

`auth` 不需 delta：公開端點不建立 auth 實例、不讀 session，`auth` 的既有規則不變；例外的範圍寫在 `user-data-sync` 與 `live-board`（design D4）。

## Impact

**新增檔案**

- 核心：`packages/pickball-core/src/api/live-board.ts`、`src/matchmaker/live-board.ts`、`test/api/live-board.test.ts`、`test/matchmaker/live-board.test.ts`。
- 後端：`hono-pickball/src/live-board/token.ts`、`src/live-board/share-repository.ts`、`src/live-board/board-reader.ts`、`src/routes/live-board.ts`、`drizzle/0005_matchmaker_live_shares.sql`（編號以產生結果為準）與 `drizzle/meta/*`；測試 `test/live-share-schema.test.ts`、`test/live-board-token.test.ts`、`test/matchmaker-live-share.test.ts`、`test/live-board-public.test.ts`。
- 前端：`nextjs-pickball/app/[locale]/live/page.tsx`、`app/[locale]/live/metadata.test.ts`；`components/live-board/LiveBoardView.tsx`、`LiveBoardClient.tsx` 與三個測試檔（含 Stage 2 新增的 `LiveBoardView.timezone.test.tsx`）；`components/matchmaker/LiveShareSection.tsx`、`LiveShareQr.tsx` 與兩個測試檔；`lib/live-board/{share-url,board-api,poller,share-api,share-cache,expiry,qr}.ts` 與各自的測試；`i18n/client-namespaces-live.test.ts`；E2E `tests/e2e/specs/live-board.spec.ts`、`tests/e2e/user-data/live-board.spec.ts`。

**修改的產品與設定檔**

- `packages/pickball-core/src/api/user-data-tables.ts`（加一張表）。
- `hono-pickball/src/db/schema.ts`、`src/routes/matchmaker.ts`、`src/index.ts`。
- `nextjs-pickball/app/[locale]/matchmaker/page.tsx`、`i18n/client-namespaces.ts`、`i18n/page-metadata.ts`、`messages/zh-TW.json`、`messages/en.json`。
- `nextjs-pickball/package.json`、`pnpm-lock.yaml`（僅在 D8 核准 `uqr` 時）。
- `README.md`、`hono-pickball/CLAUDE.md`、`packages/pickball-core/CLAUDE.md`、`nextjs-pickball/CLAUDE.md`。

**修改的既有測試**（理由見 design「既有測試與設定檔變動清單」）

- `packages/pickball-core/test/module-boundary.test.ts`、`hono-pickball/test/expected-user-guard.test.ts`、`nextjs-pickball/app/[locale]/layout.metadata.test.ts`。

**不修改**：`wrangler.jsonc`（兩個 workspace）、`middleware.ts`、`playwright.config.ts`、`next.config.*`、`pnpm-workspace.yaml`、`candidates.ts`、`allocation.ts`、`round.ts`、`CourtCard.tsx`、`PlayerTile.tsx`、`RestingPanel.tsx`、主 spec、`docs/**`（術語表於合併時追加）。

**部署**：需要遠端 D1 migration（使用者手動）；部署順序先 hono-pickball、後 nextjs-pickball。未套用 migration 時只有分享與看板失敗（500，可見且不影響其他功能）。

**前置條件**：P0 `windows-test-compat` 與 P5 `session-rest-baseline` 已合併並封存。
