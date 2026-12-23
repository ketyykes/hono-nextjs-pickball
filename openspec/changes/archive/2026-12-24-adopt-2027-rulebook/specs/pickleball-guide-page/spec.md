# pickleball-guide-page Delta: adopt-2027-rulebook

## RENAMED Requirements

- FROM: `### Requirement: 指南的規則敘述與 2026 USA Pickleball 規則書一致`
- TO: `### Requirement: 指南的規則敘述與 USA Pickleball 規則書一致`

## MODIFIED Requirements

### Requirement: 首頁的英文語系呈現

`/en` 首頁 SHALL 以英文呈現 Hero（標章、標題、副標、三項統計、互動體驗 CTA）、目錄列、三個 Part 標題、13 個段落（標籤、標題、散文、表格、提示卡）、結論與頁尾，以及所有無障礙名稱（球場示意圖、價位星級）；英文譯名依 runbook 術語表。段落散文取自 `guide` namespace、Hero 與目錄標籤取自 `home` namespace、列表與表格內容取自英文資料模組。英文版擊球術語卡片只顯示英文名稱與說明，SHALL NOT 顯示中文名稱列。中文首頁除 Scenario「中文首頁逐字不變」列出的項目外，SHALL 與變更前逐字相同（含空白、全形標點、強調範圍與無障礙名稱）。其他 Requirement 寫明的中文文案（如 `PriceStars` 的 `aria-label`、擊球術語「畫面上三者皆可見」、Part 03 標題與好習慣段的標語）指 `zh-TW` 語系，英文依本 Requirement。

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
- **THEN** 與快照完全相同；快照只隨「指南的規則敘述與 USA Pickleball 規則書一致」的勘誤、「結語的下一步入口」、「雙打發球輪轉互動」、「計分段落的報分練習入口」、「首頁前往規則速查表的入口」、犯規段落前往常見爭議頁的入口與好習慣段落前往練習菜單的入口更新，差異限於勘誤內容（含「球擊中身體」加註「握拍的手除外」）、七個入口的文字，以及互動區的文字與球場圖的無障礙名稱；強調片段不變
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

### Requirement: 指南資料每語系一個模組並以結構一致性綁住

`nextjs-pickball/data/guide/` 的 10 個中文資料模組 SHALL 原地保留、匯出不變，內容除「指南的規則敘述與 USA Pickleball 規則書一致」列出的勘誤外不變；英文版 SHALL 放在同目錄的 `<模組>.en.ts`，匯出名加 `En`，型別只以 `import type` 取自中文模組（可省略中文專屬欄位）。兩語系 SHALL 筆數與順序相同，識別欄位（目錄 id、術語英文名）、星級、推薦標記與數值欄位相同；英文模組 SHALL NOT 含中日韓字元或金額字樣。資料 SHALL 只在 server 端經 `data/guide/guide-data.ts` 的 `getGuideData(locale)` 選取；client 元件 SHALL NOT 匯入指南資料模組，唯一例外是 `TocBar` 匯入兩語系的 `tocItems`。

#### Scenario: 兩語系的筆數、順序與識別欄位一致

- **WHEN** 逐一比對本 change 新增的 9 組中英資料模組（`skillLevels` 由 L5 的 `data/guide/skillLevels.en.test.ts` 綁住，不重複比對）
- **THEN** 每組筆數與順序相同；`tocItems` 的 id、`shotTerms` 的英文名、`brands`／`paddleMaterials`／`twMarketPrices` 的 `priceStars`、各表的 `recommended` 與數值欄位、表頭欄數皆相同；每個英文模組指向中文模組的匯入皆為 `import type`
- **驗收**：`nextjs-pickball/data/guide/bilingual.test.ts`，it 名稱「英文資料模組與中文版的筆數、順序與識別欄位一致」「英文資料模組只以型別匯入中文模組」

#### Scenario: 英文資料模組不含中日韓字元與金額

- **WHEN** 走訪本 change 新增的 9 個英文模組匯出的所有字串；並以既有金額守門掃描 `data/guide` 頂層原始碼（`.en.ts` 與中文模組同層，自動納入）
- **THEN** 沒有字串含中日韓字元；`Kitchen` 一律首字大寫；沒有檔案命中 `/NT\$|US\$|NTD|TWD|USD/`
- **驗收**：`nextjs-pickball/data/guide/bilingual.test.ts`，it 名稱「英文資料模組不含中日韓字元」「英文資料模組的 Kitchen 一律首字大寫」；既有 `nextjs-pickball/data/guide/priceStars.test.ts`，it 名稱「guide 原始碼（資料檔、元件、首頁）不得殘留金額字樣」（既有，不改）

#### Scenario: 依語系選取資料

- **WHEN** 以 `zh-TW` 與 `en` 呼叫 `getGuideData`
- **THEN** 分別回傳中文與英文模組的同一個物件參照（不複製、不轉換）
- **驗收**：`nextjs-pickball/data/guide/guide-data.test.ts`，it 名稱「依語系回傳對應語系的指南資料」

#### Scenario: client 元件不匯入指南資料

- **WHEN** 掃描 `components/guide/**` 與 `components/tour/**` 中以 `"use client"` 開頭的非測試檔
- **THEN** 只有 `components/guide/TocBar.tsx` 以值匯入 `@/data/guide/tocItems` 與 `@/data/guide/tocItems.en`；其他檔案沒有任何以值匯入 `@/data/guide/` 的敘述（`import type` 不計）
- **驗收**：`nextjs-pickball/components/guide/client-data-imports.test.ts`，it 名稱「client 元件不匯入指南資料模組（目錄列除外）」

#### Scenario: 英文段落顯示英文資料

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染品牌、台灣市場、材質、規格、場地、廚房、好習慣、實力分級等資料驅動段落
- **THEN** 列表與表格內容取自英文模組（例如品牌名為 `JNICE`、表頭為英文、該做與不該做各 10 條英文）
- **驗收**：`nextjs-pickball/components/guide/sections.en-data.test.tsx`，it 名稱「英文語系的資料驅動段落顯示英文資料」

#### Scenario: 頁面 HTML 只含當前語系的資料

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/` 與 `/en` 的 HTML
- **THEN** `/en` 不含中文 `shotTerms` 第一則的說明；`/` 不含英文 `shotTerms` 第一則的說明
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯」（E2E 驗收，合併前 gate）

### Requirement: 球場示意圖的左右發球區

首頁球場示意圖（`nextjs-pickball/components/guide/CourtDiagram.tsx`）的發球區標籤 SHALL 以該半場球員面向球網的方向區分左右，與 USA Pickleball 規則書圖 3-1 一致：下半場的右發球區在中線右側、左發球區在中線左側；上半場相反。同名的兩個發球區因此 SHALL 互為對角（7.E：發球須落在對角的發球區）。

#### Scenario: 下半場的右發球區在中線右側

- **WHEN** 渲染 `CourtDiagram`，取球網以下的兩個發球區標籤
- **THEN** 「右發球區」的水平位置在中線右側，「左發球區」在中線左側
- **驗收**：`nextjs-pickball/components/guide/CourtDiagram.test.tsx`，it 名稱「下半場的右發球區在中線右側、左發球區在左側」

#### Scenario: 上半場的左右與下半場相反

- **WHEN** 渲染 `CourtDiagram`，取球網以上的兩個發球區標籤
- **THEN** 「右發球區」的水平位置在中線左側，「左發球區」在中線右側
- **驗收**：`nextjs-pickball/components/guide/CourtDiagram.test.tsx`，it 名稱「上半場面向球網時左右相反，同名發球區互為對角」

### Requirement: 指南的規則敘述與 USA Pickleball 規則書一致

首頁指南（`guide` namespace 與 `data/guide/{brands,kitchenMyths}{,.en}.ts`）下列內容 SHALL 中英同步，規則敘述與 2027 年版 USA Pickleball Official Rulebook 一致、器材與品牌敘述與規則書及品牌官方資料一致，且 SHALL NOT 再出現已勘誤說法。適用的 key 與正確說法由以下 Scenario 逐項列出：`starter.tip`、JOOLA 的 `origin`、`scoring.p1`、`scoring.tip`、`scoring.calloutRule`、`serve.p1`～`serve.p3`、`serve.tip`、`kitchen.p2`、`fouls.p1`、`fouls.p2`、`fouls.serveFaults`、`fouls.otherFaults`、廚房迷思「球拍不能伸入廚房上空」。勘誤 SHALL NOT 改變 key 集合與 rich text 標籤。

#### Scenario: 器材與品牌敘述正確

- **WHEN** 讀取兩語系的 `guide.starter.tip`、`guide.twMarket.tip`，以及 `brands`、`brandsEn` 中 JOOLA 的 `origin`
- **THEN** `starter.tip` 寫室內球孔洞較大、室外球孔洞較小且較多（英文含 `indoor balls have larger holes` 與 `outdoor balls have smaller, more numerous holes`），不再出現相反的舊說法；JOOLA 的 `origin` 分別為美國國旗加「美國（源自德國桌球品牌）」與美國國旗加 `USA (originally a German table tennis brand)`；`twMarket.tip` 仍稱 JOOLA 為美國品牌
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「starter.tip 室內球孔洞較大、室外球孔洞較小」「JOOLA 產地兩語系皆為美國並註明源自德國桌球品牌」

#### Scenario: 計分敘述正確

- **WHEN** 讀取兩語系的 `guide.scoring.p1` 與 `guide.scoring.tip`
- **THEN** `scoring.p1` 寫明接球方贏得回合不得分，並區分單打、雙打第一發球員與第二發球員的結果，且以「發球員」失去發球權為主詞，不再出現「只是拿回發球權」與 `wins back the serve`；`scoring.tip` 寫明決勝分同樣由回合勝方取得、屬選擇性規則且錦標賽由主辦單位決定是否採用，並寫明報分只報兩個數字、雙打每次換邊前只有一位發球員（英文 `called as two numbers`、`only one player serves before each side out`），不再出現「暫行規則」與 `provisional`、「決勝分仍須由發球方取得」「僅限部分錦標賽」與 `must still be won by the serving side`、`only in some tournaments`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「scoring.p1 接球方贏得回合不得分且結果依單打與雙打發球員而定」「scoring.tip 拉力計分的決勝分不限發球方且屬選擇性規則」「scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員」

#### Scenario: 發球敘述正確

- **WHEN** 讀取兩語系的 `guide.serve.p1`、`serve.p2`、`serve.p3`、`serve.tip`
- **THEN** `serve.p1` 以「不像網球有第二發」說明只有一次發球機會（不再出現「沒有「第二發」」與 `there is no second serve`），把下手方式限定為凌空發球的要求，三項限制為球拍呈明顯向上弧線、球不得高於腰部、拍頭最高點不得高於手腕關節最高處，不再出現「匹克球的發球必須以」「手臂揮動」「擊球點必須低於腰部」與 `Every pickleball serve must be hit`、`the arm must swing`、`contact must be below the waist`；`serve.p2` 以擊球瞬間判定並要求至少一腳著地，不再出現「踏出邊線及中線的延長線外」與 `When serving, at least one foot must be behind the baseline`；`serve.p3` 中文為「每局開始時」「發球員與隊友互換」，不再出現「每場比賽開始時」「雙方互換」；`serve.tip` 寫明彈跳次數不限，不再出現「彈跳一次」與 `bounce once`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「serve.p1 下手方式與三項限制只適用凌空發球」「serve.p2 發球站位只在擊球瞬間判定且至少一腳著地」「serve.p3 每局開始且由發球員與隊友互換位置」「serve.tip 落地發球彈跳次數不限」

#### Scenario: 動量規則敘述正確

- **WHEN** 讀取兩語系的 `guide.kitchen.p2`
- **THEN** 內容寫明動量犯規以截擊產生的動量結束為限，並說明動量未結束是尚未恢復平衡與控制、且仍朝廚房移動（英文 `before you regain your balance and control or stop moving toward the Kitchen`），不再出現「甚至比賽已結束」「沒有時間限制」與 `the game is over`、`there is no time limit`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「kitchen.p2 動量犯規以動量結束為限」

#### Scenario: 雙彈跳後可截擊的時機正確

- **WHEN** 讀取兩語系的 `guide.fouls.p1`
- **THEN** 中文寫明前兩拍回球是「接球方回發球、發球方打第三拍」，且「從第四拍開始」才可以選擇截擊，不再出現「從第三拍開始」；英文維持 `the first two shots of every rally (the serve and the return) must bounce before they are hit`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「fouls.p1 發球與回發球落地後，從第四拍起才可以截擊」

#### Scenario: 犯規後果敘述正確

- **WHEN** 讀取兩語系的 `guide.fouls.p2`
- **THEN** 發球方犯規時以「發球員」失去發球權為主詞，並區分單打或雙打第二發球員換邊、雙打第一發球員換隊友（英文 `the server loses the serve`、`the serve passes to their partner`），與 `scoring.p1` 用語一致；接球方犯規則發球方得一分；不再出現「發球方犯規則失去發球權」「換下一位發球員」與 `it loses the serve`、`the serve passes to the next server`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「fouls.p2 發球方犯規時由發球員失去發球權」

#### Scenario: 沒有報分的發球

- **WHEN** 讀取兩語系的 `guide.scoring.calloutRule` 與 `guide.fouls.serveFaults`
- **THEN** `scoring.calloutRule` 寫明邊報分邊發球是犯規，完全沒有報分就發球不算犯規、對方回發球前任何球員都可以喊停重打、沒有人喊停或這一球已結束則結果照算；`fouls.serveFaults` 列出邊報分邊發球；兩者不再出現「未唱報」與 `without calling it is a fault`、`failing to call`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「沒有報分就發球不算犯規，邊報分邊發球才是」

#### Scenario: 廚房上空與干擾對手

- **WHEN** 讀取兩語系廚房迷思的第 3 筆與英文 `guide.fouls.otherFaults`
- **THEN** 廚房迷思寫明人與身上、手上的東西都不可碰到廚房，不再只提腳；`otherFaults` 以 `distracting an opponent` 稱呼干擾對手，不使用規則書中指場外干擾的 `hinder`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「廚房上空可以截擊的條件包含身上與手上的東西，英文以 distracting 稱呼干擾對手」
