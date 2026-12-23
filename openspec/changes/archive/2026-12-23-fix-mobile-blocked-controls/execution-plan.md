# Execution Plan: fix-mobile-blocked-controls

## Mode

subagent-driven

兩組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2～§5 | 對話框、焦點、轉向提示 | `components/ui/{dialog,alert-dialog,select}.tsx`、`app/[locale]/matchmaker/players/page.tsx`、`components/matchmaker/{PlayerList,PlayerCard,EmptyRoster}.tsx`、`components/scoreboard/{ActionBar,Scoreboard,OrientationHint}.tsx`；新增 `lib/dialogFocus.ts` 與 5 個單元測試檔 |
| B | §6 | 註解、文件、E2E | design D7 所列檔案；新增 `tests/e2e/specs/dialog-small-viewport.spec.ts`；`tests/e2e/specs/scoreboard.spec.ts`、`tests/e2e/i18n/dialog-close.spec.ts` 各新增一個 test |

§1、§7 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文與檔頭說明
- test-plan.md 檔頭與該組對應的列；B 組另附「E2E 內容」
- delta spec：A 為 `site-navbar`、`player-roster` 全部與 `scoreboard` 的 ADDED；B 為各 E2E Scenario 所屬的 Requirement
- design.md 的 Context、Decisions、「授權修改的既有測試」（B 組只需 Context、D2、D3、D6、D7）
- 要先讀的檔案：A 讀上表的既有檔案，以及 `components/ui/dialog.test.tsx`、`app/[locale]/matchmaker/players/page.roll-call.test.tsx`、`components/scoreboard/{Scoreboard,ActionBar.en}.test.tsx`；B 讀 `CLAUDE.md`、`tests/e2e/specs/{player-roster,live-board,scoreboard}.spec.ts`、`tests/e2e/i18n/dialog-close.spec.ts`、`tests/e2e/helpers/browser-noise.ts`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/fix-mobile-blocked-controls`
- **Not given**：另一組的 tasks、`scoreboard-recording` 與 `user-data-sync` 的 delta 全文（只改敘述，沒有實作）、其他 change

固定要求：

- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- 3.1 的 RED commit 會有型別錯誤，主 repo 的 Stop hook 會擋，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套單元測試、全套 lint、build 由 coordinator 執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：class、簽章與測試名稱都已定稿，照稿實作即可；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實；regression guard 照實標註
  - [ ] 轉向提示在專注模式仍顯示；懸浮框低於 50 的斷言沒有被改
  - [ ] 既有測試只有 design 授權的改動；沒有規格外的改動
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：焦點測試容易在還原前就斷言而碰巧通過，需要較強的判斷力。
- **Review checklist**:
  - [ ] 焦點測試有等關閉流程結束，且比對的是重新查詢的節點
  - [ ] 層級測試讀到的是導覽列與換發提示的 class，不是註解
  - [ ] 開啟者一律取自 `event.currentTarget`；還原時不捲動
  - [ ] 沒有殘留的 `confirmOpen`、未使用的匯入或過時註解
  - [ ] 命名與既有風格一致
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff 與全站使用共用元件的地方。
- **Review checklist**:
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 使用 `DialogContent`、`AlertDialogContent`、`SelectContent` 的每一處都沒有因新 class 而改變正常高度下的外觀
  - [ ] 程式、註解、規格的層級數字一致
  - [ ] 全套單元測試在最終狀態為綠（依 tasks 7.1 的紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
