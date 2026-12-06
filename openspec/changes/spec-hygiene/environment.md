<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: spec-hygiene

> **本專案不使用 git worktree**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/spec-hygiene`
- **Base branch**: `main`

> 分支由 coordinator 從 `main@b16f83f7`（「docs: runbook 記錄 F3 完成」）建立並切換；leader 啟動時不要重建。propose 的 artifact commit 在本分支上。
> delta 是從 `b16f83f7` 的主 spec 整段複製，design「Context」的行號皆以此為準。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）。本 change 沒有程式碼，**不需要 `pnpm install`、單元測試或 dev server**：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain    # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current  # 必須為 change/spec-hygiene
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log --oneline b16f83f7..main
cd /Users/m2_24gb/Desktop/project/nextjs-pickball && DO_NOT_TRACK=1 openspec validate --specs --strict
```

## Verification

- **Baseline**（propose 時實測，2026-12-07，HEAD `b16f83f7`）：`DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR／164 WARNING**（`site-navbar` 3、`player-roster` 7、`backend-database` 7、`i18n` 1，其中「navbar 帳號入口於各寬度可見且預留固定寬度」本文 1,525 字已計入）；python 計數法：`backend-database`、`player-roster` 各 1 組重複，`site-navbar`、`i18n` 無重複；`git diff ed24983b HEAD -- nextjs-pickball hono-pickball packages` 無輸出
- **propose 時實測**（2026-12-07，納入 `backend-database` 後重跑）：`DO_NOT_TRACK=1 openspec validate spec-hygiene --strict` 0 ERROR、1 WARNING（`backend-database` ADDED 本文 826 字 > 500，design D4 記錄在案的例外；strict 下 `has issues`、exit 1），不帶 `--strict` 為 valid（exit 0）；`/tmp` APFS 複本 `openspec archive spec-hygiene -y` 成功（Totals: + 2, ~ 2, - 2, → 2），封存後四份主 spec 皆無重複，`validate --specs --strict` 0 ERROR／164 WARNING；`backend-database` diff 只有該 Requirement 移到檔尾與一個 Scenario 標題
- **apply 對齊實測**（2026-12-07，HEAD `4fbe6ac4`，tasks 1.1）：分支 `change/spec-hygiene`、工作樹乾淨；`git log --oneline b16f83f7..main` 無輸出（main 未前進，免比對 diff）；`DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR／164 WARNING**（exit 1，Totals: 1 passed, 23 failed）；python 計數法：`backend-database`「user_id 必須參照既有使用者」×2、`player-roster`「刪除參賽者」×2，`site-navbar`、`i18n` 無重複——皆與 Baseline 相同
- **單元測試、E2E**：不執行（沒有程式碼變更；design D6、D7）
- **Initial commit hash**：`b16f83f73e1338c71879d885444eb2acd7605108`（`main` HEAD＝分支起點）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/spec-hygiene
```

## 注意事項

- **只改 `openspec/changes/spec-hygiene/`**：無程式碼、測試、翻譯檔、相依、migration 變更；禁止任何遠端 CF 操作。
- **不得在主 repo 跑 `openspec archive`**（封存屬 coordinator 的 §3.4）。預演一律：`cp -cR /Users/m2_24gb/Desktop/project/nextjs-pickball /tmp/pickball-f4-rehearsal`，刪複本內 `nextjs-pickball/.next`、`.open-next`，在複本 root 跑，跑完 `rm -rf /tmp/pickball-f4-rehearsal`。
- 稽核重複標題不要用 `sort | uniq -d`（macOS BSD `uniq` 會誤判中文），用 root `CLAUDE.md` 的 python 計數法。
- 本 change 不跑任何重負載指令，不需要雙鎖。
