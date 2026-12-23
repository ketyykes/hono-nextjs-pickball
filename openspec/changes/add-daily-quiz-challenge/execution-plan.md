# Execution Plan: add-daily-quiz-challenge

## Mode

subagent-driven

五組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2 | 洗牌函式搬移、編號與出題 | 新增 `lib/quiz/shuffle.ts`、`lib/quiz/daily/challenge.ts`、`challenge.test.ts`；修改 `hooks/useQuiz.ts` |
| B | §3 | 紀錄與儲存 | 新增 `lib/quiz/daily/record.ts`、`storage.ts` 與各自的測試 |
| C | §4、§5 | 出題函式、成績摘要、每日挑戰元件 | 新增 `hooks/useQuiz.custom-questions.test.ts`、`components/quiz/DailyResultSummary.tsx`、`DailyChallenge.tsx` 與各自的測試；修改 `hooks/useQuiz.ts`、`components/quiz/QuizShell.tsx`、`ResultScreen.tsx`、`messages/*.json` |
| D | §6 | 頁面、metadata、網站地圖、入口 | 新增 `app/[locale]/quiz/daily/` 三檔、`app/[locale]/quiz/daily-entry.test.tsx`；修改 `app/[locale]/quiz/page.tsx`、`i18n/page-metadata.ts`、`i18n/seo.ts`、`app/[locale]/canonical.test.ts`、`app/sitemap.test.ts`、`app/[locale]/layout.metadata.test.ts` |
| E | §7 | 守門範圍、E2E、文件 | 新增 `tests/e2e/specs/daily-quiz.spec.ts`、`tests/e2e/i18n/daily-quiz.spec.ts`；修改 `components/quiz/question-bank-imports.test.ts`、`tests/e2e/i18n/no-cjk.spec.ts`、`CLAUDE.md` |

§1、§8 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文與檔頭說明
- test-plan.md 檔頭與該組對應的列；A 組另附固定題庫的期望值，E 組另附「E2E 內容」
- delta spec 對應的 Requirement 全文（A：編號、題目相同；B：紀錄；C：`useQuiz`、記錄當天結果、分享；D：頁面與入口，另附主 spec `i18n` 的「公開頁宣告自己語系的主要網址」「提供網站地圖與 robots」；E：各 E2E Scenario 與 `i18n`「英文版各路由不含中日韓字元」）
- design.md 的 Context、「授權修改的既有測試」、D9，以及該組的決策（A：D1、D2；B：D5 的 `record`、`storage`；C：D3、D4、D5、D7 與文案表；D：D6 與文案表；E：D8）
- 要先讀的檔案：該組可改動的既有檔；A 另讀 `data/quiz/questions.ts` 的型別；B 另讀 `lib/live-board/share-cache.ts` 與其測試；C 另讀 `lib/share/share-text.ts`、`components/quiz/QuizShell.review.test.tsx`、`components/quiz/WrongAnswerReview.tsx`、`tests/i18n-mock.ts`；D 另讀 `app/[locale]/quiz/QuizClient.tsx`、`app/[locale]/quiz/page.test.tsx`；E 另讀 `tests/e2e/i18n/quiz.spec.ts`、`tests/e2e/helpers/browser-noise.ts`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-daily-quiz-challenge`
- **Not given**：其他組的 tasks、無關的 capability spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- RED commit 會有找不到模組或參數數量的型別錯誤，主 repo 的 Stop hook 會擋，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套單元測試、全套 lint、build 由 coordinator 依 tasks 檔頭「重負載」執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：演算法、簽章、文案與測試名稱都已定稿，照稿實作即可；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；既有測試轉紅；固定題庫的期望值對不上

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實；regression guard 照實標註
  - [ ] 固定題庫的期望值與 test-plan 相同，沒有為了轉綠而改
  - [ ] 文案與 design 表逐字相同，兩語系同 key 同參數；英文沒有全形空格
  - [ ] `/quiz` 的行為與既有測試不變；沒有規格外的改動
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：保存時機、跨日與多分頁的邊界情況需要較強的判斷力。
- **Review checklist**:
  - [ ] 出題只依賴編號與題庫；洗牌函式沒有殘留 `Math.random` 的呼叫路徑
  - [ ] 保存只發生一次，且在選完最後一題時；儲存失敗不影響畫面
  - [ ] 分享呼叫之前沒有等待；取消不顯示失敗
  - [ ] 沒有重複的狀態或計算；命名與既有風格一致
  - [ ] 測試沒有空洞斷言
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 五組的命名與寫法一致，沒有各自重複的邏輯
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 全套單元測試在最終狀態為綠（依 tasks 8.2 的紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
