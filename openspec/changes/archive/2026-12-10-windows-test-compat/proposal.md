# Proposal: windows-test-compat

## Why

本機開發環境已從 macOS 換成 Windows（`session-ops-runbook-p1-p7.md` 裁決 D6）。量起點基線時發現，`main` 在這台機器上本來就有失敗：前端有 1 個守門測試因路徑分隔符失敗；後端每次有 3～6 個 it 超過 vitest 預設的 5 秒逾時；而且 repo 沒有 `.gitattributes`，新的 Windows clone 會以 CRLF 取出，使讀原始碼的守門測試失敗。這三項都與產品程式無關。apply 1.1 量基線時又發現第四項：外部負載 100% 時，核心套件有 1 個 it 超過 5 秒逾時，與後端同類，經 coordinator 裁定一併納入。合併前的 E2E gate（tasks 5.8）又遇到第五項：globalSetup 以 `execFileSync("pnpm")` 啟動子程序，在 Windows 上 `spawnSync pnpm ENOENT`，0 個測試執行，同樣經 coordinator 裁定納入（design D10）。不先修好，後續 P2～P7 各棒就無法判斷有沒有迴歸，所以本 change 排在 P2 之前（runbook P0）。

## What Changes

- **前端路徑正規化**：`nextjs-pickball/components/guide/client-data-imports.test.ts` 掃到的檔案路徑與換算後的匯入路徑先正規化為 `/` 再比對。這同時修掉 Windows 上「以相對路徑匯入指南資料模組」會漏判的潛在問題。
- **後端逾時上限**：`hono-pickball/vitest.config.ts` 的 `test` 加上 `testTimeout: 30_000`。`hookTimeout` 不動。
- **核心套件逾時上限**（coordinator 2026-12-10 裁定納入）：`packages/pickball-core/vitest.config.ts` 的 `test` 加上 `testTimeout: 30_000`，與後端同值。apply 1.1 在外部負載 100% 時量到 `test/module-boundary.test.ts` 的一個 it 耗時 9615 ms 而逾時（閒置時原本通過）。
- **E2E 子程序的啟動方式**（5.8 gate 後經 coordinator 裁定納入）：`hono-pickball/scripts/seed-test-account.ts` 與 `nextjs-pickball/tests/e2e/helpers/{test-account,user-data}.ts` 的 `execFileSync("pnpm", …)` 改為以 `process.execPath` 執行 wrangler 的 JS 進入點與 seed 腳本，不經 pnpm 與 shell。gate 在 Windows 上於 globalSetup 以 `spawnSync pnpm ENOENT` 失敗。
- **換行固定為 LF**：新增 root `.gitattributes`，內容為 `* text=auto eol=lf`，並把圖片與字型副檔名標為 `binary`。
- **文件**：
  - root `CLAUDE.md`「執行環境注意」新增「Windows 開發機」一條，含換行、pnpm 須在 repo 內執行、後端（與核心套件）測試較慢、路徑分隔符、後端測試偶發 `bad port`、子程序不要以 `pnpm` 為執行檔啟動六點（第五點為 apply 5.3 後、第六點為 5.8 gate 後經 coordinator 裁定追加）；5.8 gate 結果入帳時再追加第七點「E2E」：`--workers=2`、Windows 版 WebKit 的 10 個已知失敗、`next dev` 在回應不存在網址後持續吃 CPU、`PLAYWRIGHT_HTML_OPEN=never`、seed 偶發 `fetch failed`（design D11）。
  - `hono-pickball/CLAUDE.md`「測試慣例」新增逾時上限一條。
  - `packages/pickball-core/CLAUDE.md`「測試」新增逾時上限一條（verify 第 1 輪 S4 納入）。
- 不改產品程式碼，不新增、刪除測試或改測試名稱，不新增相依，不改 `playwright.config.ts` 與前端的 vitest 設定。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `dev-workflow`：ADDED 七條、MODIFIED 一條。
  - 「單元測試不依賴作業系統的路徑分隔符」
  - 「後端測試的逾時上限須涵蓋較慢的開發機」
  - 「核心套件測試的逾時上限與後端一致」
  - 「repo 內的文字檔一律以 LF 取出」
  - 「Windows 開發環境的注意事項記載於 CLAUDE.md」
  - 「測試工具啟動子程序的方式須可在 Windows 執行」（5.8 gate 後新增）
  - 「Windows 上執行 E2E 的注意事項記載於 CLAUDE.md」（5.8 gate 結果入帳時新增）
  - MODIFIED「E2E 登入夾具」：只改寫死 `pnpm --dir <hono-pickball> exec wrangler …` 的那一句（coordinator 授權）

## Impact

- **改動檔案**（逐檔理由見 design「既有測試檔變動清單」與「其他改動檔」）：
  - 修改 9 檔：`hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/test-account.ts`、`nextjs-pickball/tests/e2e/helpers/user-data.ts`（後三者為 5.8 gate 後納入）、`nextjs-pickball/components/guide/client-data-imports.test.ts`、`hono-pickball/vitest.config.ts`、`packages/pickball-core/vitest.config.ts`、`CLAUDE.md`、`hono-pickball/CLAUDE.md`、`packages/pickball-core/CLAUDE.md`
  - 新增 1 檔：`.gitattributes`
- **產品程式碼**：零變動。不動 `nextjs-pickball/{app,components,hooks,lib}` 下的非測試檔、`hono-pickball/src`、`packages/pickball-core/src`、`messages/**`、`i18n/**`、`middleware.ts`。
- **測試數不變，失敗歸零**（Windows、LF 取出）：

  | 項目 | 修改前 | 修改後 |
  |---|---|---|
  | 前端 | 259 檔／1620 測試，1 failed | 0 failed |
  | 後端 | 29／244，3～6 failed | 連跑兩次皆 0 failed（apply 實際：第一次與第三次全過；第二次為 `bad port` 環境偶發而 exit 1，經 coordinator 裁定補跑；依 verify 第 1 輪修訂後的 Scenario，第一、三次計入，見 tasks 5.3 與 design D9） |
  | 核心 | 13／36（閒置時全過；外部負載 100% 時 1 failed，逾時） | 13／36 全過 |
  | `playwright test --list` | 1144 tests in 53 files | 不變 |

- **TDD**：
  - 前端守門測試、後端與核心套件的逾時，以及 E2E 子程序的啟動方式（design D10），屬「環境性紅燈的修正（非 TDD）」：修的是既有測試、測試設定與測試工具本身，沒有產品行為可以先寫失敗測試。
  - `.gitattributes` 與文件不適用 TDD。
  - 不得包裝成 RED／GREEN，也不得用 mutation check 偽造紅燈（design D8）。
- **其他 clone**：
  - macOS／Linux clone 與 CF Workers Builds（Linux）不受影響。
  - 這台機器已設 `core.autocrlf=false`，工作樹已是 LF，不受影響。
  - 其他在本 change 之前以 CRLF 取出的 Windows clone，要在工作樹乾淨時重新取出一次（步驟寫進 root `CLAUDE.md`，design D6）。
- **preview**：不跑。產品程式與建置設定零變動，preview 驗不到測試設定的改動。
- **E2E**：不新增 E2E。合併前的全瀏覽器 gate 由 coordinator 執行，同時作為 Windows 上的 E2E 基線。實作期間只跑 coordinator 授權的兩個冒煙（tasks 4b.6）。gate 結果：除 Windows 版 WebKit 的 10 個已知失敗外全過（負載造成的逾時以 `--workers=2` 重跑後通過），不改 `playwright.config.ts`、spec 檔與產品程式（design D11、tasks 5.8）。
- **spec**：delta 一份（`dev-workflow` ADDED 七條，每條本文 ≤ 500 字；MODIFIED「E2E 登入夾具」一條，其本文原本就超過 500 字，change 層級 strict 會多一則 WARNING，coordinator 裁定接受，見 design D9）。
- **不在範圍**：
  - 其他以 `node:path` 產生路徑的測試：盤點後皆無比對風險，見 design D2。
  - 讓讀原始碼的測試各自容忍 CRLF：由 `.gitattributes` 從根源處理，見 design D5。
  - pnpm 實際跑在 Node 24（runbook 教訓 35）。
  - gate 中若出現 Windows 特有的 E2E 失敗：記錄後交 coordinator 判斷。實際：WebKit 的 10 個已知失敗不在本 change 修，是否以平台條件式 skip 處理留給使用者（design D11）。
