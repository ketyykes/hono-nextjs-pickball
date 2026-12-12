<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: live-board-share

> **本專案不使用 git worktree 實作**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條；`session-ops-runbook-p1-p7.md` 裁決 D6 沿用）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
>
> 禁止事項：
> - SHALL NOT `git worktree add`。唯一例外：coordinator 在 12.6 為對照 `main` 建立 repo 外的暫存複本，只供對照、不在其中實作，用完即 `git worktree remove`。
> - SHALL NOT 自行切換分支、`git merge`、`git push`。合併由 coordinator 於驗收後執行。
>
> **前置條件**（任一未成立不得開始 apply）：
> 1. P0 `windows-test-compat` 與 P5 `session-rest-baseline` 皆已合併進 `main` 並封存（P7 的下一輪預估依賴 P5 的休息次數語意；守衛樣本 17 條與 `CORE_MODULES` 27 項的基線來自 P5）。
> 2. design D8（QR code 相依）已由使用者裁決，結論記入 tasks 1.1。

## Branch

- **Branch name**: `change/live-board-share`
- **Base branch**: `main`

> 依 runbook「每個 change 的流程」，本 change 的 artifact 先 commit 進 `main`，再由 coordinator 從該 commit 建立並切換分支；leader 啟動時不要重建。
>
> propose 撰寫時 `main` HEAD 為 `8b244fc95753e752a86bb7317e9a02beddf894bb`（「docs: runbook 記錄 P5 propose、模擬結果與定案規則」）。design「Context」的行號皆以此為準；apply 1.2 以分支起點重新核對。

## Setup commands

本機為 Windows（Git Bash 與 PowerShell）。以下每一行都在 repo 內執行：subagent 的 cwd 每次呼叫都會重設，所以每個呼叫都以 `cd` 開頭。

coordinator 執行第一段，其後由 leader 執行（tasks 1.1）：

```bash
# coordinator（artifact commit 進 main、P0 與 P5 已合併並封存、D8 已裁決之後執行一次）
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch -c change/live-board-share main

# leader
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && netstat -ano | findstr ":3005 :8787"   # 有 listener 時以 PowerShell Get-Process -Id <pid> 確認路徑含本 repo 才 kill
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git status --porcelain                 # 必須為空
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch --show-current              # 必須為 change/live-board-share
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git config core.autocrlf                # 必須為 false
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm install
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./hono-pickball db:migrate:local   # 只有 --local
# 以下重負載一次一個、前景執行
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm test
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./packages/pickball-core typecheck
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./hono-pickball typecheck
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm lint
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list
```

- 本 change 新增一個 D1 migration（tasks 3.2 產生）。本機以 `db:migrate:local` 套用，後端單元測試由 `@cloudflare/vitest-pool-workers` 在 miniflare 內自動套用。
- **遠端 migration 不在 apply 範圍**，由使用者在合併後依 README「正式站上線步驟」第 2 步執行。

## Verification

**Baseline tests**：propose 時未重跑全套單元測試（機器負載高，且依指示不跑重負載指令），apply 1.1 實測後回填三組檔數／測試數、tsc 與 lint。

propose 時實測（2026-12-10，HEAD `8b244fc9`）：

- `DO_NOT_TRACK=1 openspec validate live-board-share --strict`：（見下方「propose 驗證紀錄」）。
- 18 條 delta 本文長度：見下方「propose 驗證紀錄」，皆 ≤ 500。
- scratchpad 複本內 `openspec archive live-board-share -y` 的模擬結果：見下方「propose 驗證紀錄」。
- E2E `--list` 基線引用 runbook 的 `main` 值 `1144 tests in 53 files`（本次 propose 未重跑 playwright）。P0、P2～P6 等先合併的 change 可能已改變此值，**apply 1.1 必須重新實測**。

propose 驗證紀錄（2026-12-10）：

- `DO_NOT_TRACK=1 openspec validate live-board-share --strict`：`Change 'live-board-share' is valid`。
- `DO_NOT_TRACK=1 openspec status --change live-board-share`：8/8 artifacts complete。
- 18 條 delta 本文長度（live-board 10 條：443／293／290／422／454／400／338／286／192／421；match-stage 289／199；user-data-sync 358；backend-database 485；dev-workflow 404；i18n 新增 433、修改 480 與「恰有八個範圍」所在條），皆 ≤ 500。
- 實際 repo `DO_NOT_TRACK=1 openspec validate --specs --strict`：0 ERROR、150 WARNING（24 items）。
- scratchpad 複本（不含 `roster-roll-call-paste`）內 `openspec archive live-board-share -y`：`Totals: + 16, ~ 2, - 0, → 0`；之後 `validate --specs --strict` 為 0 ERROR、150 WARNING（25 items，`spec/live-board` ✓）。複本已刪除。
- 封存後六個主 spec 以 python 逐標題計數皆「無重複」：live-board 10／44、match-stage 37／135、user-data-sync 22／170、backend-database 8／29、i18n 35／107、dev-workflow 28／72（Requirement／Scenario）。

apply 1.1 實測：見本檔末「1.1／1.2 實測紀錄」

**完成後預期值**（供 §12 對照，皆相對 1.1 實測值）：

| 項目 | 檔數 | 測試數 |
|---|---|---|
| 前端單元測試 | +13（D8 選 C 時 +12） | +19（D8 選 C 時 +18） |
| 後端單元測試 | +4 | +19 |
| 核心單元測試 | +2 | +9 |
| E2E `--list` | +2 | +15 |

- lint 的 errors／warnings 與 1.1 相同。
- `validate --specs --strict` 封存後為 0 ERROR，WARNING 與封存前相同（delta 帶 `## Purpose`，propose 模擬 150 → 150）。

**Initial commit hash**：（待 coordinator 建立分支後，由 leader 於 1.1 回填完整 SHA；預期為本 change artifact commit 進 `main` 後的 HEAD）

**Worktree path** (absolute): `C:/Users/user/Desktop/project/hono-nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch main
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && rm -rf nextjs-pickball/.next
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch -d change/live-board-share
```

## 注意事項

**改動範圍**

- 改動限 proposal Impact 所列檔案。
- **不改** `wrangler.jsonc`（兩個 workspace）、`middleware.ts`、`playwright.config.ts`、`pnpm-workspace.yaml`。
- 新相依只有 `uqr@0.1.3`，且只在 D8 核准後由 G 組加入。
- 授權改動的既有測試只有 `packages/pickball-core/test/module-boundary.test.ts`、`hono-pickball/test/expected-user-guard.test.ts`、`nextjs-pickball/app/[locale]/layout.metadata.test.ts`。

**檔案格式與指令位置**

- **換行與編碼**：repo 已設定 `core.autocrlf=false`，檔案一律 LF、UTF-8，**不得改回**；以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM。drizzle 產生的 SQL 與 `meta/*.json` 也須是 LF（commit 前以 `git diff --check` 與 `file` 確認）。
- **指令位置**：所有 pnpm 指令在 repo 內執行（`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …`）。
- **單檔測試**：`pnpm --filter ./<workspace> test --run <path>`，**`--run` 前不可加 `--`**。

**型別檢查**

- `pnpm -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，要另跑兩者的 `typecheck`。以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**。本 change 在主 repo 進行，6.1、7.1、8.2、9.1 的 RED 有型別錯誤，各自 MUST 與其 GREEN 在同一次 Implementer 派工內連續完成，leader 不得在兩者之間結束回合。

**重負載與 E2E**

- **重負載**（全套單元測試、全套 lint、build、preview、E2E、dev server）一次只跑一個、前景執行，不得背景並行。12.7 的 preview 加後端是 service binding 的必要組合，屬唯一例外。
- 前端 dev server 在 **:3005**、後端在 **:8787**。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑（tasks 12.6），跑前先 `db:migrate:local`。

**process 與遠端資源**

- 清殘留 process：以 `netstat -ano | findstr ":3005 :8787"` 找 PID，以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑含 `hono-nextjs-pickball` 才 kill；禁止依名稱整批 kill。
- service binding 失敗時，先找重複的 dev server（root `CLAUDE.md`「執行環境注意」）。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put、`wrangler login`）；只允許 `--local`、`--dry-run`。**不得為了驗證看板而在遠端建立任何資源**（runbook P7 硬規則）。
- 後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。

**build 與 archive**

- build／preview 前先停 dev server，並 `rm -rf nextjs-pickball/.next`。
- dev server 若改動 `nextjs-pickball/next-env.d.ts`，結束後以 `git checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行（tasks 12.9）。

**部署（使用者手動，不在 apply 範圍）**

1. 依 README「正式站上線步驟」第 2 步執行 `wrangler d1 migrations apply DB --remote` 與 `list`。
2. push。
3. 確認**先 hono-pickball 後 nextjs-pickball** 皆部署成功（design D12）。
4. 執行第 5 步新增的 `POST /api/live-board` curl 驗收。

## 1.1／1.2 實測紀錄（apply 起點）

- 分支 `change/live-board-share`，起點為 P6 封存後的 `main@3be4b7dc`；`git status --porcelain` 為空。容器 `git config core.autocrlf` 未設定（`.gitattributes` 強制 LF，不更動設定）。
- 基線（P6 gate 與驗收的實測值，P6 之後只有 openspec／docs／runbook 變動）：核心 15 檔／43、前端 281 檔／1706、後端 30 檔／250；lint 0 errors／2 warnings；`playwright test --list` 1194 tests／62 files。
- 1.2：P0（Windows 相容）與 P5 皆已封存；守衛樣本 17 條、`CORE_MODULES` 27 項、`hono-pickball/drizzle` 最大編號 `0004` → 本 change 預期 `0005`；`messages/zh-TW.json` 無 `liveBoard`／`matchStage.liveShare`；`lib/live-board` 不存在；`validate --strict` valid。
- **與 design Context 的差異（P5 造成）**：`nextjs-pickball/app/[locale]/matchmaker/page.tsx` 在 `8b244fc9..main` 多了「開新球聚」區塊（28 行）；design Context 引用該檔的行號可能位移，apply 一律以實際檔案內容為準，不得依行號貿然修改。其餘 proposal Impact 所列檔案與主 spec 無預期外變動。
- coordinator 對 Open Questions 的裁定沿用 design 開頭所載（D8 方案 A `uqr@0.1.3`；不加 rate limit；維持 10 秒）。
