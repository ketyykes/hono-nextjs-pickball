# Test Plan: quiz-review-links

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **真紅燈**：標「**真紅燈**」的列在寫測試當下（實作前）執行必定失敗，預期失敗內容見各列與 design D8。
> **regression guard**：行為已存在，照實寫「加入即綠」。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：E2E spec 在實作期間撰寫，但任何角色都不執行 `playwright test`（`--list` 除外），由 coordinator 在合併前全瀏覽器 gate 一次執行。

單檔指令（cwd 必須在 repo 內；`--run` 前不可加 `--`）：
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run data/quiz/guide-anchors.test.ts`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run hooks/useQuiz.review.test.ts`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run components/quiz/WrongAnswerReview.test.tsx`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run components/quiz/ResultScreen.retry-wrong.test.tsx`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run components/quiz/QuizShell.review.test.tsx`

測試替身與資料約定（只描述測試環境，不描述實作）：
- **翻譯**：單元測試一律經全域翻譯替身渲染（預設 `zh-TW`；英文用 `tests/i18n-mock.ts` 的 `setTestLocale("en")`，測試後自動還原）。期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json` 的值；`reviewRuleLink` 的連結名稱為去掉 `<srOnly>`、`</srOnly>` 兩個標籤後的字串（替身的 `t.rich` 會把 `srOnly` 內容渲染成 `sr-only` 的 `span`，可及名稱包含它）。替身的 `Link` 不補 `/en` 前綴，英文 `href` 的前綴只在 E2E 驗。
- **測試題庫**：`useQuiz.review.test.ts` 與 `QuizShell.review.test.tsx` 各自在檔內建 12 題（6 題單選、6 題是非；`id` 為 `fixture-01`～`fixture-12`，不與真題庫重疊；題幹、單選題的每個選項皆互不相同；每題帶 `guideAnchor`），寫法比照 `hooks/useQuiz.bank.test.ts`。選「錯誤選項」一律取 `shuffledCorrectIndex === 0 ? 1 : 0`（hook 測試）或「第一個不是正解文字的選項」（元件測試，以題幹查回測試題庫的正解）。
- **錯題替身**（`WrongAnswerReview.test.tsx`）：直接組 `WrongAnswer` 物件——單選題 `options: ["<A>", "<B>", "<C>"]`、`shuffledCorrectIndex: 0`、`selectedOption: 1`；是非題 `correct: true`、`shuffledCorrectIndex: 0`、`selectedOption: 1`；`guideAnchor` 依序為 `kitchen`、`serve`。中文測試用中文題幹與選項、英文測試用英文題幹與選項。
- **元件作答**（`QuizShell.review.test.tsx`）：以 `screen.getByRole("heading", { level: 2 })` 讀題幹、`getByRole("button", { name })` 點選項，再點 `quiz.nextQuestion`／`quiz.seeResults`；`fireEvent.click` 或 `@testing-library/user-event` 皆可（沿用所在目錄既有寫法）。

## quiz

### Requirement: 每題標記對應的指南段落

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 每一題的指南錨點都存在於兩語系的指南目錄（新增 `nextjs-pickball/data/quiz/guide-anchors.test.ts`） | 每題的指南錨點都存在於兩語系的指南目錄 | 走訪 `QUESTION_BANK`、`QUESTION_BANK_EN`；收集 `guideAnchor` 不是非空字串、或不在 `tocItems` 的 `id` 集合、或不在 `tocItemsEn` 的 `id` 集合者，格式「語系 題目 id: 值」；期望收集結果為 `[]` | **真紅燈**（golden path，使用者指定的資料守門）：欄位尚不存在，50 筆皆為 `undefined` | unit |
| 英文題庫每一題的指南錨點與中文題庫相同（同檔） | 英文題庫的指南錨點與中文題庫逐題相同 | 對每個中文題：`guideAnchor` 為非空字串；以 `id` 找到英文題，其 `guideAnchor` 與中文相同 | **真紅燈**：欄位不存在時「非空字串」斷言失敗（只比對相等會因兩邊都是 `undefined` 空洞通過，所以先斷言型別） | unit |
| 每一題的指南錨點符合題目與指南段落的對應表（同檔） | 題目依考的規則對應到指南段落 | 檔內寫死 25 筆 `id → anchor` 期望表（design D1）；`Object.fromEntries(QUESTION_BANK.map(q => [q.id, q.guideAnchor]))` 以 `toEqual` 比對 | **真紅燈**：欄位不存在；同時把 design 的內容判斷固定下來，日後改對應要同步改 spec | unit |

### Requirement: 測驗結束時列出本輪答錯的題目

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 結束時依作答順序列出答錯的題目與所選選項（新增 `nextjs-pickball/hooks/useQuiz.review.test.ts`） | 依作答順序列出答錯的題目與所選選項 | 測試題庫；第 1、3 題選錯誤選項（記下索引）、其餘選正解，答完 10 題；`phase` 為 `finished`；`wrongAnswers` 長度 2，`[0].question` `toBe(questions[0])`、`[1].question` `toBe(questions[2])`，`selectedOption` 等於所記的索引 | **真紅燈**（golden path）：`wrongAnswers` 尚不存在（`undefined`） | unit |
| 全部答對時沒有錯題（同檔） | 全部答對時沒有錯題 | 10 題皆選正解並結束；`wrongAnswers` `toEqual([])` | **真紅燈**：`undefined` 不等於 `[]` | unit |

### Requirement: 只重考本輪答錯的題目

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 只重考錯題以本輪答錯的題目開始新一輪（同檔 `useQuiz.review.test.ts`） | 只重考錯題以本輪答錯的題目開始新一輪 | 第 2、5、8 題答錯後結束，記下這 3 題（id、選項、正解文字）；`retryWrong()` 後 `questions.map(q => q.id)` 依序相同、長度 3；`currentIndex` 0、`phase` `answering`、`selectedOption` `null`、`answers` 與 `wrongAnswers` 為 `[]`；單選題 `[...options].sort()` 與重考前相同且 `options[shuffledCorrectIndex]` 為原正解文字；是非題 `shuffledCorrectIndex` 與重考前相同 | **真紅燈**（golden path）：`retryWrong` 不是函式 | unit |
| 重考輪結束後只列出再次答錯的題目，且可再重考（同檔） | 重考輪結束後只列出再次答錯的題目並可再重考 | 承上方式進入 3 題的重考輪；第 1、3 題選錯、第 2 題選正解並結束；`wrongAnswers` 的 `question.id` 依序為重考輪第 1、3 題；再 `retryWrong()` 後 `questions` 長度 2、id 依序相同 | **真紅燈**：同上；確保重考可一再進行（design D2 規則 4） | unit |
| 尚未結束或沒有錯題時只重考錯題不動作（同檔） | 尚未結束或沒有錯題時不能只重考錯題 | ① 初始化後（`answering`）記下 id 順序，`retryWrong()` 後 id 順序、`currentIndex` 0、`phase` `answering` 不變；② 10 題全對結束後記下 id 順序，`retryWrong()` 後 id 順序不變、`phase` 仍為 `finished` | **真紅燈**：`retryWrong` 不是函式（呼叫即丟 `TypeError`） | unit |
| 重考錯題後再試一次仍從題庫抽 10 題（同檔） | 重考錯題後再試一次仍從題庫抽 10 題 | 有錯題結束後 `retryWrong()`，再 `restart()`；`questions` 長度 10、每個 id 都屬於測試題庫、`phase` `answering`、`wrongAnswers` 為 `[]` | **真紅燈**：`retryWrong` 不是函式；確保「再試一次」不被重考輪污染 | unit |

### Requirement: 結果頁的錯題回顧與看規則連結

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 錯題回顧列出每一題的題目、你的答案、正確答案與解說（新增 `nextjs-pickball/components/quiz/WrongAnswerReview.test.tsx`） | 錯題回顧列出題目、你的答案、正確答案與解說 | 預設語系、錯題替身兩題；`getByRole("heading", { name: zh.quiz.result.reviewHeading })` 存在；`getAllByRole("listitem")` 長度 2；第 1 項 `textContent` 依序含題幹、`yourAnswerLabel`＋`<B>`、`correctAnswerLabel`＋`<A>`、`explanationLabel`＋解說；第 2 項含 `yourAnswerLabel`＋`zh.quiz.falseOption`、`correctAnswerLabel`＋`zh.quiz.trueOption` | **真紅燈**（golden path）：模組 `./WrongAnswerReview` 不存在 | unit |
| 看規則連結指向指南首頁的對應段落並另開分頁（同檔） | 看規則連結指向指南首頁對應段落並另開分頁 | 同上資料；每個 `listitem` 內 `getAllByRole("link")` 恰 1 個，可及名稱等於去標籤的 `zh.quiz.result.reviewRuleLink`；`href` 依序 `/#kitchen`、`/#serve`；`target` `_blank`、`rel` `noopener noreferrer` | **真紅燈**：同上；錨點與另開分頁是本功能的入口 | unit |
| 沒有錯題時不渲染錯題回顧（同檔） | 沒有錯題時不顯示錯題回顧 | 以 `[]` 渲染；`container.childElementCount` 為 0 | **真紅燈**：同上（模組不存在） | unit |
| 英文語系下錯題回顧的標題、標籤與連結文字為英文（同檔） | 英文語系的錯題回顧 | `setTestLocale("en")`、英文錯題替身；標題為 `en.quiz.result.reviewHeading`；第 1 項含 `en` 的 `yourAnswerLabel`、`correctAnswerLabel`、`explanationLabel`（比對前把連續空白正規化）；第 2 項含 `en.quiz.falseOption`、`en.quiz.trueOption`；連結名稱為去標籤的 `en.quiz.result.reviewRuleLink`；`container.textContent` 不命中 `CJK_PATTERN` | **真紅燈**：同上；英文呈現另列 | unit |
| 結果頁列出答錯的題目，看規則另開分頁並捲到指南對應段落（新增 `nextjs-pickball/tests/e2e/specs/quiz-review.spec.ts`） | E2E 從結果頁看規則後指南段落標題出現在視窗內 | `/quiz`；以題庫對照作答，第 1、2 題選錯、其餘選正解（記下兩題的 `guideAnchor`）；結果頁 `getByRole("heading", { name: reviewHeading })` 可見、`listitem` 2 個且依序含兩題題幹；第 1 項連結 `href` 為 `/#<a>`、`target` `_blank`；點擊後新分頁 `toHaveURL(/\/#<a>$/)`、`#<a>` 內第一個 `h3` `toBeInViewport()`、`expect.poll(elementFromPoint 落在 h3 內)` 為 `true`；原分頁錯題回顧仍可見；hydration、console error、page error 皆 0，新分頁 page error 0 | E2E 驗收（合併前 gate）：Open Questions 1（標題是否被遮住）只能在真實瀏覽器判定 | e2e |
| 英文結果頁的錯題回顧為英文且看規則連結導向英文指南段落（新增 `nextjs-pickball/tests/e2e/i18n/quiz-review.spec.ts`） | E2E 英文結果頁的看規則連結導向英文指南段落 | `/en/quiz`；第 1 題選錯、其餘選正解；結果頁標題 `en.quiz.result.reviewHeading` 可見、移除 navbar 後的 `body` 文字不命中 `CJK_PATTERN`、`getByRole("button", { name: en.quiz.result.retryWrong })` 可見；連結 `href` 符合 `/^\/en\/?#<a>$/`；新分頁網址符合 `/\/en\/?#<a>$/`、`html[lang]` 為 `en`、`h3` 在視窗內且 `elementFromPoint` 落在其中 | E2E 驗收（合併前 gate）：`/en` 前綴只有 E2E 驗得到（替身 `Link` 不補前綴） | e2e |

### Requirement: 結果頁的只重考錯題按鈕

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 提供重考動作時顯示只重考錯題按鈕，按下即呼叫；未提供時不顯示（新增 `nextjs-pickball/components/quiz/ResultScreen.retry-wrong.test.tsx`） | 只重考錯題按鈕只在提供重考動作時出現 | `correctCount` 7、`total` 10；不帶 `onRetryWrong`：`getAllByRole("button")` 長度 1、名稱 `zh.quiz.result.retry`；`unmount` 後帶 `vi.fn()`：按鈕長度 2，名稱依序 `retry`、`retryWrong`；點第 2 個後替身呼叫 1 次；兩次渲染都有名稱為 `backToGuide` 的連結 | **真紅燈**（golden path）：帶 prop 時仍只有 1 個按鈕，「長度 2」斷言失敗 | unit |
| 英文語系下只重考錯題按鈕為英文（同檔） | 英文語系的只重考錯題按鈕 | `setTestLocale("en")`、帶 `onRetryWrong`；`getByRole("button", { name: en.quiz.result.retryWrong })` 存在；`container.textContent` 不命中 `CJK_PATTERN` | **真紅燈**：按鈕不存在 | unit |
| 答錯後結果頁列出錯題，只重考錯題只作答這些題目（新增 `nextjs-pickball/components/quiz/QuizShell.review.test.tsx`） | 測驗頁答錯後可只重考錯題 | 渲染 `QuizShell`（測試題庫）；前 2 題選錯（記題幹）、其餘選正解；結果頁 `getByRole("heading", { name: reviewHeading })` 存在、`listitem` 2 個依序含兩題幹、有 `retryWrong` 按鈕；按下後依序出現的題幹（`h2`）等於記下的兩題，皆選正解並看結果；`getByText("/ 2")` 存在，`queryByRole("heading", { name: reviewHeading })` 與 `queryByRole("button", { name: retryWrong })` 皆為 `null` | **真紅燈**（golden path）：接線前結果頁沒有錯題回顧，第一個 `getByRole` 即失敗 | integration |
| 全部答對時結果頁不顯示錯題回顧與只重考錯題按鈕（同檔） | 全部答對時結果頁不顯示錯題回顧與只重考錯題 | 10 題皆選正解；`getByText("/ 10")`、`retry` 按鈕、`backToGuide` 連結存在；`reviewHeading` 標題與 `retryWrong` 按鈕皆不存在 | **regression guard**（加入即綠）：現況結果頁本來就沒有這兩者；守住「全對時與變更前相同」 | integration |
| 只重考錯題只作答本輪答錯的題目，全部答對後不再顯示錯題回顧（同檔 `tests/e2e/specs/quiz-review.spec.ts`） | E2E 只重考錯題直到全部答對 | 第 1、2 題選錯、其餘正解；按 `retryWrong`：題號為 `createTranslator` 渲染的 `quiz.progress {current:1,total:2}`，題幹依序為那兩題；第 1 題再錯、第 2 題正解 → `getByText("/ 2", { exact: true })`、錯題回顧 1 項、`retryWrong` 可見；再按 → `progress {1,1}`，選正解 → `"/ 1"`，錯題回顧標題與 `retryWrong` 按鈕數量 0；按 `retry` → `progress {1,10}`；hydration、console error、page error 皆 0 | E2E 驗收（合併前 gate）：真實瀏覽器下的完整重考流程（五個瀏覽器） | e2e |

### Requirement: 測驗 UI 呈現（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 答錯後結果頁列出錯題，只重考錯題只作答這些題目（同上，`QuizShell.review.test.tsx`） | 結果頁按鈕 | 有錯題時結果頁另有 `retryWrong` 按鈕與錯題回顧 | 與上表同一 it，**真紅燈** | integration |
| 全部答對時結果頁不顯示錯題回顧與只重考錯題按鈕（同上） | 結果頁按鈕 | 全對時只有「再試一次」「回到指南」 | 與上表同一 it，**regression guard** | integration |
| 三個分數區間的鼓勵文字各搭配對應的 lucide 圖示（既有 `nextjs-pickball/components/quiz/ResultScreen.test.tsx`，不改） | 結果頁按鈕 | 不帶 `onRetryWrong` 時結果頁與變更前相同 | **regression guard**（不改即綠）：`onRetryWrong` 為選用 prop | unit |
| C. 完整答完 10 題後顯示成績頁（含「/ 10」文字與「再試一次」按鈕）（既有 `nextjs-pickball/tests/e2e/specs/quiz.spec.ts`，不改） | 顯示進度 | 每題題號「第 N 題，共 10 題」與結果頁 | **regression guard**（合併前 gate）：完整一輪的題號與分母不變 | e2e |
| B. 選擇答案後出現解說區塊與下一題 / 看結果按鈕（既有 `nextjs-pickball/tests/e2e/specs/quiz.spec.ts`，不改） | 答題後顯示對錯與解說 | 作答後解說可見 | **regression guard**（合併前 gate）：`QuestionCard` 只把 `getDisplayOptions` 改為具名匯出，作答畫面不變 | e2e |

## 指令驗收（記入 tasks 紀錄）

| 檢查 | 指令（皆先 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball`） | 期望 |
|---|---|---|
| 只改一個既有測試檔 | `git diff main --name-status --diff-filter=M -- '*.test.ts' '*.test.tsx' '*.spec.ts'` | 恰為 `M nextjs-pickball/hooks/useQuiz.bank.test.ts` |
| 該檔只補欄位 | `git diff main -- nextjs-pickball/hooks/useQuiz.bank.test.ts` | 只有新增 `guideAnchor` 的行，沒有刪除行 |
| 不動 i18n 與指南 | `git diff main --stat -- nextjs-pickball/i18n nextjs-pickball/data/guide nextjs-pickball/components/guide nextjs-pickball/app nextjs-pickball/playwright.config.ts openspec/specs pnpm-lock.yaml package.json nextjs-pickball/package.json hono-pickball packages` | 無輸出 |
| 不新增 hook 檔 | `git diff main --name-status --diff-filter=A -- nextjs-pickball/hooks` | 只有 `A nextjs-pickball/hooks/useQuiz.review.test.ts` |
| 新文案兩語系同 key | `pnpm --filter ./nextjs-pickball test --run messages/` | 全綠 |
| 寫死漢字 | `pnpm --filter ./nextjs-pickball test --run i18n/hardcodedHan.test.ts i18n/hardcoded-han-final.test.ts i18n/hardcoded-han-quiz.test.ts` | 全綠（允許清單零修改） |
| client 匯入守門 | `pnpm --filter ./nextjs-pickball test --run components/quiz/question-bank-imports.test.ts components/guide/client-data-imports.test.ts` | 全綠 |
| E2E 載入 | `pnpm --filter ./nextjs-pickball exec playwright test --list` | 1.1 實測總數 **+11**、檔數 **+2**（以 `main@83dc8e67` 的 1144／53 為底即 `1155 tests in 55 files`）；`quiz-review.spec.ts` 的 2 個 test 各出現在五個瀏覽器 project，`i18n/quiz-review.spec.ts` 的 1 個 test 出現在 `i18n` |
| E2E 不含寫死字面量 | 逐行檢視兩個新 spec（Stage 1 審查同步確認） | 除 `test(...)` 名稱與註解外，字串字面量不含中文；文案皆取自 `zh`／`en` 或 `createTranslator` |
| delta 驗收錨點 | delta 中每個新增的 it／test 名稱以 `git grep -cF "<名稱>"` 在對應測試檔各恰 1 次 | 全部恰 1 次（20 個：新增 it 17、新增 E2E test 3） |
| 型別 | `pnpm -r exec tsc --noEmit` | exit 0 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文 it／test 名稱為準）
