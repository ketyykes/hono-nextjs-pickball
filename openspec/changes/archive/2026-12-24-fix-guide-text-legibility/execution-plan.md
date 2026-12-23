# Execution Plan: fix-guide-text-legibility

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit；E2E 紅燈只跑 chromium。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：樣式調整

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 對比計算正確，列印沒有白底白字
  - [ ] 球場圖在各寬度沒有裁切或重疊

## Escalation

- 掃描發現其他頁有對比不足的文字 → 一併列入本 change
