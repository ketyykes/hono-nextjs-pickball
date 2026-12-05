# Test Plan: i18n-quiz

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> 測試名稱欄為 vitest／Playwright 的 it／test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **E2E 只寫、只做 `playwright test --list` 載入檢查，不執行**；執行集中在合併前由 coordinator 跑的全瀏覽器 gate，標「E2E 驗收（合併前 gate）」，不得宣稱看過紅燈。
> 真紅燈只來自單元測試。若某列在實作前執行就綠燈，誠實改標 regression guard，不得改斷言偽造紅燈。

單檔指令（`--run` 前不可加 `--`；不要用 `pnpm --dir <root> --filter`）：
`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`

## quiz

### Requirement: 抽題與洗牌（MODIFIED）

既有 `hooks/useQuiz.test.ts` 的三列只改呼叫方式（design「既有測試檔變動清單」第 1 項），it 名稱與斷言不變；本棒新增後兩列。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 初始化時從題庫隨機抽出 10 題／初始化時不重複抽題／初始化時所有題目都來自題庫（既有，只把 `useQuiz()` 改為 `useQuiz(QUESTION_BANK)`） | 初始化抽出 10 題且不重複 | 斷言不變 → 簽章改動後仍綠：**regression guard** | 中文行為零迴歸 | unit |
| 洗牌後 options[shuffledCorrectIndex] 等於原題正解選項（既有，同上） | 單選題選項已洗牌且 shuffledCorrectIndex 正確 | 斷言不變 → **regression guard** | regression guard | unit |
| true-false 題的 shuffledCorrectIndex 依 correct 決定（既有，同上） | 是非題正解索引依 correct 決定且不帶 options | 斷言不變 → **regression guard** | regression guard | unit |
| 以傳入的題庫抽題 | 自傳入的題庫抽題，重新開始時沿用同一份題庫 | 檔內產生 12 題測試題庫（id `fixture-01`～`fixture-12`，單選、是非各 6）→ `renderHook(() => useQuiz(bank))` 的 10 題 `id` 皆屬於測試題庫、彼此不重複 → 實作前 `useQuiz` 忽略參數、從中文題庫抽題即紅 | golden path：題庫改由呼叫端決定 | unit |
| restart 後仍從同一份題庫重新抽題 | 自傳入的題庫抽題，重新開始時沿用同一份題庫 | 同上題庫；`selectOption(0)`、`nextQuestion()`、`restart()` 後 10 題 `id` 皆屬於測試題庫、`currentIndex` 為 0 → 實作前紅 | edge case：`restart` 不可退回預設題庫 | unit |

### Requirement: 題庫依語系分為資料模組

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文題庫與中文題庫的題目 id、題型、選項數與正解逐題一致 | 中英題庫逐題結構一致 | `QUESTION_BANK_EN.length === QUESTION_BANK.length`；逐索引比對 `id`、`type`；單選題 `options.length` 與 `correctIndex` 相同；是非題 `correct` 相同；失敗訊息帶題目 id → 實作前 `./questions.en` 不存在即紅 | golden path：runbook 指定的結構一致性綁定 | unit |
| 英文題庫的題目、選項與解說皆為非空且不含中日韓字元 | 英文題庫文字完整且不含中日韓字元 | 每題 `text`、`explanation`、單選每個選項 `trim()` 後非空且不命中 `CJK_PATTERN`（`@/tests/cjk`）；單選題的選項 `new Set` 大小等於長度 → 實作前紅 | golden path：防止漏翻或沿用中文 | unit |
| 英文題庫只以型別匯入中文題庫 | 英文題庫只以型別匯入中文題庫 | AST 走訪 `data/quiz/questions.en.ts`，指向 `data/quiz/` 的宣告皆為整句 `import type`，違規清單為空 | regression guard（verify 第 1 輪 S2 追加；現況已合規，工作樹暫改 mutation 轉紅） | unit |
| 英文題庫 serve-04 同樣反映廢除 Let serve 的新規 | 英文 serve-04 反映 2021 後新規 | `serve-04` 的 `text`＋`explanation` 符合 `/let serve/i`，且符合 `/eliminated|no longer/i` → 實作前紅 | edge case：比照中文既有守門，防止譯文回退舊規 | unit |

### Requirement: 題庫依語系由伺服器端選定並傳入

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 依語系回傳對應的題庫 | 依語系回傳題庫 | `getQuestionBank("zh-TW")` `toBe(QUESTION_BANK)`、`getQuestionBank("en")` `toBe(QUESTION_BANK_EN)`（同一參照）→ 實作前模組不存在即紅 | golden path | unit |
| client 端的測驗模組只以型別匯入題庫模組 | client 端只以型別匯入題庫模組 | AST 走訪 `hooks/useQuiz.ts`、`app/[locale]/quiz/QuizClient.tsx`、`components/quiz/` 下非測試 `.ts`／`.tsx` 的 import、`export … from` 與動態 `import()`；路徑落在 `data/quiz/` 者須為整句 `import type`（行內 `type` 不算，verify 第 2 輪收緊）；`export … from` 指向題庫一律違規；違規以「檔案: 宣告原文」列出，期望為空陣列；受檢檔案數 > 0 → 實作前 `useQuiz.ts` 以值匯入 `QUESTION_BANK` 即紅 | golden path：Goal 2「每頁只帶當前語系題庫」的單元守門 | unit |
| 英文測驗頁 HTML 只帶英文題庫，中文測驗頁只帶中文題庫 | 頁面 HTML 只帶當前語系題庫 | `request.get("/en/quiz")`、`request.get("/quiz")` 的 HTML；樣本為兩題庫中第一個 `text` 不含 `"'\<>&` 的題目（斷言存在）→ `/en/quiz` 含英文樣本、不含中文樣本；`/quiz` 反之 → **E2E 驗收（合併前 gate）** | 唯一能證明 server 端選定並序列化的測試 | e2e |

### Requirement: 測驗介面依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下題號、是非選項、解說標籤與按鈕為英文 | 英文語系的題目卡 | `setTestLocale("en")`；以 `QUESTION_BANK_EN` 的一題是非題（`shuffledCorrectIndex` 依 `correct`）渲染 `QuestionCard`（`questionNumber` 3、`total` 10）：`answering` 時有「Question 3 of 10」、兩個選項按鈕依序為「True」「False」；`revealed`＋`isLastQuestion: false` 時解說區 `textContent` 以「Explanation: 」開頭且等於「Explanation: 」＋`explanation`、按鈕為「Next question」；`isLastQuestion: true` 時按鈕為「See results」；單選題一題的選項為該題英文選項；整張卡 `textContent` 不命中 `CJK_PATTERN` → 實作前顯示中文即紅 | golden path | unit |
| 中文語系下題號、是非選項、解說標籤與按鈕文字不變 | 中文語系的題目卡不變 | 預設語系，以中文題庫一題是非題同條件渲染：「第 3 題，共 10 題」、「正確」「錯誤」、「解說：」（解說區 `textContent` 等於「解說：」＋`explanation`，中間無空白）、「下一題」「看結果」（期望值以字面量寫死）→ 實作前即綠：**regression guard** | 整批判準 1「中文零迴歸」，並鎖住 ICU 題號與原 JSX 逐字相同 | unit |
| 英文語系下結果頁的鼓勵文字、按鈕與答對題數標籤為英文且單複數正確 | 英文語系的結果頁與單複數 | `setTestLocale("en")`；`correctCount` 9／6／1、`total` 10 各渲染 `ResultScreen`：鼓勵文字依序等於 `en.quiz.result.encouragementHigh`／`Medium`／`Low`；標籤 9、6 為「correct answers」、1 為「correct answer」；`getByRole("button", { name: "Try again" })`、`getByRole("link", { name: "Back to the guide" })` 存在；`container.textContent` 不命中 `CJK_PATTERN` → 實作前紅 | golden path：本頁唯一的 ICU plural | unit |
| 中文語系下答對題數標籤不隨答對數改變 | 中文結果頁不變 | 預設語系，`correctCount` 9／6／1：標籤皆為「答對題數」；「再試一次」按鈕與「回到指南」連結存在 → 實作前即綠：**regression guard** | 中文 plural 只有 `other`，防止改寫後中文多出數字或詞形 | unit |
| 三個分數區間的鼓勵文字各搭配對應的 lucide 圖示（既有 `components/quiz/ResultScreen.test.tsx`，不改檔） | 中文結果頁不變 | 斷言不變 → 全程綠：**regression guard** | `emoji-free-ui` 的錨點 | unit |
| 英文測驗頁完整作答流程皆為英文且回到指南導向 /en | 英文測驗完整流程 | `/en/quiz`：`h1` 為 `en.quiz.heading`；每題「Question N of 10」可見→點第一個選項（排除 Next question／See results／Try again）→解說標籤可見→按 Next question／See results；結果頁「/ 10」與「Try again」可見；作答中與結果頁、移除 `header`／`[role="banner"]`／`script`／`style`／`noscript` 後的 `body` 文字（測驗頁沒有 `main` landmark）不命中 `CJK_PATTERN`；「Back to the guide」`href` 為 `/en`；hydration 錯誤與 console error 皆 0 → **E2E 驗收（合併前 gate）** | 唯一驗證巢狀 provider 真的送到 client、`Link` 補 `/en` 的測試 | e2e |
| 英文測驗頁在手機寬度不出現水平捲動 | 手機寬度不溢出 | 視窗 375 × 667；作答第一題（`revealed`）時與答完 10 題的結果頁各量 `document.documentElement.scrollWidth <= clientWidth` → **E2E 驗收（合併前 gate）** | runbook：英文字串較長的版面風險 | e2e |
| A～D 四條中文流程（既有 `tests/e2e/specs/quiz.spec.ts`，不改檔） | 中文結果頁不變 | 不變，五個瀏覽器 project 照跑 → **E2E 驗收（合併前 gate）** | 中文零迴歸與 `ssr: false` hydration 守門 | e2e |

### Requirement: 測驗範圍的寫死漢字只剩中文題庫

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 測驗範圍只剩中文題庫一個永久允許項目 | 測驗範圍只剩中文題庫一個永久項目 | 以 `covers` 同等規則（`/` 結尾為前綴、否則全等）判定：涵蓋 `nextjs-pickball/app/[locale]/quiz/page.tsx`、`…/quiz/QuizClient.tsx`、`nextjs-pickball/components/quiz/QuestionCard.tsx`（代表 `components/quiz/` 任一檔）、`nextjs-pickball/hooks/useQuiz.ts`、`nextjs-pickball/data/quiz/questions.en.ts`、`nextjs-pickball/data/quiz/question-bank.ts` 的項目數皆 0；`path` 以 `nextjs-pickball/data/quiz/` 開頭的項目恰一項且為 `{ path: "nextjs-pickball/data/quiz/questions.ts", removeIn: null }`；沒有 `removeIn === "i18n-quiz"` 的項目 → 實作前三個 `i18n-quiz` 項目仍在即紅 | golden path：固定收窄結果 | unit |
| 原始碼中寫死的漢字都在允許清單內（既有 `i18n/hardcodedHan.test.ts`，不改檔） | 測驗範圍只剩中文題庫一個永久項目 | 5.2 先刪三項、不加新項時轉紅且列出的檔案只有 `nextjs-pickball/data/quiz/questions.ts`（94 行）；加入永久項目後轉綠 → 紅燈為**核對盤點用**，不另計 TDD 循環 | 確認 §4 已把元件與頁面的漢字搬完 | unit |
| 允許清單的每一項都還涵蓋含漢字的原始碼／允許清單的路徑不重複且永久項目寫明理由（既有，不改檔） | 測驗範圍只剩中文題庫一個永久項目 | 新項目涵蓋仍含漢字的中文題庫、`reason` 非空、`removeIn` 為 `null` → 全程綠：**regression guard** | regression guard | unit |

## i18n

### Requirement: client 元件只收到所需的 namespace（MODIFIED）

本 delta 採 L7 結構（本文只寫原則、範圍清單在 Scenario「登記的範圍」），以 L4～L7 propose 版本的預期合併結果為底（Wave 3 交叉檢查對齊）。除最後兩列外皆為 L7 封存後主 spec 既有的 Scenario 與既有測試，本棒不改檔，列出以滿足「每個 Scenario 都有測試」；本棒新增最後兩列。§1.2 以 L7 封存後的主 spec 原文重寫 delta 後，名稱以重寫後的 delta「驗收」為準。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| （指令驗收）tasks 7.4 閱讀 `i18n/client-namespaces.ts` | 登記的範圍 | 範圍總數為 7，各範圍成員與傳入位置與 Scenario「登記的範圍」逐項相符；`quiz` 範圍的成員另由本表「quiz 範圍恰為 quiz namespace」驗收 | 指令驗收 | — |
| 只保留指定的 namespace，未列出的不會出現在結果／未指定任何 namespace 時回傳空物件（既有 `i18n/pick-messages.test.ts`，不改檔） | pickMessages 只保留指定的 namespace | 本棒不改 `pick-messages.ts` → 全程綠：**regression guard** | regression guard | unit |
| client namespace 登記表列出的 namespace 都存在於翻譯檔（既有 `messages/messages.test.ts`，不改檔） | 登記表的 namespace 都存在 | `quiz` 範圍的 `quiz` namespace 已存在 → 全程綠：**regression guard** | regression guard | unit |
| 頁面 HTML 不含其他路由的翻譯文案（既有 `tests/e2e/i18n/routing.spec.ts`，不改檔） | 頁面 HTML 不含其他路由的翻譯 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| 首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案（既有 `tests/e2e/i18n/namespaces.spec.ts`，不改檔） | 首頁不含登入頁與同步提示的翻譯 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors（既有 `i18n/client-namespaces.test.ts`，L5 改名，不改檔） | errors 只登記在對戰分配範圍 | 走訪 matchmaker 以外所有範圍，新增 `quiz: ["quiz"]` 後仍綠 → **regression guard** | regression guard：防止把 `errors` 帶進測驗頁 | unit |
| errors 翻譯只序列化進對戰分配區段的頁面（既有 `tests/e2e/i18n/core-errors.spec.ts`，不改檔） | errors 翻譯只進入對戰分配區段的頁面 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| scoreboard 範圍恰為 sync、scoreboard 與 recording，其他範圍不含這兩個 namespace（既有 `i18n/client-namespaces-scoreboard.test.ts`，L4 新增，不改檔） | 計分板範圍含計分板與錄影的翻譯 | 走訪 `scoreboard` 以外所有範圍，新增 `quiz: ["quiz"]` 後仍綠 → **regression guard** | regression guard | unit |
| 計分板與錄影的翻譯只序列化進計分板頁（既有 `tests/e2e/i18n/scoreboard.spec.ts`，L4 新增，不改檔） | 計分板與錄影的翻譯只進入計分板頁 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| 對戰頁與參賽者頁的英文翻譯只序列化進對戰分配區段的頁面（既有 `tests/e2e/i18n/matchmaker-play.spec.ts`，L5 新增，不改檔） | 對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| 歷史、統計與資料頁的翻譯只序列化進對戰分配區段的頁面（既有 `tests/e2e/i18n/matchmaker-data.spec.ts`，L6 新增，不改檔） | 歷史、統計與資料頁的翻譯只進入對戰分配區段的頁面 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| 首頁範圍恰為 home、互動體驗範圍恰為 tour，兩者都不含 guide／guide namespace 不登記在任何範圍（既有 `i18n/client-namespaces-guide-tour.test.ts`，L7 新增，不改檔） | 首頁與互動體驗頁的範圍 | 本棒不動 `home`、`tour`，新增 `quiz: ["quiz"]` 不含 `guide` → 全程綠：**regression guard** | regression guard | unit |
| 首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯／關閉 JavaScript 時英文互動體驗的伺服器輸出為英文，且 HTML 不含指南散文（既有 `tests/e2e/i18n/guide.spec.ts`、`tour.spec.ts`，L7 新增，不改檔） | 首頁與互動體驗頁的 HTML 只含該頁的翻譯 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| quiz 範圍恰為 quiz namespace | quiz 範圍只含 quiz namespace | `CLIENT_NAMESPACES.quiz` `toEqual(["quiz"])`（以 `Object.hasOwn` 先斷言範圍存在，失敗訊息清楚）→ 實作前範圍不存在即紅 | golden path：巢狀 provider 整包取代，漏列會讓測驗頁缺字；多列會把無關翻譯序列化進測驗頁 | unit |
| 測驗翻譯只序列化進測驗頁 | 測驗翻譯只進入測驗頁 | `request.get("/en")` 的 HTML 不含 `en.quiz.result.encouragementHigh`；`request.get("/en/quiz")` 含之 → **E2E 驗收（合併前 gate）** | 驗證 namespace 範圍而非只看單元替身 | e2e |

---

## 指令驗收（tasks §7，非 RED）

| 檢查 | 預期 |
|---|---|
| `pnpm --dir <repo> -r exec tsc --noEmit` | exit 0 |
| `pnpm --dir <repo>/nextjs-pickball lint`（雙鎖） | 0 errors，warning ≤ tasks 1.1 基線 |
| `pnpm --dir <repo> test`（雙鎖） | 三個 workspace 全綠；前端檔數＝1.1 基線＋8、測試數＝基線＋14（含 verify 第 1 輪 S2 追加的 regression guard 1 個）；後端、核心不變 |
| `rm -rf nextjs-pickball/.next && pnpm build`（雙鎖） | 前端路由表 `/[locale]/quiz` 兩語系仍為 ●；其餘與 1.1 相同 |
| `playwright test --list tests/e2e/i18n/quiz.spec.ts` | 列出 4 條（`i18n` project） |
| `git diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` | 既有測試檔只有 `nextjs-pickball/hooks/useQuiz.test.ts`（16 行 `useQuiz()` → `useQuiz(QUESTION_BANK)`） |
| `git diff main --stat -- pnpm-lock.yaml '**/package.json'` | 無變動 |
| `git diff main -- nextjs-pickball/data/quiz/questions.ts` | 無變動 |
| `messages/en.json` | 不含中日韓字元 |
| `DO_NOT_TRACK=1 openspec validate i18n-quiz --strict` | 通過 |

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例以繁體中文 it 名稱描述行為，與 delta spec「驗收」逐字一致）
