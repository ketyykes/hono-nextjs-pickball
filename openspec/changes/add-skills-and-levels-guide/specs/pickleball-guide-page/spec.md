# Specification: pickleball-guide-page

## MODIFIED Requirements

### Requirement: 拆檔結構符合 components / data / hooks 三層

系統 SHALL 將實作拆成下列檔案結構：

- `nextjs-pickball/app/page.tsx`：純組合，不含資料宣告
- `nextjs-pickball/components/guide/`：頂層至少包含 13 個 `*Section`（`CourtSection`、`ServeSection`、`ScoringSection`、`FoulsSection`、`KitchenSection`、`MaterialsSection`、`SpecsSection`、`BrandsSection`、`TwMarketSection`、`StarterSection`、`ShotTermsSection`、`PlayHabitsSection`、`SkillLevelsSection`）與 `Hero`、`TocBar`、`PartDivider`、`Conclusion`、`CourtDiagram`；另有 `HeroTourCta`，其行為由 tour-experience capability 規範
- `nextjs-pickball/components/guide/shared/`：7 個共用元件（`BrandCard`、`TipCard`、`HighlightBox`、`MythRow`、`Section`、`ComparisonTable`、`PriceStars`）
- `nextjs-pickball/data/guide/`：10 個資料檔（tocItems、courtComparison、paddleMaterials、paddleWeights、brands、twMarketPrices、kitchenMyths、shotTerms、playHabits、skillLevels）
- `nextjs-pickball/hooks/`：本 capability 擁有 3 支（useScrollShadow、useScrollSpy、useScrolledPast）+ 各自 `.test.ts`；目錄下另有歸屬其他 capability 的 hook，清單見「互動行為由三支 hooks 提供且各有 smoke test」Requirement。該數量會隨其他 capability 增修而變動，SHALL NOT 於此寫死

驗收 SHALL 以「必要檔案是否存在」表述，SHALL NOT 使用「恰好 N 個檔」的數量斷言 —— 後者會在其他 capability 於同目錄新增檔案時誤報。

#### Scenario: HomePage 不含資料宣告

- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/app/page.tsx`
- **THEN** 檔案不含品牌資料、表格資料、myth/fact 資料、擊球術語、該做／不該做條目或實力分級的 inline 陣列；所有 list-driven 內容由對應 `nextjs-pickball/data/guide/*.ts` 匯入

#### Scenario: 每個 data 檔以 named export 提供常數

- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/data/guide/` 下任一檔案
- **THEN** 提供至少一個具型別標註的 named export 常數，可被 section 元件 import

#### Scenario: shared 目錄含全部必要共用元件

- **GIVEN** 完成實作
- **WHEN** 列出 `nextjs-pickball/components/guide/shared/` 下的 `.tsx` 檔（不含 `*.test.tsx`）
- **THEN** `BrandCard.tsx`、`TipCard.tsx`、`HighlightBox.tsx`、`MythRow.tsx`、`Section.tsx`、`ComparisonTable.tsx`、`PriceStars.tsx` 皆存在

#### Scenario: guide 目錄頂層含全部必要元件檔

- **GIVEN** 完成實作
- **WHEN** 列出 `nextjs-pickball/components/guide/` 下的 `.tsx` 檔（不含 `shared/` 與 `*.test.tsx`）
- **THEN** 13 個 `*Section.tsx` 與 `Hero.tsx`、`TocBar.tsx`、`PartDivider.tsx`、`Conclusion.tsx`、`CourtDiagram.tsx` 皆存在

## REMOVED Requirements

### Requirement: 首頁顯示完整匹克球指南

**Reason**：首頁加入 Part 03 後 TocBar 錨點由 10 個變為 13 個，原 Scenario 名稱「TocBar 於頁面載入即顯示並列出 10 個 section 連結」寫死了數量；MODIFIED 不能更動既有 Scenario 名稱，因此整條改以新名稱重新定義。

**Migration**：由 ADDED「首頁顯示含 Part 01～03 的完整匹克球指南」取代，保留原有全部行為（Hero、TocBar 位置與透明態、錨點 id），僅加入 Part 03 與三個新錨點；新 Scenario 名稱不再寫死錨點數量。

## ADDED Requirements

### Requirement: 首頁顯示含 Part 01～03 的完整匹克球指南

系統 SHALL 在路由 `/` 直接渲染完整匹克球新手指南，依序包含 Hero、TOC、Part 01（規則 5 段）、Part 02（選購 5 段）、Part 03（技術與實力進階 3 段）、Conclusion 區塊。Part 01、Part 02 與 Conclusion SHALL 與原型 `pickleball-guide.html` 結構一致；Part 03 為本站新增、原型無對應段落，其內容由「Part 03 技術與實力進階內容」Requirement 規範。TocBar SHALL 以 fixed overlay 方式於頁面載入即顯示於視窗頂端，而非 sticky（非捲動後才出現）。TocBar SHALL 使用 `top-14`，固定在 SiteNavbar（高度 h-14 = 56px）下方，不與 Navbar 重疊。TocBar 在透明態 SHALL 採用 `bg-slate-900/30 backdrop-blur-sm` 且不再渲染 `border-b`，與 SiteNavbar 的 `slate-900/20` 形成自然漸深階序，避免兩條 nav 視覺切割。

#### Scenario: 訪問首頁可看到 Hero badge 與主標題
- **GIVEN** 使用者開啟 `/`
- **WHEN** 頁面載入完成
- **THEN** 畫面顯示「完全入門指南」badge、主標題「匹克球新手完全入門」與三項統計數字（14萬+、¼、11）

#### Scenario: TocBar 於頁面載入即顯示並列出全部 section 連結
- **GIVEN** 使用者開啟 `/`
- **WHEN** 頁面載入完成且 `window.scrollY === 0`
- **THEN** TocBar 即時可見於視窗頂端，依序列出 court / serve / scoring / fouls / kitchen / materials / specs / brands / tw-market / starter / shots / habits / levels 共 13 個錨點連結
- **驗收**：`nextjs-pickball/data/guide/tocItems.test.ts`，it 名稱「TOC 依序列出 Part 01、Part 02、Part 03 共 13 個錨點」；`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「TocBar 列出 13 個錨點且 Part 03 三項位於最後」

#### Scenario: TocBar 位置（有 SiteNavbar 時）

- **WHEN** 使用者瀏覽首頁（`/`）
- **THEN** TocBar 顯示在 viewport top + 56px 的位置，SiteNavbar 佔據最上方 56px

#### Scenario: TocBar 透明態無 border-b 切割

- **WHEN** 路由為 `/`，且 `window.scrollY === 0`
- **THEN** `TocBar` 不渲染 `border-b` 樣式，背景為 `bg-slate-900/30 backdrop-blur-sm`

#### Scenario: 每個 section 都有對應錨點 id
- **GIVEN** 頁面渲染完成
- **WHEN** DOM 解析完成
- **THEN** 存在 `#court`、`#serve`、`#scoring`、`#fouls`、`#kitchen`、`#materials`、`#specs`、`#brands`、`#tw-market`、`#starter`、`#shots`、`#habits`、`#levels` 共 13 個 id
- **驗收**：`nextjs-pickball/data/guide/tocItems.test.ts`，it 名稱「每個 TOC item 的 id 都能在 guide section 元件中找到對應 id 屬性」（既有，回歸）

### Requirement: Part 03 技術與實力進階內容

首頁 SHALL 在 Part 02 的最後一段（`#starter`）之後、Conclusion 之前，以 `PartDivider`（`num="03"`、`title="技術與實力進階"`）開頭呈現 Part 03，依序包含三個以共用 `Section` 元件包裝的段落：

| 錨點 id | 元件 | TOC 標籤 | 內容 |
|---|---|---|---|
| `shots` | `ShotTermsSection` | 擊球術語 | 10 則擊球術語 |
| `habits` | `PlayHabitsSection` | 好習慣 | 該做與不該做各 10 條 |
| `levels` | `SkillLevelsSection` | 實力分級 | 1.0～5.5+ 共 10 級的實力分級參考 |

順序 SHALL 為術語在前、分級在後 —— 分級說明會使用 dink、drive、drop shot 等術語，讀者應先讀過術語段。

**擊球術語**：資料 SHALL 定義於 `nextjs-pickball/data/guide/shotTerms.ts`，恰為 10 則，依序為 Volley、Dink、Drop Shot、Lob、Smash、Drive、Third Shot Drop、Groundstroke、Topspin、Backspin；每則 SHALL 含英文名稱、中文名稱與一句說明，畫面上三者皆可見。

**該做與不該做**：資料 SHALL 定義於 `nextjs-pickball/data/guide/playHabits.ts`，「該做」與「不該做」各恰 10 條。畫面 SHALL 以「該做」「不該做」兩個標題分組呈現；每條前的勾、叉記號 SHALL 使用 `lucide-react` 的 `Check` 與 `X` 圖示（`aria-hidden`，語意由分組標題承擔），SHALL NOT 使用 emoji 或文字符號（✅、❌、✓、✕ 等），以符合 `emoji-free-ui` capability。兩組 SHALL 在寬螢幕並排、窄螢幕上下堆疊。段落結尾 SHALL 顯示標語「聰明打球。正確打球。掌握比賽。好習慣贏得分數。好態度贏得尊重。」

**實力分級**：資料 SHALL 定義於 `nextjs-pickball/data/guide/skillLevels.ts`，恰為 10 級，依級別由低到高排列，每級含級別、分類名稱與技術特徵說明：

| 級別 | 分類名稱 |
|---|---|
| 1.0 | 新手 |
| 1.5 | 新手 |
| 2.0 | 初學者 |
| 2.5 | 入門級 |
| 3.0 | 初中階 |
| 3.5 | 中階 |
| 4.0 | 進階 |
| 4.5 | 菁英 |
| 5.0 | 半職業 |
| 5.5+ | 職業選手 |

段落標題 SHALL 為「實力分級參考（自評用）」，SHALL NOT 以「DUPR 等級」作為標題 —— DUPR 是依實際比賽結果計算的評分系統，本表為文字描述的自評參考，兩者不同。段落 SHALL 附一行說明，指出 DUPR 是依比賽結果計算的另一套評分系統、本表僅供自評。分級內容 SHALL 以文字呈現，SHALL NOT 嵌入圖片，也 SHALL NOT 標註內容出處。10 級在 375px 寬的視窗中 SHALL 不需水平捲動即可完整閱讀。

**用詞**：三個資料檔中出現的「Kitchen」SHALL 一律寫成「廚房（Kitchen）」，或直接寫「廚房」，與既有指南的「廚房」用詞一致；SHALL NOT 單獨出現未附中文的「Kitchen」。

#### Scenario: Part 03 位於 Part 02 與 Conclusion 之間

- **GIVEN** 使用者開啟 `/`
- **WHEN** 頁面載入完成
- **THEN** 標題「技術與實力進階」出現在 `#starter` 之後、Conclusion 之前，且 `#shots`、`#habits`、`#levels` 依此順序出現在文件中
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「Part 03 位於 Part 02 之後、Conclusion 之前且三段依序排列」

#### Scenario: 擊球術語恰為 10 則且依指定順序

- **WHEN** 讀取 `shotTerms`
- **THEN** 長度為 10，英文名稱依序為 Volley、Dink、Drop Shot、Lob、Smash、Drive、Third Shot Drop、Groundstroke、Topspin、Backspin，且每則的中文名稱與說明皆為非空字串
- **驗收**：`nextjs-pickball/data/guide/shotTerms.test.ts`，it 名稱「擊球術語恰為 10 則且依指定順序，每則含中文名稱與說明」

#### Scenario: 該做與不該做各 10 條

- **WHEN** 讀取 `playHabits`
- **THEN** 「該做」與「不該做」各為 10 條非空字串，且組內無重複
- **驗收**：`nextjs-pickball/data/guide/playHabits.test.ts`，it 名稱「該做與不該做各恰 10 條且組內不重複」

#### Scenario: 實力分級恰為 10 級且由低到高

- **WHEN** 讀取 `skillLevels`
- **THEN** 級別依序為 1.0、1.5、2.0、2.5、3.0、3.5、4.0、4.5、5.0、5.5+，分類名稱與上表一致，且每級說明皆為非空字串
- **驗收**：`nextjs-pickball/data/guide/skillLevels.test.ts`，it 名稱「實力分級恰為 10 級，級別由低到高且分類名稱符合規格」

#### Scenario: 資料檔不出現未附中文的 Kitchen

- **WHEN** 掃描 `shotTerms`、`playHabits`、`skillLevels` 的所有字串
- **THEN** 每個「Kitchen」出現處都緊接在「廚房（」之後
- **驗收**：`nextjs-pickball/data/guide/shotTerms.test.ts`，it 名稱「Part 03 資料檔中的 Kitchen 皆以廚房（Kitchen）呈現」

#### Scenario: 該做與不該做以圖示呈現且不含 emoji

- **GIVEN** 使用者開啟 `/`
- **WHEN** 捲動至 `#habits`
- **THEN** 可見「該做」與「不該做」兩組標題，各含 10 個列表項目，每個項目前有一個 `aria-hidden` 的 `<svg>` 圖示，段落結尾可見標語
- **AND** `nextjs-pickball/app/emojiFree.test.ts` 掃描 `components/` 與 `data/` 仍為綠燈（既有守門，回歸）
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「該做與不該做各 10 條並以圖示標示」

#### Scenario: 實力分級以文字呈現且附 DUPR 說明

- **GIVEN** 使用者開啟 `/`
- **WHEN** 捲動至 `#levels`
- **THEN** 段落標題為「實力分級參考（自評用）」，10 個級別（1.0～5.5+）與其分類名稱皆可見，可見含「DUPR」的說明文字
- **AND** `#levels` 內不含任何 `<img>` 元素
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「實力分級以文字呈現 10 級並附 DUPR 說明」

#### Scenario: 窄螢幕閱讀實力分級不需水平捲動

- **GIVEN** 視窗寬度為 375px
- **WHEN** 捲動至 `#levels`
- **THEN** `#levels` 內每一列的級別、分類與說明都不超出列表右緣、也不在自身範圍內被裁切，分類與級別同一行、說明位於兩者下方並撐滿列寬，且整頁不需水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「375px 寬時實力分級不需水平捲動」
