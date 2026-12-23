# Execution Plan: fix-guide-print-styles

## Mode

subagent-driven

三組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2 | 列印標記 | 新增 `app/[locale]/page.print.test.tsx`；修改 `app/[locale]/page.tsx`、`components/guide/{Hero,HeroTourCta,TocBar,PartDivider,CourtDiagram,BrandsSection,Conclusion}.tsx`、`components/guide/shared/{Section,TipCard,MythRow,HighlightBox,BrandCard,ComparisonTable}.tsx` |
| B | §3 | 列印規則 | 新增 `app/globals.guide-print.test.tsx`；修改 `app/globals.css` |
| C | §4 | E2E 與文件 | 新增 `tests/e2e/helpers/guide-print.ts`、`tests/e2e/specs/guide-print.spec.ts`、`tests/e2e/i18n/guide-print.spec.ts`；修改 `tests/e2e/specs/visual-export.spec.ts`、`CLAUDE.md` |

§1、§5 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文（RED 與 GREEN 成對）與檔頭說明
- test-plan.md 檔頭與該組對應的列；C 組另附「E2E 內容」
- delta spec 的兩條 Requirement 與該組對應的 Scenario
- design.md：A 組附 D1、D7；B 組附 D1、D2、D3、D4；C 組附 D6、D7
- 要先讀的檔案：該組可改動的既有檔；A 組另讀 `app/[locale]/page.en.test.tsx`；B 組另讀 `app/globals.print.test.ts`、`app/globals.reduced-motion.test.ts`；C 組另讀 `tests/e2e/specs/home-motion.spec.ts`、`tests/e2e/helpers/tour-narrow-layout.ts`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/fix-guide-print-styles`
- **Not given**：其他組的 tasks、`visual-export` 與其他 capability 的 spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- 元件只加 `data-print` 屬性，不改 class、結構、動畫參數。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套單元測試、全套 lint、build 由 coordinator 執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：標記位置、CSS 與測試名稱都已定稿，照稿實作即可；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；授權範圍外的既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實；regression guard 照實標註
  - [ ] 標記的值與位置和 design D1 的表一致，CSS 與 D2 一致
  - [ ] 沒有規格外的改動（螢幕樣式、既有 `sheet`／`court`／`hide` 規則、`components/matchmaker/**`、`components/ui/**`）
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：樣式優先順序與空洞斷言需要較強的判斷力。
- **Review checklist**:
  - [ ] `!important` 只用在覆寫行內樣式與隱藏
  - [ ] CSS 測試找不到選擇器時會失敗，迴圈前有數量斷言
  - [ ] E2E 在切換媒體前確認元素存在，沒有對不存在的元素斷言隱藏
  - [ ] 註解說明原因，且與既有註解不矛盾
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 三組合起來的標記、CSS 與測試一致
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案，既有測試只改 design D6 那一處
  - [ ] 全套單元測試在最終狀態為綠（依 tasks 5.1 的紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
