# Design: improve-quiz-answer-feedback-a11y

## Context

以 `pre-develop@a33a5dfc` 為準，提案時逐項讀檔查證。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 對錯標示 | `QuestionCard.tsx` 的 `getOptionStyle` 只回傳顏色 class，沒有文字或圖示 |
| 2 | 選項停用 | 揭曉後每顆選項為 `disabled={phase === "revealed"}`，包含剛按下的那一顆 |
| 3 | 解說區 | 純 `div`，揭曉時才掛載，沒有 `role` 或 `aria-live` |
| 4 | 換題焦點 | 「下一題」只在 `revealed` 渲染，按下後卸載；`components/quiz/**` 沒有任何 `.focus()` |
| 5 | 結果頁焦點 | 按「看結果」「再試一次」「只重考錯題」同樣是按下的按鈕隨即卸載 |
| 6 | 守衛 | `hooks/useQuiz.ts` 的 `selectOption` 在 updater 內以 `s.phase !== "answering"` 擋下，所以移除 `disabled` 是安全的；既有 it「revealed phase 呼叫 selectOption 不產生副作用」守住 |
| 7 | 進度條 | `QuizShell.tsx` 為兩層純 `div`；題號另有文字 |
| 8 | 過去的決定 | `docs/i18n-runbook-l1-l9.md` 第 383 行：換題後焦點遺失「不在本批範圍」，不是永久不做；`quiz-review-links` 的 Final 審查也把「只重考錯題後焦點掉回 body」列為另案 |
| 9 | 游標樣式 | `app/globals.css` 的 `button:not(:disabled) { cursor: pointer }` 位於 `@layer base`；改用 `aria-disabled` 後已揭曉的選項會變成小手游標，需以 utility `cursor-default` 蓋過（utilities layer 優先於 base，與特異度無關） |
| 10 | 圖示 | `lucide-react` 1.17.0 的 `Icon` 在沒有無障礙 prop 與 children 時自動加 `aria-hidden="true"`；`Check`、`X` 皆存在 |
| 11 | 固定導覽列 | `--site-nav-h: 3.5rem`（56px）；全站沒有 `scroll-behavior: smooth` |
| 12 | Playwright 的停用判定 | 官方文件：`aria-disabled="true"` 視為 disabled，`click()` 會等到 enabled。既有測驗 E2E 都先等新題號出現才點選項，不受影響；已揭曉的選項不可再用 `click()` 測 |
| 13 | hooks 清單守衛 | `hooks/hooksInventory.test.ts` 要求每支 hook 都列在 `pickleball-guide-page` 主 spec，新增 hook 檔會多動一份 spec |
| 14 | 其他頁的 `main` | `login`、`not-found` 等頁都由頁面自己輸出 `main`，`app/site-document.tsx` 沒有外層 `main`，測驗頁改用 `main` 不會巢狀 |
| 15 | 封存模擬 | 在 repo 外的複本實跑 `openspec archive`：ADDED 3、MODIFIED 2；`quiz` 為 Requirement 17→20、Scenario 60→74、無重複；`validate --specs --strict` 前後皆 0 ERROR／150 WARNING，`quiz` 無 issue |

### 既有測試盤點（選項可及名稱會改變）

| 測試 | 定位方式 | 結論 |
|---|---|---|
| `components/quiz/QuestionCard.locale.test.tsx` | 選項文字只在 `answering` 比對；解說以標籤的 `parentElement` 取整段 | 不受影響：作答前選項不變，解說仍自成一個 `p` |
| `components/quiz/QuizShell.review.test.tsx` | `getByRole("button", { name })` 只在 `answering` 使用；level 2 標題 | 不受影響 |
| `components/quiz/ResultScreen*.test.tsx` | 文字、按鈕名稱與數量 | 不受影響：新 prop 為選用 |
| `tests/e2e/specs/quiz.spec.ts` | 第一顆 `button`（排除下一題等）、`getByText("解說：")` | 不受影響 |
| `tests/e2e/specs/quiz-review.spec.ts`、`tests/e2e/i18n/quiz-review.spec.ts` | `h2 + div` 內的選項按鈕（作答前） | 不受影響，但**標題與選項容器 MUST 維持相鄰**，狀態區只能放在選項之後 |
| `tests/e2e/i18n/quiz.spec.ts` | `h2 + div button`；掃描 `body` 文字；375 寬不溢出 | 行為不受影響，且順帶驗收英文標示與窄螢幕版面；只有檔頭註解過時 |

### 授權修改的既有測試

只有 `nextjs-pickball/tests/e2e/i18n/quiz.spec.ts`，且只改檔頭註解一行：

- 原：`// 測驗頁沒有 main landmark，CJK 檢查改掃 body 內 header 以外的內容：`
- 新：`// CJK 檢查掃 body 內 header 以外的內容，範圍比 main 大：`

其他既有測試轉紅時停下回報，不改測試遷就。

### 使用者可見文案

全部放 `quiz` namespace，兩檔同 key、同位置（前五個接在 `seeResults` 之後，`scoreSummary` 接在 `result.scoreLabel` 之後）：

| key | zh-TW | en | 用途 |
|---|---|---|---|
| `quiz.correctAnswerBadge` | 正確答案 | Correct answer | 正確選項右側 |
| `quiz.yourAnswerBadge` | 你的答案 | Your answer | 所選的錯誤選項右側 |
| `quiz.correctFeedback` | 答對了 | Correct | 狀態區第一行 |
| `quiz.incorrectFeedback` | 答錯了 | Incorrect | 狀態區第一行 |
| `quiz.progressBarLabel` | 測驗進度 | Quiz progress | 進度條名稱（只供讀屏） |
| `quiz.result.scoreSummary` | `答對 {correct} 題，共 {total} 題` | `{correct} of {total} correct` | 分數區名稱（只供讀屏） |

不沿用 `result.yourAnswerLabel`、`result.correctAnswerLabel`：兩者結尾帶冒號，是「標籤＋內容」的寫法，放在選項右側會多一個冒號。

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」（「你的答案／正確答案」已收錄，不重複）：

| 中文 | 英文 | 備註 |
|---|---|---|
| 答對了／答錯了 | Correct／Incorrect | 測驗揭曉時的作答結果，不加標點（來源 change `improve-quiz-answer-feedback-a11y`） |
| 測驗進度 | Quiz progress | 進度條的無障礙名稱；比照 Tour progress（來源同上） |

## Goals

- 不看顏色也能分辨正確選項、自己的選擇與作答結果。
- 讀屏在揭曉時主動念出作答結果與解說。
- 只用鍵盤可完成整輪測驗與重考，焦點不掉回 `body`，目標不被導覽列蓋住。
- 作答前的畫面與所有既有測試的斷言不變。

## Non-Goals

- 抽題、計分、題庫、配色。
- 其他頁面的 skip link、`main`、`h1`。
- 方向鍵切換選項或改成 radio group。
- 錯題回顧（已有文字標籤）。

## Decisions

### Decision D1：選項內加文字標示與圖示

**Choice**：`QuestionCard.tsx` 新增檔內元件，並改寫選項按鈕：

```tsx
interface AnswerBadgeProps {
	icon: LucideIcon;
	label: string;
}

// 前置空白讓可及名稱不會和選項文字黏在一起；按鈕是 flex 容器，空白不影響版面。
function AnswerBadge({ icon: Icon, label }: AnswerBadgeProps) {
	return (
		<>
			{" "}
			<span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
				<Icon className="size-4" />
				{label}
			</span>
		</>
	);
}
```

```tsx
const isRevealed = phase === "revealed";

{options.map((option, index) => {
	const isCorrectOption = isRevealed && index === question.shuffledCorrectIndex;
	const isWrongPick = isRevealed && index === selectedOption && !isCorrectOption;
	return (
		<button
			key={index}
			// 不用 disabled：按下的選項會失去焦點。重複點擊由 useQuiz 的守衛擋下。
			aria-disabled={isRevealed}
			onClick={() => onSelect(index)}
			className={cn(
				"w-full rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors",
				isRevealed && "flex cursor-default items-center justify-between gap-3",
				getOptionStyle(index, question.shuffledCorrectIndex, selectedOption, phase),
			)}
		>
			<span className="min-w-0">{option}</span>
			{isCorrectOption && <AnswerBadge icon={Check} label={t("correctAnswerBadge")} />}
			{isWrongPick && <AnswerBadge icon={X} label={t("yourAnswerBadge")} />}
		</button>
	);
})}
```

匯入 `import { Check, X, type LucideIcon } from "lucide-react";`。`getOptionStyle`、`getDisplayOptions` 不變。標示沿用選項文字的顏色（綠或紅），不新增配色。

**Rationale**：標示放在按鈕內，讀屏瀏覽到該選項時名稱就包含「正確答案」。答對時只標「正確答案」：畫面上只有一個被標示的選項，狀態區也寫明「答對了」，再加「你的答案」只是重複。

**Alternatives considered**：
- 標示放在選項文字下一行：揭曉時選項變高，下方內容位移較大。不選。
- 只加圖示：仍需另外給名稱，且勾叉對部分使用者不夠明確。不選。
- 以 `aria-label` 覆寫名稱：可見文字與名稱容易不同步。不選。

### Decision D2：狀態區常駐，揭曉後才填內容

**Choice**：以下取代原本的解說 `div`，位置不變（選項容器之後、按鈕之前），「下一題」按鈕留在狀態區外：

```tsx
{/* 容器在揭曉前就存在，內容變動時讀屏才會可靠地念出。 */}
<div
	role="status"
	className={
		isRevealed
			? "flex flex-col gap-1 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200"
			: "sr-only"
	}
>
	{isRevealed && (
		<>
			<p className="font-semibold">{isCorrect ? t("correctFeedback") : t("incorrectFeedback")}</p>
			<p>
				<span className="font-semibold">{t("explanationLabel")}</span>
				{question.explanation}
			</p>
		</>
	)}
</div>
```

`const isCorrect = selectedOption === question.shuffledCorrectIndex;`。`revealed` 而 `selectedOption` 為 `null` 只出現在既有測試，`useQuiz` 不會產生，不另外處理。

**Rationale**：live region 與內容同時插入時，部分讀屏不會念；先有空容器再改內容較可靠。`sr-only` 是絕對定位，不參與 flex 排版，作答前不會多出 `gap-6` 的空白；不能用 `hidden` 或 `empty:hidden`，`display: none` 的容器不在無障礙樹內。`role="status"` 隱含 polite 與 atomic，結果與解說會一起念。

**Alternatives considered**：
- 照稽核字面只在原 `div` 加 `role="status"`：改動最小，但容器與內容同時掛載。不選。
- `role="alert"`：會打斷正在念的內容，作答結果不屬緊急訊息。不選。
- 揭曉後把焦點移到解說：與「按下的選項保留焦點」衝突。不選。

### Decision D3：由 `QuizShell` 依畫面改變移動焦點

**Choice**：`QuestionCard` 加選用 prop `headingRef?: Ref<HTMLHeadingElement>`，`ResultScreen` 加選用 prop `scoreRef?: Ref<HTMLDivElement>`（型別自 `react` 以 `type Ref` 匯入）。`QuizShell` 在提前 return 之前加入：

```tsx
const headingRef = useRef<HTMLHeadingElement>(null);
const scoreRef = useRef<HTMLDivElement>(null);
const currentQuestion = questions[currentIndex];
const currentView = phase === "finished" ? "result" : currentQuestion.id;
const previousViewRef = useRef(currentView);

// 換題或進出結果頁時，剛按下的按鈕會卸載，焦點要接到新內容的開頭。
// 與前一個畫面比較而不是用「是否首次執行」判斷：開發模式的 Strict Mode 會重跑 effect，首次載入也會被搶走焦點。
useEffect(() => {
	if (previousViewRef.current === currentView) return;
	previousViewRef.current = currentView;
	const target = currentView === "result" ? scoreRef.current : headingRef.current;
	if (!target) return;
	// 瀏覽器自動捲動不保證避開固定導覽列，改由 scrollIntoView 依 scroll-margin 捲動。
	target.focus({ preventScroll: true });
	target.scrollIntoView({ block: "nearest" });
}, [currentView]);
```

- 題目標題：`<h2 ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-xl font-semibold leading-snug">`。
- 分數區：`ResultScreen` 最內層的分數 `div` 改為 `<div ref={scoreRef} role="group" aria-label={t("result.scoreSummary", { correct: correctCount, total })} tabIndex={-1} className="flex scroll-mt-20 flex-col items-center gap-2">`，內容不變。
- 傳入：`<QuestionCard headingRef={headingRef} …>`、`<ResultScreen scoreRef={scoreRef} …>`。
- 不加 `outline-none`：焦點框由瀏覽器的 `:focus-visible` 判斷，鍵盤使用者看得到目前位置。

數值依據：`scroll-mt-32` 為 128px，等於導覽列 56px 加上標題上方的進度條、題號與間距（6＋16＋16＋24＝62px）再留 10px，題號與進度條因此一併可見；`scroll-mt-20` 為 80px，導覽列之外留 24px。`block: "nearest"` 在目標已完整可見時不捲動。

**Rationale**：四個動作（下一題、看結果、再試一次、只重考錯題）的共同點是「畫面換了」，以題目 id 或結果頁當作畫面識別就能一次處理，不必包裝每個處理函式。同一輪題目 id 不重複；重考必經結果頁，所以重考同一題也會被視為改變。

**Alternatives considered**：
- 抽成 `hooks/useFocusOnViewChange.ts`：目前只有一個使用者，還要改 `pickleball-guide-page` 的 hooks 清單（Context 13）。每日挑戰需要時再抽。不選。
- 以 ref 旗標記住「是否首次執行」：Strict Mode 重跑 effect 時旗標已被改掉，首次載入就會搶焦點。2026-12-23 在 repo 外以 React 19.2.4 與 happy-dom 實跑兩種寫法：包 `StrictMode` 時旗標寫法會搶焦點、本寫法不會；不包時兩者都不會。所以「首次載入時不移動焦點」的測試 MUST 包 `StrictMode`，否則守不住這個決定。不選。
- 放在 `QuestionCard` 內監看題目改變：從結果頁重新開始時元件是重新掛載，分不出與首次載入的差別。不選。
- 以 `key={question.id}` 重新掛載並在掛載時聚焦：首次載入會搶焦點，狀態區也會被重建，失去 D2 的效果。不選。
- 進入結果頁後焦點放在「再試一次」：讀屏只念按鈕，聽不到分數。不選。

### Decision D4：進度條語意

**Choice**：`QuizShell` 取 `const t = useTranslations("quiz");`，外層長條加屬性，寬度改由同一個變數計算：

```tsx
const answeredCount = currentIndex + (phase === "revealed" ? 1 : 0);
const progressPercent = (answeredCount / total) * 100;

<div
	role="progressbar"
	aria-label={t("progressBarLabel")}
	aria-valuemin={0}
	aria-valuemax={total}
	aria-valuenow={answeredCount}
	className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
>
```

**Rationale**：寫法比照 `components/tour/TourProgressRail.tsx`；數值與長條寬度同源，不會不一致；寬度的計算式有改寫，所以測試同時斷言 `aria-valuenow` 與內層長條的 `width`。

**Alternatives considered**：
- 用題號當 `aria-valuenow`：第一題未作答就是 1/10，與長條寬度 0% 不符。不選。
- 加 `aria-valuetext`：題號文字已在旁邊，讀屏念百分比即可。不選。

### Decision D5：`page.tsx` 最外層改為 `main`

**Choice**：`<div className="min-h-screen bg-background pt-14">` 改為 `<main …>`，class 與內容不變，與 `app/[locale]/login/page.tsx` 相同。`page.tsx` 屬 TDD 例外層，但行為可用單元測試直接驗，仍先寫失敗測試；測試以 `vi.mock("./QuizClient", () => ({ QuizClient: () => null }))` 隔開動態載入。

**Alternatives considered**：放進 `site-document.tsx` 統一輸出：會與其他頁既有的 `main` 巢狀。不選。

### Decision D6：TDD 分層與預期紅燈

| 檔案（`nextjs-pickball/` 下） | it 數 | 寫入時的預期 | 失敗原因 |
|---|---|---|---|
| `components/quiz/QuestionCard.feedback.test.tsx` | 5 | 5 failed／0 passed | 沒有標示、沒有 `role="status"`、選項為 `disabled` |
| `components/quiz/QuizShell.progress.test.tsx` | 2 | 2 failed／0 passed | 沒有 `progressbar` |
| `components/quiz/QuizShell.focus.test.tsx` | 5 | 3 failed／2 passed | 焦點沒有移動；「揭曉後再點其他選項…」「首次載入時…」加入即綠，屬 regression guard |
| `app/[locale]/quiz/page.test.tsx` | 1 | 1 failed／0 passed | 沒有 `main` |

合計 4 檔 13 個 it：11 個真紅燈、2 個 regression guard。E2E 1 個 test（五個瀏覽器 project 共 ＋5），由合併前 gate 驗收，不宣稱紅燈。

## Risks / Trade-offs

- [Risk] 讀屏實際念法未驗證，不同讀屏對 live region 的處理不同 → Mitigation: 採空容器先行的做法；單元測試守住結構。實機讀屏驗證列入 Open Questions，不宣稱已驗證。
- [Risk] Safari 以滑鼠或觸控換題後，程式聚焦的標題可能出現焦點框 → Mitigation: gate 的 `webkit`、`mobile-safari` 只驗焦點位置，外觀由 preview 目視；出現時屬可接受的外觀，不得以移除焦點框處理而讓鍵盤使用者看不到位置。
- [Risk] 窄螢幕上英文標示擠壓選項文字 → Mitigation: 標示 `shrink-0`、選項文字可換行；既有「英文測驗頁在手機寬度不出現水平捲動」在 375 寬、已揭曉狀態量測。
- [Risk] 自動捲動讓畫面跳動 → Mitigation: `block: "nearest"`，已完整可見時不捲。
- [Trade-off] 已揭曉的選項仍在 Tab 順序內，選答後最多要多按 3 次 Tab 才到「下一題」（原本的 `disabled` 按鈕會被跳過）→ 接受：這是保留所選選項焦點的代價，也讓鍵盤與讀屏使用者能逐一讀到各選項的標示。不對其他選項設 `tabIndex={-1}`，那會讓標示「正確答案」的選項無法以 Tab 到達。
- [Risk] 後續 change 在標題與選項之間插入元素會弄壞既有 E2E 定位 → Mitigation: 已記在「既有測試盤點」。

## Migration Plan

無資料與設定變更。回復方式為 revert 合併 commit。

## Open Questions

1. VoiceOver／TalkBack 實機念法未驗證，需要實體裝置；不阻擋合併。
