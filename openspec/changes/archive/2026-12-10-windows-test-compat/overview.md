# Overview: windows-test-compat

## Scope

讓單元測試在這台 Windows 開發機上全綠，並讓新的 Windows clone 不必改 git 設定就能跑：
- 一個前端守門測試的路徑比對改成不依賴分隔符。
- 後端與核心套件 vitest 的逾時上限在設定層放寬到 30 秒（核心為 apply 1.1 後經 coordinator 裁定納入）。
- 新增 `.gitattributes`，固定以 LF 取出。
- E2E 的 seed 與清空資料 helper 改以 `process.execPath` 啟動子程序，不經 pnpm 與 shell（5.8 gate 後經 coordinator 裁定納入）。
- 把 Windows 注意事項寫進 `CLAUDE.md`（含 5.8 gate 得到的 E2E 注意事項）。

產品程式碼零變動。

**Size**: small — 只影響 1 個 capability（`dev-workflow`），實作步驟少於 8 項，沒有新依賴與架構變更。
**Frontend involved**: no — 只改一個前端測試檔，沒有使用者介面或互動變更。
**DB schema touched**: no — 不涉及資料表或 migration。
**Data migration**: no — 沒有資料搬移；`.gitattributes` 對 index 是 no-op。
**Cross-component flow**: no — 不新增或改變跨元件流程。

---

## What Changes

- `client-data-imports.test.ts`：掃描檔路徑與相對路徑換算經 `toPosixPath`（`split(sep).join("/")`）。
- `hono-pickball/vitest.config.ts`：`testTimeout: 30_000`；`hookTimeout` 不動。
- `packages/pickball-core/vitest.config.ts`：`testTimeout: 30_000`（外部負載 100% 時模組邊界測試的一個 it 為 9615 ms；閒置時原本通過）。
- `hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/{test-account,user-data}.ts`：`execFileSync(process.execPath, [<wrangler.js 或 seed 腳本>, …])`，取代 `execFileSync("pnpm", …)`。
- 新增 `.gitattributes`：`* text=auto eol=lf`，圖片與字型標 `binary`。
- root `CLAUDE.md` 新增「Windows 開發機」注意事項；`hono-pickball/CLAUDE.md` 與 `packages/pickball-core/CLAUDE.md` 新增逾時規則（後者為 verify 第 1 輪 S4 納入）；root 另加「E2E」一點（5.8 gate 結果：`--workers=2`、WebKit 已知失敗、404 測試排最後等）。

修改前後，在這台 Windows 機器（i5-8300H）上的結果對照（Before 的後端數字為閒置時取得；After 的單元測試與冒煙在外部負載 100% 下取得，e2e gate 在外部負載結束後取得）：

```
=== Before ===
frontend  259 files / 1620 tests   1 failed   path "components\guide\..."
backend    29 files /  244 tests   3-6 failed  "timed out in 5000ms"
core       13 files /   36 tests   all pass when idle;
           1 failed under 100% external CPU load (9615ms > 5000ms)
new clone  core.autocrlf=true -> 1917 files CRLF -> source-reading
           guard tests fail (e.g. TeamPanel.contract.test.ts)
e2e setup globalSetup -> spawnSync pnpm ENOENT, 0 tests run
           (5.8 gate, chromium)

=== After ===
frontend  259 files / 1620 tests   all pass
backend    29 files /  244 tests   all pass, twice in a row
           (apply: runs 1 and 3 passed; run 2 hit a "bad port"
            environment flake, re-run per coordinator, see tasks 5.3)
           (testTimeout 30s in vitest.config.ts only)
core       13 files /   36 tests   all pass
           (testTimeout 30s in vitest.config.ts only)
new clone  .gitattributes "* text=auto eol=lf" -> 0 files CRLF
e2e setup process.execPath + wrangler.js, no pnpm / shell ->
           smoke 1 (chromium api-health) 2 passed;
           smoke 2 (user-data clear helper) 1 passed
e2e gate  1144 tests: all pass except 10 known Windows WebKit
           renderer crashes (5 tests x webkit, mobile-safari);
           --workers=2, tests requesting missing URLs run last
```
