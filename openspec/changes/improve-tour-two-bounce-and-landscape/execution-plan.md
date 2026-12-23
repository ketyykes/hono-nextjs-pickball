# Execution Plan: improve-tour-two-bounce-and-landscape

## Mode

subagent-driven

兩組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2～§4 | 矮視窗變體、場景函式、兩跳規則 stage | `app/globals.css`、`hooks/useEnterAnimationProgress.ts`、`components/tour/shared/ScrollTimelineProvider.tsx`、`components/tour/stages/twoBounceScene.ts`（新）、`components/tour/stages/TwoBounceStage.tsx`、`messages/{zh-TW,en}.json`；測試 `app/globals.short-viewport.test.ts`（新）、`hooks/useEnterAnimationProgress.test.ts`、`components/tour/shared/ScrollTimelineProvider.test.tsx`、`components/tour/stages/twoBounceScene.test.ts`（新）、`components/tour/stages/TwoBounceStage.test.tsx`（新）、`app/[locale]/tour/__snapshots__/page.zh-text.test.tsx.snap` |
| B | §5 | 其他五個 stage 的橫放版面、標題內距、E2E、文件 | `components/tour/stages/{CourtSizeStage,PlayerGrowthStage,KitchenViolationStage,MaterialsSpectrumStage,ClosingStage}.tsx`、`components/tour/TourSkipButton.tsx`、`CLAUDE.md`；測試 `tests/e2e/helpers/tour-narrow-layout.ts`、`tests/e2e/specs/tour.spec.ts`、`tests/e2e/i18n/tour.spec.ts` |

§1、§6 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文（RED 與 GREEN 成對）與檔頭說明
- test-plan.md 檔頭與該組對應的列
- delta spec 對應的 Requirement 全文（A：「兩跳規則 stage 的內容」「直接截擊回發球的犯規對照」「互動體驗的英文語系呈現」；B：「互動體驗在手機橫放時不裁切」「標題不與左側進度條重疊」「互動體驗在 320px 寬不裁切、不與跳過按鈕重疊」）
- design.md 的 Context、「授權修改的既有測試」「TDD 分層與預期紅燈」，以及該組的決策（A：D1～D3、D4 的 CSS、D5；B：D4、D6、D7）
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/improve-tour-two-bounce-and-landscape`
- **Not given**：另一組的 tasks、無關的 capability spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- §3、§4 的 RED commit 會有型別錯誤，主 repo 的 Stop hook 會擋，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套測試、全套 lint、build 由 coordinator 執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：場景函式、元件、class 與文案都已定稿；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；gate 量到裁切而需要調整版面

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實，數字與 tasks 相符
  - [ ] 快照差異只在兩跳規則段落，強調片段與無障礙名稱不變
  - [ ] 五個 stage 只有新增 design D4 表列的 token
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：動畫來源切換與規則正確性需要較強的判斷力。
- **Review checklist**:
  - [ ] 示範的打法符合規則書 10.A，沒有示範出廚房犯規
  - [ ] 切換犯規對照時動畫來源正確更新，恢復後不殘留
  - [ ] 場景測試驗的是行為，沒有把座標常數抄進斷言
  - [ ] 註解說明原因，沒有多餘的抽象
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 其他五個 stage 的動畫秒數與速度不變
  - [ ] 中英文 key 相同，文案與指南的說法一致
  - [ ] 全套單元測試在最終狀態為綠（依驗收紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
- gate 量到橫放或 320 寬裁切 → 依 design D4 的順序調整尺寸並更新該表；調完仍超出就回報，不放寬斷言
