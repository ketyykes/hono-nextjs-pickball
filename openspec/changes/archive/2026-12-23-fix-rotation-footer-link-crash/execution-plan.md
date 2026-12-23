# Execution Plan: fix-rotation-footer-link-crash

## Mode

inline（coordinator 直接實作）；審查與 `add-tournament-schedules` 一起由獨立 subagent 執行（該 change 使用同一個元件）。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：改動小於 40 行

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 按鈕的外觀、文字與連結不變
  - [ ] 守門測試抓得到違規、不誤報

## Escalation

- 修正後仍出現 Slot 錯誤 → 停下重新查原因
