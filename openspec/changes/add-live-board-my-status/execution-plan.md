# Execution Plan: add-live-board-my-status

## Mode

inline（coordinator 直接實作），審查由獨立 subagent 執行。

三個小檔加一個既有元件，程式碼與文案已定稿在 design，派工的交接成本高於實作本身。不使用 git worktree（environment.md）。順序為 §2 → §3 → §4。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit；與 tasks 不符時停下，先改文件。
- RED commit 有型別錯誤，主 repo 的 Stop hook 會擋，所以 RED 與其 GREEN 在同一次作業內連續完成。
- design 的程式碼與文案原樣使用；需要調整時同步改 design。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：見 Mode

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：涉及隱私、讀屏播報與同名判定，需要較強的判斷力；不使用 haiku。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 名字不會離開裝置；沒有新增公開欄位
  - [ ] 看板每 10 秒更新時不重複播報
  - [ ] 既有測試未修改
  - [ ] 沒有 `dark:`、寫死的漢字、emoji

## Escalation

- 既有測試因選單多出同名文字而失敗 → 先停下，更新 design 的授權範圍再改測試
