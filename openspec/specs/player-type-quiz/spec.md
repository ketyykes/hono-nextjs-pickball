# player-type-quiz Specification

## Purpose

提供輕鬆的球友類型測驗：以八個球場情境歸類為六種廚房人格，每一型有可分享的固定網址結果頁，並明確標示純屬趣味、不是實力評分。

## Requirements

### Requirement: 由作答結果算出球友類型

`nextjs-pickball/lib/quiz/player-type.ts` 的 `resolvePlayerType(answers)` SHALL 只依 8 題所選的選項索引（0～2）算出六型之一，相同作答 MUST 得到相同結果。每個選項有主要與次要傾向，分別得 2 分與 1 分，總分最高者為結果；同分時 MUST 由最後一題往前比，留下在該題得分較高者。每題三個選項合計 MUST 涵蓋六型各一次，且每一型在 8 題中恰有 4 次主要、4 次次要，讓每一型的機會接近。

#### Scenario: 題目權重平衡

- **WHEN** 走訪 `TYPE_QUESTIONS`
- **THEN** 共 8 題、每題 3 個選項；每題選項的主要與次要傾向合起來恰為六型各一次；每一型的主要、次要傾向各出現 4 次
- **驗收**：`nextjs-pickball/lib/quiz/player-type.test.ts`，it 名稱「每題的三個選項涵蓋六型各一次，每一型主要與次要傾向各四次」

#### Scenario: 每一型都抽得到且占比不極端

- **WHEN** 窮舉 3 的 8 次方共 6,561 種作答呼叫 `resolvePlayerType`
- **THEN** 六型都出現，每一型的占比介於 12% 與 22%
- **驗收**：`nextjs-pickball/lib/quiz/player-type.test.ts`，it 名稱「窮舉所有作答時六型都會出現且占比介於 12% 與 22%」

#### Scenario: 總分最高者為結果

- **WHEN** 分別以 8 題全選第二個選項、全選第三個選項呼叫
- **THEN** 依序為 `headChef`（7 分）、`dishwasher`（8 分）
- **驗收**：`nextjs-pickball/lib/quiz/player-type.test.ts`，it 名稱「主要傾向得兩分、次要傾向得一分，總分最高者為結果」

#### Scenario: 同分時由最後一題往前比

- **WHEN** 以 `[0,0,0,0,0,0,0,0]`（`blowtorch` 與 `pizzaTosser` 同為 7 分，第 8 題只有後者得分）與 `[1,0,0,1,0,0,0,0]`（`slowCooker` 與 `secretSauce` 同為 5 分，第 8 題兩者都沒得分，第 7 題只有後者得分）呼叫
- **THEN** 依序為 `pizzaTosser`、`secretSauce`
- **驗收**：`nextjs-pickball/lib/quiz/player-type.test.ts`，it 名稱「同分時由最後一題往前比，留下得分較高的型別」

#### Scenario: 網址代號與型別對應

- **WHEN** 讀取 `PLAYER_TYPE_SLUGS`，並以每個代號與 `no-such-type`、空字串、`toString` 呼叫 `playerTypeFromSlug`
- **THEN** 代號依序為 `slow-cooker`、`blowtorch`、`pizza-tosser`、`secret-sauce`、`dishwasher`、`head-chef`；每個代號都對回原型別，其餘三個回傳 `null`
- **驗收**：`nextjs-pickball/lib/quiz/player-type.test.ts`，it 名稱「網址代號與型別互相對應，未知代號回傳 null」

#### Scenario: 最佳搭檔與指南段落

- **WHEN** 走訪 `PLAYER_TYPE_PROFILES`
- **THEN** 每一型的最佳搭檔都不是自己，且對方的最佳搭檔就是該型；每個 `guideAnchor` 都是兩語系 `tocItems` 的 `id`
- **驗收**：`nextjs-pickball/lib/quiz/player-type.test.ts`，it 名稱「最佳搭檔兩兩互為搭檔，指南段落存在於兩語系目錄」

### Requirement: 球友類型測驗的作答流程

`/quiz/type` SHALL 一次顯示一題，選擇後立即到下一題，並提供「上一題」回到前一題重新選擇；第一題時 SHALL NOT 顯示「上一題」。選完第 8 題 MUST 以前進過場導向該型別的結果頁，且只導向一次。換題後焦點 MUST 移到新題目的標題，首次載入時 SHALL NOT 移動焦點。選擇後 300ms 內 MUST NOT 接受下一次選擇；瀏覽器由快取還原頁面時 MUST 從第 1 題重新開始。作答 SHALL 只留在記憶體，SHALL NOT 寫入瀏覽器儲存、網址或送往伺服器。

#### Scenario: 選擇後到下一題

- **WHEN** 渲染 `PlayerTypeQuiz` 並選擇第 1 題的任一選項
- **THEN** 題號由「第 1 題，共 8 題」變為「第 2 題，共 8 題」，顯示第 2 題的題目與三個選項；名稱為「測驗進度」的進度條由 0 變為 1，最大值為 8；「上一題」由沒有變為有
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeQuiz.test.tsx`，it 名稱「選擇後直接到下一題並更新題號與進度」

#### Scenario: 回上一題重新選擇

- **WHEN** 第 1 題選第一個選項，按「上一題」，再把 8 題都選第二個選項
- **THEN** 按下後回到第 1 題且進度為 0；最後導向 `/quiz/type/head-chef`，先前的選擇不計入
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeQuiz.test.tsx`，it 名稱「按上一題後可重新選擇，先前的選擇不計入結果」

#### Scenario: 選完導向結果頁

- **WHEN** 8 題都選第一個選項，再點一次第 8 題的選項
- **THEN** 只導向一次 `/quiz/type/pizza-tosser`，過場類型為 `nav-forward`；`role="status"` 顯示 `quiz.type.loadingResult`；選項以 `aria-disabled` 標示停用且不以 `opacity` 淡化，沒有「上一題」；`localStorage` 與 `sessionStorage` 沒有任何資料
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeQuiz.test.tsx`，it 名稱「選完最後一題後只導向一次對應的結果頁且不保存作答」

#### Scenario: 連點兩下

- **WHEN** 在第 7 題的同一位置連點兩下
- **THEN** 停在第 8 題，沒有導向結果頁，選項為 `aria-disabled`；300ms 後可以選擇
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeQuiz.test.tsx`，it 名稱「換題後立即再點不會選到下一題」

#### Scenario: 由快取還原

- **WHEN** 選完 8 題後，瀏覽器由往返快取還原頁面
- **THEN** 回到第 1 題且可以作答；不是由快取還原時不受影響
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeQuiz.test.tsx`，it 名稱「瀏覽器由快取還原已完成的測驗時從第一題重新開始」

#### Scenario: 焦點

- **WHEN** 以 React 的 `StrictMode` 渲染；選擇第 1 題的選項；再按「上一題」
- **THEN** 載入時焦點不在測驗內容內；後兩次操作後，焦點都在目前題目的 level 2 標題
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeQuiz.test.tsx`，it 名稱「首次載入不移動焦點，換題後焦點移到題目標題」

#### Scenario: E2E 完整流程

- **GIVEN** 前後端 dev server 皆已啟動，系統分享設為不支援
- **WHEN** 在 `/quiz` 點球友類型測驗的連結，8 題都選第一個選項（途中按一次「上一題」並重選）；在結果頁按「分享給球友」；點最佳搭檔；按「我也要測」
- **THEN** 結果頁網址以 `/quiz/type/pizza-tosser` 結尾，標題為「甩餅師傅型」；複製的內容為分享文字換行加該頁網址；搭檔頁為「洗碗機型」；最後回到第 1 題；hydration、console 與 page error 皆為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-type-quiz.spec.ts`，test 名稱「從測驗頁進入球友類型測驗，完成後看結果、分享並前往搭檔型別」（E2E 驗收，合併前 gate）

### Requirement: 球友類型測驗頁與結果頁

`/quiz/type` 與六個 `/quiz/type/<代號>` SHALL 在兩語系都是靜態頁，各以恰一個 `main` 包住內容，並顯示 `typeQuiz.disclaimer`，說明純屬趣味、不是實力評分。結果頁 MUST 依序有型別名稱、標語、打法特徵、強項、可加強處、最佳搭檔（連到該型別的結果頁）、分享、「我也要測」與指南段落連結。六型以外的代號 MUST 回應 404。測驗與結果頁 SHALL NOT 顯示作答統計，也 SHALL NOT 影響對戰分配的名單與強度分數。

#### Scenario: 測驗頁結構

- **WHEN** 以 `zh-TW` 與 `en` 渲染 `/quiz/type`
- **THEN** 恰有一個 `main`，內含 level 1 標題、說明、趣味說明與第 1 題的題目和三個選項，皆為該語系的 `typeQuiz` 值；英文畫面文字不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type/page.test.tsx`，it 名稱「測驗頁以 main 包住標題、說明、趣味說明與第一題」

#### Scenario: 結果頁內容

- **WHEN** 以兩個語系渲染六個結果頁
- **THEN** 每頁恰有一個 `main`；level 1 標題為型別名稱；level 2 標題依序為場上的你、招牌菜、還差一點鹽、最佳搭檔（該語系的 `typeQuiz` 值）；標語、三段說明、搭檔理由與趣味說明都在畫面上；搭檔連結的名稱與 `href` 為搭檔型別，指南連結的 `href` 為 `/#<guideAnchor>`；英文畫面文字不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type/[slug]/page.test.tsx`，it 名稱「六型的結果頁顯示特徵、強項、可加強處、最佳搭檔與趣味說明」

#### Scenario: 只有六型的代號有效

- **WHEN** 呼叫結果頁的 `generateStaticParams`、讀取 `dynamicParams`，並以代號 `no-such-type` 呼叫 `generateMetadata` 與頁面元件
- **THEN** 前兩者為六個代號與 `false`；後兩者皆丟出 Next 的找不到頁面錯誤
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type/[slug]/page.test.tsx`，it 名稱「結果頁只預產六型，未知代號為找不到頁面」

#### Scenario: E2E 未知代號為 404

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/quiz/type/no-such-type`
- **THEN** 回應狀態碼為 404，並顯示既有 404 頁的標題
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-type-quiz.spec.ts`，test 名稱「不存在的型別代號顯示 404 頁」（E2E 驗收，合併前 gate）

#### Scenario: 建置後為靜態頁

- **WHEN** 清除 `nextjs-pickball/.next` 後建置前端
- **THEN** 路由表的 `/[locale]/quiz/type` 與 `/[locale]/quiz/type/[slug]` 皆標示 ●；前者預產 2 頁、後者 12 頁
- **驗收**：tasks.md §7 的 build 紀錄（指令驗收）

#### Scenario: 英文版在手機寬度

- **GIVEN** 視窗 375 × 667
- **WHEN** 開啟 `/en/quiz/type` 並作答 8 題，再逐一開啟六個英文結果頁
- **THEN** 作答中與每個結果頁移除 navbar 後的 `body` 文字不命中 `CJK_PATTERN`，且皆無水平捲動；分享內容的網址為 `/en/quiz/type/<代號>`；hydration、console 與 page error 皆為 0
- **驗收**：`nextjs-pickball/tests/e2e/i18n/player-type-quiz.spec.ts`，test 名稱「英文球友類型測驗與六個結果頁皆為英文且手機寬度不溢出」（E2E 驗收，合併前 gate）

### Requirement: 球友類型頁開放搜尋並各有標題與描述

`/quiz/type` 與六個結果頁 SHALL 對搜尋引擎開放索引、列入 `nextjs-pickball/i18n/seo.ts` 的 `PUBLIC_PATHS` 並宣告自己語系的主要網址，因此也列入網站地圖。標題與描述 MUST 經 `pageMetadata` 取自 `typeQuiz` 與 `playerTypes.<型別>`；結果頁的標題 MUST 含型別名稱，描述 MUST 以該型別的標語開頭。

#### Scenario: 測驗頁的標題與描述

- **WHEN** 以兩個語系呼叫 `/quiz/type` 的 `generateMetadata`
- **THEN** `title` 依序為「你是哪一型球友？ | 匹克球指南」「What's Your Pickleball Type? | Pickleball Guide」；`description` 為該語系的 `typeQuiz.metaDescription`；`alternates.canonical` 為該語系的正式網址；不含 `robots` 與 `openGraph`
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type/page.test.tsx`，it 名稱「測驗頁的標題、描述與主要網址依語系產生且開放索引」

#### Scenario: 結果頁的標題與描述

- **WHEN** 以兩個語系、六個代號呼叫結果頁的 `generateMetadata`
- **THEN** 12 個標題互不相同，各以該型別的名稱開頭；描述以該型別的標語開頭；主要網址為該語系該代號的正式網址；不含 `robots` 與 `openGraph`；英文值不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type/[slug]/page.test.tsx`，it 名稱「結果頁的標題、描述與主要網址依語系與型別產生且開放索引」

#### Scenario: 列入公開頁清單與網站地圖

- **WHEN** 列出 `app/[locale]/` 下的頁面檔（結果頁以其 `generateStaticParams` 展開為六個路由）與 `PUBLIC_PATHS`，並呼叫 `app/sitemap.ts` 的預設匯出
- **THEN** 七個路由都屬於公開頁；網站地圖含其中英文正式網址各一筆，總數為 34
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「每個頁面檔都列為公開頁或不索引的頁面」；`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」

### Requirement: 球友類型結果可分享

結果頁 SHALL 提供「分享給球友」按鈕，內容為 `typeQuiz.shareText`（型別名稱與標語）與目前語系的結果頁網址，SHALL NOT 含作答內容、個人資料或 emoji。裝置支援系統分享時 MUST 使用系統分享，不支援或失敗時複製到剪貼簿；結果以 `role="status"` 告知，使用者取消時 SHALL NOT 顯示失敗。分享進行中按鈕 MUST 以 `aria-disabled` 標示而不用 `disabled`（避免失去焦點），再按 SHALL NOT 重複分享。

#### Scenario: 系統分享

- **GIVEN** 瀏覽器支援系統分享
- **WHEN** 以 `slug` 為 `dishwasher` 渲染 `PlayerTypeActions` 並按分享
- **THEN** 系統分享被呼叫 1 次，內容為傳入的文字與 `<origin>/quiz/type/dishwasher`；剪貼簿未被寫入；狀態區為空；分享結束前按鈕為 `aria-disabled="true"`、沒有 `disabled`、不以 `opacity` 淡化，再按不會重複呼叫，結束後恢復
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeActions.test.tsx`，it 名稱「支援系統分享時送出文字與結果頁網址」

#### Scenario: 不支援時複製

- **GIVEN** 瀏覽器不支援系統分享
- **WHEN** 按分享
- **THEN** 寫入剪貼簿的內容為文字換行加網址；狀態區顯示 `quiz.type.shareCopied`
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeActions.test.tsx`，it 名稱「不支援系統分享時複製文字與網址並提示」

#### Scenario: 取消與失敗

- **WHEN** 系統分享以 `AbortError` 結束；另一次為不支援系統分享且剪貼簿寫入失敗
- **THEN** 前者狀態區為空、未寫入剪貼簿，按鈕恢復可按；後者顯示 `quiz.type.shareFailed`
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeActions.test.tsx`，it 名稱「取消分享時不提示，無法複製時提示改用網址列」

#### Scenario: 英文語系的分享

- **GIVEN** 測試語系為 `en`，瀏覽器不支援系統分享
- **WHEN** 渲染並按分享
- **THEN** 網址以 `/en/quiz/type/dishwasher` 結尾；按鈕、狀態與「我也要測」連結皆為英文，不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/components/quiz/PlayerTypeActions.test.tsx`，it 名稱「英文語系下按鈕與提示為英文且網址帶語系前綴」
