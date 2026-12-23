# Execution Plan: guide-sign-in-from-in-app-browser

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：一個判斷函式與一段提示

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 一般瀏覽器不會看到提示
  - [ ] 提示不妨礙登入
  - [ ] 文案沒有把未查證的事寫成確定

## Escalation

- 實機確認發現連結無效 → 拿掉連結，只留手動方法
