## ADDED Requirements

### Requirement: pnpm preflight 依部署前檢查清單的順序執行檢查

root `package.json` SHALL 提供 `preflight` script，執行 root `scripts/preflight.mjs`（Node 腳本，不用 shell script，Windows 與 macOS 皆可執行）。腳本依 README「部署前手動檢查清單」的編號依序執行：預設 SHALL 只執行第 1～5 步；帶 `--full` 時 SHALL 執行第 1～7 步。每一步執行的指令 SHALL 與 README 該步的指令逐字相同。第 8 步 SHALL 維持人工，腳本不執行。

`--help`、`-h` SHALL 印出用法並以 0 結束。其他選項或任何位置參數 SHALL 印出錯誤與用法、不執行任何步驟並以 2 結束。腳本 SHALL NOT 提供跳過步驟或只跑部分步驟的選項。

#### Scenario: 預設只執行清單第 1～5 步

- **WHEN** 不帶參數執行 `pnpm preflight`
- **THEN** 步驟依序為第 1～5 步：`pnpm lint`、`pnpm -r exec tsc --noEmit`、`pnpm --filter ./nextjs-pickball test --run`、`pnpm --filter ./packages/pickball-core test --run`、`pnpm test:api --run`
- **驗收**：`scripts/preflight-steps.test.mjs`，it「未帶參數時為預設模式」「預設模式依序為清單第 1～5 步」

#### Scenario: 帶 --full 時執行清單第 1～7 步

- **WHEN** 執行 `pnpm preflight --full`
- **THEN** 步驟依序為第 1～7 步，第 6 步為 `pnpm test:e2e`，第 7 步為 `pnpm --filter ./nextjs-pickball preview` 且以 preview 步驟的方式確認
- **驗收**：`scripts/preflight-steps.test.mjs`，it「--full 開啟完整模式」「完整模式依序為清單第 1～7 步且第 7 步為 preview」

#### Scenario: 腳本的步驟與 README 清單逐字一致

- **WHEN** 取出 root `README.md`「部署前手動檢查清單」程式碼區塊中標有 `# N.` 的每一行指令
- **THEN** 其編號與指令和完整模式的步驟逐一相同，數量為 7
- **驗收**：`scripts/preflight-steps.test.mjs`，it「步驟指令與 README 部署前手動檢查清單逐字一致」

#### Scenario: --help 印出用法且不執行任何步驟

- **WHEN** 參數為 `--help` 或 `-h`
- **THEN** 解析結果為顯示用法；於 repo root 執行 `pnpm preflight --help` 只印出用法，不執行任何步驟，結束碼為 0
- **驗收**：`scripts/preflight-steps.test.mjs`，it「--help 與 -h 要求顯示用法」；tasks.md 指令驗收紀錄

#### Scenario: 未知參數不執行任何步驟

- **WHEN** 參數含 `--full`、`--help`、`-h` 以外的選項，或含任何位置參數
- **THEN** 解析結果為錯誤；於 repo root 執行 `pnpm preflight --bogus` 印出錯誤與用法，不執行任何步驟，結束碼為 2
- **驗收**：`scripts/preflight-steps.test.mjs`，it「未知選項或多餘參數回傳錯誤」；tasks.md 指令驗收紀錄

### Requirement: pnpm preflight 第一個失敗即停止並印出摘要

腳本 SHALL 一次只執行一步：開始前印出編號、名稱與指令，子程序的輸出 SHALL 直接串流到終端機，結束後印出結果與耗時。任一步結束碼非 0 或無法啟動時 SHALL 立即停止，其後步驟不執行。

結束時 SHALL 印出摘要：每一步的狀態（通過、失敗、中斷、未執行）與耗時、失敗或中斷的步驟、總耗時。結束碼：全部通過為 0，有步驟失敗為 1，以 Ctrl+C 中斷為 130；中斷時 SHALL 等目前的子程序結束後再印摘要。腳本 SHALL NOT 設定 `CI` 環境變數（它會改變 Playwright 是否重用既有 server）。

#### Scenario: 全部通過時以 0 結束

- **WHEN** 每一步的執行結果皆為成功
- **THEN** 每一步的狀態為通過且記錄耗時，結束碼為 0
- **驗收**：`scripts/preflight-run.test.mjs`，it「全部通過時每步記錄耗時且結束碼為 0」

#### Scenario: 第一個失敗即停止

- **WHEN** 第 3 步的結束碼非 0
- **THEN** 第 4、5 步不被執行、狀態為未執行，結束碼為 1
- **驗收**：`scripts/preflight-run.test.mjs`，it「第一個失敗即停止，其後步驟記為未執行」

#### Scenario: 無法啟動的步驟記為失敗

- **WHEN** 執行某一步時無法啟動子程序（執行函式拋出錯誤）
- **THEN** 該步狀態為失敗並附錯誤訊息，其後步驟不執行，結束碼為 1
- **驗收**：`scripts/preflight-run.test.mjs`，it「執行器拋錯時該步記為失敗並停止」

#### Scenario: 以 Ctrl+C 中斷時以 130 結束

- **WHEN** 某一步執行期間被使用者中斷
- **THEN** 該步狀態為中斷，其後步驟不執行，結束碼為 130
- **驗收**：`scripts/preflight-run.test.mjs`，it「中斷時停止並以 130 結束」

#### Scenario: 摘要列出各步狀態、耗時與總耗時

- **WHEN** 依執行結果產生摘要
- **THEN** 摘要逐步列出編號、名稱、狀態與耗時，標出失敗或中斷的步驟並列出總耗時；耗時未滿一分鐘以秒表示（如 `12.3s`），一分鐘以上以分與秒表示（如 `4m 05s`）
- **驗收**：`scripts/preflight-run.test.mjs`，it「摘要列出各步狀態與耗時、失敗步驟與總耗時」「耗時未滿一分鐘顯示秒數，一分鐘以上顯示分與秒」

#### Scenario: 子程序的非 0 結束碼判定為失敗

- **WHEN** 以 `scripts/preflight-process.mjs` 匯出的 `runCommand` 實際執行 `exit 3`
- **THEN** 回傳結果為失敗且結束碼為 3（Windows 與其他平台皆同）
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 預設模式在開發機上實跑通過

- **GIVEN** 沒有其他重負載指令同時執行
- **WHEN** 於 repo root 執行 `pnpm preflight`
- **THEN** 第 1～5 步依序通過，摘要列出五步的耗時與總耗時，結束碼為 0
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: pnpm preflight 的 preview 步驟確認兩語系首頁屬於本專案

第 7 步 SHALL 由腳本啟動該步指令，從其輸出取得 `Ready on <網址>` 的實際網址（不假設埠號），再以不跟隨轉址的請求取得 `/` 與 `/en`。兩者 SHALL 皆回 200，且本文 SHALL 含該語系 `nextjs-pickball/messages/<語系>.json` 的 `site.metaTitle`（HTML 跳脫後比對）；不含時視為打到別的服務，判定失敗。等待就緒逾時或子程序先結束，皆判定失敗。

不論成敗，腳本 SHALL 結束自己啟動的那個 process 及其子程序（Windows 以 `taskkill /T` 指定 PID，其他平台結束其 process group），並確認該網址不再回應。SHALL NOT 以名稱或埠號尋找並結束任何 process。

#### Scenario: 從 preview 輸出取得實際網址

- **WHEN** preview 的輸出含 `Ready on http://localhost:8788`（可能夾帶 ANSI 色碼）
- **THEN** 取得的網址為 `http://localhost:8788`；輸出不含 `Ready on` 時取得結果為無
- **驗收**：`scripts/preflight-preview.test.mjs`，it「從 preview 輸出取出 Ready on 網址並忽略色碼」「輸出沒有 Ready on 時回傳 null」

#### Scenario: 200 且含該語系網站標題時通過

- **WHEN** `/` 回 200 且本文含 `zh-TW.json` 的 `site.metaTitle`，`/en` 回 200 且本文含 `en.json` 的 `site.metaTitle`
- **THEN** 兩者皆判定通過；標題含 `&`、`<`、`>`、`"`、`'` 時以 HTML 跳脫後的字串比對
- **驗收**：`scripts/preflight-preview.test.mjs`，it「200 且含該語系網站標題時通過」「網站標題以 HTML 跳脫後比對」

#### Scenario: 本文不含本專案標題時判定失敗

- **WHEN** 回應為 200，但本文不含該語系的 `site.metaTitle`
- **THEN** 判定失敗，原因指出回應不屬於本專案
- **驗收**：`scripts/preflight-preview.test.mjs`，it「200 但不含該語系網站標題時判定不是本專案」

#### Scenario: 非 200 時判定失敗

- **WHEN** 回應狀態碼不是 200（含 3xx 轉址）
- **THEN** 判定失敗，原因含路徑與實際狀態碼
- **驗收**：`scripts/preflight-preview.test.mjs`，it「非 200 時失敗並附狀態碼」

#### Scenario: 完整模式結束後不留下 preview 程序

- **WHEN** coordinator 於合併前執行 `pnpm preflight --full` 並結束
- **THEN** 第 7 步印出的網址已不再回應，`netstat -ano` 在該埠沒有 LISTENING，腳本印出的 preview PID 已不存在
- **驗收**：tasks.md 合併前 gate 紀錄

### Requirement: root 工具腳本的純邏輯以 node:test 測試且不新增相依

`scripts/preflight-lib.mjs` SHALL 收納不碰子程序、網路、檔案與訊號的邏輯：參數解析、步驟清單、README 清單解析、執行編排、摘要與耗時格式、preview 網址與回應判定。執行編排 SHALL 以注入的執行函式與時鐘運作。實際啟動子程序、發請求、讀檔與處理訊號只放在 `scripts/preflight.mjs` 與 `scripts/preflight-process.mjs`。

純邏輯 SHALL 以 Node 內建 `node:test` 測試，測試檔為 `scripts/*.test.mjs`，由 root `test:scripts` script 執行。SHALL NOT 為此新增相依、workspace 或 tsconfig；root `test` 維持 `pnpm -r test`。

#### Scenario: pnpm test:scripts 執行全部工具腳本測試

- **WHEN** 於 repo root 執行 `pnpm test:scripts`
- **THEN** `scripts/` 下三個測試檔皆被執行，`# fail 0`，結束碼為 0
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 純邏輯模組不碰子程序、網路、檔案與訊號

- **WHEN** 執行 `git grep -n -E "node:child_process|node:fs|fetch\(|process\.(on|once|exit|kill|stdout|stderr)" -- scripts/preflight-lib.mjs`
- **THEN** 沒有任何命中
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 不新增相依

- **WHEN** 以 `git diff main -- pnpm-lock.yaml pnpm-workspace.yaml package.json '**/package.json'` 檢查本 change 的分支
- **THEN** lockfile、workspace 設定與各 workspace 的 `package.json` 沒有變動；root `package.json` 只在 `scripts` 多出 `preflight` 與 `test:scripts` 兩行
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 部署前手動檢查清單保留並記載與 pnpm preflight 的對應

README「部署前手動檢查清單」SHALL 保留八步與各步指令，另加一行說明：`pnpm preflight` 依序執行第 1～5 步、`pnpm preflight --full` 執行第 1～7 步、第 8 步仍須人工、腳本是輔助而清單仍是部署關卡。root `CLAUDE.md`「常用指令」表 SHALL 列出 `pnpm preflight`（含 `--full`）與 `pnpm test:scripts`。

本專案仍不使用 CI：SHALL NOT 為 preflight 新增 CI 設定、git hook，或任何會自動觸發它的 script（如 `prepare`、`prepush`）。

#### Scenario: README 保留八步並說明腳本對應

- **WHEN** 以 `git diff main -- README.md` 檢查本 change 的分支
- **THEN** 新增的只有「部署前手動檢查清單」內說明腳本對應的一行文字（與其後一個空行），含 `pnpm preflight` 與 `--full`；沒有刪除或修改任何既有行，程式碼區塊的七行指令與第 8 步原文不變
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: root CLAUDE.md 常用指令表列出新指令

- **WHEN** 閱讀 root `CLAUDE.md`「常用指令」表
- **THEN** 有 `pnpm preflight` 與 `pnpm test:scripts` 兩列，前者寫明預設第 1～5 步、`--full` 第 1～7 步、第一個失敗即停
- **驗收**：tasks.md 指令驗收紀錄（`git diff main -- CLAUDE.md` 只有這兩列）

#### Scenario: 沒有新增 CI 設定或自動觸發的 hook

- **WHEN** 檢查 repo root
- **THEN** `.github/` 與 `.husky/` 不存在，`git config core.hooksPath` 沒有值；root `package.json` 的 `scripts` 恰為既有 10 個加上 `preflight`、`test:scripts`，沒有 `prepare` 或其他生命週期 script
- **驗收**：tasks.md 指令驗收紀錄
