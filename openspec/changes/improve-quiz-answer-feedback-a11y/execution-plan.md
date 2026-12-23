# Execution Plan: improve-quiz-answer-feedback-a11y

## Mode

subagent-driven

三組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2 | 題目卡的標示、狀態區與停用方式 | 新增 `components/quiz/QuestionCard.feedback.test.tsx`；修改 `components/quiz/QuestionCard.tsx`、`messages/zh-TW.json`、`messages/en.json` |
| B | §3、§4 | 進度條語意、焦點移動 | 新增 `components/quiz/QuizShell.progress.test.tsx`、`components/quiz/QuizShell.focus.test.tsx`；修改 `components/quiz/QuizShell.tsx`、`QuestionCard.tsx`（只加 `headingRef` 與標題屬性）、`ResultScreen.tsx`、`messages/*.json` |
| C | §5、§6 | `main`、E2E spec | 新增 `app/[locale]/quiz/page.test.tsx`、`tests/e2e/specs/quiz-feedback.spec.ts`；修改 `app/[locale]/quiz/page.tsx`、`tests/e2e/i18n/quiz.spec.ts`（只改一行註解） |

§1、§7 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文與檔頭說明
- test-plan.md 檔頭與該組對應的列；C 組另附「E2E 內容」
- `specs/quiz/spec.md` 對應的 Requirement 全文（A：作答回饋、`aria-disabled` Scenario 與兩條 MODIFIED；B：保住鍵盤焦點、進度條與「顯示進度」Scenario；C：`main`、E2E Scenario 與「結果頁按鈕」Scenario）
- design.md 的 Context、「既有測試盤點」、「授權修改的既有測試」、D6，以及該組的決策（A：D1、D2 與文案表；B：D3、D4 與文案表；C：D5）
- 要先讀的檔案：該組可改動的既有檔，以及 `components/quiz/QuizShell.review.test.tsx`（題庫與作答輔助函式）、`components/quiz/QuestionCard.locale.test.tsx`、`tests/i18n-mock.ts`；C 組另讀 `tests/e2e/specs/quiz-review.spec.ts`、`app/[locale]/tour/page.en.test.tsx`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/improve-quiz-answer-feedback-a11y`
- **Not given**：其他組的 tasks、無關的 capability spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- RED commit 會有缺翻譯 key 的 TS2339，主 repo 的 Stop hook 會擋下型別錯誤，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套單元測試、全套 lint、build 由 coordinator 依 tasks 檔頭「重負載」執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：程式碼、文案與測試名稱都已定稿，照稿實作即可；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實；兩個 regression guard 照實標註
  - [ ] 文案與 design 表逐字相同，兩語系同 key 同參數
  - [ ] 標題與選項容器仍相鄰；狀態容器在揭曉前就存在
  - [ ] 沒有規格外的改動（hook、配色、題庫、其他頁面、未授權的既有測試）
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：焦點與 effect 的邊界情況需要較強的判斷力。
- **Review checklist**:
  - [ ] effect 在 Strict Mode 重跑時不搶焦點，且對應的測試確實包了 `StrictMode`；目標不存在時安全略過
  - [ ] 沒有重複的狀態判斷；命名與既有風格一致
  - [ ] class 沒有互相衝突，作答前的畫面不變
  - [ ] 測試沒有空洞斷言（翻譯值缺漏時會失敗）
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 三組的命名與寫法一致，沒有各自重複的邏輯
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 全套單元測試在最終狀態為綠（依 tasks 7.2 的紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
