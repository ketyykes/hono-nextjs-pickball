# Delta Spec: pickleball-guide-page

## ADDED Requirements

### Requirement: 結語的下一步入口

首頁結語 SHALL 在三張結論卡之後，依序提供三個連結：「做規則測驗」（`/quiz`）、「開計分板」（`/scoreboard`）、「安排球聚對戰」（`/matchmaker`），導向目前語系的頁面並使用前進過場（`nav-forward`）。文案取自 `guide.conclusion`，`Conclusion` SHALL 維持 server component。入口為本站新增、原型無對應內容，是「首頁顯示含 Part 01～03 的完整匹克球指南」所定 Conclusion 與原型結構一致的例外；三張卡的內容與順序 SHALL NOT 改變。

#### Scenario: 結語提供三個入口

- **WHEN** 渲染 `Conclusion`
- **THEN** 連結恰為 3 個，文字與 `href` 依序為「做規則測驗」`/quiz`、「開計分板」`/scoreboard`、「安排球聚對戰」`/matchmaker`，過場類型皆為 `nav-forward`，且都位於第三張卡的標題之後
- **驗收**：`nextjs-pickball/components/guide/Conclusion.next-step.test.tsx`，it 名稱「結語在三張卡之後依序提供測驗、計分板與對戰分配的入口」

#### Scenario: 英文語系的結語入口

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `Conclusion`
- **THEN** 三個連結的文字依序等於 `en.json` 的 `guide.conclusion.quizLink`、`scoreboardLink`、`matchmakerLink`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/guide/Conclusion.next-step.test.tsx`，it 名稱「英文語系的結語入口為英文」

#### Scenario: E2E 結語入口導向對應頁面

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 從 `/` 依序點擊三個入口，每次都重新開啟 `/`
- **THEN** 網址依序為 `/quiz`、`/scoreboard`、`/matchmaker`，各頁的主要內容可見
- **驗收**：`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`，test 名稱「首頁結語的三個入口導向測驗、計分板與對戰分配」（E2E 驗收，合併前 gate）

#### Scenario: E2E 英文版的入口保留語系

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序點擊 `/en` 結語的三個入口、`/en/tour` 結尾的測驗入口、`/en/quiz` 結果頁的計分板入口與沒有分享碼的 `/en/live` 的開場入口
- **THEN** 網址依序為 `/en/quiz`、`/en/scoreboard`、`/en/matchmaker`、`/en/quiz`、`/en/scoreboard`、`/en/matchmaker`，`<html lang>` 維持 `en`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/next-step.spec.ts`，test 名稱「英文版各頁的下一步入口導向英文頁面」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 首頁的英文語系呈現

`/en` 首頁 SHALL 以英文呈現 Hero（標章、標題、副標、三項統計、互動體驗 CTA）、目錄列、三個 Part 標題、13 個段落（標籤、標題、散文、表格、提示卡）、結論與頁尾，以及所有無障礙名稱（球場示意圖、價位星級）；英文譯名依 runbook 術語表。段落散文取自 `guide` namespace、Hero 與目錄標籤取自 `home` namespace、列表與表格內容取自英文資料模組。英文版擊球術語卡片只顯示英文名稱與說明，SHALL NOT 顯示中文名稱列。中文首頁除「指南的規則敘述與 2026 USA Pickleball 規則書一致」的勘誤與「結語的下一步入口」外，SHALL 與變更前逐字相同（含空白、全形標點、強調範圍與無障礙名稱）。主 spec 其他 Requirement 寫明的中文文案（如 `PriceStars` 的 `aria-label="價位 N／10 顆星"`、擊球術語「畫面上三者皆可見」、Part 03 的 `PartDivider` 標題「技術與實力進階」與好習慣段的標語）指 `zh-TW` 語系，英文依本 Requirement。

#### Scenario: 英文首頁不含中日韓字元

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `nextjs-pickball/app/[locale]/page.tsx` 的首頁元件
- **THEN** 畫面文字與所有 `aria-label` 皆不含中日韓字元（`tests/cjk.ts`），且可見英文 Part 標題與頁尾
- **驗收**：`nextjs-pickball/app/[locale]/page.en.test.tsx`，it 名稱「英文語系的首頁文字與無障礙名稱不含中日韓字元」與「英文語系的首頁顯示英文的 Part 標題與頁尾」

#### Scenario: 英文 Hero 與目錄

- **GIVEN** 測試語系為 `en`
- **WHEN** 分別渲染 `Hero` 與 `TocBar`
- **THEN** Hero 顯示 `home` namespace 的英文標章、標題、三項統計，CTA 連結名稱為英文且指向 `/tour`；目錄的標籤為英文，13 個連結名稱依序為英文資料模組的標籤、`href` 與中文版相同
- **驗收**：`nextjs-pickball/components/guide/Hero.en.test.tsx`，it 名稱「英文語系的 Hero 顯示英文標章、標題、統計與 CTA」；`nextjs-pickball/components/guide/TocBar.en.test.tsx`，it 名稱「英文語系的目錄列出 13 個英文錨點連結且 href 不變」

#### Scenario: 英文擊球術語卡片不顯示中文名稱列

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `ShotTermsSection`
- **THEN** 10 張卡片依序為 Volley～Backspin，各含英文說明，卡片內沒有中文名稱那一列
- **驗收**：`nextjs-pickball/components/guide/sections.en-data.test.tsx`，it 名稱「英文語系的擊球術語卡片不顯示中文名稱列」

#### Scenario: 中文首頁逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 渲染首頁元件，取出 `textContent`、所有 `aria-label` 與強調片段（`strong` 及標題、段落內 accent `span` 的文字）
- **THEN** 與快照完全相同；快照只隨「指南的規則敘述與 2026 USA Pickleball 規則書一致」的勘誤與「結語的下一步入口」更新，差異限於勘誤內容與三個入口的文字，強調片段與無障礙名稱不變
- **驗收**：`nextjs-pickball/app/[locale]/page.zh-text.test.tsx`，it 名稱「中文首頁的文字與無障礙名稱與變更前逐字相同」（regression guard；快照只在勘誤或入口實作的同一 commit 以 `-u` 更新）

#### Scenario: 英文首頁在瀏覽器中沒有中文與缺漏翻譯

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en` 並捲到頁尾
- **THEN** Hero 標題、目錄 13 個連結與三個 Part 標題為英文；移除 navbar（`header`、`[role="banner"]`，屬 L2／L9 範圍）與 `script`、`style`、`noscript` 後的 `body` 文字不含中日韓字元；console 沒有 `MISSING_MESSAGE` 錯誤
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁的 Hero、目錄與三個 Part 標題為英文」與「英文首頁可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

#### Scenario: 關閉 JavaScript 時英文首頁仍為英文

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器停用 JavaScript
- **WHEN** 開啟 `/en`
- **THEN** 伺服器輸出的 Hero 標題、目錄標籤與段落標題為英文，畫面上沒有 `home.`、`guide.` 開頭的 key 路徑
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「關閉 JavaScript 時英文首頁的伺服器輸出為英文」（E2E 驗收，合併前 gate）
