# Execution Plan: add-player-recap-card

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：沿用既有的版面與預覽

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 今日戰報的行為沒有改變
  - [ ] 隱藏姓名後，圖片、檔名與替代文字都沒有姓名
  - [ ] 更換球員時不會分享到舊圖

## Escalation

- 抽出共用部分必須修改今日戰報的測試 → 停下來重新檢查
