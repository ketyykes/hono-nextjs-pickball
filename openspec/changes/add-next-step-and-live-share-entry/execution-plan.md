# Execution Plan: add-next-step-and-live-share-entry

## Mode

subagent-driven

三組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2、§3 | 分享 helper 與分享鈕 | 新增 `lib/share/share-text.ts`、`lib/share/share-text.test.ts`、`components/matchmaker/LiveShareSection.share.test.tsx`；修改 `components/matchmaker/LiveShareSection.tsx`、`messages/*.json` |
| B | §4～§7 | 四個下一步入口 | 新增 `components/guide/Conclusion.next-step.test.tsx`、`components/quiz/ResultScreen.next-step.test.tsx`、`components/tour/stages/ClosingStage.test.tsx`、`components/live-board/LiveBoardView.next-step.test.tsx`；修改 `components/guide/Conclusion.tsx`、`components/quiz/ResultScreen.tsx`、`components/tour/stages/ClosingStage.tsx`、`components/live-board/LiveBoardView.tsx`、`messages/*.json`、兩份中文文字快照 |
| C | §8 | E2E 與文件 | 新增 `tests/e2e/specs/next-step.spec.ts`、`tests/e2e/i18n/next-step.spec.ts`、`tests/e2e/helpers/next-step.ts`；修改 `tests/e2e/specs/scoreboard.spec.ts`、`tests/e2e/specs/quiz.spec.ts`、`tests/e2e/user-data/live-board.spec.ts`、`CLAUDE.md` |

§1、§9 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文（RED 與 GREEN 成對）與檔頭說明
- test-plan.md 檔頭與該組對應的列；C 組另附「E2E 內容」
- 對應的 delta spec：A 為 match-stage；B 為 pickleball-guide-page、quiz、tour-experience、live-board；C 為所有標示 E2E 驗收的 Scenario
- design.md 的 Context、「授權修改的既有測試」、文案表、D6，以及該組的決策（A：D1、D2；B：D3、D4、D5）
- 要先讀的檔案：該組可改動的既有檔；A 組另讀 `LiveShareSection.test.tsx`、`lib/scoreboard/recording/save-video.ts`、`components/scoreboard/recording/RecordingPanel.tsx` 第 90～200 行；B 組另讀 `components/layout/NotFoundActions.tsx`、`tests/i18n-mock.ts`、`app/[locale]/page.en.test.tsx`；C 組另讀 `tests/e2e/specs/quiz-review.spec.ts`、`tests/e2e/helpers/browser-noise.ts`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-next-step-and-live-share-entry`
- **Not given**：其他組的 tasks、無關的 capability spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- RED commit 會有缺模組或缺翻譯 key 的型別錯誤，主 repo 的 Stop hook 會擋，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- 更新快照前先看 diff，確認符合 design 授權範圍，才以 `-u` 更新該單一檔案。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套單元測試、全套 lint、build 由 coordinator 執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：程式碼、文案與測試名稱都已定稿，照稿實作即可；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；授權範圍外的既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實；兩個 regression guard 照實標註
  - [ ] 文案與 design 表逐字相同，兩語系同 key 同位置
  - [ ] 快照差異只有授權的入口文字，`ariaLabels` 與 `emphasis` 不變
  - [ ] 沒有規格外的改動（既有按鈕、看板欄位、共用 `DialogContent`、錄影模組）
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：分享流程的使用者手勢與晚到結果需要較強的判斷力。
- **Review checklist**:
  - [ ] 點擊到 `navigator.share` 之間沒有任何 `await`，且有測試守住
  - [ ] 換畫面、關閉、重開後 `sharing` 與結果訊息都正確重設
  - [ ] `Conclusion` 仍為 server component，沒有用 `Button asChild` 包 `Link`
  - [ ] 測試沒有空洞斷言（翻譯 key 缺漏時會失敗）
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 四個入口的過場方向、測試替身與命名一致
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 全套單元測試在最終狀態為綠（依 tasks 9.2 的紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
