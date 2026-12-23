# daily-quiz Specification

## Purpose

每日規則挑戰（`/quiz/daily`）：每天一組五題、同一天所有人題目相同，只作答一次。規範換日與出題方式、作答進度與連續天數的保存、結果頁與分享內容。題庫與一般隨堂測驗由 `quiz` 規範。

## Requirements

### Requirement: 每日挑戰編號依台北時間換日

`nextjs-pickball/lib/quiz/daily/challenge.ts` 的 `getChallengeNumber(now)` SHALL 以台北時間（UTC+8）的日期決定挑戰編號：2026-12-21 為第 1 號，之後每過一次台北時間午夜加 1，與裝置時區無關。早於第 1 號的時間 MUST 回傳 1。

#### Scenario: 台北時間午夜換日

- **WHEN** 以台北時間 2026-12-21 00:00:00、2026-12-21 23:59:59.999、2026-12-22 00:00:00、2027-01-01 00:00:00，以及早於起始日的 2026-12-20 12:00:00 呼叫 `getChallengeNumber`
- **THEN** 依序回傳 1、1、2、12、1；以 UTC 寫法 `2026-12-21T16:00:00Z` 呼叫時回傳 2
- **驗收**：`nextjs-pickball/lib/quiz/daily/challenge.test.ts`，it 名稱「挑戰編號依台北時間午夜換日」

### Requirement: 同一天全站題目與選項順序相同

`getDailyQuestions(bank, challengeNumber)` SHALL 只依題庫與挑戰編號決定 5 題、題序與選項順序，相同輸入 MUST 得到相同結果，SHALL NOT 使用 `Math.random`、時間或裝置資訊。題庫每 `floor(題數 / 5)` 天為一輪，同一輪內的題目 MUST NOT 重複。client 端的每日挑戰模組（`lib/quiz/`、`components/quiz/`、`app/[locale]/quiz/daily/DailyQuizClient.tsx`）SHALL NOT 以值匯入 `data/quiz/` 下的模組。

#### Scenario: 同一編號的題目與選項順序固定

- **GIVEN** 檔內 25 題測試題庫 `q01`～`q25`（編號為 5 的倍數者為是非題，其餘為四個選項、正解索引 0 的單選題）
- **WHEN** 以編號 1、2、6 呼叫 `getDailyQuestions`
- **THEN** 題目 id 與洗牌後正解索引等於測試內寫死的期望值（見 test-plan）；編號 1 的選項順序亦等於期望值；是非題不帶 `options`，正解索引依 `correct` 為 0 或 1
- **驗收**：`nextjs-pickball/lib/quiz/daily/challenge.test.ts`，it 名稱「同一編號的題目與選項順序固定」

#### Scenario: 五天輪完題庫且不重複

- **WHEN** 以同一份 25 題題庫取編號 1～5、6～10 的題目
- **THEN** 兩段各 25 題的 id 皆不重複且涵蓋整份題庫；兩段的題目順序不同
- **驗收**：`nextjs-pickball/lib/quiz/daily/challenge.test.ts`，it 名稱「五天輪完題庫且不重複，下一輪順序不同」

#### Scenario: 中英題庫同一天相同

- **WHEN** 以 `QUESTION_BANK` 與 `QUESTION_BANK_EN` 取編號 1～10 的題目
- **THEN** 每一天的題目 id 與順序、洗牌後正解索引皆相同；單選題每個位置的選項在兩份原題庫中的索引相同
- **驗收**：`nextjs-pickball/lib/quiz/daily/challenge.test.ts`，it 名稱「中英題庫同一天的題目與選項順序相同」

#### Scenario: 每日挑戰的 client 模組只以型別匯入題庫

- **WHEN** 既有的題庫匯入守門測試走訪受檢檔案
- **THEN** 受檢檔案包含 `lib/quiz/daily/challenge.ts`（走訪 `lib/quiz/` 取得）與 `app/[locale]/quiz/daily/DailyQuizClient.tsx`；沒有任何以值匯入 `data/quiz/` 的宣告
- **驗收**：`nextjs-pickball/components/quiz/question-bank-imports.test.ts`，it 名稱「client 端的測驗模組只以型別匯入題庫模組」（擴大既有測試的受檢範圍並斷言包含上述兩檔，regression guard）

### Requirement: 每日挑戰頁面

系統 SHALL 提供靜態頁 `nextjs-pickball/app/[locale]/quiz/daily/page.tsx`（`/quiz/daily`、`/en/quiz/daily`）：以恰一個 `main` 包住標題、說明、紀錄保存說明與挑戰內容，題庫由伺服器端依語系選定後傳入。讀取日期與紀錄的元件 MUST 以 `ssr: false` 載入。頁面 SHALL 開放搜尋索引，標題與描述取自 `quiz.daily`，並列入 `i18n/seo.ts` 的 `PUBLIC_PATHS`、宣告自己語系的主要網址。

#### Scenario: 頁面結構與說明

- **WHEN** 以 `zh-TW` 渲染該頁
- **THEN** 恰有一個 `main`，內含 level 1 標題「每日規則挑戰」、換題時間說明與「紀錄只存在這台裝置」的說明
- **驗收**：`nextjs-pickball/app/[locale]/quiz/daily/page.test.tsx`，it 名稱「每日挑戰頁以 main 包住標題、換題說明與紀錄保存說明」

#### Scenario: 標題與描述依語系

- **WHEN** 以兩個語系呼叫該頁的 `generateMetadata`
- **THEN** `title` 依序為「每日規則挑戰 | 匹克球指南」「Daily Rules Challenge | Pickleball Guide」，`description` 為 `quiz.daily.metaDescription`；英文值不命中 `CJK_PATTERN`；回傳值不含 `robots` 與 `openGraph`；`alternates.canonical` 為該語系 `/quiz/daily` 的正式網址
- **驗收**：`nextjs-pickball/app/[locale]/quiz/daily/page.test.tsx`，it 名稱「每日挑戰頁的標題與描述依語系產生且開放索引」

#### Scenario: 列入公開頁清單與網站地圖

- **WHEN** 列出 `app/[locale]/` 下的頁面檔與 `PUBLIC_PATHS`，並呼叫 `app/sitemap.ts` 的預設匯出
- **THEN** `/quiz/daily` 屬於公開頁；網站地圖含正式站的 `/quiz/daily` 與 `/en/quiz/daily`，各恰一筆
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「每個頁面檔都列為公開頁或不索引的頁面」；`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」

#### Scenario: 建置後為靜態頁

- **WHEN** 清除 `nextjs-pickball/.next` 後建置前端
- **THEN** 路由表的 `/[locale]/quiz/daily` 標示 ●，兩個語系皆預產
- **驗收**：tasks.md §8 的 build 紀錄（指令驗收）

#### Scenario: 英文版作答與結果

- **GIVEN** 視窗 375 × 667，瀏覽器時間固定在挑戰編號 16 的那一天
- **WHEN** 開啟 `/en/quiz/daily` 並答完 5 題
- **THEN** 題目依序為英文題庫的 `getDailyQuestions(QUESTION_BANK_EN, 16)`；作答中與結果頁移除 navbar 後的 `body` 文字不命中 `CJK_PATTERN`；兩個階段皆無水平捲動；分享內容的網址以 `/en/quiz/daily` 結尾；hydration、console 與 page error 皆為 0
- **驗收**：`nextjs-pickball/tests/e2e/i18n/daily-quiz.spec.ts`，test 名稱「英文每日挑戰的作答與結果皆為英文且手機寬度不溢出」（E2E 驗收，合併前 gate）

### Requirement: 選完最後一題即記錄當天結果

每日挑戰 SHALL 在使用者選完每一題的當下保存進度，重新載入後從下一題接續，已選的答案不能重選；選完第 5 題的當下保存結果並清除當天的進度，不等「看結果」。挑戰編號 MUST 在載入時決定，作答中跨過午夜仍記為該編號。當天已有紀錄時，載入後 SHALL 直接顯示分數、錯題回顧與分享區，SHALL NOT 出題。結果頁 SHALL 以編號說明已完成的挑戰、換題時間與要重新整理，SHALL NOT 宣稱「今天」已完成；SHALL NOT 顯示「再試一次」與「只重考錯題」，其餘按鈕與 `/quiz` 相同，另提供前往 `/quiz` 練習的連結；`quiz` 規格「測驗 UI 呈現」「結果頁的只重考錯題按鈕」對「再試一次」與「只重考錯題」的規定只適用於 `/quiz`。

#### Scenario: 選完第 5 題即保存

- **GIVEN** 沒有紀錄，時間固定在編號 16 的那一天
- **WHEN** 渲染 `DailyChallenge`，第 3 題選錯、其餘選對；選完第 5 題後（尚未按「看結果」）讀取 `localStorage`，再按「看結果」
- **THEN** 按「看結果」前，`quiz:daily:v1` 的 `last.number` 已為 16、`last.choices` 為 5 個所選索引、`streak` 為 1；結果頁顯示分母 5 的分數與 1 筆錯題回顧，沒有「再試一次」「只重考錯題」，有指向 `/quiz` 的練習連結
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「選完第 5 題即保存當天結果，結果頁不提供重新作答」

#### Scenario: 當天已完成時直接顯示成績

- **GIVEN** `localStorage` 已有當天紀錄，其中 1 題答錯
- **WHEN** 渲染 `DailyChallenge`
- **THEN** 直接顯示「4 / 5」、該題的錯題回顧（題幹、當時所選的答案與正確答案）與分享按鈕；沒有進度條與選項按鈕
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「當天已完成時直接顯示成績與錯題回顧，不再出題」

#### Scenario: 答到一半重新載入

- **GIVEN** 編號 16 的那一天已選完前 3 題，其中第 3 題選錯
- **WHEN** 重新載入後答對其餘 2 題並看結果；隔天再載入
- **THEN** 重新載入後為「第 4 題，共 5 題」、進度條為 3；結果為 4 分，`last.choices` 含重新載入前所選的索引；隔天從第 1 題開始
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「答到一半重新載入時從下一題接續，已選的答案不能重選」

#### Scenario: 完成後清除進度

- **WHEN** 編號 16 的分頁答完 5 題；另一次在選第 5 題之前，已由其他分頁保存編號 17 的進度
- **THEN** 前者不再有保存的進度；後者的編號 17 進度不變
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「完成後清除當天的進度，不動較新的進度」

#### Scenario: 兩個分頁的進度

- **GIVEN** 編號 16 的分頁載入後，另一個分頁已保存同一天前 3 題的進度，第 3 題所選不同；另一次為隔天已保存編號 17 的進度
- **WHEN** 在原分頁依序選完前 4 題；另一次選完第 1 題
- **THEN** 保存的進度都不變
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「另一個分頁已保存的進度不會被改寫」「停在前一天的分頁不覆蓋今天的進度」

#### Scenario: 作答中跨過午夜

- **GIVEN** 於台北時間 2027-01-05 23:59 載入（編號 16）並答完 4 題
- **WHEN** 時間到 2027-01-06 00:01 後選完第 5 題
- **THEN** 保存的 `last.number` 為 16
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「作答中跨過午夜仍記為開始時的那一天」

#### Scenario: 跨過午夜後的換題說明

- **GIVEN** 於台北時間 2027-01-05 23:58 載入（編號 16）
- **WHEN** 於 2027-01-06 00:01 選完第 5 題並看結果；再重新載入
- **THEN** 結果頁說明「#16 完成了。台北時間每天午夜換新題目，換題後重新整理頁面就能作答。」且沒有「今天」二字；重新載入後為編號 17 的第 1 題，顯示連續 1 天
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「跨過午夜後結果頁不宣稱今天已完成，重新載入即為新題目」

#### Scenario: E2E 完成、重新整理與隔天

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器時間固定在編號 16 的那一天，系統分享設為不支援
- **WHEN** 開啟 `/quiz/daily`，第 3 題選錯後重新整理，再答對其餘 2 題並看結果，按「分享成績」；重新整理；再把時間改為隔天並重新整理，答完 5 題
- **THEN** 重新整理後從第 4 題接續；第一天的題目依序為 `getDailyQuestions(QUESTION_BANK, 16)`，複製的內容含「#16」「4/5」「■■□■■」與 `/quiz/daily` 網址且不含任何題幹；重新整理後仍為「/ 5」與 1 筆錯題回顧，沒有進度條；隔天為編號 17 的題目，開始前顯示連續 1 天，完成後為連續 2 天；hydration、console 與 page error 皆為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/daily-quiz.spec.ts`，test 名稱「完成每日挑戰後重新整理仍顯示當天成績，隔天為新題目並累積連續天數」（E2E 驗收，合併前 gate）

### Requirement: 紀錄與連續天數只存在這台裝置

紀錄 SHALL 只存在 `localStorage`，SHALL NOT 送往伺服器：`quiz:daily:v1` 為最近一次結果（編號與所選索引）、連續天數與最佳連續天數，`quiz:daily:progress:v1` 為作答中的編號與所選索引。結果頁顯示完成當時的連續天數。完成當天挑戰即累積，與分數無關：前一次為前一天時加 1，否則從 1 起算。同一天的第二次結果 MUST NOT 改寫紀錄；已有編號較新且不晚於今天的紀錄時，較舊編號的結果亦 MUST NOT 改寫。最近一次結果不是今天或昨天時，目前連續天數 MUST 視為 0。資料損壞或儲存不可用時 SHALL 視為沒有紀錄且仍可作答，SHALL NOT 丟出錯誤；只有當天所選索引對不上題組時，SHALL 視為當天尚未完成並保留先前的連續天數。

#### Scenario: 連續兩天完成

- **GIVEN** 紀錄為編號 16、連續 1、最佳 1
- **WHEN** 記錄編號 17 的結果
- **THEN** 最近一次為編號 17，連續 2、最佳 2
- **驗收**：`nextjs-pickball/lib/quiz/daily/record.test.ts`，it 名稱「前一天也完成時連續天數加一並更新最佳紀錄」

#### Scenario: 中斷後重新起算

- **GIVEN** 紀錄為編號 16、連續 4、最佳 6
- **WHEN** 記錄編號 18 的結果
- **THEN** 連續 1、最佳仍為 6
- **驗收**：`nextjs-pickball/lib/quiz/daily/record.test.ts`，it 名稱「中斷一天後從 1 起算且保留最佳紀錄」

#### Scenario: 同一天只算第一次

- **GIVEN** 紀錄已有編號 16
- **WHEN** 再記錄一筆編號 16、所選不同的結果
- **THEN** 紀錄不變
- **驗收**：`nextjs-pickball/lib/quiz/daily/record.test.ts`，it 名稱「同一天的第二次結果不改寫紀錄」

#### Scenario: 較舊的挑戰不覆蓋較新的紀錄

- **GIVEN** 紀錄為編號 17、連續 5、最佳 5
- **WHEN** 今天為編號 17 時記錄編號 16 的結果；另在今天為編號 16 時（該紀錄來自調快過的裝置時鐘）記錄編號 16 的結果；再渲染 `DailyChallenge`，於編號 16 當天載入並答完 4 題，隔天由另一個分頁寫入上述紀錄後，選完第 5 題並看結果
- **THEN** 第一次紀錄不變；第二次改為編號 16、連續 1、最佳 5；元件的情況下 `quiz:daily:v1` 不變，結果頁仍為 #16 的成績，連續天數顯示紀錄中的 5 天
- **驗收**：`nextjs-pickball/lib/quiz/daily/record.test.ts`，it 名稱「較舊的挑戰不覆蓋較新的紀錄，晚於今天的紀錄除外」；`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「另一個分頁已完成較新的挑戰時不覆蓋紀錄」

#### Scenario: 目前連續天數

- **GIVEN** 紀錄為編號 16、連續 4
- **WHEN** 以編號 16、17、18 取目前連續天數；另以空紀錄取一次
- **THEN** 依序為 4、4、0、0
- **驗收**：`nextjs-pickball/lib/quiz/daily/record.test.ts`，it 名稱「今天與昨天都沒完成時目前連續天數為 0」

#### Scenario: 儲存後可讀回

- **WHEN** 儲存一筆紀錄後讀取；另在沒有資料時讀取
- **THEN** 前者內容相同；後者為空紀錄
- **驗收**：`nextjs-pickball/lib/quiz/daily/storage.test.ts`，it 名稱「儲存後可讀回相同紀錄，沒有資料時為空紀錄」

#### Scenario: 資料損壞

- **WHEN** `quiz:daily:v1` 依序為非 JSON 字串、`null`、所選索引只有 4 個、連續天數為負數、有結果但連續天數為 0、編號為字串
- **THEN** 每次讀取皆回傳空紀錄
- **驗收**：`nextjs-pickball/lib/quiz/daily/storage.test.ts`，it 名稱「資料損壞或格式不符時視為沒有紀錄」

#### Scenario: 作答進度的讀寫

- **WHEN** 儲存 2 題的進度後讀取；另依序以非 JSON 字串、`null`、0 題、5 題、負數索引、編號 0 的內容讀取
- **THEN** 前者內容相同；後者皆視為沒有進度
- **驗收**：`nextjs-pickball/lib/quiz/daily/storage.test.ts`，it 名稱「作答進度儲存後可讀回，損壞或已答完 5 題時視為沒有進度」

#### Scenario: 所選索引超出選項範圍

- **GIVEN** 當天紀錄所選索引皆為 99、連續 3、最佳 7；當天進度在是非題選了索引 2
- **WHEN** 渲染 `DailyChallenge` 並答對 5 題
- **THEN** 從第 1 題開始，顯示連續 2 天；保存為編號 16、連續 3、最佳 7
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「當天所選索引對不上題目時重新出題，連續天數不歸零」

#### Scenario: 儲存不可用

- **GIVEN** `localStorage` 的 `getItem` 與 `setItem` 皆丟出例外
- **WHEN** 讀取與寫入紀錄；另渲染 `DailyChallenge` 並答完 5 題
- **THEN** 讀取回傳空紀錄、寫入不丟出錯誤；仍可完成作答並看到分數與分享按鈕
- **驗收**：`nextjs-pickball/lib/quiz/daily/storage.test.ts`，it 名稱「localStorage 不可用時讀取回空紀錄且寫入不丟錯」；`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「無法保存時仍可完成作答並看到成績」

#### Scenario: 開始前顯示編號與連續天數

- **GIVEN** 紀錄為編號 15、連續 3，今天為編號 16
- **WHEN** 渲染 `DailyChallenge`；另以編號 13 的紀錄渲染一次
- **THEN** 兩次都顯示「每日挑戰 #16」與第 1 題，題號為「第 1 題，共 5 題」；前者顯示「連續 3 天」，後者不顯示連續天數
- **驗收**：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`，it 名稱「開始前顯示挑戰編號與目前連續天數」

### Requirement: 每日挑戰成績可分享且不洩漏題目

結果頁 SHALL 顯示分享內容並提供「分享成績」按鈕。內容為挑戰編號、答對題數、連續天數、依題序以「■」（答對）與「□」（答錯）組成的方格，以及目前語系的 `/quiz/daily` 網址，SHALL NOT 含題目、選項或 emoji。裝置支援系統分享時 MUST 使用系統分享，否則或分享失敗時複製到剪貼簿；結果以 `role="status"` 告知，使用者取消分享時 SHALL NOT 顯示失敗。分享進行中按鈕 MUST 以 `aria-disabled` 標示而不用 `disabled`（避免失去焦點），再按 SHALL NOT 重複分享。

#### Scenario: 系統分享

- **GIVEN** 編號 42、作答結果為對、對、錯、對、對、連續 7 天；瀏覽器支援系統分享
- **WHEN** 按「分享成績」
- **THEN** 系統分享被呼叫 1 次，文字為「匹克球每日挑戰 #42　4/5　連續 7 天」換行加「■■□■■」，網址為 `<origin>/quiz/daily`；剪貼簿未被寫入；畫面上的分享內容與兩者相同；分享結束前按鈕為 `aria-disabled="true"` 且沒有 `disabled`，再按一次不會重複呼叫，結束後恢復
- **驗收**：`nextjs-pickball/components/quiz/DailyResultSummary.test.tsx`，it 名稱「支援系統分享時送出編號、分數、連續天數、方格與網址」

#### Scenario: 不支援系統分享時複製

- **GIVEN** 瀏覽器不支援系統分享
- **WHEN** 按「分享成績」
- **THEN** 寫入剪貼簿的內容為分享文字換行加網址；狀態區顯示 `quiz.daily.shareCopied`
- **驗收**：`nextjs-pickball/components/quiz/DailyResultSummary.test.tsx`，it 名稱「不支援系統分享時複製成績並提示已複製」

#### Scenario: 取消與失敗

- **WHEN** 系統分享以 `AbortError` 結束；另一次為不支援系統分享且剪貼簿寫入失敗
- **THEN** 前者狀態區為空且未寫入剪貼簿；後者狀態區顯示 `quiz.daily.shareFailed`，分享內容仍在畫面上可選取
- **驗收**：`nextjs-pickball/components/quiz/DailyResultSummary.test.tsx`，it 名稱「取消分享時不提示，無法複製時提示手動複製」

#### Scenario: 英文語系的成績

- **GIVEN** 測試語系為 `en`，編號 42、答對 4 題、連續 1 天、最佳 7 天
- **WHEN** 渲染成績並按分享
- **THEN** 分享文字為「Pickleball Daily Challenge #42 4/5 · 1-day streak」換行加方格，網址以 `/en/quiz/daily` 結尾；連續天數說明為「Current streak: 1 day · Best: 7 days」；換題說明為「You've finished #42. New questions arrive every midnight, Taipei time. Reload the page after that to play.」；整個區塊的文字不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/components/quiz/DailyResultSummary.test.tsx`，it 名稱「英文語系下成績與分享內容為英文且單複數正確」
