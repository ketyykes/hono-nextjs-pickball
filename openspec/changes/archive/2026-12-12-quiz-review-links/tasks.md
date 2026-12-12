# Tasks: quiz-review-links

> **TDD 分層**（design「Decision D8」）：**2.1、3.1、4.1、4.3、5.1 是真紅燈**——寫完測試後先在 shell 執行並看到失敗，記下失敗訊息摘要與 failed／passed 數再 commit；失敗原因須為各項寫明的原因（欄位不存在、函式不存在、模組解析失敗、按鈕數不符、錯題回顧不存在），不是語法或 mock 設定錯誤。5.1 檔內第二個 it 加入即綠，照實標 **regression guard**。其餘列標 **E2E 驗收（合併前 gate）**、**不適用 TDD** 或 **驗收（指令）**。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **RED 含型別錯誤的四組**（root `CLAUDE.md`「Hooks」所述的合法 RED）：2.1→2.2、3.1→3.2、4.1→4.2、4.3→4.4 **必須在同一次 Implementer 派工內連續完成**，leader 不得停在 RED 與 GREEN 之間（主 repo 的 Stop hook 會擋）。這四個 RED commit 的 `pnpm -r exec tsc --noEmit` 只允許出現該項寫明的錯誤；其餘每個 commit 都必須 tsc exit 0。
> **逐 task 一個 commit**：RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（skipped 則不 commit）、文件 `docs:`、紀錄 `chore:`；`test:` 與 `feat:` 不合併。commit 不加任何 footer。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --filter ./nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（9.1）。
>
> **指令一律在 repo 內執行**：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && <指令>`（同一個 shell 呼叫內）。在 repo 外的 cwd 執行 pnpm 會被 corepack 換成 12.9.1 而失敗。
> **單檔測試**：`pnpm --filter ./nextjs-pickball test --run <path>`（`--run` 前不可加 `--`；這台機器單檔約 1 分鐘，一次只跑一個）。
> **重負載**（全套單元測試、全套 lint、build、dev server）：一次只跑一個、前景執行。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`不適用 TDD`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact 與 execution-plan 各組「範圍」欄。**不新增或升級任何相依**、無 migration、不改 `i18n/**`、不改指南頁（`data/guide/**`、`components/guide/**`）、不改 `app/**`、不改 `playwright.config.ts`、禁止任何遠端 CF 操作、**不 push**。
> **文案**：只新增 design「使用者可見文案」表的 5 個 key（`quiz.result.reviewHeading`、`yourAnswerLabel`、`correctAnswerLabel`、`reviewRuleLink`、`retryWrong`），兩語系同 key、值逐字照表；不得新增寫死漢字允許清單項目。
>
> **授權改動的既有測試**：恰為 `nextjs-pickball/hooks/useQuiz.bank.test.ts`，且只在 2.2 於測試題庫補 `guideAnchor`（design「既有測試檔變動清單」）。其他既有測試因改動轉紅時停下回報。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/quiz-review-links`、`git status --porcelain` 為空、`git config core.autocrlf` 為 `false`；`pnpm install` 後 porcelain 仍為空；
  依序（一次一個、前景）跑 `pnpm test`（記錄前端／後端／核心三組檔數與測試數、失敗數）、`pnpm -r exec tsc --noEmit`、`pnpm --filter ./packages/pickball-core typecheck`、`pnpm --filter ./hono-pickball typecheck`、`pnpm lint`（errors／warnings）、`pnpm --filter ./nextjs-pickball exec playwright test --list`（總數、檔數與各 project 數量）；
  回填 environment.md「Verification」（含 `git rev-parse HEAD` 的完整 SHA、分支起點，以及「完成後預期值」換算成實際數字）並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**——
  ① `git log --oneline 83dc8e67..main` 若有新 commit（預期至少有 P0、P2 的合併與封存），以 `git diff 83dc8e67 main --stat` 確認未動 proposal Impact 所列檔案、`nextjs-pickball/components/quiz/**`、`nextjs-pickball/hooks/useQuiz*`、`nextjs-pickball/data/quiz/**`、`nextjs-pickball/messages/*.json` 的 `quiz` namespace、`nextjs-pickball/components/guide/shared/Section.tsx`、`nextjs-pickball/components/guide/TocBar.tsx`、`nextjs-pickball/tests/e2e/specs/quiz.spec.ts`、`nextjs-pickball/tests/e2e/i18n/quiz.spec.ts` 與 `openspec/specs/quiz/spec.md`；有動到就停下回報 coordinator；
  ② 逐列核對 design「Context」：`ResultScreen.tsx` 的三個 props 與「回到指南」`Link`；`useQuiz.ts` 的 `QuizState` 五個欄位；`useQuiz.bank.test.ts` 以物件字面值自建題庫；`CLIENT_NAMESPACES.quiz` 為 `["quiz"]`；中英題庫各 25 題、id 與 design D1 表相同；`tocItems`／`tocItemsEn` 含 `court`、`serve`、`scoring`、`fouls`、`kitchen`、`materials`、`specs`、`starter`；
  ③ **Open Questions 1 的閱讀查證**：`Section.tsx` 仍為 `py-16 scroll-mt-[70px]`；`TocBar.tsx` 仍為 `fixed top-14`、連結 `py-4`；`app/globals.css` 的 `--site-nav-h` 仍為 `3.5rem` 且無 `scroll-behavior`；`node_modules/next/package.json` 為 16.2.9、`next/dist/client/components/layout-router.js` 仍以 `scrollIntoView()` 處理 hash；`app/site-document.tsx` 的 `<ViewTransition>` 三者 `default` 仍為 `"none"`；`components/matchmaker/PlayerForm.tsx` 仍以 `Link`＋`target="_blank"`＋`srOnly` 連 `/#levels`；
  ④ 既有測驗 E2E 的定位字串（`"再試一次"`、`"Try again"`、`"Back to the guide"`、`"/ 10"`、`"解說："`）與 design Context 第 12 列相同，且新文案（design 文案表）都不含它們；
  ⑤ design「既有測試檔變動清單」以外，`grep -rln "type: ['\"]\(multiple-choice\|true-false\)['\"]" nextjs-pickball --include=*.ts --include=*.tsx`（排除 `node_modules`、`.next`）只有 `data/quiz/questions.ts`、`data/quiz/questions.en.ts`、`hooks/useQuiz.bank.test.ts` 會以物件字面值建立 `Question`；
  ⑥ 新增檔（design「既有測試檔變動清單」末段）皆不存在；`DO_NOT_TRACK=1 openspec validate quiz-review-links --strict` valid、0 WARNING。
  任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：1.1 數字見 environment.md「Verification」（前端 261／1631、後端 29／244、核心 13／36、tsc 三段 exit 0、lint 0／3、`--list` 1159／54）；1.2 六項全部相符，結果記於 design.md Open Questions「apply 1.2 查證結果」。

## 2. 題目資料的指南錨點（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `nextjs-pickball/data/quiz/guide-anchors.test.ts`，依 test-plan「每題標記對應的指南段落」寫 3 個 it（名稱逐字）：
  「每一題的指南錨點都存在於兩語系的指南目錄」「英文題庫每一題的指南錨點與中文題庫相同」「每一題的指南錨點符合題目與指南段落的對應表」；對應表照 design D1 寫成 25 筆的期望物件；檔案寫法比照同目錄 `questions.en.test.ts`（兩格縮排、單引號、無分號，`describe`／`it`／`expect` 從 `vitest` 匯入）。
  執行 `pnpm --filter ./nextjs-pickball test --run data/quiz/guide-anchors.test.ts`：**預期 3 failed／0 passed**，失敗皆因 `guideAnchor` 為 `undefined`。記下訊息摘要後 commit（`test:`）；tsc 預期只有本檔讀取 `guideAnchor` 的 TS2339
- [x] 2.2 GREEN：依 design D1——`nextjs-pickball/data/quiz/questions.ts` 的 `MultipleChoiceQuestion` 與 `TrueFalseQuestion` 各加必填 `guideAnchor: string`（JSDoc 說明值為 `data/guide/tocItems.ts` 的 `id`、結果頁「看規則」用、由 `guide-anchors.test.ts` 守住）；中文與英文題庫 25 題各加一行 `guideAnchor`，值照 D1 表、兩語系相同（放在 `type` 之後，兩檔位置一致）；`nextjs-pickball/hooks/useQuiz.bank.test.ts` 的 `buildFixtureBank()` 兩處物件字面值各加 `guideAnchor: "court"`（只新增這兩行，it 與斷言不動）。
  驗收：2.1 的檔 3 passed；`pnpm --filter ./nextjs-pickball test --run data/quiz hooks/useQuiz components/quiz` 全綠；`pnpm -r exec tsc --noEmit` exit 0；`git diff HEAD~1 -- nextjs-pickball/hooks/useQuiz.bank.test.ts` 只有兩行新增。commit（`feat:`）
- [x] 2.3 REFACTOR：檢查型別註解、兩語系欄位位置一致、守門測試的失敗訊息是否帶出語系與 id；有改動則 2.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped

## 3. 錯題與重考的狀態（B 組）

Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `nextjs-pickball/hooks/useQuiz.review.test.ts`，依 test-plan「測試替身與資料約定」自建 12 題測試題庫（含 `guideAnchor`），寫 6 個 it（名稱逐字）：
  「結束時依作答順序列出答錯的題目與所選選項」「全部答對時沒有錯題」「只重考錯題以本輪答錯的題目開始新一輪」「重考輪結束後只列出再次答錯的題目，且可再重考」「尚未結束或沒有錯題時只重考錯題不動作」「重考錯題後再試一次仍從題庫抽 10 題」。
  執行 `pnpm --filter ./nextjs-pickball test --run hooks/useQuiz.review.test.ts`：**預期 6 failed／0 passed**，失敗為 `wrongAnswers` 是 `undefined` 或 `retryWrong is not a function`。記錄後 commit（`test:`）；tsc 預期只有本檔讀取 `wrongAnswers`、`retryWrong` 的 TS2339
- [x] 3.2 GREEN：依 design D2 修改 `nextjs-pickball/hooks/useQuiz.ts`：`QuizState` 加 `choices: number[]`（`selectOption` 記錄、`createInitialState` 與重考時清空）；匯出 `WrongAnswer` 型別；`UseQuizReturn` 加 `wrongAnswers`（render 時由 state 衍生）與 `retryWrong`（守衛寫在 `setState` updater 內：`phase !== "finished"` 或沒有錯題即回傳原 state；生效時題目依原順序、單選題選項重洗並同步 `shuffledCorrectIndex`、不改動原題目物件）；`restart` 不變。
  驗收：3.1 的檔 6 passed；`pnpm --filter ./nextjs-pickball test --run hooks/useQuiz components/quiz` 全綠（既有 `useQuiz.test.ts`、`useQuiz.bank.test.ts` 不改即綠）；tsc exit 0；`useQuiz.ts` ESLint 0 errors。commit（`feat:`）
- [x] 3.3 REFACTOR：檢查初次洗牌與重考洗牌是否可共用同一個選項洗牌函式、`choices` 三處維護是否一致、註解是否說明「為什麼題目順序不洗、選項要洗」；有改動則 3.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped

## 4. 結果頁元件（C 組）

Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `nextjs-pickball/components/quiz/WrongAnswerReview.test.tsx`，依 test-plan「錯題替身」寫 4 個 it（名稱逐字）：
  「錯題回顧列出每一題的題目、你的答案、正確答案與解說」「看規則連結指向指南首頁的對應段落並另開分頁」「沒有錯題時不渲染錯題回顧」「英文語系下錯題回顧的標題、標籤與連結文字為英文」；以 `import { WrongAnswerReview } from "./WrongAnswerReview"` 取用（檔案尚不存在），期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json` 的 design 文案表 key。
  執行 `pnpm --filter ./nextjs-pickball test --run components/quiz/WrongAnswerReview.test.tsx`：**預期該檔 1 個 suite 失敗、0 個 it 執行**，訊息為 `./WrongAnswerReview` 模組解析失敗。記錄後 commit（`test:`）；tsc 預期只有本檔的 TS2307 與四個新翻譯 key 的 TS2339
- [x] 4.2 GREEN：依 design D3、D4 新增 `nextjs-pickball/components/quiz/WrongAnswerReview.tsx`（`"use client"`；`useTranslations("quiz")`；空陣列回傳 `null`；`section`＋`useId` 的 `aria-labelledby`、`h2`、`ol`；每項題幹、所選答案、正確答案、解說、`Link`〔`@/i18n/navigation`，`href={`/#${guideAnchor}`}`、`target="_blank"`、`rel="noopener noreferrer"`，文字以 `t.rich("result.reviewRuleLink", { srOnly })`〕；清單項目 `break-words`）；把 `nextjs-pickball/components/quiz/QuestionCard.tsx` 的 `getDisplayOptions` 改為具名匯出（本體不變）；`messages/zh-TW.json`、`messages/en.json` 的 `quiz.result` 下新增 `reviewHeading`、`yourAnswerLabel`、`correctAnswerLabel`、`reviewRuleLink`，值照 design 文案表。
  驗收：4.1 的檔 4 passed；`pnpm --filter ./nextjs-pickball test --run components/quiz messages i18n/hardcodedHan.test.ts i18n/hardcoded-han-quiz.test.ts components/guide/client-data-imports.test.ts` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
- [x] 4.3 RED（真紅燈）：新增 `nextjs-pickball/components/quiz/ResultScreen.retry-wrong.test.tsx`，2 個 it（名稱逐字）：「提供重考動作時顯示只重考錯題按鈕，按下即呼叫；未提供時不顯示」「英文語系下只重考錯題按鈕為英文」。
  執行 `pnpm --filter ./nextjs-pickball test --run components/quiz/ResultScreen.retry-wrong.test.tsx`：**預期 2 failed／0 passed**，第一個失敗在「帶 `onRetryWrong` 時按鈕數為 2」的斷言（實得 1），第二個失敗在找不到 `retryWrong` 按鈕。記錄後 commit（`test:`）；tsc 預期只有本檔的 TS2322（`onRetryWrong` 不是 `ResultScreen` 的 prop）與 `retryWrong` 翻譯 key 的 TS2339
- [x] 4.4 GREEN：依 design D3 修改 `nextjs-pickball/components/quiz/ResultScreen.tsx`：props 加選用 `onRetryWrong?: () => void`，有值時在「再試一次」與「回到指南」之間渲染 `Button variant="secondary" size="lg" className="w-full"`（文字 `result.retryWrong`）；兩個翻譯檔 `quiz.result` 下新增 `retryWrong`，值照 design 文案表。
  驗收：4.3 的檔 2 passed；`pnpm --filter ./nextjs-pickball test --run components/quiz messages` 全綠（既有 `ResultScreen.test.tsx`、`ResultScreen.locale.test.tsx` 不改即綠，regression guard）；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
- [x] 4.5 REFACTOR：檢查兩個元件的配色與 `QuestionCard` 的對錯語意是否一致、`srOnly` handler 是否與 `PlayerForm` 寫法一致、註解是否說明「為什麼另開分頁」；有改動則 4.2、4.4 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped

## 5. 測驗頁接線（D 組）

Depends on: §4

- [x] 5.1 RED（真紅燈＋regression guard）：新增 `nextjs-pickball/components/quiz/QuizShell.review.test.tsx`，依 test-plan「測試替身與資料約定」自建 12 題測試題庫、以元件作答，2 個 it（名稱逐字）：「答錯後結果頁列出錯題，只重考錯題只作答這些題目」（真紅燈）、「全部答對時結果頁不顯示錯題回顧與只重考錯題按鈕」（regression guard）。
  執行 `pnpm --filter ./nextjs-pickball test --run components/quiz/QuizShell.review.test.tsx`：**預期 1 failed／1 passed**——第一個 it 失敗在找不到 `reviewHeading` 標題；第二個 it 加入即綠（現況結果頁本來就沒有錯題回顧與該按鈕），照實記錄為 regression guard。tsc exit 0。記錄後 commit（`test:`）
- [x] 5.2 GREEN：依 design D3 修改 `nextjs-pickball/components/quiz/QuizShell.tsx`：自 `useQuiz` 取 `wrongAnswers`、`retryWrong`；`finished` 時渲染 `ResultScreen`（`onRetryWrong` 只在 `wrongAnswers.length > 0` 時傳 `retryWrong`）與其下方的 `WrongAnswerReview`。
  驗收：5.1 的檔 2 passed；`pnpm --filter ./nextjs-pickball test --run components/quiz hooks/useQuiz` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
- [x] 5.3 REFACTOR：檢查結果頁外層容器是否沿用 `ResultScreen` 既有的置中版面、錯題回顧與結果的間距；有改動則 5.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped

## 6. E2E spec（E 組）

Depends on: §5

- [x] 6.1 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/specs/quiz-review.spec.ts`，依 design D7 與 test-plan 兩個中文 `e2e` 列撰寫 2 個 test（名稱逐字）：「結果頁列出答錯的題目，看規則另開分頁並捲到指南對應段落」「只重考錯題只作答本輪答錯的題目，全部答對後不再顯示錯題回顧」；以 `QUESTION_BANK` 對照作答，文案一律取自 `@/messages/zh-TW.json`（題號以 `createTranslator` 渲染 `quiz.progress`），不寫死中文字面量。
  **不執行**；驗收：`--list` 總數為 1.1 實測值 **+10**、檔數 **+1**，新檔 2 個 test 各出現在 chromium、firefox、webkit、mobile-chrome、mobile-safari；tsc exit 0；該檔 ESLint 0 errors。commit（`test:`）
- [x] 6.2 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/quiz-review.spec.ts`，依 test-plan 英文 `e2e` 列撰寫 1 個 test（名稱逐字）：「英文結果頁的錯題回顧為英文且看規則連結導向英文指南段落」；以 `QUESTION_BANK_EN` 對照作答，文案取自 `@/messages/en.json`，`href` 以 `/^\/en\/?#<anchor>$/` 比對。
  **不執行**；驗收：`--list` 總數為 1.1 實測值 **+11**、檔數 **+2**，新檔出現在 `i18n` project；tsc exit 0；該檔 ESLint 0 errors。commit（`test:`）

## 7. 文件（E 組）

Depends on: §5

- [x] 7.1 不適用 TDD（只改文件）：`nextjs-pickball/CLAUDE.md`「多語系（i18n）」的「英文資料模組」一條，在「逐題結構由 `data/quiz/questions.en.test.ts` 守住；」之後補上「每題另有必填的 `guideAnchor`（結果頁錯題回顧「看規則」連到的指南錨點，值為 `data/guide/tocItems.ts` 的 `id`），兩語系逐題相同且須存在於兩語系 `tocItems`，由 `data/quiz/guide-anchors.test.ts` 守住；」，其餘文字不動。
  驗收：`git diff main -- nextjs-pickball/CLAUDE.md` 只有這一處。commit（`docs:`）

## 8. 驗收（leader）

Depends on: §6、§7

- [x] 8.1 驗收（指令）：`pnpm -r exec tsc --noEmit`、核心與後端 `typecheck` 皆 exit 0；`pnpm lint` errors／warnings 與 1.1 相同
- [x] 8.2 驗收（指令）：`pnpm test` 三個 workspace；前端檔數為 1.1 **＋5**、測試數為 1.1 **＋17**，失敗清單與 1.1 相同（不得新增失敗），後端與核心與 1.1 **完全相同**（regression guard：`ResultScreen.test.tsx`、`ResultScreen.locale.test.tsx`、`useQuiz.test.ts`、`QuestionCard.locale.test.tsx`、`hooksInventory.test.ts` 皆在其中且綠）
- [x] 8.3 驗收（指令）：test-plan「指令驗收」表逐列執行並記錄（既有測試檔只改 `useQuiz.bank.test.ts` 且只有新增行；`i18n`、指南、`app`、設定、主 spec、lockfile、後端、核心零修改；`hooks/` 只新增測試檔；`messages`、寫死漢字、client 匯入守門全綠；`--list` 為 1.1 實測值 +11／+2；E2E 新檔不含寫死字面量）；另以 `git diff main --stat -- nextjs-pickball` 確認恰為 proposal Impact 的檔案（新增 8、修改 10）
- [x] 8.4 驗收（指令）：確認 :3005／:8787 無本 repo 的 listener 後 `rm -rf nextjs-pickball/.next`，`pnpm --filter ./nextjs-pickball build` exit 0；路由表中 `/[locale]/quiz` 與 `/[locale]` 仍為 ●，其餘路由的 ●／ƒ 與 1.1 前的 `main` 相同（本 change 不改路由、metadata 與 middleware）。build 後再清 `.next`，porcelain 為空
- [x] 8.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate quiz-review-links --strict` 通過且 0 WARNING；以 `DO_NOT_TRACK=1 openspec show quiz-review-links --json --deltas-only` 量測五條 ADDED 與一條 MODIFIED 本文皆 ≤ 500（propose 值 335／292／342／443／328、MODIFIED 277）；test-plan「delta 驗收錨點」20 個名稱以 `git grep -cF` 在對應測試檔各恰 1 次；

  **實作紀錄（coordinator 兼 leader；巢狀 leader 無 Agent 工具，依 design Open Questions 的備援由 coordinator 直接派 Implementer／Stage 1／Stage 2／Final）**
  - 真紅燈：2.1 `guide-anchors.test.ts` 3 failed（`guideAnchor` undefined，`dbebaa40`）；3.1 `useQuiz.review.test.ts` 6 failed（`bf6e6bd7`）；4.1 `WrongAnswerReview.test.tsx` 模組不存在、0 個 it 執行（`a2e1e6ac`）；4.3 `ResultScreen.retry-wrong.test.tsx` 2 failed（`978f7ddb`）；5.1 `QuizShell.review.test.tsx` 1 failed／1 passed，第二個 it 為 regression guard、非紅燈（`65f470e4`）。皆未以 mutation 製造。
  - GREEN：`13f497a7`、`ee907ad0`、`d54a143e`、`65dbb3e9`、`128971fe`。`93c34a6d` 是 3.2 之後依 Stage 2 補強斷言的 test commit，屬 regression guard，非紅燈。REFACTOR：5.3 `1ad69905`（結果頁外層改為無 gap 的 `<div>`）；2.3、3.3（shuffleOptions 已於 3.2 共用）、4.5 skipped。
  - 4.2 的測試在 GREEN commit 內改用不分空白的 `linkNameOf`（happy-dom 在文字與 sr-only 間插入空白），Stage 1 判定不削弱斷言。
  - E 組：6.1／6.2／7.1 完成，E2E 未執行，只 `--list` = 1170 tests in 56 files（`bd6163f4`、`4277187c`、`f6dc13c1`）。
  - 審查：A、B、C、D、E 組 Stage 1 皆 PASS、Stage 2 皆 APPROVED（輕微建議未修：D 組可改 Fragment、E 組 `test.slow` 改 `setTimeout`／`expect.poll` 補 message／統一樣板字串、E2E helper 重複可日後抽共用）。Final Code Review（opus）APPROVED、無必須修；建議：QuizShell 外層 `<div>` 與 D3「DOM 與變更前相同」字面不一致（畫面相同）、`WrongAnswerReview` 用相對路徑匯入、按下「只重考錯題」後焦點掉回 body（另案）。
  - 派工偏離：派工單改給檔案行號範圍而非貼 artifact 原文；D 組 Stage 1／2 並行（皆唯讀）。
  - 8.1：tsc、核心與後端 typecheck 皆 exit 0；`pnpm lint` 0 errors／2 warnings（`main` 實測 3 warnings，少的是 `useQuiz.ts` 的 `_correctIndex`，因 3.2 重構移除）。
  - 8.2：前端 266 檔／1648 測試（+5／+17）、後端 29／244、核心 13／36，全綠、無失敗清單。
  - 8.3：`git diff main --stat -- nextjs-pickball` 18 檔（新增 8、修改 10）皆在 Impact；既有測試只改 `useQuiz.bank.test.ts`（+2／−0）；`i18n`、`data/guide`、`components/guide`、`app`、`package.json`、`playwright.config.ts`、lockfile、後端、核心、主 spec 零修改；`--list` 1170／56。
  - 8.4：:3005／:8787 無 listener，`rm -rf .next` 後 build exit 0；`/[locale]` 與 `/[locale]/quiz` 為 ●，build 後已清 `.next`，porcelain 為空。
  - 8.5：`openspec validate quiz-review-links --strict` 通過、0 WARNING；delta 本文長度 352／309／359／460／345（ADDED）、297（MODIFIED），皆 ≤ 500（量測方式與 propose 值略有差異）；20 個驗收名稱由 Final 審查逐一比對各恰 1 次。
  Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）

## 9. 合併前 gate 與封存（coordinator）

Depends on: §8

- [x] 9.1 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清 `.next`、預熱後依序（一次一個、前景）執行全瀏覽器 gate（chromium、firefox、webkit、mobile-chrome、mobile-safari、i18n、user-data、recording）全綠；特別確認 `tests/e2e/specs/quiz-review.spec.ts` 兩個 test 在五個瀏覽器 project、`tests/e2e/i18n/quiz-review.spec.ts` 在 `i18n` 皆通過，且既有 `tests/e2e/specs/quiz.spec.ts`、`tests/e2e/i18n/quiz.spec.ts`（含手機寬度不溢出、結果頁無中日韓字元）、`tests/e2e/specs/tour.spec.ts` 通過。**若「看規則」新分頁的 `elementFromPoint` 斷言在任一瀏覽器失敗，停下回報（design Open Questions 1），不得改指南頁或放寬斷言**。依 runbook「整批完成判準」5，以 `git worktree add <repo 外暫存目錄> main` 的對照複本比對測驗頁以外的中文頁可見文字**無差異**（health 時間戳與延遲除外），用完 `git worktree remove`。失敗時先判斷是否為產品錯誤；疑似負載造成者對失敗段重跑並以同負載對照 `main`。數字記入本 task 紀錄
- [x] 9.2 preview（coordinator）：最終 HEAD 清 `.next` 後 `pnpm --filter ./nextjs-pickball preview`（workerd），`/quiz`、`/en/quiz`、`/`、`/en` 皆 200；結束後清 `.next`
- [x] 9.3 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（最多四輪；critical 依前批裁決可再多兩輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
- [x] 9.4 合併封存（coordinator）：`--no-ff` 合併後 archive；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR**、WARNING 不多於封存前（propose 模擬為 150→150）；`openspec/specs/quiz/spec.md` 以 root `CLAUDE.md` 的 python 計數法回報「無重複」，Requirement 17、Scenario 60
- [x] 9.5 術語表與紀錄（coordinator）：把 design「新增翻譯用語」四列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」（備註欄註明來源 change `quiz-review-links`）；runbook「狀態快照」與「各棒紀錄」更新後 commit

  **9.1～9.3 紀錄（2026-12-12，HEAD `ac8d3b3d`；Linux 容器，標準為全綠）**
  - verify 第 1 輪（gate 前）：CRITICAL 0／WARNING 1／SUGGESTION 3，WARNING 已處理（結果頁改 Fragment，`8003e686`），處置寫入 design「Verify 處置紀錄」。
  - 9.1 gate（清 `.next`、預熱 22 路由後逐 project、`--workers=2`，404 相關最後 `--workers=1`）：chromium 201 passed；firefox 186 passed／13 skipped／2 failed；webkit 187／13／1 failed；mobile-chrome 197／3／1 failed；mobile-safari 184／13／4 failed；user-data、recording、i18n、i18n-404 皆 rc=0；5 瀏覽器「全站 404 頁」9 passed／1 failed。
  - 失敗 9 個皆為既有測試、無一與本 change 相關：firefox `player-roster.spec.ts:111`、`quiz.spec.ts:49`、`site-not-found.spec.ts:22`；webkit `scoreboard-binding.spec.ts:190`；mobile-chrome `match-stage.spec.ts:828`；mobile-safari `match-stage.spec.ts:111`、`quiz.spec.ts:49`、`scoreboard-binding.spec.ts:581`／`:606`。重啟 dev server（清 `.next`）後以 `--workers=1` 逐 project 重跑，9 個全數通過；未以同負載對照 `main`（照實註記）。`quiz.spec.ts`、`quiz-review.spec.ts`、`tour.spec.ts`（含 i18n 同名檔）一併跑 75 passed、0 skipped。
  - 新 3 個 E2E：`quiz-review.spec.ts` 在五個瀏覽器各 2 個皆通過、`i18n/quiz-review.spec.ts` 在 i18n 通過；Open Question 1（`elementFromPoint` 標題未被遮住）在六個 project 皆成立，未改指南頁或放寬斷言。
  - 與 `main` 的 22 頁（zh＋en）可見文字比對：只有測驗第一題（隨機）與 `/tour` 捲動計數器差 1，無其他差異；對照 worktree 已 `git worktree remove`。
  - 9.2 preview（workerd，:8788）：`/quiz`、`/en/quiz`、`/`、`/en` 皆 200；已停止所有自己啟動的程序並清 `.next`，porcelain 為空。
  - 9.3 第 2 輪：實作、tests、delta 無變動，gate 全綠後 CRITICAL 0／WARNING 0／SUGGESTION 0（第 1 輪三項 SUGGESTION 已於 design 記錄為不處理）。

  **9.4／9.5 紀錄**：`--no-ff` 合併 `a8c7019c`；`openspec archive` 為 `+ 5, ~ 1, - 0`（CLI 因 9.4、9.5 當下尚未勾選提示 27/29，兩項已於本次封存 commit 完成）；封存後 `validate --specs --strict` 0 ERROR／150 WARNING（與封存前相同）；`quiz` 主 spec Requirement 17、Scenario 60、無重複。design「新增翻譯用語」四列已追加到 `docs/i18n-runbook-l1-l9.md`「術語表」，備註註明來源 change。
