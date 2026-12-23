# Execution Plan: add-session-recap-image

## Mode

subagent-driven

四組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2 | 統計與版面 | 新增 `lib/matchmaker/session-recap.ts`、`recap-scene.ts` 與各自的測試 |
| B | §3 | 文案與文字物件、繪製 | 新增 `components/matchmaker/recap-text.ts`、`recap-text.test.ts`、`lib/matchmaker/recap-canvas.ts`；修改 `messages/*.json` |
| C | §4、§5 | 分享相依搬移、視窗、歷史頁入口 | 新增 `components/scoreboard/recording/build-save-video-deps.ts`、`components/matchmaker/SessionRecapDialog.tsx` 與 4 個元件測試檔；修改 `RecordingPanel.tsx`、`HistoryView.tsx`、`RemoteHistoryView.tsx` |
| D | §6 | E2E 與文件 | 新增 `tests/e2e/specs/session-recap.spec.ts`、`tests/e2e/i18n/session-recap.spec.ts`；修改 `CLAUDE.md` |

§1、§7 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文與檔頭說明
- test-plan.md 檔頭與該組對應的列；D 組另附「E2E 內容」
- delta spec 對應的 Requirement 全文（A：統計、最接近的一場、連勝與並列、圖片內容、隱藏姓名、檔名；B：依語系呈現；C：預覽、分享或下載、依語系呈現，以及 `match-history`；D：各 E2E Scenario）
- design.md 的 Context、「授權修改的既有測試」、D9，以及該組的決策（A：D1、D2；B：D3、D4 與文案表；C：D5、D6、D7 與文案表；D：D8）
- 要先讀的檔案：A 讀 `packages/pickball-core/src/matchmaker/history.ts`、`lib/matchmaker/export-scene.ts`；B 讀 `lib/matchmaker/scene-canvas.ts`、`components/matchmaker/export-scene-text.ts` 與其測試、`tests/cjk.ts`；C 讀 `lib/scoreboard/recording/save-video.ts`、`HistoryView.test.tsx`、`HistoryView.en.test.tsx`、`RemoteHistoryView.test.tsx`、`components/scoreboard/recording/RecordingPanel.test.tsx`、`tests/i18n-mock.ts`；D 讀 `tests/e2e/specs/visual-export.spec.ts`、`tests/e2e/i18n/matchmaker-data.spec.ts`、`tests/e2e/helpers/browser-noise.ts`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-session-recap-image`
- **Not given**：其他組的 tasks、無關的 capability spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- RED commit 會有找不到模組的型別錯誤，主 repo 的 Stop hook 會擋，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套單元測試、全套 lint、build 由 coordinator 依 tasks 檔頭「重負載」執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：程式碼、文案與測試名稱都已定稿，照稿實作即可；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；既有測試轉紅；五場範例的期望值對不上

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實；regression guard 照實標註
  - [ ] 五場範例的期望值與 test-plan 相同，沒有為了轉綠而改
  - [ ] 文案與 design 表逐字相同，兩語系同 key 同參數
  - [ ] 既有測試檔沒有修改；沒有規格外的改動
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：非同步產圖的先後順序與隱私邊界需要較強的判斷力。
- **Review checklist**:
  - [ ] 隱藏姓名時，圖片、檔名、替代文字都沒有原姓名；切換期間拿不到舊檔
  - [ ] 預覽圖的網址在切換與關閉時都會釋放，沒有重複產圖的迴圈
  - [ ] 按下分享到呼叫 `navigator.share` 之間沒有等待
  - [ ] `recap-canvas.ts` 沒有內容或版面判斷，模組層級不碰瀏覽器 API，繪製前等待 `document.fonts.ready`
  - [ ] 測試沒有空洞斷言；命名與既有風格一致
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 四組的命名與寫法一致，沒有各自重複的邏輯
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 全套單元測試在最終狀態為綠（依 tasks 7.2 的紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
