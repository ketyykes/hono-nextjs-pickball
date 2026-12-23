# Execution Plan: add-score-call-drill

## Mode

subagent-driven

四組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2 | 出題、進度、紀錄 | `lib/quiz/score-call/**`、`tests/helpers/seeded-random.ts` |
| B | §3 | 作答與成績元件、文案 | `components/quiz/ScoreCall{Drill,Result}.tsx` 與其測試、`messages/{zh-TW,en}.json` |
| C | §4 | 頁面、公開頁登記、兩個入口 | `app/[locale]/quiz/score-call/**`、`app/[locale]/quiz/{page.tsx,score-call-entry.test.tsx}`、`components/guide/ScoringSection.tsx` 與 `ScoringSection.drill-link.test.tsx`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/sitemap.test.ts`、首頁中文快照 |
| D | §5 | E2E 與文件 | `tests/e2e/specs/score-call.spec.ts`、`tests/e2e/i18n/{score-call,no-cjk}.spec.ts`、`tests/e2e/helpers/score-call.ts`、`CLAUDE.md` |

§1、§6～§7 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文（RED 與 GREEN 成對）與檔頭說明
- test-plan.md 檔頭的題目對照表，以及該組對應的表格與程式碼
- 該組對應的 delta spec 全文（A、B：`score-call-drill`；C：`score-call-drill` 的「報分練習頁」、`quiz`、`pickleball-guide-page`；D：三者與 `i18n`）
- design.md 的 Context、「授權修改的既有測試」「TDD 分層與預期紅燈」，以及該組的決策（A：D1～D3、D8 的 helper；B：D4、D5 與「使用者可見文案」；C：D6、D7 與「使用者可見文案」；D：D8）
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-score-call-drill`
- **Not given**：其他組的 tasks、其他 change

固定要求：
- 真紅燈先執行、記下結果與失敗原因再 commit；與 tasks 不符時停下回報。
- RED commit 有型別錯誤，主 repo 的 Stop hook 會擋，所以 RED 與其 GREEN MUST 在同一次派工內連續完成；其餘 commit 都必須 tsc exit 0。
- design 的程式碼與文案原樣使用；認為有錯時回報，不自行改寫。
- 只跑單檔與 tasks 所列目錄的測試；不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：程式、文案與測試名稱都已定稿；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數或 test-plan 的題目對照表與實際不符；授權清單外的既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實，數字與 tasks 相符
  - [ ] 正解的期望值沒有呼叫核心模組
  - [ ] 既有測試只有授權清單內的修改
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：規則、焦點與鍵盤的邊界條件需要較強的判斷力。
- **Review checklist**:
  - [ ] 沒有另寫計分或左右場規則，也沒有落地得分制
  - [ ] 任何局面都有三個互異選項，比賽不會在題目中結束
  - [ ] 連點、長按、修飾鍵、第三次答錯、儲存不可用都正確
  - [ ] 每一種結果的原因說明與規則相符
  - [ ] 沒有 `dark:` 與寫死的漢字
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 公開頁清單、主要網址、網站地圖與 metadata 一致
  - [ ] 中英文案與 design 逐字相同
  - [ ] 全套單元測試在最終狀態為綠（依驗收紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
