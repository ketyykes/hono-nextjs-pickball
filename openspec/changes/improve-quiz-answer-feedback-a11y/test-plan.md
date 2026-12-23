# Test Plan: improve-quiz-answer-feedback-a11y

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗。**regression guard**：加入即綠，照實標註，不以改斷言或改實作再改回的方式製造紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。

測試資料與替身：
- 期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`；英文用 `setTestLocale("en")`。`scoreSummary` 以字串 `replace` 代入兩個參數。
- `QuestionCard.feedback.test.tsx` 在檔內建一題四選項單選題（`shuffledCorrectIndex: 2`、`guideAnchor: "court"`），中英各一份；`onSelect`、`onNext` 用 `vi.fn()`。
- `QuizShell.*.test.tsx` 在檔內建 12 題測試題庫與作答輔助函式，寫法比照 `components/quiz/QuizShell.review.test.tsx`（以題幹查回正解）。輔助函式各檔自備，不抽共用檔。
- happy-dom 的 `focus()` 不檢查元素是否可聚焦，所以焦點測試 MUST 同時斷言目標的 `tabindex` 為 `-1`；`scrollIntoView` 在 happy-dom 是空函式，捲動位置只由 E2E 驗。

## quiz

### Requirement: 作答回饋不只靠顏色並主動告知

檔案：`nextjs-pickball/components/quiz/QuestionCard.feedback.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 答錯時正確選項標示正確答案，所選選項標示你的答案 | 答錯時標示正確答案與你的答案 | `selectedOption` 0、正解 2 → 四顆按鈕 `textContent` 為「A 你的答案」「B」「C 正確答案」「D」；第 1、3 顆各一個 `svg[aria-hidden="true"]`，第 2、4 顆沒有 `svg` | 真紅燈（golden path）：目前只有顏色 | unit |
| 答對時只有正確選項帶標示 | 答對時只標示正確答案 | `selectedOption` 2 → 第 3 顆為「C 正確答案」；`queryByText(你的答案)` 為 `null` | 真紅燈：確認答對時不重複標示 | unit |
| 揭曉前狀態區為空，揭曉後先寫作答結果再接解說 | 狀態區先寫作答結果再接解說 | `answering`：`getByRole("status")` 文字為空、四顆按鈕文字等於選項；`rerender` 成 `revealed` 後為同一個元素，兩個 `p` 依序為作答結果與「解說：」加解說；答對、答錯各驗一次 | 真紅燈：沒有 `role="status"`；同一元素的斷言守住「容器先存在」 | unit |
| 英文語系下選項標示與作答結果為英文 | 英文語系的標示與作答結果 | 英文題目；答錯時標示與第一個 `p` 為 `en.quiz` 對應值，再驗答對；`container.textContent` 不命中 `CJK_PATTERN` | 真紅燈：英文文案不存在 | unit |

### Requirement: 作答與換題保住鍵盤焦點

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 揭曉後選項以 aria-disabled 停用而不使用 disabled（`QuestionCard.feedback.test.tsx`） | 揭曉後的選項以 aria-disabled 停用 | `answering`：四顆 `aria-disabled` 都不是 `"true"`；`revealed`：都是 `"true"`；兩種狀態 `hasAttribute("disabled")` 皆為 `false` | 真紅燈：目前為 `disabled` | unit |
| 揭曉後再點其他選項不改變作答結果（`nextjs-pickball/components/quiz/QuizShell.focus.test.tsx`） | 揭曉後再點其他選項不改變作答結果 | 第一題選錯後點正解 → 「你的答案」仍在原選項、狀態區第一段仍為「答錯了」 | regression guard：移除 `disabled` 後改由 `useQuiz` 守衛擋下，防止守衛日後被移除 | integration |
| 首次載入時不移動焦點（同檔） | 首次載入不移動焦點 | 以 `<StrictMode><QuizShell …/></StrictMode>` 渲染（只有這個 it 包 `StrictMode`）→ `container.contains(document.activeElement)` 為 `false` | regression guard：防止日後改回「是否首次執行」的旗標寫法；不包 `StrictMode` 時該寫法仍是綠燈，守不住（design D3） | integration |
| 按下一題後焦點移到新題目標題（同檔） | 下一題後焦點移到新題目標題 | 作答並按「下一題」→ `document.activeElement` 等於 level 2 標題、`tabindex` 為 `"-1"`、文字與第一題不同 | 真紅燈（golden path）：沒有焦點處理 | integration |
| 看結果後焦點移到分數區（同檔） | 看結果後焦點移到分數區 | 前 2 題錯、8 題對 → `document.activeElement` 等於 `getByRole("group", { name: "答對 8 題，共 10 題" })`（名稱由翻譯值代入），`tabindex` 為 `"-1"` | 真紅燈：沒有該 group | integration |
| 按只重考錯題或再試一次後焦點移到第一題標題（同檔） | 重新開始後焦點移到第一題標題 | 有錯題的結果頁按「只重考錯題」→ 焦點在 level 2 標題；答完後按「再試一次」→ 同樣成立 | 真紅燈：確認從結果頁回到題目也處理 | integration |
| 以鍵盤完成一輪測驗時焦點不遺失也不被導覽列遮住（新增 `nextjs-pickball/tests/e2e/specs/quiz-feedback.spec.ts`） | E2E 以鍵盤完成一輪測驗 | 見下方「E2E 內容」 | E2E 驗收：焦點保留、捲動與遮擋只能在真實瀏覽器判定 | e2e |

### Requirement: 測驗進度條與主要內容區域的語意

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 進度條提供名稱與已作答題數（`nextjs-pickball/components/quiz/QuizShell.progress.test.tsx`） | 進度條提供已作答題數 | `getByRole("progressbar", { name: 測驗進度 })`；`aria-valuemin` `"0"`、`aria-valuemax` `"10"`；`aria-valuenow` 於初始、作答後、下一題後為 `"0"`、`"1"`、`"1"`；同三個時點，該元素第一個子元素的 `style.width` 為 `0%`、`10%`、`10%` | 真紅燈：目前為純 `div`，找不到 `progressbar`；寬度斷言守住改寫後的計算式 | integration |
| 英文語系下進度條名稱為英文（同檔） | 英文語系的進度條名稱 | `setTestLocale("en")` → 名稱等於 `en.quiz.progressBarLabel` | 真紅燈 | integration |
| 測驗頁以 main 包住頁首與測驗內容（`nextjs-pickball/app/[locale]/quiz/page.test.tsx`） | 測驗頁有主要內容區域 | `render(await QuizPage(...))`、`./QuizClient` 以替身取代 → `getAllByRole("main")` 長度 1，其中有 level 1 標題等於 `zh.quiz.heading` | 真紅燈：目前為 `div` | unit |

### Requirement: 測驗 UI 呈現（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文語系下題號、是非選項、解說標籤與按鈕文字不變（`QuestionCard.locale.test.tsx` 既有，不改） | 顯示進度 | 題號為「第 3 題，共 10 題」 | regression guard | unit |
| 英文語系下題號、是非選項、解說標籤與按鈕為英文（同檔既有，不改） | 顯示進度 | 題號為「Question 3 of 10」 | regression guard | unit |
| 進度條提供名稱與已作答題數（同上表） | 顯示進度 | 長條寬度對應已作答題數 | 真紅燈（同一 it） | integration |
| 答錯時正確選項標示正確答案，所選選項標示你的答案（同上） | 答題後顯示對錯與解說 | 同上表 | 真紅燈（同一 it） | unit |
| 提供重考動作時顯示只重考錯題按鈕，按下即呼叫；未提供時不顯示（`ResultScreen.retry-wrong.test.tsx` 既有，不改） | 結果頁按鈕 | 按鈕依序為「再試一次」與選擇性的「只重考錯題」，「回到指南」連結存在 | regression guard | unit |
| 答錯後結果頁列出錯題，只重考錯題只作答這些題目（`QuizShell.review.test.tsx` 既有，不改） | 結果頁按鈕 | 有答錯時有錯題回顧與「只重考錯題」 | regression guard | integration |
| 全部答對時結果頁不顯示錯題回顧與只重考錯題按鈕（同檔既有，不改） | 結果頁按鈕 | 有分數、「再試一次」與「回到指南」，沒有另外兩者 | regression guard | integration |
| 三個分數區間的鼓勵文字各搭配對應的 lucide 圖示（`ResultScreen.test.tsx` 既有，不改） | 結果頁按鈕 | 三個分數區間的鼓勵文字 | regression guard | unit |
| 以鍵盤完成一輪測驗時焦點不遺失也不被導覽列遮住（同上表） | 結果頁按鈕 | 「回到指南」的 `href` 為 `/`（既有測試只驗過英文的 `/en`）；「再試一次」回到第一題 | E2E 驗收（同一 test） | e2e |

### Requirement: 測驗介面依語系呈現（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下題號、是非選項、解說標籤與按鈕為英文（既有，不改） | 英文語系的題目卡 | 解說段落以「Explanation: 」開頭 | regression guard：解說仍自成一段 | unit |
| 中文語系下題號、是非選項、解說標籤與按鈕文字不變（既有，不改） | 中文語系的題目卡不變 | 選項、解說、按鈕文字不變 | regression guard | unit |
| 英文語系下結果頁的鼓勵文字、按鈕與答對題數標籤為英文且單複數正確（既有，不改） | 英文語系的結果頁與單複數 | 結果頁文字不變 | regression guard | unit |
| 中文語系下答對題數標籤不隨答對數改變（既有，不改） | 中文結果頁不變 | 標籤不變 | regression guard | unit |
| 英文測驗頁完整作答流程皆為英文且回到指南導向 /en（既有，只改檔頭註解） | 英文測驗完整流程 | 每題揭曉後 `body` 文字無中日韓字元，涵蓋新標示 | regression guard（gate） | e2e |
| 英文測驗頁在手機寬度不出現水平捲動（既有，不改） | 手機寬度不溢出 | 375 寬、揭曉後不溢出，涵蓋新標示 | regression guard（gate） | e2e |

### E2E 內容

`test.use({ viewport: { width: 375, height: 480 } })`：短視窗讓按「下一題」時必然已向下捲動。以題庫對照作答與 console 監看的寫法比照 `tests/e2e/specs/quiz-review.spec.ts`；文案取自 `zh-TW.json`，帶參數者用 `createTranslator`；不用 `waitForTimeout`；`test.slow()`。

1. 開啟 `/quiz`，等第一題題號可見。
2. 每題：由題幹取得要選的選項文字與其在 `h2 + div` 內的索引（第 1 題選錯，其餘選正解），以索引定位；`focus()` 後按 Enter。斷言該選項 `toBeFocused()`、`aria-disabled` 為 `"true"`、`role="status"`（限定在 `main` 內）含對應的作答結果。已揭曉的選項不得用 `click()`（Playwright 會等到 enabled 而逾時）。
3. 「下一題」以 `focus()` 加 Enter 啟動。斷言新題號可見、題目標題 `toBeFocused()`；標題與題號皆 `toBeInViewport()`，且各自以 `expect.poll` 執行 `elementFromPoint`（元素左側 8px、垂直中線）命中自己。
4. 「看結果」同樣以 Enter 啟動。斷言名稱為 `scoreSummary`（9、10）的 group `toBeFocused()`、在視窗內；遮擋檢查取該 group 內第一個 `p`。另斷言「回到指南」連結的 `href` 為 `/`。
5. 「再試一次」以 Enter 啟動。斷言第一題題號可見、標題 `toBeFocused()` 且未被遮住。
6. hydration、console、page error 皆為 0。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文名稱為準）
