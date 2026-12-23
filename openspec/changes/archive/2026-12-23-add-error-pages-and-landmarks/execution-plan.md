# Execution Plan: add-error-pages-and-landmarks

## Mode

subagent-driven

兩組依序派工，由 coordinator 派出，同一時間只有一個 Implementer；subagent 不再派 subagent。不使用 git worktree（environment.md）。

| 組 | tasks | 內容 | 可改動的檔案（`nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2、§3 | 兩個錯誤頁 | `messages/{zh-TW,en}.json`、`i18n/client-namespaces.ts`、`components/layout/ErrorPanel.tsx`（新）、`app/[locale]/error.tsx`（新）、`app/global-error.tsx`（新）、`app/global-error-messages.json`（新）；測試 `i18n/client-namespaces-shell.test.ts`、`app/[locale]/error.test.tsx`、`app/global-error.test.tsx`（皆新）、`tests/e2e/i18n/error-pages.spec.ts`（新） |
| B | §4～§6 | 頁面結構、跳到主要內容、標誌、文件 | `messages/{zh-TW,en}.json`、`app/[locale]/{page,live/page,scoreboard/page,login/page,tour/page}.tsx`、`app/site-document.tsx`、`app/globals.css`、`components/layout/SkipToContentLink.tsx`（新）、`components/layout/SiteNavbar.tsx`、`CLAUDE.md`；測試 `app/[locale]/page-structure.test.tsx`（新）、`components/layout/SkipToContentLink.test.tsx`（新）、`app/site-document.test.tsx`、`components/layout/SiteNavbar.test.tsx`、`components/layout/SiteNavbar.en.test.tsx`、`app/[locale]/tour/__snapshots__/page.zh-text.test.tsx.snap`、`tests/e2e/i18n/page-structure.spec.ts`（新） |

§1、§7 由 coordinator 執行。

## Per-task contract

subagent 不繼承主對話，派工單 MUST 包含：

- tasks.md 該組全文（RED 與 GREEN 成對）與檔頭說明
- test-plan.md 檔頭與該組對應的列
- delta spec 對應的 Requirement 全文（A：`site-error-pages`、`i18n`；B：`site-page-structure`、`site-navbar`、`tour-experience`）
- design.md 的 Context、「授權修改的既有測試」「TDD 分層與預期紅燈」、D7，以及該組的決策（A：D1～D3、D9；B：D4～D6、D8）
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md`
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-error-pages-and-landmarks`
- **Not given**：另一組的 tasks、無關的 capability spec、其他 change

固定要求：
- 真紅燈先執行、記下 failed／passed 數與失敗原因再 commit；數字與 tasks 不符時停下回報。
- 匯入不存在模組的 RED commit 會有型別錯誤，主 repo 的 Stop hook 會擋，所以 **RED 與其 GREEN MUST 在同一次派工內連續完成**；其餘 commit 都必須 tsc exit 0。
- Implementer 只跑單檔與 tasks 所列目錄的測試；全套測試、全套 lint、build 由 coordinator 執行。
- 不執行 E2E、不啟動 dev server、不切分支、不 merge、不 push。

## Roles

模型沿用本 repo 既有裁決：不使用 haiku，實作用 sonnet、品質審查用 opus。

### Implementer

- **default_model**: `sonnet`
- **rationale**：元件、文案與測試名稱都已定稿；schema 預設的 `haiku` 不採用。
- **upgrade_to_sonnet_when**：不適用（預設即 sonnet）
- **upgrade_to_opus_when**：BLOCKED 後重派；紅燈數與預期不符；授權清單外的既有測試轉紅

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐條對照規格與實作，需要中等判斷力。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 紅燈紀錄真實，數字與 tasks 相符
  - [ ] 快照差異只有「匹克球互動體驗」
  - [ ] 既有測試只有授權清單內的修改，斷言沒有放寬
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：錯誤邊界的層級與翻譯 provider 的範圍需要較強的判斷力。
- **Review checklist**:
  - [ ] `global-error.tsx` 不依賴 provider、導覽列或路由狀態，沒有匯入整份翻譯檔
  - [ ] `error.tsx` 渲染在 shell provider 之下，namespace 登記正確
  - [ ] 跳到主要內容不改變網址，捲動位置考慮導覽列高度
  - [ ] 計分板的 `main` 沒有增加高度；註解說明原因
- **Never reviews**: 規格是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 diff。
- **Review checklist**:
  - [ ] 整體 diff 恰為 proposal Impact 所列檔案
  - [ ] 導覽列排版的 class 沒有刪改
  - [ ] 兩份錯誤文案一致，中英文 key 相同
  - [ ] 全套單元測試在最終狀態為綠（依驗收紀錄，不自行重跑）
- **Never reviews**: 單一 task 的規格與品質細節

## Escalation

- Implementer 連續被同一位 reviewer 退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → 交由人工釐清規格
- 品質審查與實作者的風格歧見 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報人工處理
- gate 中「導覽列出錯時…」在開發模式無法穩定觸發全站錯誤頁 → 不改產品程式碼、不放寬斷言；停下回報，由使用者決定是否改以 preview 驗收並修改 delta
- gate 中 `/foo.txt` 回 500 → 依 design D10 確認專案複本不在 `/tmp` 下後單獨重跑，不改產品與測試
