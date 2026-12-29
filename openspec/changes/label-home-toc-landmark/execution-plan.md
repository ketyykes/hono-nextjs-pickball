# Execution Plan: label-home-toc-landmark

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：只有一個屬性

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 名稱與畫面文字相同
  - [ ] 沒有影響以導覽區定位的測試

## Escalation

- 既有 E2E 因名稱而找不到導覽區 → 調整定位方式，不拿掉名稱
