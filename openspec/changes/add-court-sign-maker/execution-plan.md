# Execution Plan: add-court-sign-maker

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍集中在一個元件與一段列印樣式

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 說法與第一次去臨打頁一致
  - [ ] 列印只有告示，不影響其他頁的列印
  - [ ] 文案自然，中英意思相同

## Escalation

- 內容最多時印成兩頁 → 縮小字級或文案，不拿掉 QR code
