# Test Plan: i18n-guide-tour

<!--
  RED-phase commitment document. Do NOT describe implementation logic —
  only "what to test, expected outcome, why first".
  Apply reads this repeatedly as the source of "what to RED next".

  The `Tier` column is REQUIRED for every row (values: unit | integration | e2e).
-->

> **檔案位置**：路徑皆相對於 `nextjs-pickball/`。單元測試以 Vitest（happy-dom）執行，翻譯由 `tests/setup.ts` 的全域替身提供（真實翻譯檔、缺 key 或缺 ICU 參數即丟錯），英文以 `setTestLocale("en")` 切換、`afterEach` 還原；中日韓判定一律匯入 `tests/cjk.ts`。
> **測試名稱**：「Test name」欄為 it／test 的**中文名稱**，MUST 與 spec 驗收錨點逐字一致（本專案慣例，L1～L3 相同）。
> **RED 規則**：「Why first」寫「RED」者 MUST 在實作前以單檔指令看到紅燈；寫「regression guard」者加入即綠，誠實標註，不得偽造紅燈。E2E 列一律為「E2E 驗收（合併前 gate）」，實作期間只做 tsc 與 `playwright test --list`，不宣稱看過紅燈。
> **中文快照**：`app/[locale]/page.zh-text.test.tsx`、`app/[locale]/tour/page.zh-text.test.tsx` 的快照 MUST 在任何產品程式碼變動前提交，之後 SHALL NOT 以 `-u` 更新。
> **既有測試**：既有測試檔 0 變動；下表標「既有」者為主 spec 原有 Scenario 的既有測試，本 change 不改，只在指令驗收時確認仍綠。

## pickleball-guide-page

### Requirement: 首頁的英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文語系的首頁文字與無障礙名稱不含中日韓字元` | 英文首頁不含中日韓字元 | `en` 下 `render(await HomePage({ params: Promise.resolve({ locale: "en" }) }))` → `container.textContent` 與每個 `[aria-label]` 值皆不命中 `CJK_PATTERN`；失敗時列出命中的字串 | RED：整頁仍為中文；是全首頁搬遷的總驗收 | unit |
| `英文語系的首頁顯示英文的 Part 標題與頁尾` | 英文首頁不含中日韓字元 | 同上渲染 → 可見 `guide.part01Title`～`part03Title` 與 `guide.footer` 的英文值（以 `en.json` 取期望值） | RED：Part 標題與頁尾寫死在 `page.tsx` | unit |
| `英文語系的 Hero 顯示英文標章、標題、統計與 CTA` | 英文 Hero 與目錄 | `en` 下 `render(<Hero />)` → 可見 `home.heroBadge`、`heroTitle`（純文字部分）、三組 `stat*Value`／`stat*Label`；名稱為 `home.tourCta` 的連結 `href` 為 `/tour`（`Link` 由語系前綴處理） | RED：Hero 文字寫死中文 | unit |
| `英文語系的目錄列出 13 個英文錨點連結且 href 不變` | 英文 Hero 與目錄 | `en` 下 `render(<TocBar />)` → 目錄標籤為 `home.tocLabel` 英文值；13 個連結名稱依序等於 `tocItemsEn` 的 `label`；`href` 依序等於中文 `tocItems` 的 `#<id>` | RED：目錄固定用中文模組 | unit |
| `英文語系的擊球術語卡片不顯示中文名稱列` | 英文擊球術語卡片不顯示中文名稱列 | `en` 下 `render(<ShotTermsSection />)` → 10 張卡片標題依序為 Volley～Backspin，各含英文模組的說明；卡片內沒有任何中文名稱字串（以中文模組的 `chinese` 逐一 `queryByText` 為 null） | RED：卡片固定顯示中文資料 | unit |
| `中文首頁的文字與無障礙名稱與變更前逐字相同` | 中文首頁逐字不變 | `zh-TW` 下渲染首頁 → `{ text, ariaLabels, emphasis }`（`container.textContent`、依文件順序的所有 `aria-label` 值、選擇器 `strong, h1 span, h2 span, p span` 各元素的 `textContent`）符合 `__snapshots__` 內實作前拍下的快照；`emphasis` 守住 rich text 標籤位置（`textContent` 看不出 `<strong>` 移位） | regression guard：MUST 在任何產品變動前提交，守住中文值與 JSX 空白規則 | unit |
| `英文首頁的 Hero、目錄與三個 Part 標題為英文` | 英文首頁在瀏覽器中沒有中文與缺漏翻譯 | 開 `/en` → `h1` 含 `home.heroTitle` 英文純文字；目錄 13 個連結名稱為英文資料模組標籤；三個 Part 標題為英文值 | E2E 驗收（合併前 gate） | e2e |
| `英文首頁可見文字不含中日韓字元且沒有缺漏翻譯` | 英文首頁在瀏覽器中沒有中文與缺漏翻譯 | 開 `/en`、捲到頁尾 → 移除 `header`／`[role="banner"]`／`script`／`style`／`noscript` 後的 `body` 文字（navbar 屬 L2／L9 範圍，L9 的語系切換鈕含「繁體中文」）不命中 `CJK_PATTERN`；收集的 console 訊息不含 `MISSING_MESSAGE` | E2E 驗收（合併前 gate） | e2e |
| `關閉 JavaScript 時英文首頁的伺服器輸出為英文` | 關閉 JavaScript 時英文首頁仍為英文 | `javaScriptEnabled: false` 開 `/en` → `h1`、目錄標籤、`#court` 段落標題為英文；`body` 文字不含 `home.`、`guide.` 開頭的 key 路徑 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 指南資料每語系一個模組並以結構一致性綁住

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文資料模組與中文版的筆數、順序與識別欄位一致` | 兩語系的筆數、順序與識別欄位一致 | 逐組比對本 change 新增的 9 組中英模組 → 筆數相同；`tocItems.id`、`shotTerms.english`、`priceStars`、`recommended`、`courtComparison.values`、`paddleMaterials.weight`、`paddleWeights.range`、表頭欄數相同；英文品牌名為中文品牌名的前綴；不一致時列出模組、索引與欄位（`skillLevels` 由 L5 `skillLevels.en.test.ts` 綁住，不重複）。**verify 第 1 輪 S1 追加**：`kitchenMythsEn` 每筆的迷思與事實、`playHabitsEn.dos`／`donts` 每條各含一個依中文版順序的特徵片段，且該片段只出現在那一條（迷思與事實對調、整筆對調、組內兩條對調皆轉紅） | RED：9 個 `.en.ts` 不存在；是整個資料雙語化的骨架。S1 追加斷言為 **regression guard**（行為已存在，加入即綠）；mutation 四項（第 0 筆迷思與事實對調、第 0／1 筆整筆對調、`dos[1]`／`dos[2]` 對調、`donts[3]`／`donts[4]` 對調）皆轉紅，還原後綠 | unit |
| `英文資料模組只以型別匯入中文模組` | 兩語系的筆數、順序與識別欄位一致 | 以 TypeScript AST 解析 9 個 `.en.ts`（寫法照 `lib/sync/sync-status.keys.test.ts`）→ 指向對應中文模組的匯入皆 `isTypeOnly`；沒有 `export … from`；9 個檔皆存在 | RED：檔案不存在，讀檔失敗 | unit |
| `英文資料模組不含中日韓字元` | 英文資料模組不含中日韓字元與金額 | 遞迴走訪 9 個英文模組匯出的所有字串 → 皆不命中 `CJK_PATTERN`（產地的成對國旗 emoji 不屬中日韓字元）；違規列出模組與路徑 | RED：同上 | unit |
| `guide 原始碼（資料檔、元件、首頁）不得殘留金額字樣` | 英文資料模組不含中日韓字元與金額 | 既有 `data/guide/priceStars.test.ts`：`.en.ts` 與中文模組同在 `data/guide` 頂層，自動納入掃描 | 既有（不改）；3.2 後單檔確認仍綠 | unit |
| `英文資料模組的 Kitchen 一律首字大寫` | 英文資料模組不含中日韓字元與金額 | 走訪 9 個英文模組的字串 → 沒有字串命中 `/\bkitchen\b/`（小寫）；至少一個字串含 `Kitchen`（非空轉） | RED：同上；守術語表「the Kitchen」寫法 | unit |
| `依語系回傳對應語系的指南資料` | 依語系選取資料 | `getGuideData("zh-TW").shotTerms` `toBe` 中文 `shotTerms`、`getGuideData("en").shotTerms` `toBe` `shotTermsEn`；10 組欄位逐一 `toBe`（英文 `skillLevels` 為 L5 的 `skillLevelsEn`） | RED：`guide-data.ts` 不存在 | unit |
| `client 元件不匯入指南資料模組（目錄列除外）` | client 元件不匯入指南資料 | 以 TypeScript AST 掃描 `components/guide/**`、`components/tour/**` 非測試檔中第一個敘述為 `"use client"` 者 → 以值匯入 `@/data/guide/` 的只有 `components/guide/TocBar.tsx`，且恰為 `@/data/guide/tocItems` 與 `@/data/guide/tocItems.en`（`import type` 不計）；至少掃到 10 個 client 檔（非空轉） | RED：現行 13 個段落皆為 client 且以值匯入資料 | unit |
| `英文語系的資料驅動段落顯示英文資料` | 英文段落顯示英文資料；英文品牌段標題標示台灣價位（verify 第 2 輪自前者拆出） | `en` 下分別渲染 `BrandsSection`、`TwMarketSection`、`MaterialsSection`、`SpecsSection`、`CourtSection`、`KitchenSection`、`PlayHabitsSection`、`SkillLevelsSection` → 可見英文模組的代表值（品牌名 `JNICE`、各表英文表頭、該做與不該做各 10 條、迷思第一則、分級第一級名稱）；沒有對應中文值。**verify 第 1 輪 W4 追加**：品牌段 `h3` 標題含 `Taiwan`（品牌卡星級為台灣行情） | RED：段落固定匯入中文模組。W4 追加斷言為真紅燈：加入時英文標題為 `Well-known brands, each with its own strengths`，單檔 `1 failed`（`1c7753ce`），改英文值後綠 | unit |
| `首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯` | 頁面 HTML 只含當前語系的資料 | `request.get("/en")` 的 HTML 不含中文 `shotTerms[0].description`；`request.get("/")` 的 HTML 不含英文 `shotTerms[0].description`；兩者不含 `tour.closingTitle` 的純文字部分 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 英文版的台灣價位標示為台灣行情

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文台灣市場段標題標示 Taiwan 與 NT$，中文標題不變` | 英文台灣市場段標題標示台灣與幣別 | `en.guide.twMarket.title` 含 `Taiwan` 與 `NT$`；`zh-TW.guide.twMarket.title` 為「台灣購買管道與價位參考」 | RED：`guide` namespace 不存在 | unit |
| `翻譯檔不含金額` | 翻譯檔不含金額 | 走訪兩個翻譯檔所有值 → 不命中 `/(NT\$\|US\$\|\$\|NTD\|TWD\|USD)\s?\d/` 與 `/\d[\d,]*\s?(元\|塊)/`；至少一個值含 `NT$`（非空轉） | RED：同上（非空轉斷言失敗）；把既有金額守門延伸到翻譯檔 | unit |
| `英文語系以 aria-label 表達台灣價位星級` | 英文價位星級的無障礙名稱 | `en` 下 `render(<PriceStars stars={7} />)` → `getByRole("img", { name: "Taiwan price level: 7/10 stars" })`；`stars={Number.NaN}` → 名稱為「Taiwan price level: 1/10 stars」 | RED：無障礙名稱寫死中文 | unit |
| `英文語系的資料驅動段落顯示英文資料` | 英文品牌段標題標示台灣價位 | `en` 下渲染 `BrandsSection` → 品牌段 `h3` 等於 `en.guide.brands.title` 且含 `Taiwan` | 與「指南資料每語系一個模組」段同一個 it；verify 第 1 輪 W4 追加，真紅燈 `1c7753ce` | unit |
| `英文首頁的台灣市場段標示台灣價格與 NT$` | 瀏覽器中的英文台灣市場段 | 開 `/en`、捲到 `#tw-market` → 段落 `h3` 含 `Taiwan` 與 `NT$`；表格價位欄標題含 `Taiwan`；第一個 `role="img"` 星級名稱以「Taiwan price level」開頭；段落 `innerText` 不命中「幣別接數字」 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 英文首頁在窄螢幕不溢出

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `375px 寬時英文首頁的 Hero 與目錄不造成水平捲動` | 375px 寬時 Hero 與目錄不溢出 | viewport 375×800 開 `/en`、`document.fonts.ready` 後 → `scrollWidth <= clientWidth`；Hero 標章、`h1`、三項統計、CTA 的 `boundingBox` 左緣 ≥ 0、右緣 ≤ 375；目錄每個連結高度相同且等於同寬度 `/` 的目錄連結高度 | E2E 驗收（合併前 gate） | e2e |
| `英文首頁的球場示意圖文字都在圖框內` | 球場示意圖的文字在圖框內 | viewport 1280 與 375 各開 `/en`、捲到 `#court` → 示意圖每個 `<text>` 的 `getBoundingClientRect()` 都在其 `<svg>` 的外框內（容差 1px） | E2E 驗收（合併前 gate） | e2e |

## tour-experience

### Requirement: 互動體驗的英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文語系的互動體驗頁文字與無障礙名稱不含中日韓字元` | 英文互動體驗不含中日韓字元 | `en` 下 `render(await TourPage({ params: Promise.resolve({ locale: "en" }) }))` → `textContent`（含 SVG `<text>`）與每個 `[aria-label]` 不命中 `CJK_PATTERN`。**verify 第 1 輪 S3 追加**：`court-size` stage 文字不含 `㎡`（U+33A1，不在 `CJK_PATTERN` 內）且 `tour.areaUnit`（`m²`）恰出現 3 次 | RED：stage 文案寫死中文。S3 追加斷言為真紅燈：加入時英文仍顯示 `260 ㎡`，單檔 `1 failed`（`2919dd80`），新增 `tour.areaUnit` 後綠 | unit |
| `英文語系的六個 stage 區域名稱為英文` | 英文 stage 的區域名稱 | 同上渲染 → `[data-stage-id]` 依序為六個既有 id；各自 `aria-label` 依序等於 `en.tour.{courtSize,players,twoBounce,kitchen,materials,closing}Label`；`player-growth` 的名稱含 `Taiwan` | RED：同上 | unit |
| `中文互動體驗頁的文字與無障礙名稱與變更前逐字相同` | 中文互動體驗逐字不變 | `zh-TW` 下渲染 → `{ text, ariaLabels, emphasis }`（同首頁）符合實作前拍下的快照 | regression guard：MUST 在任何產品變動前提交 | unit |
| `英文互動體驗的六個 stage 區域名稱與標題為英文` | 瀏覽器中的英文 stage | `reducedMotion: "reduce"` 開 `/en/tour`，逐一 `scrollIntoViewIfNeeded` → 每個 region 的名稱與其 `h2` 等於 `en.json` 對應值（`h2` 比對純文字部分） | E2E 驗收（合併前 gate） | e2e |
| `英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯` | 瀏覽器中的英文 stage | 同上 → 移除 `header`／`[role="banner"]`／`script`／`style`／`noscript` 後的 `body` 文字（navbar 屬 L2／L9 範圍，L9 的語系切換鈕含「繁體中文」）不命中 `CJK_PATTERN`；console 不含 `MISSING_MESSAGE` | E2E 驗收（合併前 gate） | e2e |
| `英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁` | 英文入口與返回保留語系 | `/en` 點 `home.tourCta` 連結 → `toHaveURL(/\/en\/tour$/)`；點 `tour.skip` → `toHaveURL(/\/en\/?#court$/)`；再開 `/en/tour`、捲到底點 `tour.backToGuide` → `toHaveURL(/\/en\/?$/)`；三處 `html[lang]` 皆為 `en` | E2E 驗收（合併前 gate） | e2e |
| `關閉 JavaScript 時英文互動體驗的伺服器輸出為英文，且 HTML 不含指南散文` | 關閉 JavaScript 時英文互動體驗仍為英文 | `javaScriptEnabled: false` 開 `/en/tour` → 六個 region 名稱為英文；`body` 文字不含 `tour.` 開頭的 key 路徑；`page.content()` 不含 `en.guide.court.p1` 純文字的前 40 字元 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 英文互動體驗在窄螢幕不溢出

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍` | 375px 寬時 stage 內容與圖中文字不超出範圍 | viewport 375×667、`reducedMotion: "reduce"`、`document.fonts.ready` 後逐一捲入六個 stage → `scrollWidth <= clientWidth`；每個 stage 的 `h2`、`p`、`button`、`a` 與材質卡片文字左右緣在 [0, 375]，卡片文字 `scrollWidth <= clientWidth`；每個 `<text>` 外框在其 `<svg>` 外框內；犯規印章文字外框在印章 `<rect>` 外框內；匹克球場名稱外框在匹克球場 `<rect>` 外框內（容差皆 1px） | E2E 驗收（合併前 gate） | e2e |

## i18n

### Requirement: client 元件只收到所需的 namespace（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| （指令驗收）tasks 10.4 的 C9 閱讀 `i18n/client-namespaces.ts` | 登記的範圍 | 範圍總數為 6，各範圍成員與傳入位置與 Scenario「登記的範圍」逐項相符（含 L4～L6 已合併的範圍成員） | 指令驗收 | — |
| `guide namespace 不登記在任何範圍` | 首頁與互動體驗頁的範圍 | 走訪 `Object.values(CLIENT_NAMESPACES)` → 沒有任何範圍含 `"guide"` | regression guard（實作前 `guide` 不存在，加入即綠；與下一列同檔） | unit |
| `首頁範圍恰為 home、互動體驗範圍恰為 tour，兩者都不含 guide` | 首頁與互動體驗頁的範圍 | `CLIENT_NAMESPACES.home` `toEqual(["home"])`、`CLIENT_NAMESPACES.tour` `toEqual(["tour"])` | RED：兩個範圍不存在 | unit |
| `只保留指定的 namespace，未列出的不會出現在結果`、`未指定任何 namespace 時回傳空物件` | pickMessages 只保留指定的 namespace | 既有 `i18n/pick-messages.test.ts` | 既有（不改） | unit |
| `client namespace 登記表列出的 namespace 都存在於翻譯檔` | 登記表的 namespace 都存在 | 既有 `messages/messages.test.ts`；新增 `home` 後自動涵蓋 | 既有（不改；`home` 範圍加入時若翻譯檔尚無 `home` 會轉紅，故 §4 同組新增） | unit |
| `頁面 HTML 不含其他路由的翻譯文案` | 頁面 HTML 不含其他路由的翻譯 | 既有 `tests/e2e/i18n/routing.spec.ts` | 既有（合併前 gate） | e2e |
| `首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案` | 首頁不含登入頁與同步提示的翻譯 | 既有 `tests/e2e/i18n/namespaces.spec.ts`；首頁巢狀 provider 只傳 `home` 後仍須綠 | 既有（合併前 gate） | e2e |
| `matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors` | errors 只登記在對戰分配範圍 | 既有 `i18n/client-namespaces.test.ts`（L5 改名）；新增的 `home`、`tour` 不含 `errors` | 既有（不改） | unit |
| `errors 翻譯只序列化進對戰分配區段的頁面` | errors 翻譯只進入對戰分配區段的頁面 | 既有 `tests/e2e/i18n/core-errors.spec.ts` | 既有（合併前 gate） | e2e |
| `scoreboard 範圍恰為 sync、scoreboard 與 recording，其他範圍不含這兩個 namespace` | 計分板範圍含計分板與錄影的翻譯 | 既有 `i18n/client-namespaces-scoreboard.test.ts`（L4 新增）；新增的 `home`、`tour` 不含兩者 | 既有（不改） | unit |
| `計分板與錄影的翻譯只序列化進計分板頁` | 計分板與錄影的翻譯只進入計分板頁 | 既有 `tests/e2e/i18n/scoreboard.spec.ts`（L4 新增） | 既有（合併前 gate） | e2e |
| `對戰頁與參賽者頁的英文翻譯只序列化進對戰分配區段的頁面` | 對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面 | 既有 `tests/e2e/i18n/matchmaker-play.spec.ts`（L5 新增） | 既有（合併前 gate） | e2e |
| `歷史、統計與資料頁的翻譯只序列化進對戰分配區段的頁面` | 歷史、統計與資料頁的翻譯只進入對戰分配區段的頁面 | 既有 `tests/e2e/i18n/matchmaker-data.spec.ts`（L6 新增） | 既有（合併前 gate） | e2e |
| `首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯` | 首頁與互動體驗頁的 HTML 只含該頁的翻譯 | 見 pickleball-guide-page 同名列；另斷言 `/` 不含中文 `tour.closingTitle` 純文字、`/en` 不含英文 `tour.closingTitle` 純文字 | E2E 驗收（合併前 gate） | e2e |
| `關閉 JavaScript 時英文互動體驗的伺服器輸出為英文，且 HTML 不含指南散文` | 首頁與互動體驗頁的 HTML 只含該頁的翻譯 | 見 tour-experience 同名列；`/tour` 的 HTML 不含中文 `guide.court.p1` 純文字前 40 字元另由同檔同一條 test 以 `request.get("/tour")` 斷言 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 指南的中文資料模組為逐檔永久允許項目

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `指南的中文資料模組為 10 個逐檔永久允許項目` | 中文資料模組為 10 個逐檔永久項目 | 允許清單中 `path` 以 `nextjs-pickball/data/guide/` 開頭的項目 → `path` 集合恰為 10 個檔、沒有以 `/` 結尾者、`removeIn` 皆為 `null`；以清單的涵蓋判定函式（或同等邏輯）檢查 `data/guide/brands.en.ts`、`data/guide/skillLevels.en.ts`、`data/guide/guide-data.ts` 不被涵蓋 | RED：`data/guide/` 仍為目錄項目 | unit |
| `允許清單沒有待 i18n-guide-tour 移除的項目` | 沒有待本 change 移除的項目 | 沒有項目 `removeIn === "i18n-guide-tour"`；`app/[locale]/page.tsx`、`components/guide/Hero.tsx`、`components/tour/stages/ClosingStage.tsx` 不被任何項目涵蓋 | regression guard：7.3 與刪除最後三個 tour 逐檔項目同一個 commit，加入即綠（誠實標註；7.3 的紅燈來自 `tour/page.en.test.tsx` 與既有 `hardcodedHan.test.ts`） | unit |

### Requirement: 翻譯的 rich text 標籤兩語系一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `每個 key 在兩個語系使用相同的 rich text 標籤` | 每個 key 的標籤集合相同 | 走訪兩檔葉節點，以 `/<\/?([a-zA-Z][\w-]*)>/g` 取標籤名集合 → 每個 key 兩語系集合相等，不等者以 `key：zh-TW {…} / en {…}` 列出；`home.heroTitle` 在兩語系都存在且標籤集合為 `{accent}`（非空轉錨點，指定本棒自己的 key） | RED：`home` namespace 尚不存在，`home.heroTitle` 斷言失敗。一致性部分在 L5 加入 `players.form.levelsHint`（`<link>`、`<srOnly>`，兩語系相同）後加入即綠，故紅燈只來自本棒 key 的斷言 | unit |

## 合併前 gate 補測（不對應 Scenario）

合併前全瀏覽器 gate 由既有 `quiz.spec.ts` 抓到首頁 console 缺 key 錯誤（開發模式的程式碼品質問題，非使用者可見行為，不新增 Scenario），補測如下：

| Test name | Assertion | Why first | Tier |
|-----------|-----------|-----------|------|
| `<locale> 語系的 <Section> 傳給比較表的每個元素儲存格都帶 key`（`zh-TW`／`en` × `CourtSection`、`MaterialsSection`、`SpecsSection`、`TwMarketSection`，共 8 個；檔案 `nextjs-pickball/components/guide/comparison-table-keys.test.tsx`） | 以 `vi.mock` 攔截傳給 `ComparisonTable` 的 `rows`，恰攔到一次；每個為 React 元素的儲存格 `key` 不為 `null` | RED `ef0154b5`：6 failed／2 passed（Court 只有字串為綠） | unit |

## 指令驗收

不屬任何 Scenario、由 leader 或 coordinator 以指令確認的項目（tasks.md 以「驗收（指令）C<n>」引用）。

| 編號 | 項目 | 通過條件 | 執行者 |
|---|---|---|---|
| C1 | 基線 | 1.1 的 `pnpm test`、三段型別檢查、lint、`playwright test --list`、build 路由表記入 environment.md | leader |
| C2 | 對齊 `main` | 1.2 清單逐項完成，結果記入 design Open Questions | leader |
| C3 | Context7 查證 | 1.3 五項結論記入 design Open Questions 第 6 點 | leader |
| C4 | 型別與 lint | `pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` exit 0；`nextjs-pickball lint` 0 errors、warning 不多於 C1 | leader |
| C5 | 全套單元測試 | 三個 workspace 全綠；前端檔數＝C1＋16（含合併前 gate 補測），後端與核心檔數不變 | leader |
| C6 | build 路由表 | 清 `.next` 後 `pnpm build` exit 0；`/[locale]`、`/[locale]/tour` 兩語系皆為 ●，其餘與 C1 相同 | leader |
| C7 | 範圍 | `git diff main --stat` 既有測試檔 0 變動；`pnpm-lock.yaml`、`**/package.json`、`openspec/specs`、`openspec/schemas`、`docs`、`i18n-runbook-l1-l9.md` 無 diff；`messages/en.json` 不含中日韓字元 | leader |
| C8 | E2E 載入 | `playwright test --list tests/e2e/i18n/guide.spec.ts tests/e2e/i18n/tour.spec.ts` 列出 12 條，全在 `i18n` project | leader |
| C9 | 範圍登記 | 閱讀 `i18n/client-namespaces.ts`：範圍與成員和 delta「登記的範圍」Scenario 一致（含其他棒已合併的範圍）；`app/[locale]/page.tsx`、`tour/page.tsx` 以 `pickMessages(…, CLIENT_NAMESPACES.home／tour)` 包住內容 | leader |
| C10 | 中文資料模組不變 | `git diff main -- nextjs-pickball/data/guide/*.ts nextjs-pickball/data/tour` 無輸出 | leader |
| C11 | client bundle | C6 的 build 後，以 `grep -rlF` 搜尋中文與英文 `shotTerms[0].description` 於 `nextjs-pickball/.next/static/chunks` 皆無命中（對照：在 `main` 的 build，中文值有命中；記錄兩者結果） | leader |
| C12 | preview curl 矩陣 | 最終 HEAD、OpenNext preview（:8790，後端 :8787）：見 tasks 10.8 | coordinator |
| C13 | 全瀏覽器 gate | verify 收斂後的最新 HEAD 雙鎖跑八個 project；`i18n` project 含本 change 12 條全綠 | coordinator |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)（本專案以中文 it 名稱為慣例，與 spec 驗收錨點逐字一致）
