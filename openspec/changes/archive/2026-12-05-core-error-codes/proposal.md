# Proposal: core-error-codes

## Why

`@pickball/core` 的使用者可見錯誤目前只有寫死的中文 `message`，前後端共用同一份，英文介面（`/en`）無從翻譯；
L4～L6 翻譯計分板與對戰分配時都會遇到這些錯誤，必須先由本棒（L3）定下錯誤碼的形狀與命名，讓 API 與核心套件語言中立（runbook 決策 D5）。

## What Changes

- 核心套件新增**核心錯誤碼目錄** `CORE_ERROR_CODES`（`packages/pickball-core/src/api/errors.ts`）與型別 `CoreErrorCode`、`CoreErrorParams`；
  錯誤碼為點分隔 `<領域>.<原因>`（兩段皆 lowerCamelCase，例 `round.emptyRoster`），直接對應翻譯檔 key `errors.<領域>.<原因>`。L4～L6 照用
- `matchmaker/round.ts` 八個純函式的每一條失敗路徑，在既有的 `ok`、`code`、`message` 之外**新增** `errorCode`（必要時 `errorParams`）；
  既有 `code`（kebab-case、各函式內的判別值）與 `message` **逐字不變**
- `matchmaker/transfer-types.ts` 新增 `TRANSFER_ERROR_CODE`（`TRANSFER_MESSAGES` 每一則對應一個錯誤碼）與 `missingRosterCsvHeadersParams()`；`TRANSFER_MESSAGES` 不變
- 後端 `POST /api/matchmaker/round/matches/:matchId/score` 因核心 `submitScore` 失敗而回的 400／409，body 在既有 `error` 之外**新增** `code`（核心錯誤碼）；
  非核心造成的錯誤（版本不符、整批守衛、schema 不符）維持只有 `error`
- 前端新增翻譯 namespace `errors`（22 則回合／比分／換人錯誤＋6 則匯入匯出錯誤，`zh-TW` 以參數渲染後與核心 `message` 逐字相同）
  與單一入口 `nextjs-pickball/i18n/describe-error.ts` 的 `describeError(t, error)`：依 `errorCode` 取目前語系文案，沒有 `errorCode` 或查不到 key 時退回 `message`
- 對戰頁（`app/[locale]/matchmaker/page.tsx`）四個顯示回合錯誤的處理函式改用 `describeError`；
  `CLIENT_NAMESPACES.matchmaker` 由 L2 定義的 `["sync"]` 追加為 `["sync", "errors"]`，沿用 L2 在 `app/[locale]/matchmaker/layout.tsx` 建立的巢狀 provider（本棒不改該檔）
- `hardcodedHan` 允許清單：`removeIn: "core-error-codes"` 的兩個目錄項目（`packages/pickball-core/src/api/`、`src/matchmaker/`）
  **收窄**為 9 個逐檔永久項目（核心保留的 `message`、只給開發者看的 zod／不變式訊息、`labels.ts` 的中文參考值），理由逐檔寫在 design
- 文件：`packages/pickball-core/CLAUDE.md`、`hono-pickball/CLAUDE.md`、`nextjs-pickball/CLAUDE.md` 補錯誤碼慣例
- **不是 BREAKING**：既有 `code`、`message`、HTTP 狀態碼與 `error` 欄位全部不變；新增欄位皆為附加

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickball-core`：ADDED「核心錯誤帶穩定錯誤碼」——錯誤碼目錄、命名規則、失敗結果附帶 `errorCode`／`errorParams`、`message` 逐字保留、只給開發者看的訊息不配碼
- `user-data-sync`：ADDED「錯誤回應附帶核心錯誤碼」——`error` 仍為傳輸層類別，失敗源自核心純函式時另帶 `code`；目前只有送出比分端點
- `round-lifecycle`：ADDED「回合操作的失敗訊息依語系呈現」——對戰頁的產生、重排、送出比分、換人失敗在 `/en` 顯示英文、`/` 中文不變
- `i18n`：ADDED「錯誤訊息依錯誤碼取當前語系文案」（單一入口與退回規則）、ADDED「核心錯誤碼與 errors 翻譯一致」；
  MODIFIED「client 元件只收到所需的 namespace」——在 L2 改寫後的文字上把 `matchmaker` 範圍追加 `errors`；
  MODIFIED「寫死漢字的允許清單只減不增」——「只減不增」改以**涵蓋範圍**判定，允許把目錄項目收窄為逐檔項目

## Impact

- **執行順序**：L2（`i18n-site-shell`）先合併封存，本棒以 L2 合併後的 `main` 為底 apply（coordinator 2026-12-05 裁定）；兩條 i18n MODIFIED 於 apply §1.2 以 L2 封存後的主 spec 原文重寫
- **相依**：無新增、無升級（`pnpm-lock.yaml` 與各 `package.json` 不得變動）
- **核心套件**：修改 `packages/pickball-core/src/api/errors.ts`、`src/matchmaker/round.ts`、`src/matchmaker/transfer-types.ts`；**不新增模組**（`test/module-boundary.test.ts` 的 `CORE_MODULES` 不變）
- **後端**：修改 `hono-pickball/src/matchmaker/score-repository.ts`、`hono-pickball/src/routes/matchmaker.ts`；API 路徑與狀態碼不變
- **前端**：新增 `nextjs-pickball/i18n/describe-error.ts`；修改 `messages/{zh-TW,en}.json`、`i18n/client-namespaces.ts`（只追加 `errors`）、`i18n/hardcoded-han-allowlist.ts`、
  `app/[locale]/matchmaker/page.tsx`；`app/[locale]/matchmaker/layout.tsx` 不改（provider 由 L2 建立）
- **測試**：新增核心 3 檔、後端 1 檔、前端 5 檔單元測試與 1 個 i18n E2E spec；**既有測試檔只改 2 檔各 1 處**——`hono-pickball/test/matchmaker-score.test.ts` 對六種核心失敗回應的 `toEqual` 斷言（coordinator 2026-12-05 核可），以及 `nextjs-pickball/lib/matchmaker/round.test.ts`（coordinator 2026-12-05 核可，apply 期追加）的第 1791 行鍵集合比對期望值；理由見 design「既有測試檔變動清單」
- **不改**：`lib/matchmaker/{backup,roster-csv,transfer-storage}.ts` 與資料頁元件（匯入匯出錯誤的前端接線留給 L6，見 design）、
  `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`（hook 自訂的失敗訊息不帶 `errorCode`，退回 `message`，由 L5 翻譯）、`labels.ts` 的內容、資料格式、D1 schema；無 migration
- **使用者可見**：`/` 的畫面與文案不變；`/en/matchmaker` 上的產生、重排、送出比分、換人錯誤顯示英文（其餘介面文字仍為中文，屬 L5）
