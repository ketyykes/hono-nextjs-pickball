# Execution Plan: fix-toc-return-to-start

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：只改一個元件

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 沒有其他地方依賴平滑捲動
  - [ ] 規格的取代關係正確

## Escalation

- 重複執行 E2E 仍有失敗 → 停下來重新找原因
