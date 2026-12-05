# Design: i18n-quiz

## Context

- 現況（propose 時 `main@56dcc98`，L3 封存後）：`/en/quiz` 可進入、`<title>`／description 已為英文（L2 的 `quiz.metaTitle`／`metaDescription`），但頁首、題號、是非選項、解說、按鈕、結果頁與 25 道題庫全是中文。
- 題庫 `data/quiz/questions.ts`（303 行，單選 14 題、是非 11 題）由 client hook `hooks/useQuiz.ts` **以值匯入**；`QuizShell` 經 `app/[locale]/quiz/QuizClient.tsx` 以 `dynamic(…, { ssr: false })` 載入（避免 `Math.random()` 造成 hydration mismatch，主 spec「Client-only 渲染避免 hydration mismatch」）。若英文題庫照同樣寫法，兩種語系的題庫會同時打進 client bundle——runbook「技術設計基線」要求長篇資料「每語系一個資料模組，由 server component 依 locale 選好再以 props 傳給 client component」，L7 的指南資料先合併並定下同一套寫法，本棒照用；差別是本棒的 client 元件經 props 收題庫（L7 的段落為 server component，直接呼叫選擇器）。
- 已定下的慣例（`nextjs-pickball/CLAUDE.md`「多語系（i18n）」段，L1～L3）：`CLIENT_NAMESPACES`＋`pickMessages` 的巢狀 provider（整包取代上層）、`setRequestLocale`、`generateMetadata`／`pageMetadata`、key 為 camelCase 且深度 ≤ 3、`messages.test.ts` 守 key 與 ICU 參數一致、測試替身 `setTestLocale("en")` 與 `onError`（缺 key／缺 ICU 參數即紅）、`hardcodedHan` 允許清單只減不增（以涵蓋範圍判定）。
- 測驗元件沒有任何 aria-label；也沒有既有的 `setTestLocale("en")` 測試碰到測驗元件（propose 時 grep 確認）。
- 測驗既有的無障礙問題（換題後焦點遺失等）**不在本批範圍**（runbook L8）。

## Goals

1. `/en/quiz` 全頁（頁首、作答、結果、題庫）為英文；`/quiz` 逐字不變。
2. 每頁只帶當前語系的題庫：client 端模組不以值匯入題庫，題庫由 server 選定後以 props 傳入。
3. 中英題庫以結構一致性測試綁住（id、題型、選項數、正解）。
4. 英文單複數用 ICU `plural`；英文介面在手機寬度不溢出。
5. `hardcodedHan` 允許清單中 `removeIn: "i18n-quiz"` 的三項全部移除，只留中文題庫一個逐檔永久項目。

## Non-Goals

- 不改抽題數（10）、洗牌演算法、`ssr: false` 的載入方式、作答狀態機。
- 不修測驗的無障礙問題（焦點管理、進度條 role 等），也不新增 aria-label。
- 不改 `data/quiz/questions.ts` 的內容與匯出名稱（既有 `questions.test.ts` 原樣通過）。
- 不做語系切換鈕（L9）、不移除 `/en` 的 noindex（L9）。
- 不清理 `I18nChangeId`／`VALID_REMOVE_IN` 中已完成的 change id（runbook 後續候選）。

## 盤點表（檔案 → 行數 → namespace／資料模組）

以 `hardcodedHan.test.ts` 相同判定（TypeScript AST 走訪字串常值、樣板字串各段、JSX 文字；註解不算）在 `main@56dcc98` 量測；腳本放在 repo 外（`/tmp`），apply §1.2 重跑：

| 檔案（`nextjs-pickball/` 下） | 總行數 | 介面漢字行數 | 行號 | 去處 |
|---|---|---|---|---|
| `app/[locale]/quiz/page.tsx` | 36 | 2 | 25、28 | `quiz.heading`、`quiz.intro`（server，`getTranslations`） |
| `app/[locale]/quiz/QuizClient.tsx` | 21 | 0 | — | 只加 `questionBank` prop（2 行漢字皆為註解） |
| `components/quiz/QuestionCard.tsx` | 92 | 4 | 19、56、79、86 | `quiz.trueOption`／`falseOption`、`progress`、`explanationLabel`、`nextQuestion`／`seeResults` |
| `components/quiz/QuizShell.tsx` | 59 | 0 | — | 只加 `questionBank` prop |
| `components/quiz/ResultScreen.tsx` | 49 | 6 | 15、16、17、30、40、43 | `quiz.result.*` |
| `hooks/useQuiz.ts` | 115 | 0 | — | 改為 `useQuiz(bank)`（5 行漢字皆為註解） |
| `data/quiz/questions.ts` | 303 | 94 | 36～300 | **中文版資料模組，原樣保留**（允許清單逐檔永久項目） |
| 新增 `data/quiz/questions.en.ts` | — | 0 | — | 英文版資料模組（`QUESTION_BANK_EN`） |
| 新增 `data/quiz/question-bank.ts` | — | 0 | — | `getQuestionBank(locale)`（server 端選題庫） |

元件與頁面共 12 行介面漢字（runbook 現況盤點「quiz 10」為元件部分；另 page 2 行）全部進 `quiz` namespace；題庫 94 行留在中文資料模組。

## Decisions

### Decision: 題庫每語系一個資料模組，中文檔不改名

**Choice**：中文題庫維持 `data/quiz/questions.ts` 的 `QUESTION_BANK`（內容、匯出、型別定義全部不動）；新增 `data/quiz/questions.en.ts` 匯出 `QUESTION_BANK_EN: readonly Question[]`，型別以 `import type { Question } from "./questions"` 取得。英文題庫逐題與中文同順序、同 `id`。

**Rationale**：既有 `questions.test.ts`、`useQuiz.test.ts` 以 `./questions`／`@/data/quiz/questions` 匯入 `QUESTION_BANK`，中文檔不改名就不必動它們的 import；`import type` 在 `verbatimModuleSyntax` 下整句抹除，英文模組不會把中文資料拖進任何 bundle。不同匯出名（`QUESTION_BANK_EN`）讓 `question-bank.ts` 不必取別名，也讓測試一眼看出比對的是哪一份。

**命名慣例（Wave 3 交叉檢查定案，與 L5、L7 一致）**：`<name>.ts` 為中文（預設語系、原檔不動）、同目錄 `<name>.en.ts` 為英文、匯出名加 `En`（本棒的常數為 SCREAMING_SNAKE_CASE，故寫成 `_EN` 後綴：`QUESTION_BANK_EN`；L5 為 `skillLevelsEn`、L7 為 `tocItemsEn` 等）、只以 `import type` 取中文模組的型別；選擇器依領域各一個、檔名 kebab-case（本棒 `data/quiz/question-bank.ts` 的 `getQuestionBank(locale)`，L7 為 `data/guide/guide-data.ts` 的 `getGuideData(locale)`），以 `Record<Locale, …>` 查表（新增第三語系時 tsc 會逼著補齊）。

**Alternatives considered**：
- 中文檔改名為 `questions.zh-TW.ts`：命名對稱，但要改兩支既有測試的 import 與主 spec「題庫資料結構」的路徑錨點，換來的只是好看。
- 型別拆到 `data/quiz/types.ts`：多一個檔與既有 import 的改動；`import type` 已足以避免資料外洩到 bundle。
- 題庫放進 `messages/*.json`：每題的 `options` 是陣列、正解是索引，ICU 字串不適合承載結構化資料；而且 `quiz` namespace 會送到 client（見下），等於把題庫塞進翻譯檔又失去型別檢查。
- 兩語系同一個模組（`{ zh, en }` 欄位）：client 只要匯入就兩語系都進 bundle，違反 Goal 2。

### Decision: 題庫由 server 端 `page.tsx` 選定，以 props 傳到 `useQuiz`

**Choice**：
- 新增 `data/quiz/question-bank.ts`：`const QUESTION_BANKS: Record<Locale, readonly Question[]> = { "zh-TW": QUESTION_BANK, en: QUESTION_BANK_EN }`、`export function getQuestionBank(locale: Locale)`；檔頭繁中註解寫明「只在 server 端呼叫，client 模組匯入會把兩語系題庫都打進 bundle」。
- `app/[locale]/quiz/page.tsx`：`<QuizClient questionBank={getQuestionBank(locale)} />`。
- `QuizClient({ questionBank })` → `<QuizShell questionBank={questionBank} />`（`dynamic` 的 loader 與 `loading` 不變）→ `useQuiz(questionBank)`。
- client 端測驗模組（`hooks/useQuiz.ts`、`components/quiz/**`、`QuizClient.tsx`）對 `data/quiz/` 只能 `import type`，由 `components/quiz/question-bank-imports.test.ts` 以 AST 守住（寫法照 `lib/sync/sync-status.keys.test.ts`）。

**Rationale**：題庫成為 RSC payload 的一部分，每頁只序列化當前語系那一份（25 題，約十數 KB），頁面仍為靜態產出（●）；`restart()` 重新抽題需要整份題庫在 client，props 傳入正好滿足。題庫內容之前在 client JS chunk，改為隨 HTML 送出，總量相近。

**Alternatives considered**：
- client 端 `useLocale()` 後 `import()` 對應語系的題庫：多一段非同步載入狀態與 loading 畫面，單元測試要處理 Promise；runbook 基線已指定 server 選定。
- React context 提供題庫：context 預設值仍得匯入一份題庫，且多一層 provider。
- 讓 `useQuiz(bank?)` 預設中文題庫：`useQuiz.ts` 會以值匯入中文題庫，英文頁照樣帶上中文——違反 Goal 2。

### Decision: `useQuiz(bank)` 為必填參數，既有 `useQuiz.test.ts` 改 16 處呼叫

**Choice**：`export function useQuiz(bank: readonly Question[]): UseQuizReturn`；`buildShuffledQuestions(bank)` 與 `createInitialState(bank)` 改收參數，`useState(() => createInitialState(bank))`、`restart()` 以同一份 `bank` 重建。`bank` 視為掛載期間不變（測驗頁的題庫由 server 決定、換語系會重新掛載整棵樹），不另寫「bank 改變時重抽」的 effect。既有 `hooks/useQuiz.test.ts` 的 16 處 `renderHook(() => useQuiz())` 改為 `useQuiz(QUESTION_BANK)`（該檔已匯入 `QUESTION_BANK`），it 名稱與斷言一字不改——見「既有測試檔變動清單」第 1 項。

**Rationale**：必填參數讓 tsc 擋下任何漏傳；可選參數必然需要預設題庫（見上一節的否決理由）。

**Alternatives considered**：保留 `useQuiz()` 並新增 `useQuizWithBank(bank)`：兩個 hook 做同一件事，主 spec 的 hooks 歸屬清單也要多一筆（`hooksInventory.test.ts` 會擋），不值得。

### Decision: 單一 `quiz` namespace，client 範圍 `quiz: ["quiz"]`

**Choice**：`quiz` namespace 由 L2 的兩個 key 擴充為下表全部 key；`i18n/client-namespaces.ts` 新增 `quiz: ["quiz"]`（只加這一行與一行註解，其他範圍不動）；`app/[locale]/quiz/page.tsx` 照 `scoreboard/page.tsx` 的寫法 `const messages = await getMessages()`，以 `<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>` 包住 `QuizClient`（頁首 `h1`／`p` 在 provider 外，由 `getTranslations({ locale, namespace: "quiz" })` 取值）。

**Rationale**：`metaTitle`、`metaDescription`、`heading`、`intro` 四個 server 用的值會一併送到 client，但它們本來就以 `<title>`、`<meta>`、`<h1>`、`<p>` 出現在同一份 HTML，多送一次的量可以忽略；這與 L2 對 `CLIENT_NAMESPACES.scoreboard` 的取捨一致（runbook「L2 留給後續各棒」）。測驗頁的 client 元件不顯示核心錯誤、不需要同步提示，所以範圍**不含** `errors`、`sync`。navbar 在 `site-document.tsx` 的上層 provider，不受巢狀 provider 影響。

**Alternatives considered**：
- 拆成 `quiz`（server：meta＋頁首）與 `quizPlay`（client）兩個 namespace：省下四個短字串，代價是同一頁的文案分兩處、key 命名多一套規則。
- 不登記範圍、頁首與作答文案全由 server 渲染後以 props 傳入：`QuestionCard` 的題號與結果頁的 plural 需要執行期參數，只能在 client 翻譯。

### Decision: key 與 ICU（中文逐字相同）

| key | zh-TW（＝現有字面量） | en | 使用處 |
|---|---|---|---|
| `quiz.heading` | 規則隨堂測驗 | Rules Quiz | `page.tsx`（server） |
| `quiz.intro` | 隨機抽取 10 題，測驗你對匹克球規則的掌握程度 | Answer 10 random questions to test your knowledge of pickleball rules | `page.tsx`（server） |
| `quiz.progress` | 第 {current} 題，共 {total} 題 | Question {current} of {total} | `QuestionCard` |
| `quiz.trueOption` | 正確 | True | `QuestionCard` 的 `getDisplayOptions` |
| `quiz.falseOption` | 錯誤 | False | 同上 |
| `quiz.explanationLabel` | 解說： | `Explanation: `（**結尾一個半形空白**） | `QuestionCard` |
| `quiz.nextQuestion` | 下一題 | Next question | `QuestionCard` |
| `quiz.seeResults` | 看結果 | See results | `QuestionCard` |
| `quiz.result.scoreLabel` | {count, plural, other {答對題數}} | {count, plural, one {correct answer} other {correct answers}} | `ResultScreen`（`count` 為 `correctCount`） |
| `quiz.result.encouragementHigh` | 太強了！你已經是規則達人了 | Amazing! You're already a rules expert | `ResultScreen`（比例 ≥ 0.8） |
| `quiz.result.encouragementMedium` | 不錯！再練習幾次就能完全掌握規則 | Nice work! A few more tries and you'll have the rules down | `ResultScreen`（≥ 0.5） |
| `quiz.result.encouragementLow` | 繼續加油，回去再讀一次指南吧！ | Keep at it. Go back and read the guide again! | `ResultScreen`（其餘） |
| `quiz.result.retry` | 再試一次 | Try again | `ResultScreen` |
| `quiz.result.backToGuide` | 回到指南 | Back to the guide | `ResultScreen`（`Link href="/"`，經 `@/i18n/navigation` 補 `/en`） |

說明：
- **題號**：現有 JSX `第 {questionNumber} 題，共 {total} 題` 渲染為「第 3 題，共 10 題」，ICU 版本渲染結果逐字相同（既有 E2E `getByText(/第 \d+ 題，共 10 題/)` 不受影響）。英文「Question 3 of 10」不涉及單複數。
- **答對題數標籤（ICU plural）**：中文只有 `other` 一類、標籤不隨數字變，但 `messages.test.ts` 要求兩語系 ICU 參數名稱一致，所以中文也寫成 `{count, plural, other {答對題數}}`，渲染結果與原字面量相同。英文依 `count` 選「correct answer／correct answers」。這是 runbook「英文單複數一律 ICU plural」在本頁唯一的落點（頁首「10 題」是固定數字的整句，不拆參數）。
- **解說標籤的結尾空白**：中文「解說：」以全形冒號直接接解說文字；英文需要「Explanation: 」再接文字。若在 JSX 加 `{" "}` 會讓中文 DOM 多一個空白（違反逐字不變），所以空白放在英文值裡；`QuestionCard.locale.test.tsx` 以「解說區文字以 `Explanation: ` 開頭」守住，翻譯檔改動時去掉空白會轉紅。
- **英文撇號**：`You're`、`you'll` 的單引號後接字母，ICU 視為一般字元（只有後接 `{`、`}` 才是跳脫）；`icuArgumentNames` 同此規則，參數一致性檢查不受影響。apply §1.3 以 `createTranslator` 實際渲染確認。
- **中文逐字的保證**：① 實作時 zh 值以 `git show main:<原檔>` 的字面量為準（tasks 檔頭）；② 4.3、4.5 的中文 it（regression guard）以字面量寫死題號、選項、解說標籤、按鈕與答對題數標籤，既有 `ResultScreen.test.tsx` 守三則鼓勵文字、既有 E2E `quiz.spec.ts` 守題號格式；③ 頁首 `heading`／`intro` 沒有單元測試，由 tasks 7.4 的 python 逐字比對（12 行字面量對 `zh-TW.json`）與 7.7 的 preview `<h1>` 檢查補上；④ Stage 1 逐條核對。
- `getEncouragement(correct, total)` 改回傳 `{ key, Icon }`（`key` 為上表三個 `encouragement*` 之一），元件端 `t(\`result.${key}\`)`；比例門檻與圖示不變（主 spec `emoji-free-ui` 的圖示錨點不受影響）。
- `getDisplayOptions(q, labels)` 仍在 `QuestionCard.tsx`（主 spec「抽題與洗牌」要求由它在渲染時提供），改收 `[t("trueOption"), t("falseOption")]`。

### Decision: 英文題庫的譯法

- 規則用語對照 USA Pickleball 官方規則書；譯名一律依 runbook「術語表」（含「Wave 3 追加」與「術語整合」定案），本棒用到的條目見「術語對照」節。
- **單位逐項對譯、不改數值**：`公尺`→`m`、`英尺`→`ft`、`公分`→`cm`、`英吋`→`in`；選項與含 `×` 的尺寸算式（如 `20 ft × 44 ft`、`20 × 44 ft`）用縮寫，解說中以單一數值敘述長度時寫全字 `feet`／`inches`（如 `7 feet`、`34 inches`），公制一律縮寫。選項只換單位不換算，避免只有正解寫英制而洩漏答案。
- **廚房（非截擊區）**：依術語表「Kitchen 全稱規則」，題目隨機出現，閱讀單位為**每一題**（題目、選項、解說合計；Wave 3 裁定接受「每一題至少一次」）：每題提到 Kitchen（含 `Kitchen line`）時至少一處寫全稱 `the Kitchen (Non-Volley Zone)`，優先放題目，題目沒提到則放選項或解說，其餘寫 `the Kitchen`；同時提到兩個名稱時 Kitchen 在前。選項會洗牌，全稱不保證出現在同題的第一處，屬裁定接受的取捨。
- **「方」與「隊」**：中文「發球方／接球方」譯 serving side／receiving side，只有中文明寫「隊」時才用 team（術語整合裁定 2）；「換邊發球」在一般語境為 side out，**規則題的發球失誤結果譯 loss of serve**（雙打第一發球員失誤只換第二發球員，不是 side out；verify 第 1 輪 W1）；「落地球」在規則語境寫 a ball that has bounced／hit off the bounce，不寫 groundstroke（groundstroke 只用於 L7 擊球術語卡）；規則語境的「回合」為 rally，與對戰分配的 round 不同。
- 題目中的英文原文括注（如「讓球（Let serve）」「截擊（Volley）」）在英文版直接寫英文術語，不重複括注。
- 全文見「英文題庫（逐字稿）」，Implementer 逐字照抄；Stage 1 逐題核對與中文語意一致（特別是是非題的真假不可翻反）。

### Decision: `hardcodedHan` 允許清單——移除三項、收窄一項

**Choice**：刪除 `nextjs-pickball/app/[locale]/quiz/page.tsx`、`nextjs-pickball/components/quiz/`、`nextjs-pickball/data/quiz/` 三項（皆 `removeIn: "i18n-quiz"`），加入一項：

```ts
{
	path: "nextjs-pickball/data/quiz/questions.ts",
	removeIn: null,
	reason: "zh-TW question bank data module; each locale has its own module (English: questions.en.ts)",
},
```

**Rationale**：`data/quiz/` 目錄換成其範圍內的單一檔案屬「收窄」（主 spec「寫死漢字的允許清單只減不增」明文允許，負責的 change 寫明理由後可設為永久）；中文版資料模組是 runbook 判準 3 列舉的正當理由。新增的 `questions.en.ts`、`question-bank.ts` 不含漢字，不需要也不得被涵蓋。

**驗證方式**：5.2 先刪三項、不加新項，單檔跑既有 `hardcodedHan.test.ts` 應轉紅且列出的檔案**只有** `data/quiz/questions.ts`（94 行）——核對 §4 確實已把元件與頁面的漢字搬完（核對盤點用，不另計 TDD 循環，比照 L3）；再加入永久項目轉綠。

### Decision: 測試位置與 TDD 紅燈來源

| 新測試檔（`nextjs-pickball/` 下） | 紅燈來源 |
|---|---|
| `data/quiz/questions.en.test.ts` | 英文模組不存在（匯入失敗） |
| `data/quiz/question-bank.test.ts` | 選擇器模組不存在 |
| `hooks/useQuiz.bank.test.ts` | `useQuiz` 忽略參數、仍從中文題庫抽題（測試題庫的 id 不在其中） |
| `components/quiz/question-bank-imports.test.ts` | `hooks/useQuiz.ts` 以值匯入 `QUESTION_BANK`（另一個 it「英文題庫只以型別匯入中文題庫」為 regression guard，verify 第 1 輪 S2） |
| `i18n/client-namespaces-quiz.test.ts` | `CLIENT_NAMESPACES.quiz` 不存在 |
| `components/quiz/QuestionCard.locale.test.tsx` | 英文 it：顯示中文；中文 it：**regression guard** |
| `components/quiz/ResultScreen.locale.test.tsx` | 英文 it：顯示中文；中文 it：**regression guard** |
| `i18n/hardcoded-han-quiz.test.ts` | 三個 `i18n-quiz` 項目仍在 |

- `useQuiz.bank.test.ts` 的測試題庫在檔內以程式產生 12 題（id `fixture-01`～`fixture-12`，單選與是非各半），不依賴任一語系的題庫內容。
- `question-bank-imports.test.ts` 的受檢檔：`hooks/useQuiz.ts`、`app/[locale]/quiz/QuizClient.tsx`、`components/quiz/` 下所有非測試 `.ts`／`.tsx`（以目錄走訪，日後新增元件自動納入）；模組路徑以 `@/data/quiz/` 開頭或相對路徑解析後落在 `data/quiz/` 即受檢；動態 `import()` 指向題庫同樣違規；只有整句 `import type …` 算合格（`import { type X }` 在 `verbatimModuleSyntax` 下仍輸出 `import {} from`，模組照樣載入；與 L7 `client-data-imports.test.ts` 一致，verify 第 2 輪 W1 收緊），`export … from` 指向題庫一律違規。
- 英文元件測試以 `setTestLocale("en")`（`tests/i18n-mock.ts`）切語系，期望值讀自 `@/messages/en.json`（`QuestionCard` 的「Question 3 of 10」「Explanation: 」等以字面值寫死，同時守住譯文）；`CJK_PATTERN` 取自 `tests/cjk.ts`。替身的 `Link` 不補 `/en` 前綴（`nextjs-pickball/CLAUDE.md` 已知落差），「回到指南」導向 `/en` 由 E2E 驗收。
- `messages.test.ts`（key 與 ICU 參數一致、en 無中日韓字元）在 4.2 隨翻譯一起加入時全程綠，屬 regression guard；它是 ICU 參數名稱不一致的唯一守門。
- 純呈現的 `QuizShell`、`QuizClient` 與入口 `page.tsx` 屬 TDD 例外層，以 E2E 與 tsc 驗收。

### Decision: E2E 與執行時機

新增 `nextjs-pickball/tests/e2e/i18n/quiz.spec.ts`（`i18n` project，chromium），4 條：

1. 「英文測驗頁完整作答流程皆為英文且回到指南導向 /en」：等「Question 1 of 10」可見（`ssr: false` 載入完成）再作答；選項按鈕以 `filter({ hasNotText: /Next question|See results|Try again/ })` 排除；「頁面文字不含中日韓字元」以 `page.evaluate` 複製 `document.body`、移除 `header`、`[role="banner"]`、`script`、`style`、`noscript` 後取 `textContent` 判定（測驗頁沒有 `main` landmark；排除 navbar 是為了 L9 加入「繁體中文」切換鈕後不誤判）；console 監聽比照既有 `tests/e2e/specs/quiz.spec.ts`（hydration 錯誤與 console error 皆 0，可順帶攔下 `MISSING_MESSAGE`）。
2. 「英文測驗頁 HTML 只帶英文題庫，中文測驗頁只帶中文題庫」：`request.get()` 取 HTML；樣本由 spec 從兩個題庫模組匯入後挑選（第一個 `text` 不含 `"`、`'`、`\`、`<`、`>`、`&` 者，避開 RSC payload 的跳脫），並斷言樣本存在。
3. 「測驗翻譯只序列化進測驗頁」：`/en` 不含 `en.quiz.result.encouragementHigh`、`/en/quiz` 含之。
4. 「英文測驗頁在手機寬度不出現水平捲動」：`test.use({ viewport: { width: 375, height: 667 } })`，作答中與結果頁各量一次 `scrollWidth <= clientWidth`。

**實作期間不執行**：只做 tsc 與 `playwright test --list tests/e2e/i18n/quiz.spec.ts`（列出 4 條）；執行由 coordinator 在合併前全瀏覽器 gate 一次跑。既有 `tests/e2e/specs/quiz.spec.ts`（中文 A～D）不改檔，五個瀏覽器 project 照跑，作為中文零迴歸與 `ssr: false` 的 hydration 守門。E2E spec SHALL NOT 使用 `waitForTimeout`。

## 英文文案（Stage 1 依術語表逐條核對）

UI 文案見上方「key 與 ICU」表；題庫見下節。兩者合計的術語對照見「術語對照」。

## 英文題庫（逐字稿）

`QUESTION_BANK_EN` 的內容，依中文題庫順序；`options` 的順序與中文相同（正解皆在索引 0，與中文一致，`useQuiz` 會洗牌）。字串內的 `×` 為 U+00D7、`–` 為 U+2013（中文題庫已使用同樣字元）。實作時字串以單引號包住者，內含的 `'` 需跳脫。

| id | type | text | options（依序） | correctIndex／correct | explanation |
|---|---|---|---|---|---|
| court-01 | multiple-choice | What are the dimensions of a standard pickleball court (doubles)? | 6.1 m × 13.4 m／7 m × 14 m／5.5 m × 12 m／6 m × 14.6 m | 0 | A standard pickleball court is 20 ft × 44 ft, about 6.1 m × 13.4 m, similar in size to a badminton court. |
| court-02 | multiple-choice | How far does the Kitchen (Non-Volley Zone) extend back from the net? | 2.13 m (7 ft)／1.83 m (6 ft)／2.5 m／3 m | 0 | The Kitchen extends 7 feet (about 2.13 m) from the net on each side and is the most strategic area of a pickleball court. |
| court-03 | true-false | Pickleball singles and doubles are played on a court of the same size. | — | true | Singles and doubles are both played on the same 20 × 44 ft court. Unlike tennis, there are no separate singles sidelines. |
| court-04 | multiple-choice | What is the height of a pickleball net at the center? | 86 cm (34 in)／91.44 cm (36 in)／80 cm (31.5 in)／100 cm (39 in) | 0 | The net is 34 inches (about 86 cm) high at the center and 36 inches (91.44 cm) at the posts, so it dips slightly in the middle. |
| serve-01 | multiple-choice | When serving, the paddle must contact the ball below which part of the body? | Waist／Shoulders／Chest／Elbow | 0 | Pickleball serves must be underhand, and the ball must be contacted below the waist (navel level). |
| serve-02 | true-false | When serving, both of the server's feet must be behind the baseline without touching it. | — | true | When serving, both feet must stay behind the baseline and must not touch or cross the baseline or the imaginary extension of the centerline until the ball is struck. |
| serve-03 | multiple-choice | Where must a serve land to be valid? | The diagonally opposite service court (beyond the Kitchen)／Anywhere on the opponents' side／Inside the Kitchen／Behind the baseline | 0 | A serve must land in the diagonally opposite service court and must not land in the Kitchen (Non-Volley Zone) or on its lines. |
| serve-04 | true-false | Under the official rules since 2021, a serve that touches the top of the net and lands in the correct service court is good, and play continues. | — | true | USA Pickleball eliminated the let serve rule in January 2021: a serve that touches the net and lands in the correct service court is in play, and the serve is no longer replayed. |
| serve-05 | multiple-choice | A serve lands on the Kitchen line. What is the result? | Fault, loss of serve／In, play continues／Let, replay the serve／Point | 0 | A serve that lands on any line of the Kitchen (Non-Volley Zone), including the Kitchen line, counts as landing in the Kitchen. It is a service fault, and the server loses the serve. |
| score-01 | multiple-choice | In traditional (side-out) scoring, which side can score points? | Only the serving side／Only the receiving side／Either side／The referee decides | 0 | In traditional (side-out) scoring, only the serving side can score. When the receiving side wins a rally, it does not score a point; at most, it earns the serve. |
| score-02 | multiple-choice | How many points does a pickleball game usually go to (winning by 2)? | 11 points／15 points／21 points／9 points | 0 | Standard games are played to 11 points, and you must lead by at least 2 points to win. Some tournaments play to 15 or 21. |
| score-03 | true-false | In doubles, the score is called as three numbers, for example "5-3-2". | — | true | The doubles score is called as "serving side score – receiving side score – server number". For example, "5-3-2" means the serving side has 5, the receiving side has 3, and server 2 is serving. |
| score-04 | multiple-choice | In a doubles score call, what does the third number mean? | The server number (1 or 2)／The current game number／A handicap／The number of side switches | 0 | The third number is the server number. Each team has a server 1 and a server 2: server 1 serves first, server 2 serves after server 1 loses the serve, and when server 2 also loses it, it is a side out. |
| foul-01 | true-false | A ball that lands on the sideline or baseline is in. | — | true | A ball that lands on any line is in. The one exception is a serve that lands on a line of the Kitchen (Non-Volley Zone). |
| foul-02 | multiple-choice | Which of the following is always a fault? | Volleying the ball while in the Kitchen (Non-Volley Zone)／Volleying the ball near the baseline／Hitting a backhand volley／Hitting a ball that has bounced while standing in the Kitchen | 0 | Volleying (hitting the ball before it bounces) in the Kitchen is the most common violation, known as a Kitchen violation. Stepping into the Kitchen to hit a ball that has bounced is legal. |
| foul-03 | true-false | During a rally, a ball that touches the top of the net and lands in bounds on the opponents' side is good, and play continues. | — | true | During a rally, a ball that touches the net and lands in bounds on the opponents' side is a legal shot, and play continues. |
| foul-04 | multiple-choice | In doubles, where may the receiver's partner stand before the rally starts? | Any legal position on the court／Only in the Kitchen (Non-Volley Zone)／Behind the baseline only／Only in their own service court | 0 | The receiver's partner may stand in any legal position on the court. Only the server's position is strictly regulated (behind the baseline). |
| foul-05 | true-false | Stepping into the Kitchen (Non-Volley Zone) is a fault whether or not the player is volleying. | — | false | It is only a fault to step into or touch the Kitchen while volleying. Entering the Kitchen when not volleying is completely legal, for example to hit a ball that has bounced. |
| equip-01 | multiple-choice | Compared with fiberglass paddles, what is a characteristic of carbon fiber paddles? | Stiffer, with a more controlled feel／Softer and bouncier, with faster ball speed／Heavier and more durable／Cheaper and better for beginners | 0 | Carbon fiber faces are stiffer and thinner than fiberglass, giving more precise control and placement. Fiberglass is softer and gives more pop and power on contact. |
| equip-02 | true-false | A pickleball is a hollow plastic ball with holes. | — | true | A pickleball is a hollow, hard plastic ball with 26–40 round holes. It looks like a golf ball with holes, but larger. |
| equip-03 | multiple-choice | Under USA Pickleball rules, what is the maximum combined length and width of a paddle? | 60.96 cm (24 in)／55 cm (21.7 in)／65 cm (25.6 in)／70 cm (27.6 in) | 0 | USA Pickleball limits a paddle's combined length and width to 24 inches (60.96 cm), and its length alone to 17 inches (43.18 cm). |
| equip-04 | true-false | Outdoor balls have smaller and more numerous holes than indoor balls, making them more resistant to wind. | — | true | Outdoor balls have smaller, more numerous holes, which reduce drag and the effect of wind. Indoor balls have larger holes and a softer body, suited to indoor courts with wooden floors. |
| two-bounce-01 | true-false | After the serve, the receiving side must let the ball bounce before hitting it and may not volley it. | — | true | The Two-Bounce Rule requires the receiving side to let the serve bounce before hitting it. This is mandatory. |
| two-bounce-02 | true-false | The Two-Bounce Rule applies only to the receiving side, so the serving side may volley the return. | — | false | The Two-Bounce Rule applies to both sides: the receiving side must let the serve bounce, and the serving side must also let the return bounce before hitting it. After that, both sides may volley freely. |
| two-bounce-03 | multiple-choice | Which statement correctly describes the Two-Bounce Rule? | After the serve, the receiving side and the serving side must each let the ball bounce once before anyone may volley／Every ball in a rally must bounce twice before it is hit／It applies only to the serve; later shots are not restricted／The receiving side must let the ball bounce twice before returning it | 0 | The Two-Bounce Rule means the first two shots of every rally (the serve and the return) must bounce before they are hit: the receiving side lets the serve bounce, then the serving side lets the return bounce. After that, both sides may volley. |

註：表格中的 `／` 只是本文件分隔選項的符號，不屬於任何選項文字。

## 術語對照（已收錄於 runbook 術語表「Wave 3 追加」，以該表為準）

本棒 propose 時提出的新譯名已由 coordinator 於 Wave 3 術語整合收錄；下表只列本棒用到的條目，與術語表不一致時以術語表為準。

| 中文 | 英文 | 備註 |
|---|---|---|
| 解說 | Explanation | 測驗解說標籤；值結尾帶一個半形空白 |
| 第 N 題，共 M 題 | Question N of M | |
| 下一題／看結果 | Next question／See results | 測驗按鈕 |
| 再試一次 | Try again | 結果頁按鈕 |
| 回到指南 | Back to the guide | 結果頁連結（與 L7 互動體驗的「回到完整指南」Back to the full guide 不統一，已裁定） |
| 答對題數 | correct answer(s) | ICU plural |
| 正確／錯誤（是非題選項） | True／False | |
| 規則達人 | rules expert | |
| 發球方／接球方 | serving side／receiving side | 中文為「方」一律 side（術語整合裁定 2） |
| 發球隊／接球隊、每隊 | serving team／receiving team、each team | 只在中文明寫「隊」時用 team（score-04 解說） |
| 我方分–對方分（報分） | serving side score – receiving side score | score-03 依語意譯，不用計分板的 Us／Them（術語整合裁定 11） |
| 發球員／接發球員 | server／receiver | |
| 發球員編號（1 號、2 號） | server number（server 1、server 2） | 雙打報分第三個數字 |
| 報分 | score call／call the score | |
| 發球區 | service court | |
| 底線／邊線／中線 | baseline／sideline／centerline | |
| 非截擊區邊線 | Kitchen line（全稱語境寫 a line of the Kitchen (Non-Volley Zone)） | 規則書亦稱 non-volley line；本站以 Kitchen line 為主 |
| 截擊 | volley | 動詞同形 |
| 落地球（打落地球） | a ball that has bounced／hit off the bounce | 規則語境；不用 groundstroke（只用於 L7 擊球術語卡） |
| 下手發球 | underhand serve | |
| 讓球（Let serve） | let serve | 2021 年起廢除 |
| 發球失誤 | service fault | 泛指失誤用 fault |
| 換邊發球（失去發球權） | side out | 句中小寫；規則題「發球失誤，換邊發球」的結果譯 loss of serve（verify 第 1 輪 W1） |
| 犯規／違規 | fault／violation | 規則書以 fault 為主 |
| 界內 | in／in bounds | |
| 回合（一來一往的攻防） | rally | 對戰分配機的輪次才是 round（術語整合裁定 7） |
| 局 | game | |
| 讓分 | handicap | |
| 球拍 | paddle | |
| 玻璃纖維／碳纖維 | fiberglass／carbon fiber | |
| 室內球／室外球 | indoor ball／outdoor ball | |
| 球網中心高度／網柱 | net height at the center／post | |
| 公尺／公分／英尺／英吋 | m／cm／ft（句中 feet）／in（句中 inches） | 逐項對譯、不換算；用法見 Decision「英文題庫的譯法」 |

既有術語表條目照用：pickleball、singles／doubles、serve／return、the Kitchen (Non-Volley Zone)（全稱規則見 Decision「英文題庫的譯法」）、Two-Bounce Rule、traditional (side-out) scoring、Rules Quiz、Pickleball Guide。

## 既有測試檔盤點與變動清單

propose 時以 `grep -rln` 掃 `nextjs-pickball/` 下所有測試檔與 E2E spec（關鍵字：`quiz`、`Quiz`、`QUESTION_BANK`、`useQuiz`、`QuizShell`、`QuestionCard`、`ResultScreen`、`QuizClient`、`data/quiz`、測驗文案「規則隨堂測驗」「題，共」「解說：」「看結果」「下一題」「再試一次」「回到指南」「答對題數」「規則達人」），並 grep 所有 `setTestLocale` 的使用者。逐檔判定：

| 檔案（`nextjs-pickball/` 下） | 類別 | 判定 | 是否改檔 |
|---|---|---|---|
| `hooks/useQuiz.test.ts` | ③ 介面改形狀 | 16 處 `useQuiz()` 在 `useQuiz(bank)` 必填後 tsc 失敗、執行期 `bank` 為 `undefined` | **改**：見變動清單第 1 項 |
| `data/quiz/questions.test.ts` | ③ | 匯入 `QUESTION_BANK` from `./questions`，中文模組匯出不變 | 不改 |
| `components/quiz/ResultScreen.test.tsx` | ① 中文文案查元素 | 預設語系 `zh-TW`，翻譯後渲染相同中文；`getByText(..., { exact: true })` 取到的段落仍只含文字節點＋圖示 | 不改（regression guard） |
| `tests/e2e/specs/quiz.spec.ts` | ① | 只開中文 `/quiz`；題號 ICU 渲染結果與原 JSX 逐字相同；按鈕名稱不變 | 不改（中文零迴歸守門） |
| `tests/e2e/recording/scoreboard-recording.spec.ts:316～319` | ① | 以 navbar「測驗」連結進入 `/quiz`，不讀測驗內容 | 不改 |
| `tests/e2e/user-data/local-import.spec.ts:18` | — | `/quiz` 僅作中性頁面導覽 | 不改 |
| `app/[locale]/metadata.test.ts` | ②③ | 匯入 `quiz/page` 的 `generateMetadata`；`pageMetadata` 只讀 `metaTitle`／`metaDescription`，`quiz` 加 key 不影響 `toBe`；page 模組新增匯入（`question-bank`、`getMessages`、`NextIntlClientProvider`）在 happy-dom 下皆可載入（不得引入 `server-only` 之類的套件） | 不改 |
| `i18n/client-namespaces.test.ts` | ② | 走訪 matchmaker 以外所有範圍斷言不含 `errors`；新增 `quiz: ["quiz"]` 仍綠（it 名稱由 L5 改為「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」，本棒不再改） | 不改 |
| `i18n/client-namespaces-guide-tour.test.ts`（L7 新增） | ② | 斷言 `guide` 不在任何範圍、`home`／`tour` 的成員；不寫死範圍總數，新增 `quiz` 仍綠 | 不改（§1.2 依 L7 合併後實際內容複核） |
| `messages/messages.test.ts` | ② | key 集合、ICU 參數、en 無中日韓、登記表 namespace 存在——兩語系同步新增時全綠 | 不改 |
| `i18n/hardcodedHan.test.ts` | ② `toEqual([])` | 允許清單收窄後 `uncovered`、`stale` 皆空 | 不改 |
| `i18n/hardcoded-han-core.test.ts` | ② | 只看核心套件項目 | 不改 |
| `i18n/pick-messages.test.ts`、`i18n/page-metadata.test.ts` | ② | 不涉及 `quiz` 的 key 集合 | 不改 |
| `tests/e2e/i18n/routing.spec.ts`、`metadata.spec.ts`、`navbar.spec.ts` | ① | `/en/quiz` 只驗 200、noindex、title、navbar 連結，皆不變 | 不改 |
| `components/layout/SiteNavbar*.test.tsx` | ① | navbar 的「測驗／Quiz」連結屬 L2，不變 | 不改 |
| 其他 `setTestLocale("en")` 使用者（`not-found.en`、`page.errors`、`LoginForm.*`、`AccountEntry.en`、`SyncStatusNotice.en`、`LocalFallbackBanner.en`，以及替身本身的 `tests/i18n-mock.test.tsx`、`tests/i18n-server-mock.test.ts`；L4～L7 新增者於 §1.2 重 grep） | ① | 不渲染測驗元件 | 不改 |
| 關鍵字的其他命中：`lib/navActive.test.ts`、`hooks/useLeaveConfirm.test.tsx`、`components/scoreboard/Scoreboard.test.tsx`（`/quiz` 只是路徑字串）；`components/matchmaker/CourtCard.test.tsx`、`components/matchmaker/local-import-view.test.ts`、`lib/matchmaker/{rating,remote-transfer}.test.ts`（「再試一次」出現在其他元件的錯誤訊息） | — | 與測驗元件、`quiz` namespace 無關 | 不改 |
| `app/emojiFree.test.ts` | ② | 掃描 `messages/*.json` 與 `data/**`：新增英文值與英文題庫不含 emoji（`×`、`–` 中文題庫已在用） | 不改 |
| `hooks/hooksInventory.test.ts` | — | 不新增 hook | 不改 |

### 既有測試檔變動清單

1. **`nextjs-pickball/hooks/useQuiz.test.ts`**：16 處 `renderHook(() => useQuiz())` 改為 `renderHook(() => useQuiz(QUESTION_BANK))`（第 8、13、21、27、33、39、45、52、59、68、77、89、99、110、121、140 行；`QUESTION_BANK` 已在第 4 行匯入）。**it 名稱、斷言、import 一字不改**。理由：`useQuiz` 改為必填參數（Decision「`useQuiz(bank)` 為必填參數」），以中文題庫呼叫即為原行為，既有 16 個 it 原樣守住抽題、狀態機與洗牌。此修改以獨立 `test:` commit 落地（3.2），diff 只能是這 16 行。

除此之外，既有測試檔**零修改**；apply 期若發現需要改動清單外的既有測試才能綠，停下回報 coordinator（L2、L3 皆曾因漏看而 BLOCKED 一次）。

## 與其他 Wave 3 棒重疊的檔案

本棒排在 L4～L7 之後 apply；以下檔案其他棒也會改，§1.2 對齊時逐列核對：

| 檔案 | 其他棒 | 本棒的改動 |
|---|---|---|
| `nextjs-pickball/messages/{zh-TW,en}.json` | 全部 | 只動 `quiz` namespace（保留 L2 的 `metaTitle`／`metaDescription`） |
| `nextjs-pickball/i18n/client-namespaces.ts` | L4（scoreboard）、L5／L6（matchmaker）、L7（新增 `home`、`tour`） | 只加 `quiz` 一行 |
| `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` | 全部 | 只動三個 `i18n-quiz` 項目＋一個新永久項目 |
| `openspec/specs/i18n/spec.md`「client 元件只收到所需的 namespace」 | L4～L7 皆 MODIFIED；L7 把本文改為只寫原則、範圍清單移到 Scenario「登記的範圍」（Wave 3 裁定全波採此結構） | 本文不動；只在 Scenario「登記的範圍」追加 `quiz` 範圍（範圍總數加一）並附本棒兩個 Scenario。propose 時以 L7 草稿為底，§1.2 以 L7 封存後的主 spec 原文重寫 |
| `nextjs-pickball/CLAUDE.md` 多語系段與目錄約定 | 全部；「長篇資料每語系一個資料模組」由 L7 先寫入 | 只改 `CLIENT_NAMESPACES` 範圍清單與 server 專用 namespace 清單；資料模組慣例若已存在（L7 寫入）只補 `data/quiz/` 的範例，不重複；不存在才新增 |
| 資料模組寫法 | **L7**（`data/guide/*.en.ts`、`guide-data.ts`）、L5（`skillLevels.en.ts`） | Wave 3 已定案同一套慣例（見 Decision「題庫每語系一個資料模組」）；§1.2 核對 L5、L7 合併後的實際寫法，不一致時停下回報 coordinator |

## Risks / Trade-offs

- [i18n「client 元件只收到所需的 namespace」被 L4～L8 先後 MODIFIED] → 依 Wave 3 裁定採 L7 結構：本文只寫原則（L7 草稿 415 字，上限 500），範圍清單在 Scenario「登記的範圍」；本棒不動本文，只在該 Scenario 追加 `quiz` 並新增兩個 Scenario。§1.2 以 L7 封存後的主 spec 原文為底重寫並以 python 逐段比對（除「登記的範圍」的 `quiz` 追加與兩個新 Scenario 外逐字相同、其他 Scenario 無遺失）；若屆時本文已超過 500 字或結構不是 L7 結構，停下回報 coordinator，不得自行刪改其他句子。
- [題庫隨 HTML 送出] → `/en/quiz`、`/quiz` 的 HTML 各多約十數 KB（題庫從 JS chunk 移到 RSC payload），頁面仍為 ●；§7.3 記錄兩頁 HTML gzip 大小。
- [英文撇號被 ICU 誤判為跳脫] → 只有後接 `{`、`}`（plural 內含 `#`）才是跳脫；§1.3 以 `createTranslator` 實際渲染兩則含撇號的鼓勵文字確認。
- [`Explanation: ` 的結尾空白被編輯器或格式化工具去掉] → `QuestionCard.locale.test.tsx` 以 `startsWith("Explanation: ")`＋解說文字完整比對守住。
- [中文 ICU `{count, plural, other {答對題數}}` 看起來多餘] → 兩語系 ICU 參數一致是 `messages.test.ts` 的硬規則；渲染結果與原字面量相同，由 `ResultScreen.locale.test.tsx` 的中文 it 與既有 `ResultScreen.test.tsx` 守住。
- [是非題譯反] → 結構測試只比 `correct` 布林，語意由 Stage 1 逐題核對中英題目的真假；serve-04 另有關鍵字守門。
- [client 模組日後以值匯入題庫而不自知] → `question-bank-imports.test.ts` 走訪整個 `components/quiz/` 目錄，新元件自動納入。
- [替身 `Link` 不補 `/en`] → 「回到指南」的 `/en` 前綴只能由 E2E 驗收（gate）。

## Migration Plan

純前端改動，無資料格式、無 migration、不新增路由檔。回滾＝revert 合併 commit。本批不 push（D3）。

## Open Questions

1. **（已結案，Wave 3 交叉檢查）資料模組命名**：定案 `data/quiz/questions.en.ts`／`QUESTION_BANK_EN`／`data/quiz/question-bank.ts` 的 `getQuestionBank(locale)`，與 L5（`skillLevels.en.ts`／`skillLevelsEn`）、L7（`data/guide/*.en.ts`＋`guide-data.ts` 的 `getGuideData(locale)`）同一套慣例；L7 已放棄子目錄 `data/guide/en/` 寫法。§1.2 只核對 L5、L7 合併後的實際寫法，不一致時停下回報。
2. **（已結案，Wave 3 交叉檢查）i18n MODIFIED 的寫法**：全波採 L7 結構——本文只寫原則、範圍清單在 Scenario「登記的範圍」。本 delta 已改以 L7 草稿為底（本文不動），只在「登記的範圍」追加 `quiz`、範圍總數由六改七，並附「quiz 範圍只含 quiz namespace」「測驗翻譯只進入測驗頁」兩個 Scenario；「errors 只登記在對戰分配範圍」不改（既有測試走訪 matchmaker 以外所有範圍，自動涵蓋 `quiz`）。L4～L6 在同一 Requirement 追加的 Scenario 已依 Wave 3 交叉檢查併入本 delta（L7 delta 同），本棒 §1.2 以 L7 封存後的主 spec 原文重寫時一併保留。
3. **（已結案，Wave 3 術語整合）新譯名收錄**：已收錄進 runbook 術語表「Wave 3 追加」；「落地球」規則語境用 a ball that has bounced／off the bounce（L7 擊球術語卡才用 groundstroke）、「回合」規則語境為 rally、「發球方／接球方」為 serving side／receiving side。審查時依術語表修正逐字稿 5 處（serve-05、score-04 解說改用 side out 與 each team；foul-01 解說補 Kitchen 全稱；foul-02 選項與 two-bounce-03 解說改用落地球的定案譯法）。中文只有 `other` 的 plural、英文 `Explanation: ` 結尾空白、Kitchen 全稱以「每一題」至少一次，皆經 Wave 3 裁定接受。（其後 serve-05 於 verify 第 1 輪 W1 改為 loss of serve）
4. **（leader，apply §1.3 回填，2026-12-06）** Context7 查證結論——**三項皆與 design 一致，不需改設計**。專案版本 next-intl 4.16.3、next 16.2.9（Context7 `/amannn/next-intl` 未收錄 4.16.3 專屬版本，回傳現行文件；以下以實跑補強）：
   - ① **ICU**：文件說明 plural 依 `Intl.PluralRules` 選類別（中文只有一種形式、英文 `one`／`other`）。以 repo 外暫存檔 `/tmp/l8-icu/check.mjs`（不 commit）用 next-intl 套件內的 `createTranslator`（`onError` 直接丟出）實跑：zh `{count, plural, other {答對題數}}` 在 `count` 0／1／6／9／10 皆渲染「答對題數」；en `{count, plural, one {correct answer} other {correct answers}}` 在 1 為「correct answer」、0／6／9／10 為「correct answers」；`Amazing! You're already a rules expert`、`Nice work! A few more tries and you'll have the rules down` 原樣渲染（撇號後接字母不是跳脫，文件只把 `'{…}'` 列為跳脫）；`Explanation: ` 結尾空白保留；`第 {current} 題，共 {total} 題` 渲染「第 3 題，共 10 題」與原 JSX 逐字相同、英文為「Question 3 of 10」。
   - ② **巢狀 provider**：文件（configuration「NextIntlClientProvider」）寫明由 Server Component 渲染的 `NextIntlClientProvider` 自動繼承 `locale`、`messages`、`now`、`timeZone`、`formats`，巢狀實例繼承祖先設定，但各 prop 為**原子**（`messages` 整包取代、不合併）——與 `scoreboard/page.tsx` 只傳 `messages` 的寫法相同，client 端 `useLocale()` 與 `@/i18n/navigation` 的 `Link` 取得的是請求語系。`getTranslations({ locale, namespace })` 為文件列出的第二種呼叫簽章（locale 進入 `cache()` 的鍵），`setRequestLocale` 須在任何 next-intl 函式之前於每個要靜態產出的 page／layout 呼叫——與 design 的 page 寫法一致。
   - ③ **Next 16**：`node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md` 與 `03-api-reference/01-directives/use-client.md`：傳給 Client Component 的 props 必須可由 React 序列化（隨 RSC payload 送出）；`02-guides/lazy-loading.md`：`ssr: false` 只能在 Client Component 內的 `next/dynamic` 使用。本棒的序列化邊界是 `page.tsx`（server）→ `QuizClient`（`"use client"`），`QuizClient` → `QuizShell` 經 `dynamic` 屬 client 內部傳遞、不再序列化；`readonly Question[]` 只含字串、數字、布林與字串陣列，符合可序列化型別。
5. **（leader，apply §1.2 回填，2026-12-06，`main@31300111`）** 對齊 `main` 的結果——**全部一致，artifact 不需改**：
   - `main` 含 L7 合併 `423e2979` 與封存 `175cfb16`。
   - **i18n 主 spec**「client 元件只收到所需的 namespace」已是 L7 結構（本文只寫原則），本文 415 字（上限 500）；以 python difflib 比對 delta 與主 spec 原文：唯一差異為 Scenario「登記的範圍」的「恰有六個範圍」→「七個」與末項後追加「`quiz`（`quiz`，`app/[locale]/quiz/page.tsx`）」，以及末尾新增本棒兩個 Scenario；主 spec 13 個 Scenario 在 delta 中無一遺失（delta 共 15 個）。
   - **quiz 主 spec**「抽題與洗牌」：difflib 差異只有本文第一句（`useQuiz(bank)`／`restart()` 沿用同一份 `bank`／不自行匯入題庫）、首個 Scenario 的 WHEN（`useQuiz(QUESTION_BANK)`）與新增 Scenario「自傳入的題庫抽題…」，其餘逐字相同。
   - `i18n/client-namespaces.ts`：範圍為 `shell`、`login`、`matchmaker`（11 個）、`scoreboard`、`home`、`tour`，無 `quiz`；`client-namespaces.test.ts` 只寫死 `matchmaker` 的期望值、其他範圍只斷言不含 `errors`，`client-namespaces-guide-tour.test.ts`、`client-namespaces-scoreboard.test.ts` 皆不寫死範圍總數——新增 `quiz: ["quiz"]` **不需改任何既有測試**（runbook「L7 留給後續各棒」所說的「`client-namespaces.test.ts` 期望值」只在追加 `matchmaker` 成員時才需同步）。
   - `i18n/hardcoded-han-allowlist.ts`：三個 `removeIn: "i18n-quiz"` 項目仍為 `app/[locale]/quiz/page.tsx`、`components/quiz/`、`data/quiz/`；L7 的 `data/guide/*.ts` 逐檔永久項目 `reason` 寫法為「zh-TW guide data module; each locale has its own module (English: <name>.en.ts)」，與本棒新項目的寫法一致。
   - `messages/*.json` 的 `quiz` 仍只有 `metaTitle`／`metaDescription`。
   - `nextjs-pickball/CLAUDE.md` 多語系段：「client namespace」條目範圍清單到 `tour` 為止、`quiz` 列在「只在 server 用的 namespace」；「**英文資料模組**」條目已由 L7 寫入（`data/guide/*.en.ts`、`getGuideData(locale)`、`client-data-imports.test.ts`）——6.1 ② 走「已存在則只補 `data/quiz/` 範例」。
   - **資料模組寫法**：`data/guide/*.en.ts` 皆為 `import type { X } from "./<name>"`＋`export const <name>En`；`guide-data.ts` 以 `Record<Locale, GuideData>` 查表、`getGuideData(locale)` 回傳同一參照、檔頭註解寫明只在 server 端呼叫——與本棒 Decision 定案一致。
   - **盤點表重跑**（`/tmp` 的 node 腳本，判定同 `hardcodedHan.test.ts`）：介面漢字行數與行號與表格完全相同（page 25、28；QuestionCard 19、56、79、86；ResultScreen 15、16、17、30、40、43；questions.ts 94 行，36～300；QuizClient、QuizShell、useQuiz 皆 0）。總行數欄以「不含檔尾換行」計為 35／20／91／58／48／114／302，與表格差 1 只是計法不同，不屬漂移。
   - **既有測試重新 grep**：關鍵字新命中只有 `components/matchmaker/ExportActions.zh.test.tsx`（「再試一次」出現在列印錯誤訊息，與測驗無關）與 `i18n/hardcodedHan.test.ts`（`VALID_REMOVE_IN` 含 `"i18n-quiz"` 字串，不改）；L4～L7 新增的 `setTestLocale` 使用者（matchmaker、scoreboard、guide、tour 各元件與頁面的 `.en` 測試）皆不渲染測驗元件；沒有測試以 `Object.keys(…).sort()` 或 `toEqual` 對 `quiz` namespace 或整個 `CLIENT_NAMESPACES` 做完整比對；`messages/rich-tags.test.ts`（本棒新值不含標籤）、`messages/tw-market-label.test.ts`（不含金額）、`data/guide/priceStars.test.ts`（掃 `data/guide`、`components/guide`、`app`，本棒新文字不含金額）不受影響。結論：**既有測試檔變動仍只有清單第 1 項**。
   - `DO_NOT_TRACK=1 openspec validate i18n-quiz --strict` exit 0。
6. **（leader，apply 審查裁決，2026-12-06）** A～D 四組 Stage 1／Stage 2 皆 PASS（C 組因網路斷線由兩位 Implementer 接續完成，E2E 草稿經第二位審過後才 commit）。審查提出的事項與裁決：
   - **`QUESTION_BANKS` 被匯出**（A、B Stage 2）：design 與 L7 `guide-data.ts` 皆為模組內部常數、全 repo 無匯入者 → 已改回 `const`（`refactor(quiz)` commit，tsc 0、相關測試綠）。
   - **`useQuiz.ts` JSDoc 仍寫 `["正確", "錯誤"]`**（B Stage 2）：文字已改由 `QuestionCard` 依語系帶入 → 同一 commit 改為描述順序，只動註解。
   - **`questions.en.ts` 以值匯入中文題庫無測試守住**（A Stage 2）：spec 本文為 SHALL NOT 但無 Scenario；現況為 `import type`（Stage 1／2 皆以原始碼確認）→ 不在本 change 補測試，列為 verify 觀察項。（其後 verify 第 1 輪 S2 補上 it「英文題庫只以型別匯入中文題庫」）
   - **`getEncouragement` 門檻邊界未測**（C Implementer 與 Stage 2：0.8→0.9、0.5→0.6、`>=`→`>` 皆存活）：`git diff main` 確認兩行門檻文字未動，缺口在 main 即存在；spec Scenario 與 test-plan 指定 9／6／1、既有 `ResultScreen.test.tsx` 為 9／6／2 且不得改 → 不擴充 test-plan，「門檻不變」由 diff 審查保證，列為後續候選（邊界 8／7／5／4）。
   - **restart 是否真的重新抽題、作答中不顯示解說區**（B、C Stage 2）：皆為 main 既有缺口、spec 未要求 → 列為後續候選，不在本 change 補。
   - **`page.tsx` 的 provider 範圍**（C Stage 2：改成 `CLIENT_NAMESPACES.home` 單元測試抓不到）：替身 provider 是透明外框，屬 E2E「測驗翻譯只序列化進測驗頁」與作答流程 console 監聽的範圍，由 7.6 gate 驗收。
   - **允許清單只以 `QuestionCard.tsx` 代表 `components/quiz/`**（D Stage 2）：其他元件的逐檔永久項目由既有 `hardcodedHan.test.ts` 的過期判定抓到（M21、M22 實測），整體防護完整，不改。

## Verify 處置紀錄

### 第 1 輪（1／1／3）

coordinator 直接修正。

- **C1**（`two-bounce-03` 解說重犯 L7 C1 的雙彈跳錯譯）：`the first two shots must be hit off the bounce` 以「發球為第一拍」的算法讀，等於要求發球也在落地後擊出。改為 runbook 定案句型「the first two shots of every rally (the serve and the return) must bounce before they are hit」，與 L7 `guide.fouls.p1` 及 `shotTerms` Third Shot Drop 一致；逐字稿同步，中文不動。
- **W1**（`serve-05`「Fault, side out」在雙打不精確，且與 `score-04` 英文解說「server 2 也失分才 side out」矛盾）：採 (a)。英文選項改 `Fault, loss of serve`、解說改 `It is a service fault, and the server loses the serve.`；同類簡化的 `score-01` 解說改 `it does not score a point; at most, it earns the serve`。中文「換邊發球」須逐字不變，屬中文題庫既有的簡化，列入 runbook 後續候選（與 S1 一起修中文題庫）。本 design 的術語裁定與術語表列已補註，runbook 術語表由 coordinator 在各棒紀錄時補。正解索引不變。
- **S1**（`serve-01` 解說「發球必須為下手式」只適用凌空發球）：中文原文的問題，英文為忠實翻譯；列入 runbook 後續候選（中文題庫內容修訂，兩語系同步）。
- **S2**（「英文題庫 SHALL NOT 以值匯入中文題庫」無測試）：`question-bank-imports.test.ts` 抽出 `findBankValueImports` 並新增 it「英文題庫只以型別匯入中文題庫」。現況已合規，屬 regression guard；/tmp 副本以外、工作樹內暫改後立即還原的 mutation（改為值匯入 `QUESTION_BANK`）實測轉紅、還原後綠。
- **S3**（主 spec「結果頁按鈕」Scenario 寫「連回 `/`」）：英文頁導向 `/en` 由本 change 新增的「測驗介面依語系呈現」Requirement 規範，兩者為補充而非矛盾（`/` 經 `@/i18n/navigation` 的 `Link` 依語系補前綴）；不新增 MODIFIED，以免擴大 delta。

### 第 2 輪（0／1／2）

coordinator 直接修正。第 1 輪五項處置經確認正確（25 題逐字稿與 `questions.en.ts` 逐欄一致、四類規則題逐題無誤、新 it 對四種值匯入寫法皆轉紅）。

- **W1**（題庫匯入判定接受行內 `import { type X }`，但它在 `verbatimModuleSyntax` 下仍載入模組，且與 L7 作法不一致）：`isTypeOnlyImport` 改為只認整句 `import type`；delta spec Scenario「client 端只以型別匯入題庫模組」THEN 與本 design 受檢規則同步改寫。現況皆為整句寫法，屬 regression guard；工作樹內暫改後立即還原的 mutation（`useQuiz.ts`、`questions.en.ts` 改為行內 `type`）皆轉紅。
- **S1**（`serve-02`「雙腳都必須在底線後方」、`score-04` 未提每局首發方 0-0-2 特例）：中文題庫既有簡化，英文為忠實翻譯；併入第 1 輪 S1 的 runbook 後續候選（中文題庫內容修訂，兩語系同步）。
- **S2**：① 第 1 輪 S2 處置的 mutation 措辭更正（實為工作樹內暫改後立即還原）；② OQ3 句尾加註 serve-05 後改 loss of serve；③ delta spec 新增 Scenario「英文題庫只以型別匯入中文題庫」，驗收指向同名 it，test-plan 同步。

### 第 3 輪（0／0／2）

coordinator 直接修正。第 2 輪處置經確認正確（新 Scenario 錨點逐字存在；收緊後的判定對行內 `type`、值匯入、混合匯入、`export … from`、動態 `import()`、副作用匯入皆轉紅，整句 `import type` 綠）。

- **S1**：execution-plan Stage 2 對照組（行內 `type` 須維持綠）與 OQ6「`questions.en.ts` 無測試守住」兩處歷史段落，句尾加註其後的變更，不改原文。
- **S2**：Scenario「client 端只以型別匯入題庫模組」的 WHEN、test-plan 與本 design 受檢規則補上「動態 `import()`」，與測試實際涵蓋及英文題庫 Scenario 對稱。

### 第 4 輪（0／0／1）

第 3 輪處置經確認正確（四處「動態 `import()`」描述與測試一致，兩組 mutation 轉紅）。

- **S1**（測試數與 tasks 紀錄未反映 verify 期間新增的 it）：test-plan 指令驗收改為「基線＋14」；tasks 7.2 條文加註（紀錄行保留 `b7be546b` 時點的歷史值）；tasks 7.6 前補 verify 期間 commit 一覽並標明兩個 regression guard；design 紅燈來源表 `question-bank-imports.test.ts` 列補註。只改 artifact。

