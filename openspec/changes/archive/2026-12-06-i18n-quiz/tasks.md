# Tasks: i18n-quiz

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔測試（免鎖；**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）：
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
>
> **實作期間不執行 E2E**（使用者 2026-12-05 指示）：E2E spec 照寫照 commit，leader 與所有 subagent 都不跑 `playwright test`，只做 tsc 與
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>` 載入檢查。
> 以 E2E 驗收的 task 標「E2E 驗收（合併前 gate）」，不標 RED／GREEN，**不得宣稱看過紅燈**；執行由 coordinator 在合併前全瀏覽器 gate 一次跑。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
>
> **`.next` 清除**：本 change 不新增路由檔；每次 build 前先停本 repo 的 dev server（`lsof -i :3005 -i :8787`，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`），再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同）。
> RED 若因匯入尚不存在的符號而成為型別錯誤，主 repo 的 Stop hook 會擋：**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`設定層`（文件、設定；TDD 例外層，以指令驗收）；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。
> 中文逐字不變：`zh-TW.json` 的 `quiz.*` 新值以 `git show main:<原檔>` 的字面量為準；`data/quiz/questions.ts` 不得有任何 diff。英文值以 design「key 與 ICU」表與「英文題庫（逐字稿）」逐字為準。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」第 1 項（`nextjs-pickball/hooks/useQuiz.test.ts` 的 16 處 `useQuiz()` → `useQuiz(QUESTION_BANK)`）。**其他既有測試檔零修改，既有 it／test 的名稱一律不得修改**。
> **授權改動的主 spec**：無（delta 在 archive 時同步）。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/i18n-quiz`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（各 project 數量）；
  清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，記錄前端路由表；回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**對齊 main**（Wave 3 序列 L4 → L5 → L6 → L7 → 本棒；若 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log main --oneline` 找不到 L7 `i18n-guide-tour` 的合併與封存 commit，停下回報 coordinator，不得開工）：
  ① 讀 L7 封存後的主 spec `openspec/specs/i18n/spec.md`「client 元件只收到所需的 namespace」（Wave 3 裁定：全波採 L7 結構——本文只寫原則、範圍清單在 Scenario「登記的範圍」）：本 change 的 `specs/i18n/spec.md` MODIFIED **以當時主 spec 原文為底重寫**，只做兩處增修——Scenario「登記的範圍」的範圍列舉在末項之後追加「`quiz`（`quiz`，`app/[locale]/quiz/page.tsx`）」並把範圍總數加一（其「驗收」句為各棒逐字相同的中性寫法，不改；`quiz` 成員由本棒 Scenario「quiz 範圍只含 quiz namespace」的單元測試鎖定）；並在原有 Scenario 之後保留本棒兩個 Scenario（「quiz 範圍只含 quiz namespace」「測驗翻譯只進入測驗頁」）。本文與其他 Scenario（含 L4～L7 追加者、L5 改名後的 errors it 名稱）**一字不改**；以 python 逐段比對確認除上述增修外與主 spec 逐字相同、主 spec 的 Scenario 無一遺失，並量本文字數（**上限 500**）；若主 spec 不是 L7 結構或本文已超過 500 字，停下回報 coordinator，不得自行刪改其他句子。主 spec `quiz` 的「抽題與洗牌」同樣比對原文；
  ② 依 design「與其他 Wave 3 棒重疊的檔案」逐列核對 `nextjs-pickball/i18n/client-namespaces.ts`（無 `quiz` 範圍）、`i18n/hardcoded-han-allowlist.ts`（三個 `removeIn: "i18n-quiz"` 項目仍為 `app/[locale]/quiz/page.tsx`、`components/quiz/`、`data/quiz/`）、`messages/*.json` 的 `quiz`（仍只有 `metaTitle`／`metaDescription`）、`nextjs-pickball/CLAUDE.md` 多語系段；**比對 L5、L7 合併後的資料模組寫法**（`data/guide/*.en.ts` 的檔名、匯出名加 `En`、`guide-data.ts` 的 `getGuideData(locale)`、只以 `import type` 取中文型別）與 design Decision「題庫每語系一個資料模組」（Wave 3 已定案同一套，本棒命名 `questions.en.ts`／`QUESTION_BANK_EN`／`getQuestionBank(locale)` 不改）：實際寫法與定案不同時停下回報 coordinator；
  ③ 以 python（或 repo 外的 node 腳本）重跑 design 盤點表的 AST 計數與行號，數字漂移只更新表格；重新 grep 既有測試檔（關鍵字同 design「既有測試檔盤點」，並 grep 所有 `setTestLocale` 使用者與 `Object.keys(…).sort()`、`toEqual`／`toStrictEqual` 對 `quiz` namespace 或 `CLIENT_NAMESPACES` 的完整比對），L4～L7 新增的測試若會受本棒影響，停下回報 coordinator；
  `DO_NOT_TRACK=1 openspec validate i18n-quiz --strict` exit 0 後 commit（`docs(openspec):`），對齊結果記入 design.md Open Questions 第 5 點
- [x] 1.3 驗收（指令）：**Context7 查證** next-intl（`resolve-library-id` → `query-docs`，以專案版本為準）與 Next 16 文件（`nextjs-pickball/node_modules/next/dist/docs/`），結論記入 design.md Open Questions 第 4 點：
  ① ICU `{count, plural, other {答對題數}}`（zh-TW 只有 `other`）與 `{count, plural, one {correct answer} other {correct answers}}` 在 `createTranslator` 下 `count` 為 1、6 的渲染；含撇號的 `You're already a rules expert`、`you'll have the rules down` 原樣渲染；`Explanation: ` 的結尾空白保留；寫一個不 commit 的暫存檔以 `createTranslator` 實跑；
  ② server 頁面內巢狀 `NextIntlClientProvider`（只給 `messages`）時 client 端 `useLocale()` 與 `@/i18n/navigation` 的 `Link` 取得的語系（對照既有 `app/[locale]/scoreboard/page.tsx` 的寫法）；`getTranslations({ locale, namespace })` 搭配 `setRequestLocale` 維持靜態產出；
  ③ Next 16：server component 傳給 client component（經 `next/dynamic` 且 `ssr: false`）的 props 須可序列化、會進入 RSC payload；確認 `readonly Question[]` 的純物件陣列符合。
  任一項與 design 不同時停下回報 coordinator，不得自行改設計

## 2. 英文題庫與選擇器（quiz）

Depends on: §1

- [x] 2.1 RED（TDD）：新增 `nextjs-pickball/data/quiz/questions.en.test.ts`，三個 it 照 test-plan（「英文題庫與中文題庫的題目 id、題型、選項數與正解逐題一致」「英文題庫的題目、選項與解說皆為非空且不含中日韓字元」「英文題庫 serve-04 同樣反映廢除 Let serve 的新規」；`QUESTION_BANK` 從 `./questions`、`QUESTION_BANK_EN` 從 `./questions.en` 匯入，`CJK_PATTERN` 從 `@/tests/cjk`；失敗訊息帶題目 id）；單檔執行貼出紅燈（`./questions.en` 不存在）
  - 紅燈：單檔 `data/quiz/questions.en.test.ts`：`Test Files  1 failed (1)`、`Tests  no tests`；失敗原因 `Failed to resolve import "./questions.en" from "data/quiz/questions.en.test.ts". Does the file exist?`
- [x] 2.2 GREEN（TDD）：新增 `nextjs-pickball/data/quiz/questions.en.ts`：`import type { Question } from "./questions"`、`export const QUESTION_BANK_EN: readonly Question[]`，25 題內容**逐字照 design「英文題庫（逐字稿）」**（順序、`id`、`type`、選項順序、`correctIndex`／`correct` 與中文相同；分類註解比照中文檔以英文或繁中寫「球場規則（4 題）」等分段說明）；`data/quiz/questions.ts` **不改**；2.1 綠、既有 `data/quiz/questions.test.ts` 綠（零修改）；tsc exit 0；commit（`test:` 2.1、`feat:` 2.2 各一）
  - 綠燈：`questions.en.test.ts` `Test Files  1 passed (1)`、`Tests  3 passed (3)`；既有 `questions.test.ts` `Test Files  1 passed (1)`、`Tests  7 passed (7)`；tsc exit 0；另以腳本逐題比對 design 逐字稿，25 題 0 差異
- [x] 2.3 RED（TDD）：新增 `nextjs-pickball/data/quiz/question-bank.test.ts`，it「依語系回傳對應的題庫」（`toBe` 同一參照）；單檔執行貼出紅燈（`./question-bank` 不存在）
  - 紅燈：單檔 `data/quiz/question-bank.test.ts`：`Test Files  1 failed (1)`、`Tests  no tests`；失敗原因 `Failed to resolve import "./question-bank" from "data/quiz/question-bank.test.ts". Does the file exist?`
- [x] 2.4 GREEN（TDD）：新增 `nextjs-pickball/data/quiz/question-bank.ts`：`QUESTION_BANKS: Record<Locale, readonly Question[]>`（`Locale` 以 `import type` 取自 `@/i18n/routing`）與 `getQuestionBank(locale)`，檔頭繁中註解寫明「只在 server 端呼叫；client 模組匯入會把所有語系的題庫打進 bundle」；2.3 綠；tsc exit 0；commit（`test:`、`feat:`）；REFACTOR skipped（無壞味道則註記）
  - 綠燈：`question-bank.test.ts` `Test Files  1 passed (1)`、`Tests  1 passed (1)`；tsc exit 0；REFACTOR skipped（無壞味道）

## 3. 題庫改由 props 傳入（quiz）

Depends on: §2

- [x] 3.1 RED（TDD）：新增 `nextjs-pickball/hooks/useQuiz.bank.test.ts`，it「以傳入的題庫抽題」「restart 後仍從同一份題庫重新抽題」（測試題庫在檔內產生 12 題 `fixture-01`～`fixture-12`，單選、是非各 6；`useQuiz(bank)` 呼叫在 RED 時是多傳一個參數：tsc 報 TS2554，vitest 執行期仍可跑並以斷言轉紅）；
  新增 `nextjs-pickball/components/quiz/question-bank-imports.test.ts`，it「client 端的測驗模組只以型別匯入題庫模組」（AST 寫法照 `lib/sync/sync-status.keys.test.ts`；受檢檔與判定規則照 design「測試位置與 TDD 紅燈來源」；目錄走訪 `components/quiz/` 時排除 `*.test.*`）；
  兩檔單檔執行貼出紅燈（前者題目 id 不屬於測試題庫；後者列出 `hooks/useQuiz.ts` 的 `import { QUESTION_BANK } …`）
  - 紀錄：`useQuiz.bank.test.ts` 紅燈（Test Files 1 failed、Tests 2 failed，抽出 court-03 等不屬於測試題庫的中文題目）；`question-bank-imports.test.ts` 紅燈（Test Files 1 failed，列出 `hooks/useQuiz.ts: import { QUESTION_BANK } from "@/data/quiz/questions";`）
- [x] 3.2 RED（型別；既有測試變動清單第 1 項）：`nextjs-pickball/hooks/useQuiz.test.ts` 第 8、13、21、27、33、39、45、52、59、68、77、89、99、110、121、140 行的 `useQuiz()` 改為 `useQuiz(QUESTION_BANK)`，**其他一字不改**（it 名稱、斷言、import 皆不動）；貼出 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 TS2554（Expected 0 arguments）作為紅燈證據，vitest 執行期仍綠屬預期（多傳參數被忽略）；`git diff` 確認恰為 16 行；單獨 commit（`test:`）。**3.1～3.3 MUST 在同一個 subagent 任務內連續完成**（3.1 的 `useQuiz(bank)` 與 3.2 都會讓 tsc 報 TS2554，Stop hook 會擋）
  - 紀錄：`tsc --noEmit` 共 18 筆 TS2554（`useQuiz.test.ts` 16 筆＋`useQuiz.bank.test.ts` 2 筆，Expected 0 arguments, but got 1）；`git diff` 恰 16 行 +／16 行 -，皆為 `useQuiz()` → `useQuiz(QUESTION_BANK)`
- [x] 3.3 GREEN（TDD）：
  ① `hooks/useQuiz.ts`：`useQuiz(bank: readonly Question[])`，`buildShuffledQuestions(bank)`、`createInitialState(bank)` 改收參數，`useState(() => createInitialState(bank))`、`restart()` 以同一份 `bank` 重建；匯入改為 `import type { Question, ShuffledQuestion, MultipleChoiceQuestion } from "@/data/quiz/questions"`（不得以值匯入）；檔內註解同步說明題庫由呼叫端傳入的理由；
  ② `components/quiz/QuizShell.tsx`：props `{ questionBank: readonly Question[] }`（`import type`），呼叫 `useQuiz(questionBank)`；
  ③ `app/[locale]/quiz/QuizClient.tsx`：`QuizClient({ questionBank })` 轉傳給 `QuizShell`，`dynamic` 的 loader、`ssr: false`、`loading` 不變；
  ④ `app/[locale]/quiz/page.tsx`：`<QuizClient questionBank={getQuestionBank(locale)} />`（本 task 不動頁首文字與 provider，留給 §4）；
  3.1 兩檔綠、`hooks/useQuiz.test.ts` 全檔綠、`app/[locale]/metadata.test.ts` 綠（page 模組仍可載入）；tsc exit 0；commit（`feat:`）；REFACTOR skipped（無壞味道則註記）
  - 紀錄：綠燈——`useQuiz.bank.test.ts` 2 passed、`question-bank-imports.test.ts` 1 passed、`useQuiz.test.ts` 16 passed、`app/[locale]/metadata.test.ts` 3 passed；tsc exit 0；改動檔 eslint 0 errors（`useQuiz.ts` 的 `_correctIndex` unused 為既有 warning）。REFACTOR skipped（無壞味道）

## 4. 測驗介面文案（quiz、i18n）

Depends on: §3

- [x] 4.1 RED（TDD）：新增 `nextjs-pickball/i18n/client-namespaces-quiz.test.ts`，it「quiz 範圍恰為 quiz namespace」；單檔執行貼出紅燈（`quiz` 範圍不存在）
  - 紅燈：`Test Files  1 failed (1)`，`AssertionError: CLIENT_NAMESPACES 應登記 quiz 範圍: expected false to be true`（quiz 範圍尚不存在）
- [x] 4.2 GREEN（TDD）：
  ① `i18n/client-namespaces.ts` 新增 `quiz: ["quiz"]`（上方一行註解說明為何 `metaTitle` 等一併送出，見 design）；不改其他範圍、不抽常數；
  ② `messages/zh-TW.json`、`messages/en.json` 的 `quiz` namespace 依 design「key 與 ICU」表加入全部 key（保留既有 `metaTitle`／`metaDescription`；zh 值與現有字面量逐字相同；en 值逐字照表，`explanationLabel` 結尾一個半形空白）；
  ③ `app/[locale]/quiz/page.tsx`：`const t = await getTranslations({ locale, namespace: "quiz" })`、`const messages = await getMessages()`；`h1`／`p` 改為 `t("heading")`、`t("intro")`；以 `<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>` 包住 `QuizClient`（寫法照 `app/[locale]/scoreboard/page.tsx`）；`setRequestLocale` 保留在最前面；
  4.1 綠、既有 `messages/messages.test.ts`、`i18n/client-namespaces.test.ts`、`app/[locale]/metadata.test.ts` 綠（零修改）；tsc exit 0；commit（`test:` 4.1、`feat:` 4.2 各一）
  - 綠燈：4.1 `Test Files  1 passed`；`messages.test.ts`、`client-namespaces*.test.ts`、`metadata.test.ts`、`rich-tags`、`tw-market-label`、`emojiFree`、`ResultScreen.test.tsx` 皆綠；tsc exit 0
- [x] 4.3 RED（TDD）：新增 `nextjs-pickball/components/quiz/QuestionCard.locale.test.tsx`，兩個 it 照 test-plan（英文 it 呼叫 `setTestLocale("en")`，以 `QUESTION_BANK_EN` 取題並自行補 `shuffledCorrectIndex`；中文 it 的期望值以字面量寫死）；單檔執行：英文 it 貼出紅燈（顯示中文）；「中文語系下題號、是非選項、解說標籤與按鈕文字不變」為 **regression guard**（實作前即綠，誠實標註）
  - 紅燈：`Test Files  1 failed (1)`、`Tests  1 failed | 1 passed (2)`；英文 it 失敗於 `getByText("Question 3 of 10")`（畫面仍為中文「第 3 題，共 10 題」「正確」「錯誤」）；中文 it 實作前即綠，為 regression guard
- [x] 4.4 GREEN（TDD）：`components/quiz/QuestionCard.tsx` 以 `useTranslations("quiz")`：題號 `t("progress", { current: questionNumber, total })`、`getDisplayOptions(q, [t("trueOption"), t("falseOption")])`、解說標籤 `t("explanationLabel")`、按鈕 `t("seeResults")`／`t("nextQuestion")`；樣式、結構與 `ShuffledQuestion` 的 `import type` 不變；4.3 綠；tsc exit 0；commit（`test:` 4.3、`feat:` 4.4 各一）
  - 綠燈：`QuestionCard.locale.test.tsx` `Test Files  1 passed (1)`、`Tests  2 passed (2)`；tsc exit 0
- [x] 4.5 RED（TDD）：新增 `nextjs-pickball/components/quiz/ResultScreen.locale.test.tsx`，兩個 it 照 test-plan；單檔執行：英文 it 貼出紅燈；「中文語系下答對題數標籤不隨答對數改變」為 **regression guard**（誠實標註）
  - 紅燈：`Test Files  1 failed (1)`、`Tests  1 failed | 1 passed (2)`；英文 it 失敗於 `Unable to find an element with the text: Amazing! You're already a rules expert`（畫面仍為中文）；中文 it 實作前即綠，為 regression guard
- [x] 4.6 GREEN（TDD）：`components/quiz/ResultScreen.tsx` 以 `useTranslations("quiz")`：`getEncouragement` 改回傳 `{ key, Icon }`（門檻與圖示不變）、標籤 `t("result.scoreLabel", { count: correctCount })`、按鈕 `t("result.retry")`、連結 `t("result.backToGuide")`（`Link href="/"` 不變）；4.5 綠、既有 `components/quiz/ResultScreen.test.tsx` 綠（零修改）；tsc exit 0；commit（`test:` 4.5、`feat:` 4.6 各一）
  - 綠燈：`ResultScreen.locale.test.tsx`＋既有 `ResultScreen.test.tsx` `Test Files  2 passed (2)`、`Tests  3 passed (3)`；tsc exit 0
- [x] 4.7 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/quiz.spec.ts`，四個 test 名稱逐字照 test-plan（「英文測驗頁完整作答流程皆為英文且回到指南導向 /en」「英文測驗頁 HTML 只帶英文題庫，中文測驗頁只帶中文題庫」「測驗翻譯只序列化進測驗頁」「英文測驗頁在手機寬度不出現水平捲動」）；寫法照 design「E2E 與執行時機」（期望文字讀自 `@/messages/en.json` 與兩個題庫模組；console 監聽比照 `tests/e2e/specs/quiz.spec.ts`；手機寬度以 `test.use({ viewport: { width: 375, height: 667 } })` 放在獨立 `describe`）；
  **SHALL NOT 用 `waitForTimeout`**；只做 tsc 與 `playwright test --list tests/e2e/i18n/quiz.spec.ts`（列出 4 條，`i18n` project），**不執行**；commit（`test:`）
  - E2E 驗收（合併前 gate），未執行、不宣稱紅燈：`playwright test --list tests/e2e/i18n/quiz.spec.ts` 列出 4 條（`[i18n]`，名稱逐字照 test-plan）；tsc exit 0；eslint 0 errors
- [x] 4.8 REFACTOR：檢查 `QuestionCard`、`ResultScreen` 與兩支 locale 測試有無重複的取題或渲染樣板；無壞味道註記 skipped
  - skipped：兩支 locale 測試各自只有一組 helper（`pickShuffled`／`renderCard`、`renderResult`），彼此沒有共用的取題或渲染樣板；元件本體無重複，無壞味道

## 5. 允許清單（quiz）

Depends on: §4

- [x] 5.1 RED（TDD）：新增 `nextjs-pickball/i18n/hardcoded-han-quiz.test.ts`，it「測驗範圍只剩中文題庫一個永久允許項目」（斷言照 test-plan；`covers` 規則在檔內重寫，不匯入既有測試檔）；單檔執行貼出紅燈（三個 `i18n-quiz` 項目仍在）
  - 紅燈：單檔 `i18n/hardcoded-han-quiz.test.ts` 失敗（Test Files 1 failed，Tests 1 failed）；wronglyCovered 列出 `quiz/page.tsx`、`components/quiz/QuestionCard.tsx`、`data/quiz/questions.en.ts`、`data/quiz/question-bank.ts` 仍被三個 `i18n-quiz` 項目涵蓋
- [x] 5.2 GREEN（TDD）：`nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 先刪除 `app/[locale]/quiz/page.tsx`、`components/quiz/`、`data/quiz/` 三項，單檔跑既有 `i18n/hardcodedHan.test.ts` 確認轉紅且列出的檔案**只有** `nextjs-pickball/data/quiz/questions.ts`（核對盤點用，貼出輸出；若還列出元件或頁面，回到 §4 補翻譯，不得把它們加回清單）；再加入 design 的永久項目（`path`、`removeIn: null`、`reason` 逐字照 design）；5.1 綠、`hardcodedHan.test.ts`、`hardcoded-han-core.test.ts` 綠（零修改）；commit（`test:` 5.1、`feat:` 5.2 各一）；REFACTOR skipped（無壞味道則註記）
  - 核對盤點：先刪三項後單檔跑 `hardcodedHan.test.ts`，「原始碼中寫死的漢字都在允許清單內」轉紅，uncovered 共 94 筆且全部為 `nextjs-pickball/data/quiz/questions.ts`（元件與頁面皆未列出）
  - 綠燈：加入 `data/quiz/questions.ts` 永久項目後，`hardcoded-han-quiz.test.ts`（1 passed）、`hardcodedHan.test.ts`（5 passed）、`hardcoded-han-core.test.ts`（1 passed）皆綠
  - REFACTOR skipped：只刪三項、加一項，清單排序沿用既有慣例，無壞味道

## 6. 文件（設定層，leader）

Depends on: §2～§5

- [x] 6.1 設定層：`nextjs-pickball/CLAUDE.md`「多語系（i18n）」段：
  ① 「client namespace」條目的範圍清單加入 `quiz`（`quiz`，`app/[locale]/quiz/page.tsx` 傳），並把 `quiz` 從「只在 server 用的 namespace」的列舉中拿掉；
  ② 「**長篇資料每語系一個資料模組**」條目：L7 先合併時已寫入（`data/guide/` 的 `.en.ts`、`guide-data.ts`）——**已存在則只補 `data/quiz/` 範例**（`questions.en.ts`／`QUESTION_BANK_EN`、`question-bank.ts` 的 `getQuestionBank(locale)`；client 元件經 props 收題庫、client 模組對 `data/quiz/` 只能 `import type`，由 `components/quiz/question-bank-imports.test.ts` 守住），不重複既有文字；不存在時才新增整條（`<name>.ts` 為中文且原檔不動、同目錄 `<name>.en.ts` 為英文且匯出名加 `En`、選擇器以 `Record<Locale, …>` 查表且只在 server 端呼叫、中英以結構一致性測試綁住、中文模組列為允許清單逐檔永久項目）；
  ③ 「目錄約定」的 `data/` 條目補一句 `quiz/` 有中英兩個題庫模組；「架構總覽」`/quiz` 不需改；
  與其他棒寫入的段落銜接，不重寫既有條目的其他文字
  紀錄：① 範圍清單在 `tour` 之後加 `quiz`（附 design「單一 `quiz` namespace」Rationale 的取捨），「只在 server 用」列舉移除 `quiz`；② L7 條目已存在，只在 `TocBar` 例外句後補 `data/quiz/` 範例（`QUESTION_BANK`／`QUESTION_BANK_EN`、`getQuestionBank(locale)`、props 傳遞鏈、`question-bank-imports.test.ts`、`questions.ts` 永久項目與 `hardcoded-han-quiz.test.ts`）；③ 目錄約定 `data/` 補一句；其他文字未動（`git diff` 3 行增 3 行刪）
- [x] 6.2 驗收（指令）：文件與 design 的 Decision 一致（逐條對照「題庫每語系一個資料模組」「題庫由 server 端選定」「單一 `quiz` namespace」「允許清單」）；commit（`docs:`）
  紀錄：逐條對照——每語系一個模組（中文檔不改名、`QUESTION_BANK_EN`）一致；server 端 `getQuestionBank(locale)` 經 props 傳入、client 只能 `import type` 一致；`quiz: ["quiz"]`、不含 `errors`／`sync` 一致；允許清單只留 `data/quiz/questions.ts` 逐檔永久項目一致

## 7. 指令驗收（leader；7.6、7.7 由 coordinator）

Depends on: §2～§6

- [x] 7.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` 0 errors、warning 不多於 1.1 基線
  紀錄（HEAD `b7be546b`）：tsc exit 0；雙鎖 lint 0 errors／3 warnings（與 1.1 基線相同，`useQuiz.ts` 的 `_correctIndex` 為 main 既有）
- [x] 7.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數＝1.1 基線＋8、測試數＝基線＋13（verify 第 1 輪 S2 追加 regression guard 1 個後應為＋14，下方紀錄為 `b7be546b` 時點的歷史值）；後端、核心與基線相同
  紀錄：雙鎖全套 exit 0——前端 243 files／1491 tests（基線 235／1478，＋8／＋13）、後端 29／240、核心 13／36（皆同基線）
- [x] 7.3 驗收（指令）：清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`；前端路由表 `/[locale]/quiz` 兩個語系仍為 ●，其餘與 1.1 相同；記錄 `next start` 或 build 產物中 `/quiz`、`/en/quiz` 的 HTML gzip 大小（題庫移入 RSC payload 的增量）
  紀錄：清 `.next` 後首次 build 因 `next/font/google` 取字型失敗（`queries have exactly one entry`，網路暫時性；本 change 未動字型與 `site-document.tsx`），清 `.next` 重跑 exit 0；路由表與 1.1 逐項相同，`/[locale]/quiz` 兩語系仍為 ●。build 產物（gzip -9）：`zh-TW/quiz.html` 25,373 B（gz 7,556；基線 14,726／4,048）、`en/quiz.html` 26,537 B（gz 7,083；基線 15,063／4,005）；`zh-TW/quiz.rsc` gz 6,160、`en/quiz.rsc` gz 5,715（基線 2,713／2,658）；`.next/static` 內已無任何 chunk 含題庫或 `quiz` 翻譯（基線含中文題庫的 client chunk 14,002 B／gz 5,598 消失）；各語系 HTML 只含自己語系的題庫樣本
- [x] 7.4 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 的既有檔只有 `nextjs-pickball/hooks/useQuiz.test.ts`（diff 恰為 16 行 `useQuiz()` → `useQuiz(QUESTION_BANK)`），其餘皆為新增；`git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出；`git diff main -- nextjs-pickball/data/quiz/questions.ts openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md` 無輸出；`messages/en.json` 不含中日韓字元；`HARDCODED_HAN_ALLOWLIST` 相對 `main` 只減不增（以涵蓋範圍判定）；**中文逐字機械比對**：以 python 從 `git show main:nextjs-pickball/app/[locale]/quiz/page.tsx`、`…/components/quiz/QuestionCard.tsx`、`…/components/quiz/ResultScreen.tsx` 取出介面字面量（design 盤點表的 12 行），逐一確認與 `messages/zh-TW.json` 的 `quiz.heading`、`intro`、`trueOption`、`falseOption`、`explanationLabel`、`nextQuestion`、`seeResults`、`result.encouragement*`、`result.retry`、`result.backToGuide` 逐字相同（含全形標點；`progress`、`result.scoreLabel` 為 ICU，由 4.3、4.5 的中文 it 以渲染結果守住），輸出記於本 task 後方；讀 `nextjs-pickball/i18n/client-namespaces.ts`，範圍數與各範圍成員與 delta Scenario「登記的範圍」逐項相符（閱讀紀錄記於本 task 後方）
  紀錄：既有測試檔只有 `hooks/useQuiz.test.ts`（16 刪 16 增，皆為 `useQuiz()`→`useQuiz(QUESTION_BANK)`），其餘 9 檔新增；lockfile／package.json、`data/quiz/questions.ts`、`openspec/specs`、`openspec/schemas`、`docs`、runbook 皆無 diff；`en.json` 中日韓字元 0；允許清單刪三個 `i18n-quiz` 項目、加 `data/quiz/questions.ts` 逐檔永久項目（屬舊 `data/quiz/` 範圍內收窄）。中文逐字比對（python，`git show main:`）：heading／intro＝page 25／28；trueOption／falseOption＝QuestionCard 19；explanationLabel＝79；nextQuestion／seeResults＝86；encouragementHigh／Medium／Low＝ResultScreen 15／16／17；retry＝40；backToGuide＝43——12 行全部逐字相同（progress 56、scoreLabel 30 為 ICU，由 4.3、4.5 中文 it 守住）。`client-namespaces.ts` 閱讀：七個範圍 `shell`、`login`、`matchmaker`（11 個，未變）、`scoreboard`、`home`、`tour`、`quiz: ["quiz"]`，與 delta「登記的範圍」逐項相符
- [x] 7.5 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list tests/e2e/i18n/quiz.spec.ts` 列出 4 條；`DO_NOT_TRACK=1 openspec validate i18n-quiz --strict` 通過；本檔勾選數與 `git log main..HEAD` 對得上；Final Code Review（opus）結論記於本 task 後方；commit 本檔（`chore:`）
  紀錄：`playwright test --list tests/e2e/i18n/quiz.spec.ts` 列出 4 條（`[i18n]`）；全部 986 條（基線 982）、`i18n` project 61 條（基線 57）；`openspec validate i18n-quiz --strict` 通過；勾選 27／29（7.6、7.7 屬 coordinator），`main..HEAD` 25 個 commit（含本 commit）。Final Code Review（opus）：**APPROVE**，Critical／Important 皆無；Minor 4 項皆不需修改——`question-bank.ts` 引號與縮排跟同目錄 `questions*.ts` 一致；E2E 選項 locator `h2 + div button` 依賴 DOM 結構（建議日後加語系中立 `data-*`），`filter({ hasNotText })` 多餘；E2E 第 118 行附近「hydration 之後才出現」註解不精確（實為作答後出現），不影響正確性；restart 測試攔不下「未重新洗牌」，屬 main 既有缺口，與 design Open Questions 第 6 點裁決一致。對第 6 點裁決：合理，不需在合併前處理
> **verify 期間的 commit（coordinator，2026-12-06）**：`ce088ba5` test——it「英文題庫只以型別匯入中文題庫」，**regression guard**（現況已合規，非紅燈）；`a6fd5678` fix——英文題庫 `two-bounce-03` 雙彈跳解說、`serve-05` loss of serve、`score-01` 解說；`07c045da` test——題庫匯入判定只認整句 `import type`，**regression guard**；其餘為 artifact 文件。處置理由見 design「Verify 處置紀錄」。前端測試數因此為基線＋14。

- [x] 7.6 E2E 驗收（合併前 gate）：coordinator 在 verify 收斂後的最新 HEAD 雙鎖跑全瀏覽器 gate（runbook「標準流程」5a：chromium、firefox、mobile-chrome、user-data、recording、i18n 各一次，webkit、mobile-safari 各分 3 份），`i18n` project 必須含 `quiz.spec.ts` 四條全綠、五個瀏覽器 project 的 `tests/e2e/specs/quiz.spec.ts` A～D 全綠；結果記於本 task 後方
- [x] 7.7 驗收（指令）：coordinator 在**最終 HEAD**（gate 或 verify 期間改過程式碼就在新 HEAD 重跑；runbook 教訓 13）跑 preview（workerd）curl 矩陣：後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball dev:api`（:8787），前端清 `.next` 後 `opennextjs-cloudflare build` 再 `preview --port 8790`；
  ① `/`、`/quiz`、`/tour`、`/matchmaker`、`/login`、`/scoreboard?match=m1` 回 200、`lang="zh-Hant"`、中文 `<title>`；
  ② `/en`、`/en/quiz`、`/en/tour`、`/en/matchmaker`、`/en/login`、`/en/scoreboard`、`/en/health` 回 200、`lang="en"`、英文 `<title>`；
  ③ `/en/quiz` 的 HTML 含 `Rules Quiz` 的 `<h1>`、含英文題庫 `court-01` 的題目文字、不含中文題庫 `court-01` 的題目文字；`/quiz` 反之且 `<h1>` 為「規則隨堂測驗」；
  ④ `/zh-TW`、`/zh-TW/quiz` 回 307 並轉到 `/`、`/quiz`；
  ⑤ `/no-such-page`、`/en/no-such-page`、`/en/quiz/xyz`、`/foo.txt` 回完整 404（非 `__next_error__` 外殼）；
  ⑥ `/api/health` 回 200；以上回應皆無 `Set-Cookie`；
  結果記於本 task 後方

> **7.6／7.7 紀錄（coordinator，2026-12-06）**
>
> - verify 四輪：1／1／3 → 0／1／2 → 0／0／2 → 0／0／1，全部處置見 design「Verify 處置紀錄」。
> - 7.6 全瀏覽器 gate（起跑 HEAD `998cb399`，清 `.next` 預熱後依序）：`i18n` 61（含 `quiz.spec.ts` 4 條）、chromium 172＋1 failed、firefox 160（13 skipped）、mobile-chrome 170（3 skipped）、user-data 49、recording 11、webkit 1／2／3 份 53／50／57、mobile-safari 1／2／3 份 53／50／57 皆全綠；五個瀏覽器 project 的 `tests/e2e/specs/quiz.spec.ts` A～D 全綠。chromium 的 1 failed 為既有 `tour.spec.ts:31`（點 CTA 後網址停在 `/`，跑時 load 約 16）。gate 期間 `a6fd5678` 改了英文題庫文字，故在最終 HEAD `618defe9` 重跑：`i18n` 61 passed、chromium 整份 173 passed、`tour.spec.ts:31` 於 chromium／webkit／mobile-safari `--repeat-each=5` 15 passed。
> - 7.7（最終 HEAD `618defe9`）：清 `.next`、`.open-next` 後雙鎖 `opennextjs-cloudflare build`＋preview（:8790），log 有「Populating Workers static assets...」與 `env.HONO_API (hono-pickball) … local [connected]`。通用矩陣 25 列全 OK（①②的 13 個路徑 200 且 `lang`／`<title>` 正確，`/zh-TW` 307、`/no-such-page`、`/en/no-such-page`、`/foo.txt` 完整 404、`/api/health` 200，皆無 `Set-Cookie`）；③ `/en/quiz` 200、`<h1>` 為「Rules Quiz」、含英文 `court-01` 題目、不含中文 `court-01` 題目，`/quiz` 反之且 `<h1>` 為「規則隨堂測驗」；④ `/zh-TW/quiz` 307 → `/quiz`；⑤ `/en/quiz/xyz` 404、`lang="en"`、非 `__next_error__`。結束後只停本次啟動的程序。
> - 同 HEAD：tsc 三段 exit 0；lint 0 errors／3 warnings；`pnpm test` 前端 243／1492、後端 29／240、核心 13／36 全綠。
> - 合併：`main` 上 `merge --no-ff` 為 `fae43705`；合併後 tsc exit 0、雙鎖 `pnpm test` 三個 workspace 全綠；已清 `.next`；未 push。
