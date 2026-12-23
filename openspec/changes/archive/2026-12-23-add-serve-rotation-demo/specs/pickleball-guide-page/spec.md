# Specification: pickleball-guide-page

## ADDED Requirements

### Requirement: 雙打發球輪轉互動

首頁發球段落 SHALL 在雙打輪轉的文字之後、單打文字之前提供互動區：俯視球場標出 A1、A2、B1、B2 的站位，以文字標示發球員與接發球員，並顯示下一球的報分與一句原因；另以固定文字說明三個數字的意思與左右以面向球網為準。操作 SHALL 只有「A 隊贏這球」「B 隊贏這球」「上一步」「重來」四個按鈕。

計分、換發與復原 SHALL 使用核心 `scoreboardReducer`（雙打、發球得分制、11 分、A 隊先發），發球側 SHALL 使用 `resolveServeSide`；站位依規則書 5.B.3 由各隊分數奇偶決定。一局結束後 SHALL NOT 再計分。暫時不能用的按鈕 SHALL 保留鍵盤焦點。伺服器輸出 SHALL 已是完整的 0-0-2 開局圖。使用者偏好減少動態時，球員 SHALL 直接到位。列印時整個互動區 SHALL NOT 出現。

#### Scenario: 開局站位

- **WHEN** 還沒按任何按鈕
- **THEN** 報分為「0-0-2」；A1 在 A 隊右側發球，B1 在 B 隊右側接球；A2、B2 在各自左側；說明為 `home.rotation.start`；報分數字與左右方向的讀法（`home.rotation.intro`）可見，且不在 `role="status"` 內
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「開局由 A1 站右側發球給 B1，報 0-0-2」；`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「初始畫面就是 0-0-2 的完整站位」

#### Scenario: 發球方得分

- **GIVEN** 開局
- **WHEN** A 隊贏這球
- **THEN** 報分為「1-0-2」；A1 與 A2 互換左右，A1 改從左側發給 B2；B 隊不動
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「發球方得分後同隊互換左右，同一人續發」

#### Scenario: 換邊發球與換第二發球員

- **GIVEN** A 隊得 1 分
- **WHEN** B 隊贏一球，接著 A 隊贏一球
- **THEN** 報分依序為「0-1-1」（B1 從右側發給 A2）與「0-1-2」（B2 從左側發給 A1）；這兩球四個人的站位都不變；圖上的發球、接球標示與落點區塊隨之更新
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「換邊發球與換第二發球員時四個人的站位不變」；`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「按下哪隊贏球後更新報分、說明與站位」

#### Scenario: 所有短局面與實際站位一致

- **WHEN** 走訪 A 隊先發、10 球以內的全部 2,047 個局面
- **THEN** 四個人的站位、發球員、接發球員與發球側，都與只依規則書 5.B 搬動球員的追蹤器一致
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「十球以內的所有局面都與四人站位追蹤器一致」

#### Scenario: 每一球都說明原因

- **WHEN** 依序由 A、B、A、A 隊贏球
- **THEN** 說明依序為：A 隊得分且 A1 續發；A 隊失球換邊發球、B1 先發；B 隊換第二發球員 B2 從左側發；B 隊失球換邊發球、A2 先發
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「每一球的說明對應實際發生的變化」

#### Scenario: 上一步與重來

- **GIVEN** 已打了三球
- **WHEN** 按「上一步」，再按「重來」
- **THEN** 先回到第二球後的報分、站位與說明，再回到開局；開局時「上一步」與「重來」標為 `aria-disabled`
- **驗收**：`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「上一步回到前一個局面，重來回到開局」

#### Scenario: 一局結束

- **GIVEN** A 隊連贏 11 球
- **WHEN** 再按「B 隊贏這球」
- **THEN** 仍顯示終場比分「11-0」與結束說明，沒有發球員與接發球員；兩個贏球按鈕為 `aria-disabled` 且仍可聚焦；按「上一步」回到「10-0-2」
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「這局結束後沒有發球員，只報兩隊分數」；`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「這局結束後不能再計分，仍可回上一步」

#### Scenario: 報讀器

- **WHEN** 按下任一隊贏球
- **THEN** 報分與說明位於同一個既有的 `role="status"` 內並更新；球場圖為 `role="img"`，無障礙名稱列出四個人的站位與誰發給誰
- **驗收**：`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「按下哪隊贏球後更新報分、說明與站位」

#### Scenario: 英文語系

- **GIVEN** 語系為 `en`
- **WHEN** 渲染互動區並依序打出得分、換發、換第二發球員與結束
- **THEN** 可見文字與無障礙名稱為 `home.rotation` 的英文，不含中日韓字元
- **驗收**：`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「英文語系的畫面文字與無障礙名稱為英文」

#### Scenario: 減少動態與列印

- **WHEN** 檢查互動區輸出的標記
- **THEN** 四個球員的移動過場在 `prefers-reduced-motion: reduce` 時關閉；最外層帶 `data-print="hide"`
- **驗收**：`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「移動過場在減少動態時關閉，列印時整塊隱藏」

#### Scenario: 位置

- **WHEN** 渲染發球段落
- **THEN** 互動區恰有一個，位於 `guide.serve.p3` 之後、`guide.serve.p4` 之前
- **驗收**：`nextjs-pickball/components/guide/ServeSection.rotation.test.tsx`，it 名稱「輪轉互動位於雙打輪轉說明之後、單打說明之前」

#### Scenario: 瀏覽器中以鍵盤操作

- **GIVEN** 前後端 dev server 皆已啟動，已捲到發球段落
- **WHEN** 聚焦「A 隊贏這球」按 Enter，再聚焦「B 隊贏這球」按空白鍵
- **THEN** 報分依序為「1-0-2」「0-1-1」；console 沒有錯誤
- **驗收**：`nextjs-pickball/tests/e2e/specs/serve-rotation.spec.ts`，test 名稱「在指南以鍵盤選哪隊贏球後更新報分」（E2E 驗收，合併前 gate）

#### Scenario: 手機寬度

- **GIVEN** 視窗寬 320 的 `/en`（文字最長）與寬 375 的 `/`
- **WHEN** 依序打出得分、換發與換第二發球員
- **THEN** 頁面不水平溢出；四個按鈕高度都至少 44px，且位置不因說明長短而移動
- **驗收**：`nextjs-pickball/tests/e2e/specs/serve-rotation.spec.ts`，test 名稱「手機寬度下互動區不溢出且按鈕不跳動」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 首頁的英文語系呈現

`/en` 首頁 SHALL 以英文呈現 Hero（標章、標題、副標、三項統計、互動體驗 CTA）、目錄列、三個 Part 標題、13 個段落（標籤、標題、散文、表格、提示卡）、結論與頁尾，以及所有無障礙名稱（球場示意圖、價位星級）；英文譯名依 runbook 術語表。段落散文取自 `guide` namespace、Hero 與目錄標籤取自 `home` namespace、列表與表格內容取自英文資料模組。英文版擊球術語卡片只顯示英文名稱與說明，SHALL NOT 顯示中文名稱列。中文首頁除「指南的規則敘述與 2026 USA Pickleball 規則書一致」的勘誤、「結語的下一步入口」與「雙打發球輪轉互動」外，SHALL 與變更前逐字相同（含空白、全形標點、強調範圍與無障礙名稱）。其他 Requirement 寫明的中文文案（如 `PriceStars` 的 `aria-label`、擊球術語「畫面上三者皆可見」、Part 03 標題與好習慣段的標語）指 `zh-TW` 語系，英文依本 Requirement。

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
- **THEN** 與快照完全相同；快照只隨「指南的規則敘述與 2026 USA Pickleball 規則書一致」的勘誤、「結語的下一步入口」與「雙打發球輪轉互動」更新，差異限於勘誤內容、三個入口的文字，以及互動區的文字與球場圖的無障礙名稱；強調片段不變
- **驗收**：`nextjs-pickball/app/[locale]/page.zh-text.test.tsx`，it 名稱「中文首頁的文字與無障礙名稱與變更前逐字相同」（regression guard；快照只在勘誤、入口或互動區實作的同一 commit 以 `-u` 更新）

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
