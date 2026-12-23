# Execution Plan: add-roll-call-to-empty-stage

## Mode

subagent-driven

兩組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2～§6 | 共用函式、入口、焦點、雲端順序、匯入提示 | `lib/matchmaker/roll-call.ts`、`components/matchmaker/{RollCallDialog,EmptyStage,LocalImportNotice}.tsx`、`app/[locale]/matchmaker/page.tsx`、`app/[locale]/matchmaker/players/page.tsx`、`messages/*.json`、`i18n/client-namespaces.ts`（只改註解）；新增 4 個單元測試檔 |
| B | §7 | E2E 與文件 | 新增 3 個 E2E 檔；修改 `CLAUDE.md`（只改一句） |

§1、§8 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文與檔頭說明
- test-plan.md 檔頭與該組對應的列；B 組另附「E2E 內容」
- delta spec 對應的 Requirement 全文（A：全部；B：各 E2E Scenario 所屬的 Requirement）
- design.md 的 Context、Decisions、「授權修改的既有測試」（B 組只需 Context 與 D3、D4、D7）
- 要先讀的檔案：A 讀上表的既有檔案，以及 `app/[locale]/matchmaker/players/page.roll-call.test.tsx`、`app/[locale]/matchmaker/page.test.tsx`、`hooks/useRemoteRosterStore.ts`、`hooks/useRemoteRoundStore.ts`、`tests/i18n-mock.ts`；B 讀 `CLAUDE.md`、`tests/e2e/specs/roll-call.spec.ts`、`tests/e2e/i18n/roll-call.spec.ts`、`tests/e2e/user-data/{roll-call-sync,new-session-sync,local-import}.spec.ts`、`tests/e2e/helpers/{browser-noise,user-data,storage-state}.ts`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-roll-call-to-empty-stage`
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
- **rationale**：程式碼、文案與測試名稱都已定稿，照稿實作即可；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；既有測試轉紅；雲端順序測試（5.1）加入時不是綠燈

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實；regression guard 照實標註
  - [ ] 文案與 design D5 逐字相同，兩語系只改一個 key
  - [ ] 既有測試檔沒有修改；沒有規格外的改動
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：焦點與雲端先後順序的測試容易寫成空洞斷言，需要較強的判斷力。
- **Review checklist**:
  - [ ] 焦點測試有等 Radix 的關閉流程結束；雲端名單變動、或焦點已在其他控制項時不會搶焦點
  - [ ] 雲端順序測試真的在名單 `PUT` 回應前就送出回合，不是碰巧通過
  - [ ] 參賽者頁沒有殘留重複的套用邏輯或失效註解
  - [ ] 匯入提示的出現與消失不會讓 `EmptyStage` 重新掛載
  - [ ] 命名與既有風格一致
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 兩頁的點名行為一致，單元與 E2E 沒有互相矛盾的期望
  - [ ] 全套單元測試在最終狀態為綠（依 tasks 8.1 的紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
