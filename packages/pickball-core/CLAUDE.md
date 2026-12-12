# CLAUDE.md

本檔描述 **packages/pickball-core workspace**（`@pickball/core`）：前後端共用的純邏輯與契約。root 層規則見 [`../../CLAUDE.md`](../../CLAUDE.md)。

## 定位

- 放「前端與後端都會用到」的純函式、型別與常數：計分機（`scoreboard/{types,rules,reducer}`）與對戰分配機（`matchmaker/*` 的 17 個純邏輯模組，含公開看板投影 `matchmaker/live-board`）。前後端共用的 API 契約（`api/*`：envelope、錯誤碼、路徑常數、header 名稱、公開看板契約 `api/live-board` 等）**一律加在這裡**，不要各自複製到前後端。
- **無建置產物**：`exports` 為 `{"./*": "./src/*.ts"}`，消費端直接吃 `.ts` 原始碼，匯入寫法為 `@pickball/core/<area>/<module>`。前端靠 `next.config.ts` 的 `transpilePackages`，後端靠 vitest-pool-workers／esbuild 本身即可解析。
- **公開看板的白名單**：`matchmaker/live-board` 的 `projectLiveBoard` 逐欄建構輸出（不展開任何內部物件），`api/live-board` 的看板 schema 全用 `z.strictObject`；內部新增欄位（如強度分數）因此不會自動外露到不需登入的公開端點，改投影時要同步改 schema 與測試。
- `dependencies` 只有 `zod`；沒有 `type` 欄位（刻意，見下方「注意事項」第 3 點）。

## 零瀏覽器 API（兩層強制）

模組 MUST NOT 碰瀏覽器全域、計時器或 I/O（`window`、`localStorage`、`document`、`setTimeout`、`fetch` 等），後端 workerd 與測試環境都不保證存在。由兩層把關：

1. `tsconfig.json` 的 `lib: ["ESNext"]`、`types: []`、`include: ["src"]`——沒有 DOM／node 型別，用到會 tsc 失敗。
2. 測試在 node 環境載入每個核心模組（`test/module-boundary.test.ts`），並斷言 `window`／`document`／`localStorage` 不存在。

兩層能力不同：執行期層只攔得到 node 環境本身不存在的瀏覽器全域；Node 本身具備的全域（`setTimeout`、`fetch`、`console`）在 node 下載入不會出錯，只能靠 tsc 那層攔截。實測在 `src/` 內引用 `setTimeout`、`fetch`、`console` 三者，tsc 皆報 `TS2304`／`TS2584` 找不到名稱。

## 新增模組

- 新增核心模組 MUST 同步更新 `test/module-boundary.test.ts` 的 `CORE_MODULES`（目前 29 項），否則邊界測試轉紅。
- 需要瀏覽器 I/O 的程式（localStorage、Blob 下載、canvas）留在前端，不進本套件。

## 測試

- 被搬移的 18 個模組，其**既有**單元測試（其中 `scoreboard/types`、`matchmaker/{allocation-types,rating-math,rating-types,labels,transfer-types}` 6 個本來就沒有同名測試檔）**刻意留在前端原位** `nextjs-pickball/lib/{scoreboard,matchmaker}/*.test.ts`（主 spec 的驗收錨點以測試檔路徑定位），由前端 vitest 執行；不是漏搬。
- 目前本套件的 `test/` 有套件層守衛（模組邊界等）與 `test/api/` 的契約測試；新增核心模組的行為測試放哪裡由該 change 決定，若放在本套件須在 `test/**/*.test.ts`（vitest `include` 僅含此範圍）。`src/**` 的行為邏輯一律照 root `CLAUDE.md` 的 TDD 三步。
- `pnpm test`＝vitest（不加 `--passWithNoTests`）；`pnpm typecheck`＝`tsc --noEmit && tsc --noEmit -p test/tsconfig.json`（兩段都要）；`pnpm build`＝`tsc --noEmit`。
- **逾時上限在設定層統一放寬**：`vitest.config.ts` 的 `testTimeout` 為 30 秒（vitest 預設 5 秒）。`test/module-boundary.test.ts` 在單一 it 內逐一動態匯入全部核心模組，外部負載下曾超過 5 秒。不要在個別測試檔以 `vi.setConfig` 或 it 的逾時參數另設，也不要為此拆 it。
- 單檔測試（在 repo root）：`pnpm --filter ./packages/pickball-core test --run test/<檔>.test.ts`（**`--run` 前不可加 `--`**）。

## 錯誤碼

使用者可見的核心失敗訊息配有錯誤碼，前端以錯誤碼取當前語系文案；核心本身**保留中文訊息**（`message` 欄位不動），不依語系輸出。

- **格式**：`<領域>.<原因>`，兩段皆 lowerCamelCase（如 `round.emptyRoster`、`score.emptyField`、`transfer.missingRosterCsvHeaders`）。錯誤碼**即**前端翻譯檔 `errors` namespace 底下的 key，兩者之間沒有對照表。
- **目錄**：全部錯誤碼列在 `api/errors.ts` 的 `CORE_ERROR_CODES`（型別 `CoreErrorCode`、參數型別 `CoreErrorParams`）。`round.ts` 的失敗結果在既有 kebab-case `code` 與 `message` 之外另帶可選的 `errorCode`／`errorParams`；轉移（匯入匯出）錯誤以 `transfer-types.ts` 的 `TRANSFER_ERROR_CODE`（與 `TRANSFER_MESSAGES` 同鍵）與 `missingRosterCsvHeadersParams` 提供。
- **新增使用者可見的失敗 MUST 同步以下各處**（這些測試檔對新增錯誤碼的 change 而言都是「既有測試檔」，propose 時就要列進 design 的既有測試檔變動清單，否則 apply 會因既有測試轉紅而停下）：
  1. `api/errors.ts` 的 `CORE_ERROR_CODES`，以及 `test/api/core-error-codes.test.ts` 的 `EXPECTED_CODES`、總數（`toHaveLength`）與領域清單（新增領域時）；
  2. `nextjs-pickball/messages/zh-TW.json` 與 `en.json` 的 `errors`（中文值與核心訊息逐字相同）；
  3. `test/matchmaker/round-error-codes.test.ts` 的表格（轉移錯誤則為 `transfer-error-codes.test.ts`）；
  4. 前端 `i18n/core-error-messages.test.ts` 的樣本（樣本的錯誤碼集合必須等於 `CORE_ERROR_CODES`）。
  
  守門範圍：漏 1、2、4 會被 `core-error-codes.test.ts`、`messages.test.ts` 或 `core-error-messages.test.ts` 擋下；**只漏 3 不會轉紅**（核心表格是逐路徑的對照，沒有反向的涵蓋檢查），需靠審查。若核心 delta 的 Scenario 寫死了錯誤碼總數或領域，新增錯誤碼的 change 要以 delta MODIFIED 一併更新。
- **參數只放語言中立的值**：列舉值、數字或使用者資料（如 `{ format: "singles", required: 2 }`；`transfer.missingRosterCsvHeaders` 的 `headers`：核心 `message` 以中文欄名與「、」組成；前端以目前語系的欄名自行組 `headers`，不使用核心參數函式的回傳值），SHALL NOT 放已翻譯的字詞（例如 `FORMAT_LABEL` 的「單打」）；句子與單複數由翻譯檔的 ICU `select`／`plural` 處理。
- **只給開發者看的訊息不配碼**：zod refine 訊息（`api/{import,history,players}.ts`、`matchmaker/round-types.ts`）、被呼叫端捕捉後改報其他錯誤碼的不變式錯誤（`allocation.ts`、`rating.ts`），以及畫面以停用控制項與翻譯檔文案表達、不顯示其 `message` 的設定類失敗（`matchmaker/round.ts` 的 `setScoringMode`）維持中文、不配碼；若日後要顯示給使用者，再於該 change 配碼。
- **`matchmaker/labels.ts` 是 zh-TW 參考值**：既有測試以它為中文錨點、核心訊息內嵌 `FORMAT_LABEL`，因此保留；**不再新增標籤**。顯示標籤一律由前端以列舉值向翻譯檔取，核心不回傳翻譯 key。
- 以上 9 個含中文的檔案在前端 `i18n/hardcoded-han-allowlist.ts` 是逐檔永久項目（由 `i18n/hardcoded-han-core.test.ts` 固定）；在其他核心檔寫入中文會被寫死漢字守門擋下。

## 注意事項

1. **ESLint**：root 的逐檔 ESLint hook 只針對前端；編輯本套件檔案會空跑並輸出 "File ignored"，無害。本套件不在任何 ESLint 範圍，以 strict tsc 彌補。
2. **Playwright 與 symlink**：Playwright 只轉譯絕對路徑不含 `/node_modules/` 的檔案；pnpm workspace symlink 經 Node 解析取 realpath（`packages/pickball-core/src/...`）才會被轉譯。任何工具加 `--preserve-symlinks` 或 `NODE_PRESERVE_SYMLINKS=1` 會使 E2E 載入核心套件失敗。
3. **不設 `"type": "module"` 是刻意的**：Playwright 以 CJS 載入 E2E spec 鏈（`matchmaker-data-transfer.spec.ts` → `roster-csv.ts` → `@pickball/core/matchmaker/transfer-types`）。代價是直接用 node 執行核心 `.ts` 會出現 `MODULE_TYPELESS_PACKAGE_JSON` 警告；Vite／esbuild／Next 消費端不受影響。
4. **舊路徑對照**：既有主 spec 中的 `nextjs-pickball/lib/...` 舊路徑，依 `pickball-core` capability 的路徑對照表解讀為 `packages/pickball-core/src/...`。
5. **已知缺口**：emoji 守門測試 `nextjs-pickball/app/emojiFree.test.ts` 的掃描範圍不含本套件（`matchmaker/labels.ts` 有介面文字）。
6. **部署待驗**：Workers Builds 在 root directory `nextjs-pickball`／`hono-pickball` 下能否解析 workspace 相依，屬遠端驗證，尚未驗證。
