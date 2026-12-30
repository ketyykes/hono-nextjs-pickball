# Execution Plan: save-large-recordings

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：只改存檔的判斷、錄影狀態與一個元件，彼此相依，拆開派工反而要重複交代背景

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 每一種結果都有對應的畫面，沒有任何一條路徑是沒反應
  - [ ] 只有真的存下（或已開始下載且資料還在）才標記已存檔
  - [ ] 戰報圖片的行為不變

## Escalation

- 修正後在 WebKit 27.3 仍存不下超過 100 MiB 的影片 → 停下來重新找根因
