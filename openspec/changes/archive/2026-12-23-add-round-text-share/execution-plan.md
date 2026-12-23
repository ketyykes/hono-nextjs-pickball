# Execution Plan: add-round-text-share

## Mode

subagent-driven

兩組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2～§5 | 文字、文案、按鈕、頁面接線 | 新增 `lib/matchmaker/round-text.ts`、`components/matchmaker/round-text-labels.ts` 與 4 個測試檔；修改 `components/matchmaker/ExportActions.tsx`、`app/[locale]/matchmaker/page.tsx`、`messages/*.json` |
| B | §6 | E2E 與文件 | 修改 `tests/e2e/specs/visual-export.spec.ts`、`tests/e2e/i18n/matchmaker-data.spec.ts`、`CLAUDE.md` |

§1、§7 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文（RED 與 GREEN 成對）與檔頭說明
- test-plan.md 檔頭與該組對應的列；B 組另附「E2E 內容」
- delta spec 對應的 Requirement 全文（A：兩條 ADDED 與「對戰頁的匯出入口與可用狀態」；B：各 E2E Scenario 與三條 MODIFIED）
- design.md 的 Context、「授權修改的既有測試」、「TDD 分層與預期紅燈」，以及該組的決策（A：D1～D4 與文案表；B：文件改動）
- 要先讀的檔案：A 讀 `lib/share/share-text.ts`、`components/matchmaker/export-scene-text.ts` 與其測試、`LiveShareSection.share.test.tsx`、`ExportActions.test.tsx`、`app/[locale]/matchmaker/page.new-session.test.tsx`、`tests/i18n-mock.ts`、`tests/cjk.ts`；B 讀要修改的兩個 E2E 檔全文與 `tests/e2e/helpers/browser-noise.ts`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-round-text-share`
- **Not given**：另一組的 tasks、無關的 capability spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- RED commit 會有型別錯誤，主 repo 的 Stop hook 會擋，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套單元測試、全套 lint、build 由 coordinator 執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：程式碼、文案與測試名稱都已定稿；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實，數字與 tasks 相符
  - [ ] 9 個翻譯 key 與 design 表逐字相同，兩語系同位置，英文分隔符的空格都在
  - [ ] 沒有規格外的改動（JPG、列印、既有單元測試、分享 helper、看板分享）
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：使用者手勢與結果訊息的時序需要較強的判斷力。
- **Review checklist**:
  - [ ] 點擊到 `navigator.share` 之間沒有 `await`，且有測試守住
  - [ ] 回合內容改變、連續分享時，結果訊息都正確
  - [ ] lib 沒有匯入 next-intl 或翻譯檔，也沒有寫死介面文字
  - [ ] 測試沒有空洞斷言（翻譯 key 缺漏時會失敗）
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 畫面上的回合、JPG 與分享文字三者內容一致
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] E2E 的既有斷言沒有被放寬或移除
  - [ ] 全套單元測試在最終狀態為綠（依驗收紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
