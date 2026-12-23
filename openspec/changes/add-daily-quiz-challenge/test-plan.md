# Test Plan: add-daily-quiz-challenge

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗；模組不存在時 vitest 顯示 1 個 failed suite、0 個 it，照實記錄。**regression guard**：加入即綠，照實標註，不偽造紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。

測試資料與替身：
- 期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`；分享文字的期望值寫死完整字串（全形空格 U+3000 用 `\u3000`）。英文用 `setTestLocale("en")`。
- 時間：`vi.useFakeTimers({ toFake: ["Date"] })` 搭配 `vi.setSystemTime(new Date("2027-01-05T10:00:00+08:00"))`（編號 16），`afterEach` 還原並 `localStorage.clear()`。
- 系統分享：`Object.defineProperty(navigator, "share", { configurable: true, value: share })`，`afterEach` 以 `Reflect.deleteProperty(navigator, "share")` 刪除；happy-dom 沒有 `share`，不設定就是不支援。剪貼簿以 `vi.spyOn(navigator.clipboard, "writeText")` 監看或改為失敗，MUST 在 `userEvent.setup()` 之後建立（`setup()` 會換掉 clipboard），`afterEach` 執行 `vi.restoreAllMocks()`。不可用 `Object.assign(Object.create(navigator), { clipboard })`：happy-dom 的 `clipboard` 只有 getter，會丟 `TypeError`。
- 固定題庫（只在 `challenge.test.ts`）：25 題，id `q01`～`q25`；編號為 5 的倍數是是非題，其中 10 的倍數 `correct: true`、其餘 `false`；其他為單選題，`options: ["a","b","c","d"]`、`correctIndex: 0`。其餘必要欄位填固定值。

**固定題庫的期望值**（以 design D2 的演算法實跑所得，寫死在測試內；字串為選項順序）：

| 編號 | 題目 |
|---|---|
| 1 | q13 `dacb` 1、q03 `cbad` 2、q09 `adcb` 0、q16 `dabc` 1、q14 `abcd` 0 |
| 2 | q24 `bacd` 1、q15 是非 1、q23 `bacd` 1、q20 是非 0、q25 是非 1 |
| 6 | q20 是非 0、q14 `bdca` 3、q04 `bdac` 2、q17 `cabd` 1、q10 是非 0 |

## daily-quiz

### Requirement: 每日挑戰編號依台北時間換日

檔案：`nextjs-pickball/lib/quiz/daily/challenge.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 挑戰編號依台北時間午夜換日 | 台北時間午夜換日 | spec 所列 6 個時間點的回傳值 | 真紅燈（golden path）：模組不存在 | unit |

### Requirement: 同一天全站題目與選項順序相同

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 同一編號的題目與選項順序固定 | 同一編號的題目與選項順序固定 | 編號 1、2、6 等於上表的 id、選項順序與正解索引；是非題沒有 `options` 鍵 | 真紅燈：釘住演算法，日後誤改會被擋下 | unit |
| 五天輪完題庫且不重複，下一輪順序不同 | 五天輪完題庫且不重複 | 編號 1～5、6～10 各自的 id `Set` 大小為 25；兩段 id 序列不相等 | 真紅燈：守住不重複 | unit |
| 中英題庫同一天的題目與選項順序相同 | 中英題庫同一天相同 | 編號 1～10：id、`shuffledCorrectIndex` 相同；單選題以 `indexOf` 換算回原題庫的選項索引後相同 | 真紅燈：使用真實題庫 | unit |
| client 端的測驗模組只以型別匯入題庫模組（`nextjs-pickball/components/quiz/question-bank-imports.test.ts`） | 每日挑戰的 client 模組只以型別匯入題庫 | 受檢檔案含 `lib/quiz/daily/challenge.ts` 與 `DailyQuizClient.tsx`；違規清單仍為空 | regression guard | unit |

### Requirement: 每日挑戰頁面

檔案：`nextjs-pickball/app/[locale]/quiz/daily/page.test.tsx`（`./DailyQuizClient` 以替身取代）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 每日挑戰頁以 main 包住標題、換題說明與紀錄保存說明 | 頁面結構與說明 | `getAllByRole("main")` 長度 1；其中有 level 1 標題、`intro`、`recordNote` | 真紅燈：模組不存在 | unit |
| 每日挑戰頁的標題與描述依語系產生且開放索引 | 標題與描述依語系 | 兩語系的 `title`（寫死）、`description`、`alternates.canonical`（寫死完整網址）；沒有 `robots`、`openGraph` 鍵；英文不命中 `CJK_PATTERN` | 真紅燈：模組不存在 | unit |
| 每個頁面檔都列為公開頁或不索引的頁面（`nextjs-pickball/app/[locale]/canonical.test.ts`，不改） | 列入公開頁清單與網站地圖 | 新頁面檔存在且已列入 `PUBLIC_PATHS` | 真紅燈：同檔匯入的頁面不存在，整檔載入失敗 | unit |
| 網站地圖恰為兩語系的公開頁（`nextjs-pickball/app/sitemap.test.ts`） | 列入公開頁清單與網站地圖 | 期望網址加兩筆，共 20 | 真紅燈：1 failed | unit |
| 指令驗收（tasks 8.8） | 列入公開頁清單與網站地圖 | preview 的 `/sitemap.xml` 有 20 個 `<loc>` | preview 才能判定 | integration |
| 指令驗收（tasks 8.4） | 建置後為靜態頁 | 路由表 `/[locale]/quiz/daily` 為 ● | build 才能判定 | integration |
| 英文每日挑戰的作答與結果皆為英文且手機寬度不溢出（`nextjs-pickball/tests/e2e/i18n/daily-quiz.spec.ts`） | 英文版作答與結果 | 見下方「E2E 內容」 | E2E 驗收 | e2e |

### Requirement: 選完最後一題即記錄當天結果

檔案：`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`。題庫用真實的 `QUESTION_BANK`，正解由 `getDailyQuestions` 取得；輔助函式以選項在 `h2` 之後選項容器內的位置點選。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 選完第 5 題即保存當天結果，結果頁不提供重新作答 | 選完第 5 題即保存 | 選完第 5 題、按「看結果」之前讀 `quiz:daily:v1`；結果頁的分數、錯題回顧筆數、缺少的兩顆按鈕、練習連結的 `href` | 真紅燈（golden path）：模組不存在 | integration |
| 當天已完成時直接顯示成績與錯題回顧，不再出題 | 當天已完成時直接顯示成績 | 預先寫入紀錄；`queryByRole("progressbar")` 為 `null`；分數 4；回顧含所選答案與正解文字 | 真紅燈：確認由索引重算 | integration |
| 答到一半重新載入時從下一題接續，已選的答案不能重選 | 答到一半重新載入 | 答 3 題（第 3 題錯）→ 重新渲染：「第 4 題，共 5 題」、`aria-valuenow` 3；答完為 4 分；隔天從第 1 題 | 真紅燈（審查第 2 輪補） | integration |
| 另一個分頁已保存的進度不會被改寫 | 兩個分頁的進度 | 直接寫入 3 題的進度後連選 4 題（第 3 題不同）→ 進度字串不變 | 真紅燈（審查第 3 輪改） | integration |
| 完成後清除當天的進度，不動較新的進度 | 完成後清除進度 | 答完 5 題後進度為 `null`；第 5 題前寫入編號 17 的進度則不變 | 真紅燈（審查第 4 輪補） | integration |
| 停在前一天的分頁不覆蓋今天的進度 | 兩個分頁的進度 | 時間調到隔天、寫入編號 17 的進度後選第 1 題 → 進度字串不變 | 真紅燈（審查第 3 輪補） | integration |
| 作答中跨過午夜仍記為開始時的那一天 | 作答中跨過午夜 | 第 5 題前把時間調到隔天 → `last.number` 為 16 | 真紅燈 | integration |
| 跨過午夜後結果頁不宣稱今天已完成，重新載入即為新題目 | 跨過午夜後的換題說明 | 23:58 載入、00:01 答完並看結果 → 換題說明等於寫死的完整文案（`#16`）、畫面沒有「今天」；重新渲染 → `#17` 第 1 題與連續 1 天 | 真紅燈（審查第 1 輪補）：結果頁宣稱今天已完成 | integration |
| E2E：完成每日挑戰後重新整理仍顯示當天成績，隔天為新題目並累積連續天數（`nextjs-pickball/tests/e2e/specs/daily-quiz.spec.ts`） | E2E 完成、重新整理與隔天 | 見下方「E2E 內容」 | E2E 驗收 | e2e |

### Requirement: 紀錄與連續天數只存在這台裝置

檔案：`nextjs-pickball/lib/quiz/daily/record.test.ts`、`storage.test.ts`、`nextjs-pickball/components/quiz/DailyChallenge.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 前一天也完成時連續天數加一並更新最佳紀錄 | 連續兩天完成 | 16 之後記 17 → 連續 2、最佳 2 | 真紅燈（golden path） | unit |
| 中斷一天後從 1 起算且保留最佳紀錄 | 中斷後重新起算 | 16 之後記 18 → 連續 1、最佳 6 | 真紅燈 | unit |
| 同一天的第二次結果不改寫紀錄 | 同一天只算第一次 | 回傳同一個物件 | 真紅燈 | unit |
| 較舊的挑戰不覆蓋較新的紀錄，晚於今天的紀錄除外 | 較舊的挑戰不覆蓋較新的紀錄 | 紀錄 17（連續 5、最佳 5）記 16：今天 17 → 回傳同一個物件；今天 16 → 編號 16、連續 1、最佳 5 | 真紅燈 | unit |
| 另一個分頁已完成較新的挑戰時不覆蓋紀錄 | 較舊的挑戰不覆蓋較新的紀錄 | 編號 16 載入並答 4 題 → 時間調到隔天、直接寫入編號 17 的紀錄 → 答第 5 題：`quiz:daily:v1` 不變；看結果後摘要為「連續 5 天，最佳 5 天」、分享內容為 `#16` | 真紅燈：守住傳入的 `today` 與摘要的連續天數來源 | integration |
| 今天與昨天都沒完成時目前連續天數為 0 | 目前連續天數 | 編號 16、17、18 與空紀錄 → 4、4、0、0 | 真紅燈 | unit |
| 儲存後可讀回相同紀錄，沒有資料時為空紀錄 | 儲存後可讀回 | `toEqual` | 真紅燈 | unit |
| 資料損壞或格式不符時視為沒有紀錄 | 資料損壞 | spec 所列 6 種內容逐一驗 | 真紅燈 | unit |
| 作答進度儲存後可讀回，損壞或已答完 5 題時視為沒有進度 | 作答進度的讀寫 | 讀回相同；6 種內容皆為 `null` | 真紅燈（審查第 2 輪補） | unit |
| 當天所選索引對不上題目時重新出題，連續天數不歸零 | 所選索引超出選項範圍 | 紀錄皆為 99、進度在是非題為 2 → 第 1 題、「連續 2 天」；答完後連續 3、最佳 7 | 真紅燈（審查第 3 輪改） | integration |
| localStorage 不可用時讀取回空紀錄且寫入不丟錯 | 儲存不可用 | `vi.spyOn(localStorage, …)` 丟例外 | 真紅燈 | unit |
| 無法保存時仍可完成作答並看到成績 | 儲存不可用 | 同樣替身下答完 5 題 → 有分數與分享按鈕 | 真紅燈 | integration |
| 開始前顯示挑戰編號與目前連續天數 | 開始前顯示編號與連續天數 | 紀錄編號 15、13 各渲染一次 | 真紅燈 | integration |

### Requirement: 每日挑戰成績可分享且不洩漏題目

檔案：`nextjs-pickball/components/quiz/DailyResultSummary.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 支援系統分享時送出編號、分數、連續天數、方格與網址 | 系統分享 | `share` 收到的 `text`、`url` 等於寫死的期望值；剪貼簿未呼叫；畫面有相同內容；進行中按鈕為 `aria-disabled="true"` 而非 `disabled`，再按一次不重複呼叫，結束後恢復 | 真紅燈（golden path）；按鈕狀態於審查第 1 輪修改，亦為真紅燈 | integration |
| 不支援系統分享時複製成績並提示已複製 | 不支援系統分享時複製 | `writeText` 收到「文字換行網址」；`role="status"` 為 `shareCopied` | 真紅燈 | integration |
| 取消分享時不提示，無法複製時提示手動複製 | 取消與失敗 | `AbortError` → 狀態區為空、按鈕恢復可按、未寫入剪貼簿；寫入失敗 → `shareFailed` 且內容仍在 | 真紅燈 | integration |
| 英文語系下成績與分享內容為英文且單複數正確 | 英文語系的成績 | 分享文字、網址、`streakSummary` 與換題說明寫死比對；`container.textContent` 不命中 `CJK_PATTERN` | 真紅燈 | integration |

## quiz

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 測驗頁在標題說明之後提供前往每日挑戰的連結（`nextjs-pickball/app/[locale]/quiz/daily-entry.test.tsx`） | 測驗頁的每日挑戰連結 | 兩語系各渲染一次；`main` 內 `href` 為 `/quiz/daily` 的連結恰一個、名稱為該語系文案、以 `compareDocumentPosition` 確認順序為 `h1`、`intro`、連結、測驗內容的替身 | 真紅燈：找不到連結；`intro` 與測驗內容兩個位置為審查第 1 輪補的 regression guard | unit |
| 提供出題函式時以其題組出題，重新開始時再次使用（`nextjs-pickball/hooks/useQuiz.custom-questions.test.ts`） | 由呼叫端提供出題函式 | 題組、`bank` 參數、`phase`、`choices`、`restart()` | 真紅燈：第二個參數被忽略；RED commit 有 TS2554 | unit |
| 提供已選的索引時從下一題接續，重新開始時不沿用 | 由已選的索引接續 | `[2, 1]` → 第 3 題、對錯；`restart()` 後清空 | regression guard（審查第 3 輪補，行為已於第 2 輪實作） | unit |

洗牌函式搬移是重構，由既有 `hooks/useQuiz*.test.ts` 守住，不另加測試。

## i18n

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 閱讀驗收（tasks 7A.4） | 登記的範圍 | `quiz` 範圍由 `quiz/page.tsx` 與 `quiz/daily/page.tsx` 傳入；八個範圍與成員不變 | 主 spec 既有的閱讀驗收 | integration |
| client 元件只收到所需的 namespace 的其他測試（不改） | 該 Requirement 的其他 Scenario | 不變 | regression guard | unit／e2e |
| 英文版 /en/quiz/daily 的可見文字與可及名稱不含中日韓字元（`nextjs-pickball/tests/e2e/i18n/no-cjk.spec.ts`，`ROUTES` 加一筆） | 英文版每個路由不含中日韓字元 | 等待「Question 1 of 5」可見後掃描 | E2E 驗收 | e2e |
| 公開頁的主要網址指向同語系的正式網址（`nextjs-pickball/app/[locale]/canonical.test.ts`） | 主 spec 既有 Scenario，套用到新頁面 | `PUBLIC_CASES` 加 `/quiz/daily` | 真紅燈：匯入的頁面不存在，整檔載入失敗 | unit |
| 不公開的頁面、找不到頁面與 layout 不宣告主要網址（同檔，不改） | 主 spec 既有 Scenario | 不變 | regression guard（隨整檔載入失敗，頁面完成後轉綠） | unit |
| 網站地圖不列出不索引的頁面與內部語系路徑（`nextjs-pickball/app/sitemap.test.ts`，不改） | 主 spec 既有 Scenario | 不變 | regression guard | unit |
| 網站地圖與 robots 可直接取得且不經語系路由（`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，不改） | 主 spec 既有 Scenario | 不變：含首頁與計分板的中英文網址，不含不索引的頁面；不檢查數量 | regression guard（gate） | e2e |
| 各頁 generateMetadata 不回傳 openGraph（`nextjs-pickball/app/[locale]/layout.metadata.test.ts`） | 既有規定套用到新頁面 | `PAGE_GENERATORS` 加一筆 | regression guard | unit |

### E2E 內容

兩個 spec 共同的寫法：console 監看比照 `tests/e2e/i18n/quiz.spec.ts`，並先以 `isBrowserNoise` 過濾；期望題目由 `getDailyQuestions` 取得，以題幹確認後依索引點選；`page.clock.setFixedTime` 在 `goto` 之前呼叫；不用 `waitForTimeout`。

`specs/daily-quiz.spec.ts`（文案取自 `zh-TW.json`，`test.slow()`）：

1. `addInitScript`：把 `navigator.share` 設為 `undefined`，`navigator.clipboard` 換成把內容存到 `window` 變數的替身。時間固定 `2027-01-05T10:00:00+08:00`。
2. 開啟 `/quiz/daily`，依序確認題幹；第 3 題選錯，按「下一題」後重新整理，從第 4 題接續。按「看結果」→ 分數 4、`/ 5`、錯題回顧 1 筆，沒有「再試一次」。
3. 按「分享成績」→ 狀態區為 `shareCopied`；擷取的內容含 `#16`、`4/5`、`■■□■■`、`/quiz/daily`，且不含 5 題中任何一題的題幹。
4. 重新整理 → 仍為 4 分與 1 筆錯題，沒有 `progressbar`。
5. 時間改為隔天同一時刻後重新整理 → 顯示 `#17` 與「連續 1 天」，題目為編號 17；全部答對後摘要為連續 2 天、最佳 2 天。
6. hydration、console、page error 皆為 0。

`i18n/daily-quiz.spec.ts`（375 × 667）：開啟 `/en/quiz/daily`，以 `QUESTION_BANK_EN` 對照作答；每題揭曉後與結果頁各檢查一次移除 `header` 後的 `body` 文字不命中 `CJK_PATTERN`，並檢查 `scrollWidth <= clientWidth`；分享內容含 `/en/quiz/daily`；錯誤皆為 0。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文名稱為準）
