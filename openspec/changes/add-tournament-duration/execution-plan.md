# Execution Plan: add-tournament-duration

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：計算與畫面一起寫

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 算法與頁面教的打法相同
  - [ ] 與常見問題頁的時間一致
  - [ ] 沒有把整個 `tournament` 送進瀏覽器

## Escalation

- 列印頁數改變 → 檢查隱藏的範圍
