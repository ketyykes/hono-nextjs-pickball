# Tasks: improve-quiz-answer-feedback-a11y

> **標註**：真紅燈＝寫入當下執行必定失敗；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**：RED commit 會有缺翻譯 key 的 TS2339，主 repo 的 Stop hook 會擋。其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。
> **重負載**：全套單元測試、全套 lint、build（含 preview 的 build）一律先取得 `/tmp/heavy-lock.sh`，再經 `heavy.py` 執行，成功或失敗都要 release；指令見 environment.md「Setup commands」與「重負載指令」。`gate.sh` 會自己取得與釋放這兩道鎖，執行前不得先持有。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。
> **範圍**：只動 proposal Impact 所列檔案。授權修改的既有測試只有 `tests/e2e/i18n/quiz.spec.ts` 的一行檔頭註解；其他既有測試轉紅時停下回報。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：確認分支為 `change/improve-quiz-answer-feedback-a11y`、工作樹乾淨；依檔頭「重負載」跑前端全套單元測試與全套 lint，另跑 `pnpm -r exec tsc --noEmit`、`playwright test --list`、`openspec validate --specs --strict`；數字與起點 SHA 填入 environment.md「Verification」。若 `pre-develop` 在 `a33a5dfc` 之後動過 proposal Impact 的檔案或 `openspec/specs/quiz/spec.md`，先核對 design「Context」與 delta 再開始（結果：數字見 environment.md，與 pre-develop 相同）

## 2. 題目卡的作答回饋（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `components/quiz/QuestionCard.feedback.test.tsx`，5 個 it：「答錯時正確選項標示正確答案，所選選項標示你的答案」「答對時只有正確選項帶標示」「揭曉前狀態區為空，揭曉後先寫作答結果再接解說」「揭曉後選項以 aria-disabled 停用而不使用 disabled」「英文語系下選項標示與作答結果為英文」。**預期 5 failed／0 passed**，原因為缺標示、缺 `role="status"`、選項為 `disabled`（結果：5 failed／0 passed；標示 2 個 it 與英文 it 為選項文字不含標示，狀態區為找不到 `role="status"`，停用為 `aria-disabled` 是 `null`）
- [x] 2.2 GREEN：依 design D1、D2 修改 `components/quiz/QuestionCard.tsx`；兩個翻譯檔加 `correctAnswerBadge`、`yourAnswerBadge`、`correctFeedback`、`incorrectFeedback`。驗收：2.1 為 5 passed；`components/quiz`、`messages`、`i18n` 目錄的測試全綠；tsc exit 0；改動檔 ESLint 0 errors（結果：2.1 為 5 passed；三個目錄 39 檔 97 passed；tsc exit 0；ESLint 0 errors）
- [x] 2.3 REFACTOR：檢查 `getOptionStyle` 與 `isCorrectOption`、`isWrongPick` 的判斷是否值得合併，作答前的 class 是否與變更前相同（skipped：`getOptionStyle` 依 design D1 不變，兩個旗標只決定標示，合併不會更簡單；作答前按鈕的 class 與變更前相同）

## 3. 進度條語意（B 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `components/quiz/QuizShell.progress.test.tsx`，2 個 it：「進度條提供名稱與已作答題數」「英文語系下進度條名稱為英文」。**預期 2 failed／0 passed**，原因為找不到 `progressbar`。第一個 it 同時斷言長條寬度 `0%`、`10%`、`10%`（結果：2 failed／0 passed，皆為找不到 `progressbar`）
- [x] 3.2 GREEN：依 design D4 修改 `components/quiz/QuizShell.tsx`；兩個翻譯檔加 `progressBarLabel`。驗收：3.1 為 2 passed；`components/quiz`、`messages` 全綠；tsc exit 0；ESLint 0 errors（結果：3.1 為 2 passed；兩個目錄 16 檔 52 passed；tsc exit 0；ESLint 0 errors）
- [x] 3.3 REFACTOR：檢查 `answeredCount` 與 `progressPercent` 是否只有一個計算來源；沒有壞味道就註記 skipped，不 commit（skipped：`progressPercent` 只由 `answeredCount` 計算，`aria-valuenow` 取同一個變數）

## 4. 焦點移動（B 組）
Depends on: §3

- [x] 4.1 RED（3 個真紅燈＋2 個 regression guard）：新增 `components/quiz/QuizShell.focus.test.tsx`，5 個 it。真紅燈：「按下一題後焦點移到新題目標題」「看結果後焦點移到分數區」「按只重考錯題或再試一次後焦點移到第一題標題」；regression guard：「首次載入時不移動焦點」（MUST 以 `StrictMode` 包住渲染）「揭曉後再點其他選項不改變作答結果」。**預期 3 failed／2 passed**，失敗原因為焦點沒有移動或找不到分數區（結果：3 failed／2 passed；換題與重新開始為焦點停在 `body`，看結果為找不到 `role="group"`；2 個 regression guard 加入即綠）
- [x] 4.2 GREEN：依 design D3 修改 `components/quiz/QuizShell.tsx`、`QuestionCard.tsx`（`headingRef` 與標題屬性）、`ResultScreen.tsx`（`scoreRef` 與分數區屬性）；兩個翻譯檔加 `result.scoreSummary`。驗收：4.1 為 5 passed；`components/quiz`、`hooks/useQuiz`、`messages`、`i18n` 全綠，既有 `QuizShell.review.test.tsx`、`ResultScreen*.test.tsx` 不改即綠；tsc exit 0；ESLint 0 errors（結果：4.1 為 5 passed；四個範圍 44 檔 128 passed，既有測試未改；tsc exit 0；ESLint 0 errors）
- [x] 4.3 REFACTOR：檢查 effect 註解是否說明原因、`QuizShell` 是否仍易讀（skipped：effect 的註解已寫明為何比較前一個畫面、為何自行捲動；`QuizShell` 仍為單一 effect 加兩個分支）

## 5. 主要內容區域（C 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：新增 `app/[locale]/quiz/page.test.tsx`，1 個 it：「測驗頁以 main 包住頁首與測驗內容」。**預期 1 failed／0 passed**，原因為找不到 `main`（結果：1 failed／0 passed，找不到 `main`）
- [x] 5.2 GREEN：依 design D5 把 `app/[locale]/quiz/page.tsx` 最外層改為 `main`；`tests/e2e/i18n/quiz.spec.ts` 檔頭註解改為 design「授權修改的既有測試」的新文字。驗收：5.1 為 1 passed；`app/[locale]/metadata.test.ts`、`app/[locale]/layout.metadata.test.ts` 全綠；`git diff` 顯示該 E2E 檔只改一行註解；tsc exit 0（結果：5.1 為 1 passed；`metadata.test.ts` 4 passed、`layout.metadata.test.ts` 2 passed；E2E 檔只改一行註解；tsc exit 0；ESLint 0 errors）
- [x] 5.3 REFACTOR：只換標籤名稱，預期沒有可重構處，確認後註記 skipped，不 commit（結果：skipped：只換標籤名稱，沒有可重構處）

## 6. E2E spec（C 組）
Depends on: §5

- [x] 6.1 E2E 驗收（合併前 gate）：新增 `tests/e2e/specs/quiz-feedback.spec.ts`，1 個 test「以鍵盤完成一輪測驗時焦點不遺失也不被導覽列遮住」，內容依 test-plan「E2E 內容」。不執行；驗收：`--list` 比 1.1 多 5 個 test、1 個檔，五個瀏覽器 project 各一；tsc exit 0；ESLint 0 errors；除 test 名稱與註解外沒有中文字面量。commit `test:`（結果：未執行；`--list` 1219 tests／65 files，比 1.1 的 1214／64 多 5 個 test、1 個檔，五個瀏覽器 project 各一；tsc exit 0；ESLint 0 errors；唯一的中文字面量為 test 名稱）

## 7. 驗收（coordinator）
Depends on: §6

- [x] 7.1 驗收（指令）：`pnpm -r exec tsc --noEmit` exit 0；全套 lint（重負載）的 errors 與 warnings 不多於 1.1（結果：tsc 三項 exit 0；lint 0 errors／2 warnings）
- [x] 7.2 驗收（指令）：前端全套單元測試（重負載）全綠，比 1.1 多 4 個檔、13 個 it；後端與核心未改動，不重跑（結果：前端 304／1790（+4 檔／+13），後端 34／271、核心 17／53，全綠）
- [x] 7.3 驗收（指令）：`git diff pre-develop --stat` 恰為 proposal Impact 的檔案與本 change 文件；`git diff pre-develop --name-status --diff-filter=M -- '*.test.ts' '*.test.tsx' '*.spec.ts'` 只有 `tests/e2e/i18n/quiz.spec.ts`；delta 新增的 14 個測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：相對 show-hero-before-hydration 的範圍為 12 檔，既有測試只改 tests/e2e/i18n/quiz.spec.ts；delta 的測試名稱各恰一次）
- [x] 7.4 驗收（指令）：確認 :3005／:8787 無 listener、清 `.next` 後 `pnpm --filter ./nextjs-pickball build`（重負載）exit 0，`/[locale]/quiz` 仍為靜態預產（●）（結果：OpenNext build exit 0）
- [x] 7.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate improve-quiz-answer-feedback-a11y --strict` 0 ERROR、0 WARNING（結果：valid，0 ERROR／0 WARNING）
- [x] 7.6 Final Code Review 與 `/opsx:verify`：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由（結果：兩位獨立審查者皆 0 項）
- [x] 7.7 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate.sh improve-quiz-answer-feedback-a11y` 分批跑全部 project（腳本自行管理雙鎖）；`quiz-feedback.spec.ts` 在五個瀏覽器皆通過，既有 `quiz.spec.ts`、`quiz-review.spec.ts`（中英）通過。焦點或遮擋斷言失敗時停下回報，不放寬斷言。失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：以 a25bbb15（含 show-hero-before-hydration）跑全部批次：1207 passed／42 skipped／0 failed）
- [x] 7.8 preview：清 `.next` 後依 environment.md「重負載指令」先 build（重負載）、釋放鎖再啟動 preview server，`/`、`/en`、`/quiz`、`/en/quiz` 皆 200；目視 375 寬的揭曉畫面（中英）、選項標示不擠壓文字、滑鼠操作換題時標題的焦點框外觀；結束後停止自己啟動的程序並清 `.next`（結果：四頁皆 200、主控台無錯誤；375 寬中英揭曉畫面目視正常，換題後焦點在新題標題。建置取自併入 show-hero 之前的 HEAD，併入後以 tsc 與 E2E 驗證）
- [x] 7.9 合併：以 `--no-ff` 合併進 `pre-develop`，不 push（結果：已合併進本機 pre-develop）
- [x] 7.10 封存：`openspec archive improve-quiz-answer-feedback-a11y`；`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`quiz` 主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」，Requirement 20、Scenario 74（提案時的模擬值）；design「新增翻譯用語」兩列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」（結果：封存時執行，結果見封存 commit）
