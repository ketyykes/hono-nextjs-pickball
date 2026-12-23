# Execution Plan: fix-contrast-and-dark-mode-leak

## Mode

subagent-driven

三組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2、§3 | 深色模式、焦點框 | 新增 `tests/helpers/{compile-globals,theme-colors}.ts`、`app/globals.appearance.test.ts`、`components/ui/focus-ring.test.tsx`、`components/layout/focus-on-dark.test.tsx`、`components/matchmaker/focus-visibility.test.tsx`；修改 `app/globals.css`、`app/[locale]/health/page.tsx`、`components/ui/{button,input,textarea,select}.tsx`、`components/layout/{SiteNavbar.tsx,navItemStyles.ts}`、`components/guide/{Hero,TocBar,Conclusion}.tsx`、`components/tour/{TourShell,TourSkipButton}.tsx`、`components/tour/stages/ClosingStage{,.test}.tsx`、`components/quiz/{QuestionCard,WrongAnswerReview}.tsx`、`components/matchmaker/{PlayerCard,RollCallDialog}.tsx` |
| B | §4、§5 | 首屏、指南、計分板 | 新增 `components/guide/shared/label-contrast.test.tsx`、`components/scoreboard/TeamPanel.contrast.test.tsx`；修改 `app/globals.css`、`app/globals.appearance.test.ts`、`components/guide/Hero{,.test}.tsx`、`components/guide/shared/{Section,MythRow,TipCard}.tsx`、`components/scoreboard/TeamPanel{,.test}.tsx`、`components/scoreboard/ServeIndicator{.tsx,.en.test.tsx}`、`components/scoreboard/ActionBar.en.test.tsx`、`messages/zh-TW.json` |
| C | §6 | E2E 與文件 | 新增 `tests/e2e/specs/appearance.spec.ts`；修改 `tests/e2e/specs/scoreboard.spec.ts`、`CLAUDE.md` |

§1、§7 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文（RED 與 GREEN 成對）與檔頭說明
- test-plan.md 檔頭與該組對應的表；C 組另附「E2E 內容」
- delta spec：A 組附 `site-appearance` 前兩條；B 組附 `site-appearance`「標題平衡斷行」、`pickleball-guide-page` 與 `scoreboard`；C 組附各條標為 E2E 驗收的 Scenario
- design.md：A 組附 D1、D2、D3、D8；B 組附 D4～D8；C 組附 D3、D4、D6；三組都附「授權修改的既有測試」
- 要先讀的檔案：該組可改動的既有檔；A 組另讀 `components/guide/TocBar.test.tsx`、`components/layout/SiteNavbar.test.tsx`、`app/globals.print.test.ts`、`components/matchmaker/PlayerCard.en.test.tsx`、`components/matchmaker/RollCallDialog.test.tsx`、`components/matchmaker/LiveShareSection.tsx`；B 組另讀 `lib/matchmaker/colors.ts`；C 組另讀 `tests/e2e/specs/home-motion.spec.ts`、`tests/e2e/specs/daily-quiz.spec.ts`
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/fix-contrast-and-dark-mode-leak`
- **Not given**：其他組的 tasks、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- 顏色、class 與文案照 design，不自行調整。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套單元測試、全套 lint、build 由 coordinator 執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：class、色值、測試名稱都已定稿；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；授權範圍外的既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實；regression guard 照實標註
  - [ ] 色值、class、文案與 design D1～D7 一致
  - [ ] 沒有規格外的改動（發球位置的計算、英文文案、`components/ui/badge.tsx`、`components/ui/` 內建的 `dark:`）
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：樣式優先順序與空洞斷言需要較強的判斷力。
- **Review checklist**:
  - [ ] CSS 與顏色 helper 找不到目標時會拋錯，不回傳空值
  - [ ] 對比由實際的 class 推導，沒有把預期色碼寫死在測試裡
  - [ ] `tailwind-merge` 沒有刪掉新加的 class
  - [ ] 註解說明原因，且沒有留下與現況矛盾的舊註解
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 所有含可操作元素的深色底區塊都有 `focus-on-dark`，底色由使用者自選者有白色間隔（重新掃描 `app`、`components` 的深色底 class 與 inline style 底色，含前面五個 change 新增的）
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案，既有測試只改 design 授權的部分
  - [ ] 全套單元測試在最終狀態為綠（依 tasks 7.1 的紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
