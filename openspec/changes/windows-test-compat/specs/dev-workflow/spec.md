## ADDED Requirements

### Requirement: 單元測試不依賴作業系統的路徑分隔符

測試以 `node:path` 組出的路徑（`join`、`relative`、`resolve` 等的回傳值），若要與字串字面量、以 `/` 分隔的前綴或 regex 比對，SHALL 先把分隔符正規化為 `/` 再比對；SHALL NOT 改把期望值寫成依平台組出的路徑。只用來讀檔、或只出現在失敗訊息中的路徑不在此限。

`nextjs-pickball/components/guide/client-data-imports.test.ts` 列出的掃描檔路徑與換算後的匯入路徑 SHALL 以 `/` 分隔，使「目錄列例外」的比對與「以相對路徑匯入指南資料模組」的判定，在 Windows 與 macOS 上結果相同。

#### Scenario: 指南資料匯入守門在 Windows 上通過

- **GIVEN** Windows 開發機，repo 以 LF 取出
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball test --run components/guide/client-data-imports.test.ts`
- **THEN** 測試通過，違規清單恰為 `components/guide/TocBar.tsx` 匯入 `@/data/guide/tocItems` 與 `@/data/guide/tocItems.en` 兩筆
- **驗收**：`nextjs-pickball/components/guide/client-data-imports.test.ts`，it 名稱「client 元件不匯入指南資料模組（目錄列除外）」

#### Scenario: 路徑換算結果以正斜線分隔

- **WHEN** 檢查 `nextjs-pickball/components/guide/client-data-imports.test.ts` 列出掃描檔與換算相對路徑匯入的兩處
- **THEN** 兩處的回傳值在 Windows 上也不含 `\`；相對路徑指向指南資料目錄時，以 `data/guide/` 前綴判定為違規
- **驗收**：程式碼審查（Stage 1、Stage 2 逐行核對）

#### Scenario: 前端單元測試在 Windows 上全數通過

- **GIVEN** Windows 開發機，repo 以 LF 取出
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball test --run`
- **THEN** 0 failed，測試檔數與測試數與修改前相同
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 後端測試的逾時上限須涵蓋較慢的開發機

`hono-pickball/vitest.config.ts` 的 `test.testTimeout` SHALL 為 30 秒（`30_000`）。理由：在 workerd 中逐路由驗證的 it，在四核筆電（i5-8300H）閒置時最慢約 5.3 秒，有其他負載時更慢；vitest 預設的 5 秒會造成與產品行為無關的逾時失敗。

逾時上限 SHALL 只在設定層設定一次：
- `hono-pickball/test/**` SHALL NOT 以 `vi.setConfig` 或 it 的逾時參數另設上限。
- SHALL NOT 為了縮短耗時而拆分或改名既有 it。

`hookTimeout` 維持 vitest 預設。後端測試沒有 `beforeAll`、`beforeEach`、`afterAll`、`afterEach`；`setupFiles` 指定的 `test/apply-migrations.ts` 是以模組匯入執行，不受 `hookTimeout` 約束。

#### Scenario: 後端單元測試在較慢的開發機上連跑兩次全數通過

- **GIVEN** Windows 開發機（i5-8300H 四核），本 repo 沒有其他重負載指令同時執行
- **WHEN** 以 `pnpm test:api --run --reporter=verbose` 前景連跑兩次；若某次因 pool 啟動失敗（如 `bad port`）使測試檔整檔未執行，該次不計入，照實記錄後補跑
- **THEN** 計入的兩次皆 29 個測試檔全數執行、0 failed，沒有任何 it 因逾時失敗，測試檔數與測試數與修改前相同
- **驗收**：tasks.md 指令驗收紀錄（記錄每一次的 Duration 與最慢 it 的耗時，含未計入的那一次）

#### Scenario: 逾時上限只在設定層設定一次

- **WHEN** 執行 `git grep -n -E "testTimeout|hookTimeout|setConfig" -- hono-pickball/vitest.config.ts hono-pickball/test`
- **THEN** 恰一筆命中，為 `hono-pickball/vitest.config.ts` 的 `testTimeout: 30_000`；`hono-pickball/test/` 沒有任何命中
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 核心套件測試的逾時上限與後端一致

`packages/pickball-core/vitest.config.ts` 的 `test.testTimeout` SHALL 為 30 秒（`30_000`），與後端相同。理由：`test/module-boundary.test.ts` 在單一 it 內逐一動態匯入全部核心模組；2026-12-10 在四核筆電（i5-8300H）外部負載 100% 時，該 it 耗時 9615 ms，超過 vitest 預設的 5 秒而逾時失敗，與產品行為無關。

逾時上限 SHALL 只在設定層設定一次：
- `packages/pickball-core/test/**` SHALL NOT 以 `vi.setConfig` 或 it 的逾時參數另設上限。
- SHALL NOT 為了縮短耗時而拆分或改名既有 it。

#### Scenario: 核心套件單元測試全數通過

- **GIVEN** Windows 開發機（i5-8300H 四核）
- **WHEN** 執行 `pnpm --filter ./packages/pickball-core test --run`
- **THEN** 13 個測試檔、36 個測試全數通過，0 failed，沒有任何 it 因逾時失敗
- **驗收**：tasks.md 指令驗收紀錄（記錄最慢 it 的耗時與當下 CPU 負載）

#### Scenario: 核心套件的逾時上限只在設定層設定一次

- **WHEN** 執行 `git grep -n -E "testTimeout|hookTimeout|setConfig" -- packages/pickball-core/vitest.config.ts packages/pickball-core/test`
- **THEN** 恰一筆命中，為 `packages/pickball-core/vitest.config.ts` 的 `testTimeout: 30_000`；`packages/pickball-core/test/` 沒有任何命中
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: repo 內的文字檔一律以 LF 取出

repo root SHALL 有 `.gitattributes`，以 `* text=auto eol=lf` 讓 git 判定為文字的檔案，不論作業系統與 `core.autocrlf` 設定，都以 LF 取出、以 LF 存入 index。圖片與字型副檔名 SHALL 標為 `binary`。

讀原始碼的守門測試（剝註解、逐行比對等）因此只需處理 LF，SHALL NOT 各自改寫成容忍 CRLF。加入 `.gitattributes` SHALL NOT 改動 index 內任何既有檔案的內容。

#### Scenario: 新的 Windows clone 以 LF 取出

- **GIVEN** clone 時 `core.autocrlf=true`（Git for Windows 系統層的安裝預設）
- **WHEN** 以 `git clone -c core.autocrlf=true` 把含 `.gitattributes` 的分支 clone 到 repo 外的暫存目錄
- **THEN** 該 clone 的 `git ls-files --eol` 沒有任何 `w/crlf`
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 既有的 CRLF 工作樹重新取出一次後改為 LF

- **GIVEN** 在加入 `.gitattributes` 之前以 `core.autocrlf=true` 取出的 clone，工作樹有 `w/crlf` 的檔案
- **WHEN** 切到含 `.gitattributes` 的 commit，在工作樹乾淨時執行 `git rm -r --cached -q .` 與 `git reset --hard`
- **THEN** 該 clone 的 `git ls-files --eol` 沒有任何 `w/crlf`
- **驗收**：tasks.md 指令驗收紀錄（只在 repo 外的暫存 clone 執行）

#### Scenario: 加入 .gitattributes 不改動既有檔案

- **WHEN** 加入 `.gitattributes` 後執行 `git add --renormalize .`
- **THEN** `git status --porcelain` 除了 `.gitattributes` 本身沒有任何變動
- **AND** `git ls-files --eol` 中不是 `i/lf w/lf` 的項目與加入前相同
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: Windows 開發環境的注意事項記載於 CLAUDE.md

root `CLAUDE.md`「執行環境注意」SHALL 記載 Windows 開發機的下列注意事項，且只寫已驗證的事實：
- 換行由 `.gitattributes` 固定為 LF，並附既有 CRLF 工作樹的一次性重新取出步驟。
- pnpm 指令須在 repo 內執行。
- 後端測試在較慢機器上的耗時，以及它與 `testTimeout` 的關係。
- 以 `node:path` 組出的路徑在比對前須正規化分隔符。
- 後端測試偶發 `bad port` 錯誤的成因、判斷方式與處置。

`hono-pickball/CLAUDE.md`「測試慣例」SHALL 記載 `testTimeout` 的取值與理由、不在個別測試檔另設逾時的規則，以及 `hookTimeout` 維持預設的理由。`packages/pickball-core/CLAUDE.md`「測試」SHALL 記載 `testTimeout` 為 30 秒，以及不在個別測試檔另設逾時的規則。

#### Scenario: CLAUDE.md 記載 Windows 注意事項與後端逾時規則

- **WHEN** 閱讀 root `CLAUDE.md`「執行環境注意」、`hono-pickball/CLAUDE.md`「測試慣例」與 `packages/pickball-core/CLAUDE.md`「測試」
- **THEN** 第一份有上述五點；第二份有 `testTimeout` 30 秒的理由、不得逐檔另設逾時的規則與 `hookTimeout` 維持預設的理由；第三份有 `testTimeout` 30 秒與不得逐檔另設逾時的規則
- **驗收**：Stage 1 Reviewer 逐點核對，並以 `git grep -n "testTimeout" -- CLAUDE.md hono-pickball/CLAUDE.md packages/pickball-core/CLAUDE.md` 確認三檔皆有命中
