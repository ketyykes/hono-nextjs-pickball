# Proposal: i18n-quiz

## Why

L1～L3 已讓 `/en/quiz` 可進入、`<title>` 為英文，但測驗頁本身（標題、題號、是非選項、解說、按鈕、結果頁）與 25 道題庫仍全是中文；題庫又由 client hook `useQuiz` 直接匯入，英文版若照同樣寫法會讓兩種語系的題庫同時打進前端 bundle。
本棒（L8）把測驗頁雙語化，並依 runbook「技術設計基線」把題庫改為「每語系一個資料模組、由 server 端選好傳入 client」——寫法與先合併的 L7 指南資料、L5 實力分級的雙語模組一致（Wave 3 交叉檢查定案：同目錄 `.en.ts`、匯出名加 En、選擇器依領域一個）。

## What Changes

- **英文題庫資料模組**：新增 `nextjs-pickball/data/quiz/questions.en.ts`（`QUESTION_BANK_EN`，25 題，題目 id、題型、選項數、正解索引與中文版逐題相同，譯文逐字照 design「英文題庫」）；中文題庫 `data/quiz/questions.ts` 的內容與 `QUESTION_BANK` 匯出**不變**，型別仍由此檔匯出
- **依語系選題庫**：新增 `data/quiz/question-bank.ts` 的 `getQuestionBank(locale)`（`Record<Locale, readonly Question[]>` 查表），只在 server 端呼叫
- **題庫改由 props 傳入**：`app/[locale]/quiz/page.tsx` 以 `getQuestionBank(locale)` 取當前語系題庫 → `QuizClient` → `QuizShell` → `useQuiz(bank)`；`hooks/useQuiz.ts` **不再以值匯入題庫**。**BREAKING**（僅限前端內部 API）：`useQuiz()` 改為 `useQuiz(bank)`，`QuizClient`、`QuizShell` 多一個必填 prop `questionBank`；使用端隨本 change 改寫
- **測驗介面文案進翻譯檔**：`quiz` namespace 由 L2 的 `metaTitle`／`metaDescription` 擴充為頁首（`heading`、`intro`）、題號（ICU 參數 `current`、`total`）、是非選項、解說標籤、按鈕、結果頁（鼓勵文字三則、答對題數標籤〔ICU `plural`〕、「再試一次」「回到指南」）；`QuestionCard`、`ResultScreen` 以 `useTranslations("quiz")` 呈現，`page.tsx` 以 `getTranslations` 呈現頁首。中文值與現有字面量逐字相同
- **client namespace**：`CLIENT_NAMESPACES` 新增範圍 `quiz: ["quiz"]`，`app/[locale]/quiz/page.tsx` 以巢狀 `NextIntlClientProvider` 只傳 `quiz`（`metaTitle`／`metaDescription`／頁首四個 server 用的值一併送出，比照 L2 對 `scoreboard` 的取捨，理由見 design）
- **`hardcodedHan` 允許清單**：`removeIn: "i18n-quiz"` 的三個項目（`app/[locale]/quiz/page.tsx`、`components/quiz/`、`data/quiz/`）移除；`data/quiz/` 目錄項目**收窄**為 `data/quiz/questions.ts` 一個逐檔永久項目（中文版資料模組）
- 文件：`nextjs-pickball/CLAUDE.md`「多語系（i18n）」段登記 `quiz` 範圍；「長篇資料每語系一個資料模組」慣例由 L7 先寫入，本棒只補 `data/quiz/` 範例（不存在時才新增該條）

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `quiz`：MODIFIED「抽題與洗牌」——`useQuiz` 自傳入的題庫抽題；ADDED「題庫依語系分為資料模組」（中英結構一致）、「題庫依語系由伺服器端選定並傳入」（client 端只以型別匯入題庫模組）、「測驗介面依語系呈現」（英文介面、ICU plural、中文不變、手機寬度不溢出）、「測驗範圍的寫死漢字只剩中文題庫」
- `i18n`：MODIFIED「client 元件只收到所需的 namespace」——本文不動；Scenario「登記的範圍」追加 `quiz` 範圍，另加兩個 Scenario

## Impact

- **執行順序**：Wave 3 序列 L4 → L5 → L6 → L7 → **L8** → L9；本棒以 L7 合併封存後的 `main` 為底 apply。i18n 的 MODIFIED 採 L7 結構（本文只寫原則、範圍清單在 Scenario「登記的範圍」），於 apply §1.2 以 L7 封存後的主 spec 原文重寫、只追加 `quiz` 範圍與本棒兩個 Scenario（L4～L7 皆改同一條 Requirement）
- **相依**：無新增、無升級（`pnpm-lock.yaml` 與各 `package.json` 不得變動）
- **前端新增**：`data/quiz/questions.en.ts`、`data/quiz/question-bank.ts`
- **前端修改**：`hooks/useQuiz.ts`、`components/quiz/{QuizShell,QuestionCard,ResultScreen}.tsx`、`app/[locale]/quiz/{page,QuizClient}.tsx`、`messages/{zh-TW,en}.json`（只動 `quiz` namespace）、`i18n/client-namespaces.ts`（只加 `quiz`）、`i18n/hardcoded-han-allowlist.ts`、`nextjs-pickball/CLAUDE.md`
- **測試**：新增前端單元 8 檔、i18n E2E 1 檔（4 條）；**既有測試檔只改 1 檔**——`hooks/useQuiz.test.ts` 的 16 處 `useQuiz()` 改為 `useQuiz(QUESTION_BANK)`（it 名稱與斷言不變，理由見 design「既有測試檔變動清單」）
- **不改**：`data/quiz/questions.ts`（內容與匯出）、題庫的抽題數與洗牌演算法、`dynamic(…, { ssr: false })` 的載入方式、`i18n/page-metadata.ts`、測驗既有的無障礙問題（換題後焦點遺失等，不在本批範圍）、後端、核心套件；無 migration、不新增路由檔
- **使用者可見**：`/quiz` 畫面與文案不變；`/en/quiz` 全頁（含題庫）為英文、`/en/quiz` 的「Back to the guide」導向 `/en`；`/en/quiz` 的 HTML 只帶英文題庫、`/quiz` 只帶中文題庫
