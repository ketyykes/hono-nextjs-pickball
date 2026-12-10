# Proposal: preflight-script

## Why

本專案不使用 CI，README「部署前手動檢查清單」八步是唯一的部署關卡，但每一步都靠手打：容易漏步、打錯指令（例如 `test -- --run`），也看不出哪一步花了多少時間。第 7 步 preview 還要另開終端機、自己找網址、自己 curl，並且要確認打到的是本專案而不是別的專案佔用的埠（`docs/scoring-mode-runbook-c1-c3.md` 教訓 31）。本 change 是 `session-ops-runbook-p1-p7.md` 的 P4，依裁決 D5、D6 執行。

## What Changes

- **新增 root script `pnpm preflight`**：執行 root `scripts/preflight.mjs`（Node 腳本，不用 shell script，Windows 與 macOS 皆可跑）。
  - 依 README 清單的編號依序執行，**每一步的指令與 README 逐字相同**。
  - 預設只跑第 1～5 步（lint、tsc、前端、核心、後端單元測試）；`--full` 再加第 6 步 E2E 與第 7 步 preview（裁決 D5）。
  - 第一個失敗即停；每步印出編號、名稱、指令與耗時；最後印出摘要（各步狀態、失敗的步驟、總耗時），以結束碼表示成敗（0／1／中斷 130；參數錯誤 2）。
  - 第 7 步由腳本自動啟動 preview，從輸出取得實際網址，以不跟隨轉址的請求確認 `/`、`/en` 皆 200 **且本文含該語系的網站標題**，結束後只關掉自己啟動的 process tree（依 PID，不依名稱或埠號）。
  - 選項只有 `--full`、`--help`／`-h`；不提供跳過或只跑部分步驟的選項。
- **純邏輯抽成 `scripts/preflight-lib.mjs`**：參數解析、步驟清單、README 清單解析、執行編排（fail-fast）、摘要與耗時格式、preview 網址與回應判定。以 Node 內建 `node:test` 走真紅燈 TDD，測試檔 3 個、19 個 it。子程序、HTTP 請求與 process tree 收尾集中在 `scripts/preflight-process.mjs`，以指令驗收。
- **新增 root script `pnpm test:scripts`**：`node --test "scripts/*.test.mjs"`。root `pnpm test`（`pnpm -r test`）不變。
- **文件**：
  - README「部署前手動檢查清單」**保留八步與既有指令**，只補一行說明腳本與各步的對應；第 8 步仍為人工。
  - root `CLAUDE.md`「常用指令」表加 `pnpm preflight`、`pnpm test:scripts` 兩列。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `dev-workflow`：ADDED 五條，不改任何既有 Requirement。
  - 「pnpm preflight 依部署前檢查清單的順序執行檢查」
  - 「pnpm preflight 第一個失敗即停止並印出摘要」
  - 「pnpm preflight 的 preview 步驟確認兩語系首頁屬於本專案」
  - 「root 工具腳本的純邏輯以 node:test 測試且不新增相依」
  - 「部署前手動檢查清單保留並記載與 pnpm preflight 的對應」
  - 既有「部署前品質門檻」（手動清單是唯一門檻、不使用 CI）與「根層彙總指令必須涵蓋所有 workspace」不需修改，理由見 design D3、D12。

## Non-Goals

- **不加 CI**（GitHub Actions 等）：「不使用 CI」是既定決策（`dev-workflow`「部署前品質門檻」）。
- **不加 git hook**（pre-commit、pre-push、husky、`prepare` script 等），也不讓任何指令自動觸發 preflight。
- 不取代手動清單：README 八步原樣保留，腳本只是輔助。
- 不執行第 8 步（部署順序、push 後確認），不做任何遠端 Cloudflare 操作。
- 不改 README 既有步驟的指令（發現的不一致列入 design Open Questions）。
- 不偵測或重啟既有 dev server；README 第 6 步的警告照舊由人遵守。
- 不提供 `--from`、`--only`、`--skip` 之類的選項（design D2）。

## Impact

- **新增 6 檔**（root `scripts/`）：
  - `scripts/preflight.mjs`（進入點：讀參數與翻譯檔、訊號、印出、結束碼）
  - `scripts/preflight-process.mjs`（子程序、HTTP 請求與 process tree 收尾）
  - `scripts/preflight-lib.mjs`（純邏輯）
  - `scripts/preflight-steps.test.mjs`、`scripts/preflight-run.test.mjs`、`scripts/preflight-preview.test.mjs`
- **修改 3 檔**（逐檔理由見 design「既有檔案變動清單」）：
  - root `package.json`：`scripts` 加 `preflight`、`test:scripts` 兩行，其餘不動。
  - `README.md`：「部署前手動檢查清單」加一行。
  - `CLAUDE.md`：「常用指令」表加兩列。
- **既有測試檔**：零修改。**產品程式碼**：零變動（三個 workspace 都不動）。
- **相依**：不新增。`pnpm-lock.yaml`、`pnpm-workspace.yaml`、各 workspace 的 `package.json` 與 tsconfig 不動。
- **測試數**：前端、後端、核心的單元測試數不變；`playwright test --list` 不變。新增 root 工具腳本測試 3 檔／19 個 it（不在 `pnpm test` 內，由 `pnpm test:scripts` 執行）。
- **依賴**：本 change 假設 P0 `windows-test-compat` **已合併**。否則第 3 步（前端，路徑分隔符）與第 5 步（後端，逾時）在這台 Windows 機器上本來就紅，預設路徑的實跑驗收無法通過。檢查方式見 environment.md 與 tasks 1.1。
- **TDD**：純邏輯走真紅燈三步（3 個 RED）；進入點（spawn、fetch、訊號）與文件標「不適用 TDD」，以指令驗收。
- **實跑驗收**：
  - 預設路徑（第 1～5 步）：leader 在驗收段、機器沒有其他重負載時實跑一次。
  - `--full`（含完整 E2E 與 preview）：coordinator 於合併前執行一次，兼作本 change 的合併前 gate。實作期間任何角色都不跑 E2E 或 preview。
- **preview**：產品頁面零變動，不另跑 preview 矩陣；`--full` 的第 7 步即為本 change 的 preview 驗收。
- **spec**：delta 一份（`dev-workflow` ADDED 五條，每條本文 ≤ 500 字）。
