# Execution Plan: add-page-share-images

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍集中在 metadata 與一支腳本

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 除預覽圖外，各頁的 openGraph 與 layout 相同
  - [ ] 清單、檔案與文案不會不同步
  - [ ] 圖上的文字完整、看得清楚

## Escalation

- 任何頁面少了 og:locale 或網站名稱 → 停下來修正
