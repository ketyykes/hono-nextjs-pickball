# Execution Plan: fix-doubles-serve-side

## Mode

subagent-driven

兩組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案 |
|---|---|---|---|
| A | §2～§4 | 核心判定、計分板、字幕 | `packages/pickball-core/src/scoreboard/rules.ts`；`nextjs-pickball/` 下的 `components/scoreboard/{ServeIndicator,TeamPanel}.tsx`、`lib/scoreboard/recording/captions.ts`；測試 `tests/helpers/play-rallies.ts`（新）、`lib/scoreboard/rules.test.ts`、`components/scoreboard/{ServeIndicator.en,TeamPanel}.test.tsx`、`lib/scoreboard/recording/captions.test.ts` |
| B | §5 | 指南勘誤與球場圖 | `nextjs-pickball/` 下的 `messages/zh-TW.json`、`components/guide/CourtDiagram.tsx`；測試 `messages/guide-rules.test.ts`、`components/guide/CourtDiagram.test.tsx`（新）、`app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` |

§1、§6 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文（RED 與 GREEN 成對）與檔頭說明
- test-plan.md 檔頭與該組對應的列；A 組另附站位追蹤器程式碼
- delta spec 對應的 Requirement 全文（A：`scoreboard`、`scoreboard-recording`；B：`pickleball-guide-page`）
- design.md 的 Context、「授權修改的既有測試」「TDD 分層與預期紅燈」，以及該組的決策（A：D1～D3、D6；B：D4、D5）
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/fix-doubles-serve-side`
- **Not given**：另一組的 tasks、無關的 capability spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- §2、§3 的 RED commit 會有型別錯誤，主 repo 的 Stop hook 會擋，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套測試、全套 lint、build 由 coordinator 執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：函式、文案與測試名稱都已定稿；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；授權清單外的既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實，數字與 tasks 相符
  - [ ] 落地得分制與單打的結果沒有改變
  - [ ] 既有測試只有授權清單內的修改，斷言沒有放寬
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：發球輪換的邊界條件需要較強的判斷力。
- **Review checklist**:
  - [ ] 0-0-2 開局、第二發球員、換發當下、致勝分後的狀態都正確
  - [ ] 站位追蹤器與實作互相獨立，不共用計算
  - [ ] 註解說明原因，且與規則書條號相符
  - [ ] 沒有重複的左右場判斷留在呼叫端
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 計分板與字幕對同一狀態結果一致
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 快照差異恰為兩行、內容只有 `fouls.p1` 的句子
  - [ ] 全套單元測試在最終狀態為綠（依驗收紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
