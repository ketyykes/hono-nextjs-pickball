# Overview: preflight-script

## Scope

新增 root 指令 `pnpm preflight`，把 README「部署前手動檢查清單」的第 1～5 步（`--full` 時第 1～7 步）照原指令依序跑完，第一個失敗即停，最後印出各步耗時與摘要。preview 那一步由腳本自動啟動、確認兩語系首頁確實屬於本專案，再只關掉自己啟動的 process tree。手動清單保留，第 8 步仍為人工；不加 CI、不加 git hook。

**Size**: medium — 只影響 `dev-workflow` 一個 capability、無新相依，但新增一組 root 工具模組（3 個 `.mjs`、3 個測試檔），tasks 約 20 項
**Frontend involved**: no — 不改任何頁面或元件；preview 步驟只讀取既有頁面
**DB schema touched**: no — 不涉及資料表或 migration
**Data migration**: no — 無資料搬移
**Cross-component flow**: yes — preview 步驟是「啟動子程序 → 等輸出就緒 → 發 HTTP 請求 → 結束 process tree → 確認已關閉」的非同步多程序流程

---

## What Changes

- root `package.json` 加 `preflight`、`test:scripts` 兩個 script
- root `scripts/`：`preflight.mjs`（進入點）、`preflight-process.mjs`（子程序與收尾）、`preflight-lib.mjs`（純邏輯）＋ 3 個 `node:test` 測試檔
- README 清單補一行對應說明；root `CLAUDE.md` 常用指令表加兩列

部署前檢查的執行方式前後對照：

```
=== Before ===
human types 7 commands one by one (README steps 1-7)
step 7: run preview, open 2nd terminal, find port, curl / and /en,
        hope the port belongs to this project, kill preview by hand
step 8: manual

=== After ===
pnpm preflight          -> steps 1-5, stop at first failure, summary
pnpm preflight --full   -> steps 1-7
                           step 7: auto start, read "Ready on <url>",
                           GET / and /en (no redirect follow):
                           200 + site.metaTitle of that locale,
                           kill own process tree by PID, confirm closed
step 8: still manual    README checklist (8 steps) kept as the gate
```

---

## Architecture

三個模組的分工與依賴方向：純邏輯不碰作業系統，副作用集中在 process 模組。

```
                 pnpm preflight [--full]
                          │
                          ▼
┌──────────────────────────────────────────────┐
│ scripts/preflight.mjs  (entry)               │
│  parse args, read messages/*.json titles,    │
│  SIGINT handler, print, set exit code        │
└───────┬───────────────────────────┬──────────┘
        │ pure calls                │ side effects
        ▼                           ▼
┌───────────────────────┐   ┌──────────────────────────────┐
│ preflight-lib.mjs     │   │ preflight-process.mjs        │
│  parsePreflightArgs   │◄──│  runCommand   (shell: true)  │
│  buildSteps           │   │  runPreviewStep              │
│  extractChecklist...  │   │  stopProcessTree (by PID)    │
│  runSteps (DI)        │   └──────────────┬───────────────┘
│  formatSummary        │                  │ spawn / fetch
│  parseReadyUrl        │                  ▼
│  checkPreviewResponse │        pnpm lint, pnpm -r exec tsc,
└───────────▲───────────┘        ... pnpm test:e2e,
            │ node:test          pnpm --filter ./nextjs-pickball preview
┌───────────┴───────────┐
│ scripts/*.test.mjs    │  <- pnpm test:scripts
│  (README.md is read   │
│   to lock commands)   │
└───────────────────────┘
```

---

## Sequence Diagram

`--full` 第 7 步的流程，從啟動 preview 到確認已關閉；失敗分支一律走到收尾。

```
preflight        preview tree        workerd :port       other service
 │ spawn (pid)      │                    │                   │
 │─────────────────►│ build ... dev      │                   │
 │ print PID        │───────────────────►│                   │
 │ stdout "Ready on http://localhost:N"  │                   │
 │◄─────────────────│                    │                   │
 │ GET / (redirect: manual)              │                   │
 │──────────────────────────────────────►│                   │
 │ 200 + zh-TW site.metaTitle            │                   │
 │◄──────────────────────────────────────│                   │
 │ GET /en                               │                   │
 │──────────────────────────────────────►│                   │
 │ 200 + en site.metaTitle               │                   │
 │◄──────────────────────────────────────│                   │
 │ taskkill /PID pid /T /F  (POSIX: kill -group)             │
 │─────────────────►│ exit ─────────────►│ exit              │
 │ poll url until connection refused (max 30s)               │
 │──────────────────────────────────────►x                   │
 │ step passed                                               │
 │                                                           │
 │ failure branches:                                         │
 │  - child exits / 15 min without "Ready on" -> failed      │
 │  - non-200 or title missing (e.g. port served by          │
 │    another project)                       -> failed       │
 │  - url still answers after kill           -> failed + PID │
 │  - Ctrl+C                                 -> interrupted  │
 │  every branch: stopProcessTree(own pid) first             │
```
