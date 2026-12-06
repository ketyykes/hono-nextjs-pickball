# Proposal: ui-small-fixes

## Why

雙語系上線後留下三個使用者看得到的小問題（`followup-runbook-f1-f4.md`「F2」）：對話框右上角關閉鈕的螢幕報讀文字寫死英文 `Close`，中文介面也念 Close；`/tour` 在 320px 寬的手機上標題與圖被左右裁切、計數列與「跳過」按鈕重疊；對戰分配五頁沒有自己的頁面標題，分頁與書籤全都顯示首頁標題。三項都小、彼此獨立，在 F3、F4 之前一次處理。

## What Changes

- **對話框關閉鈕依語系**：`nextjs-pickball/components/ui/dialog.tsx` 的 `DialogContent` 右上角關閉鈕（sr-only 文字）與 `DialogFooter` 的 `showCloseButton` 按鈕改用 next-intl 取 `ui.dialog.close`（中文「關閉」、英文 `Close`）；新增 server／client 共用的 `ui` namespace，登記到用到對話框的 `CLIENT_NAMESPACES.matchmaker` 與 `CLIENT_NAMESPACES.scoreboard`。
- **`/tour` 320px 寬版面**：只在視窗寬度小於 375px 時（Tailwind `max-[375px]:`）縮小五個 stage 的圖與六個 stage 的標題字級、間距（材質 stage 為卡片、無圖），保留「跳過」按鈕的區域；375px 以上版面一律不變。
- **對戰分配五頁的頁面標題**：`/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/stats`、`/matchmaker/data` 依語系輸出 `<頁名> | 匹克球指南`／`<Page Name> | Pickleball Guide`。三個 client page（對戰頁、參賽者頁、統計頁）由既有 `matchmaker/layout.tsx` 與新增的 `players/layout.tsx`、`stats/layout.tsx` 承載 `generateMetadata`；兩語系仍為靜態產出（●）。
- **連帶的既有測試調整**：右上角關閉鈕在中文也叫「關閉」後，與比賽結束對話框頁尾的「關閉」同名——`GameOverDialog` 兩個單元測試與兩個 E2E 改以頁尾範圍定位；`metadata.spec.ts` 的頁數由 5 增為 10，test 上限由 120 秒調為 240 秒（`dev-workflow` 既有 Requirement 寫明 120 秒，以 MODIFIED 同步）。
- 中文可見文字除新增的五個頁面標題與「關閉」外逐字不變；沒有 **BREAKING** 變更。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`：ADDED「對話框關閉鈕的可及名稱依語系」「對戰分配五頁各有依語系的頁面標題」；MODIFIED「client 元件只收到所需的 namespace」（`matchmaker`、`scoreboard` 範圍加入 `ui`）。
- `tour-experience`：ADDED「互動體驗在 320px 寬不裁切、不與跳過按鈕重疊」。
- `dev-workflow`：MODIFIED「E2E 測試的等待上限須涵蓋實際負載」（`metadata.spec.ts` 各頁 metadata test 的上限 120 → 240 秒）。

## Impact

- **產品程式碼（nextjs-pickball）**：`components/ui/dialog.tsx`；`i18n/client-namespaces.ts`、`i18n/page-metadata.ts`；`messages/zh-TW.json`、`messages/en.json`（新增 `ui.dialog.close` 與五個 `metaTitle`）；`app/[locale]/matchmaker/layout.tsx`、`history/page.tsx`、`data/page.tsx`；新增 `app/[locale]/matchmaker/players/layout.tsx`、`app/[locale]/matchmaker/stats/layout.tsx`；`components/tour/TourSkipButton.tsx` 與 `components/tour/stages/` 六個 stage 檔（只加 `max-[375px]:` class）。
- **測試**：新增 `components/ui/dialog.test.tsx`、`tests/e2e/i18n/dialog-close.spec.ts`、`tests/e2e/helpers/tour-narrow-layout.ts`（兩條 320 寬 E2E 共用的版面檢查）；改動既有 `app/[locale]/metadata.test.ts`、`app/[locale]/layout.metadata.test.ts`、`i18n/client-namespaces.test.ts`、`i18n/client-namespaces-scoreboard.test.ts`、`components/scoreboard/GameOverDialog.test.tsx`、`components/scoreboard/GameOverDialog.en.test.tsx`、`tests/e2e/i18n/metadata.spec.ts`、`tests/e2e/i18n/tour.spec.ts`、`tests/e2e/specs/tour.spec.ts`、`tests/e2e/specs/scoreboard-binding.spec.ts`、`tests/e2e/user-data/round-sync.spec.ts`（逐檔理由見 design「既有測試檔變動清單」）。
- **文件**：`nextjs-pickball/CLAUDE.md` 多語系節（`ui` namespace 與 client page 的 metadata 承載方式）；合併時由 coordinator 把 design「新增翻譯用語」追加到 `docs/i18n-runbook-l1-l9.md` 術語表。
- **建置**：兩個新增 layout 不改變靜態產出；`/[locale]/matchmaker/*` 五頁兩語系維持 ●（tasks 以 build 路由表驗收）。
- 不新增或升級相依、無 migration、不動後端與核心套件、無遠端 CF 操作。
