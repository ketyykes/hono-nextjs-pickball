# Design: add-daily-quiz-challenge

## Context

讀檔時 `pre-develop` 為 `a33a5dfc`；本 change 以「前面五個 change 都已完成」的程式碼為基準，實際起點為 `change/add-share-preview-and-search-metadata@089e8b3b`（見 environment.md）。路徑除另註明外皆在 `nextjs-pickball/` 下。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 抽題 | `hooks/useQuiz.ts` 的 `shuffleArray`、`shuffleOptions`、`buildShuffledQuestions` 都用 `Math.random`，狀態只在記憶體 |
| 2 | 題庫 | `data/quiz/questions.ts` 實際 25 題、id 唯一；`questions.en.test.ts` 守住中英題目順序、id、題型、選項數與正解索引一致 |
| 3 | 出題結果 | 2026-12-23 在 repo 外以本 design 的演算法實跑兩份真實題庫：編號 1～500 中英的題目、正解位置與選項順序全部一致；test-plan 的期望值亦由同一程式產生 |
| 4 | 渲染 | `app/[locale]/quiz/QuizClient.tsx` 以 `ssr: false` 載入，讀日期與 `localStorage` 不會造成 hydration 不一致 |
| 5 | 導覽列 | `lib/navActive.ts` 以 `href + "/"` 判定子路由，`/quiz/daily` 仍標示「測驗」為目前頁，不需修改 |
| 6 | 方格字元 | ■（U+25A0）、□（U+25A1）都不命中 `app/emojiFree.test.ts` 的 pattern 與 `tests/cjk.ts` 的 `CJK_PATTERN`；全形空格 U+3000 **會**命中後者，所以英文分享文字用半形空格 |
| 7 | ICU | 以 `intl-messageformat` 12.2.1 實跑：數字參數直接轉字串（1042 不加千分位）、保留 `\n` 與全形空格、plural 外的 `#` 是一般字元 |
| 8 | 巢狀 namespace | next-intl 4.16.3 的 `getTranslations` 型別接受巢狀 namespace（`NamespaceKeys<Messages, NestedKeyOf<Messages>>`），`"quiz.daily"` 可直接傳入 `pageMetadata` |
| 9 | Lint | `eslint-plugin-react-hooks` 7.1.1；本 design 的 `DailyChallenge`、`QuizShell` 以 `eslint --stdin` 檢查皆 0 問題，惰性初始化內可呼叫 `Date.now()` |
| 10 | 測試時間 | Playwright 1.66 的 `page.clock.setFixedTime` 只固定 `Date`，計時器照常執行；單元測試沿用既有的 `vi.useFakeTimers({ toFake: ["Date"] })` |
| 11 | server 端的 `Link` | 前端 `CLAUDE.md`：server component 不得以 `Button asChild` 包 `Link`，所以 `/quiz` 的入口用純 `Link` |
| 12 | hooks 清單 | `hooks/hooksInventory.test.ts` 要求每支 hook 列在 `pickleball-guide-page` 主 spec，本 change 不新增 hook 檔 |
| 13 | 既有決策 | openspec 與 docs 查無每日挑戰的相關決策；沒有測試或規格列舉全站的 localStorage key |

前面 change 的介面（起草時讀自各自的 design 與 delta；tasks 1.2 已於 `089e8b3b` 逐項核對實際程式碼，簽章與行為皆相符）：

| 來源 | 本 change 使用的部分 |
|---|---|
| `improve-quiz-answer-feedback-a11y` | `QuizShell` 的焦點處理、`ResultScreen` 的 `scoreRef`、`/quiz` 的 `main` |
| `add-next-step-and-live-share-entry` | `lib/share/share-text.ts` 的 `shareText(payload, deps)`（回傳 `shared`／`copied`／`cancelled`／`failed`）與 `browserShareDeps()`；`ResultScreen` 的「開計分板打一場」連結 |
| `add-share-preview-and-search-metadata` | `i18n/seo.ts` 的 `PUBLIC_PATHS`、`canonicalFor`；`pageMetadata` 的 `extra` 可帶 `alternates`；`app/[locale]/canonical.test.ts` 要求每個 `page.tsx` 都已歸類，現有 4 個 it（審查後多出「不索引的頁面都設定 noindex」） |

### 授權修改的既有測試

| 檔案 | 允許的修改 |
|---|---|
| `components/quiz/question-bank-imports.test.ts` | `inspectedFiles()` 加入 `app/[locale]/quiz/daily/DailyQuizClient.tsx` 與 `lib/quiz/` 下的非測試檔（沿用 `collectComponentFiles`）；第一個 it 多一個斷言，確認 `files` 含 `join(ROOT, "lib/quiz/daily/challenge.ts")` 與該 client 檔；it 名稱與既有斷言不變 |
| `tests/e2e/i18n/no-cjk.spec.ts` | `ROUTES` 在 `/en/quiz` 之後加一筆 `/en/quiz/daily`，等待「Question 1 of 5」可見 |
| `app/[locale]/canonical.test.ts` | `PUBLIC_CASES` 加 `/quiz/daily` 一筆（期望網址寫死） |
| `app/sitemap.test.ts` | 期望網址加兩筆，總數 18 改為 20 |
| `app/[locale]/layout.metadata.test.ts` | `PAGE_GENERATORS` 加每日挑戰頁一筆 |

`tests/e2e/i18n/seo.spec.ts` 不改：前一個 change 的寫法只確認網站地圖含首頁與計分板、且沒有不索引的頁面，不檢查數量；20 個網址由 `app/sitemap.test.ts` 與 tasks 8.8 的 preview 確認。

其他既有測試轉紅時停下回報，不改測試遷就。`hooks/useQuiz*.test.ts`、`QuizShell*.test.tsx`、`ResultScreen*.test.tsx`、`quiz*.spec.ts` 都必須不改即綠。

### 使用者可見文案

全部放 `quiz.daily`，接在 `quiz.result` 之後，兩檔同 key、同順序：

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 每日規則挑戰 \| 匹克球指南 | Daily Rules Challenge \| Pickleball Guide |
| `metaDescription` | 每天 5 題匹克球規則，同一天所有人題目相同，做完可以把成績分享給球友 | Five pickleball rules questions a day, the same for everyone. Share your result with your friends. |
| `heading` | 每日規則挑戰 | Daily Rules Challenge |
| `intro` | 每天 5 題，同一天所有人題目相同。台北時間午夜換新題目。 | Five questions a day, the same for everyone. New questions every midnight, Taipei time. |
| `recordNote` | 紀錄只存在這台裝置的瀏覽器，清除瀏覽器資料或換裝置就會重新起算。 | Your record is saved only in this browser. Clearing browser data or switching devices starts it over. |
| `entryLink` | 每日規則挑戰：每天 5 題，和球友比同一份題目 | Daily Rules Challenge: 5 questions a day, the same for everyone |
| `number` | `每日挑戰 #{challenge}` | `Daily Challenge #{challenge}` |
| `streak` | `連續 {count} 天` | `{count}-day streak` |
| `streakSummary` | `連續 {current} 天，最佳 {best} 天` | `Current streak: {current, plural, one {# day} other {# days}} · Best: {best, plural, one {# day} other {# days}}` |
| `shareText` | `匹克球每日挑戰 #{challenge}　{correct}/{total}　連續 {streak} 天\n{grid}` | `Pickleball Daily Challenge #{challenge} {correct}/{total} · {streak}-day streak\n{grid}` |
| `share` | 分享成績 | Share result |
| `shareCopied` | 已複製，可以貼到聊天群組 | Copied. Paste it into your group chat. |
| `shareFailed` | 無法自動複製，請選取上方的文字手動複製 | Couldn't copy automatically. Select the text above and copy it. |
| `practice` | 再練習 10 題 | Practice 10 random questions |
| `comeBack` | `#{challenge} 完成了。台北時間每天午夜換新題目，換題後重新整理頁面就能作答。` | `You've finished #{challenge}. New questions arrive every midnight, Taipei time. Reload the page after that to play.` |

`\|` 只是表格跳脫，實際值為 `|`。`shareText` 的 `\n` 在 JSON 為換行跳脫；中文兩處間隔為全形空格 U+3000。題號、選項、解說、分數與錯題回顧沿用既有 `quiz` key。

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」：

| 中文 | 英文 | 備註 |
|---|---|---|
| 每日規則挑戰／每日挑戰 | Daily Rules Challenge／Daily Challenge | 頁名用前者，編號與分享文字用後者（來源 change `add-daily-quiz-challenge`） |
| 連續 N 天 | N-day streak；Current streak | 完成即累積，與分數無關；中文不用「連勝」（來源同上） |
| 分享成績 | Share result | 按鈕（來源同上） |
| 再練習 10 題 | Practice 10 random questions | 每日挑戰結果頁連到 `/quiz`（來源同上） |

## Goals

- 同一天、任何語系與裝置，題目、題序與選項順序完全相同，成績可以直接比較。
- 每題只有第一次所選的答案算數；答到一半重新整理從下一題接續，隔天再來是新題目。
- 分享內容貼到任何聊天軟體都看得懂，且不洩漏題目。
- `/quiz` 與所有既有測試的行為不變。

## Non-Goals

- 排行榜、答對率、後端彙總、帳號同步、補玩舊題、推播。
- 擴充題庫；倒數計時；每日不同的預覽圖。
- 防止使用者改裝置時間或清除紀錄重玩。

## Decisions

### Decision D1：編號以 UTC+8 的日數計算，2026-12-21 為第 1 號

**Choice**：`lib/quiz/daily/challenge.ts`：

```ts
export const DAILY_QUESTION_COUNT = 5;

const DAY_MS = 24 * 60 * 60 * 1000;
// 台灣沒有日光節約時間，台北時間固定為 UTC+8。
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;
const FIRST_CHALLENGE_DAY = Date.UTC(2026, 11, 21) / DAY_MS;

/** 挑戰編號：以台北時間的日期計，2026-12-21 為第 1 號；更早的時間（裝置時鐘不準）一律視為第 1 號。 */
export function getChallengeNumber(now: number): number {
	const taipeiDay = Math.floor((now + TAIPEI_OFFSET_MS) / DAY_MS);
	return Math.max(1, taipeiDay - FIRST_CHALLENGE_DAY + 1);
}
```

起始日取實作前的週一，實作、驗收與上線期間的編號都為正數。上線後 SHALL NOT 再改：編號與紀錄都以它為準。

**Rationale**：整數運算不依賴瀏覽器的時區資料，可直接以毫秒測試。

**Alternatives considered**：
- `Intl.DateTimeFormat` 搭配 `timeZone: "Asia/Taipei"`：結果相同，但要再把字串解析回日期。不選。
- 以裝置時區換日：旅外使用者與群組成員會拿到不同題目。不選。
- 由伺服器提供日期：頁面為靜態產出並有快取，可能送出昨天的日期。不選。

### Decision D2：以編號為種子的固定亂數洗牌

**Choice**：把 `useQuiz.ts` 的洗牌函式搬到 `lib/quiz/shuffle.ts`，多一個亂數來源參數，`useQuiz` 改為匯入（行為不變）：

```ts
export type RandomSource = () => number;

export function shuffleArray<T>(items: readonly T[], random: RandomSource = Math.random): T[];
export function shuffleOptions(options: readonly string[], correctIndex: number, random: RandomSource = Math.random): { options: string[]; shuffledCorrectIndex: number };
/** 把題庫的一題轉成作答用的題目：單選題洗牌選項，是非題只補正解索引。 */
export function toShuffledQuestion(question: Question, random: RandomSource = Math.random): ShuffledQuestion;
```

函式內容照搬現有實作，只把 `Math.random()` 換成 `random()`；`toShuffledQuestion` 即 `buildShuffledQuestions` 內 `map` 的本體，單選題以 `{ correctIndex, ...rest }` 解構後不帶 `correctIndex`。`Question`、`ShuffledQuestion` 只可 `import type`。原有註解隨函式搬移。

`challenge.ts` 另有：

```ts
// 與輪次編號（0、1、2…）錯開，避免題序與選項順序用到同一串亂數。
const OPTION_SEED_OFFSET = 0x10000;

/** mulberry32：同一個種子在任何瀏覽器都得到相同的亂數序列。 */
function createSeededRandom(seed: number): RandomSource {
	let state = seed | 0;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

export function getDailyQuestions(bank: readonly Question[], challengeNumber: number): ShuffledQuestion[] {
	const daysPerCycle = Math.floor(bank.length / DAILY_QUESTION_COUNT);
	const dayIndex = challengeNumber - 1;
	const cycle = Math.floor(dayIndex / daysPerCycle);
	const start = (dayIndex % daysPerCycle) * DAILY_QUESTION_COUNT;
	const questions = shuffleArray(bank, createSeededRandom(cycle)).slice(start, start + DAILY_QUESTION_COUNT);
	const optionRandom = createSeededRandom(OPTION_SEED_OFFSET + challengeNumber);
	return questions.map((question) => toShuffledQuestion(question, optionRandom));
}
```

洗牌順序、種子與演算法都是全站題目的定義，改任何一處都會改變所有日期的題目，因此以寫死期望值的測試釘住。

**題庫變動的生效方式**：增減題目或調整題目順序，部署後立即改變當天與之後的題組；只改文字不影響。部署前後的使用者當天題目會不同，且當天已完成者重看成績時，分數與錯題會以新題組重算而可能不符；所選索引超出新題目的選項範圍時視為當天尚未完成，可重做一次，連續天數保留；作答到一半者，已選的索引會套用到新題組並照樣計分，超出範圍時從第 1 題重來。日後擴充題庫的 change MUST 在 design 說明此影響，並建議接近台北時間午夜時部署。不為此保存題目 id 或題庫版本：題庫至今很少變動，影響限於部署當天。

**Alternatives considered**：
- 直接以編號洗牌取前 5 題：不需要輪次，但會有題目連續幾天出現、有題目長期不出現。不選。
- 人工排定題表：可控但要持續維護，題庫只有 25 題也沒有編排空間。不選。
- 引入亂數套件：十行可完成，不值得新增相依。不選。
- 避免相鄰兩輪交界重複：需要遞迴或額外規則。模擬 2 萬輪，交界兩天平均重複 1 題、3 題以上約 3.8%（約 130 天一次），接受。

### Decision D3：`useQuiz` 多一個選用的出題函式

**Choice**：

```ts
export type CreateQuestions = (bank: readonly Question[]) => ShuffledQuestion[];

export function useQuiz(
	bank: readonly Question[],
	createQuestions: CreateQuestions = buildShuffledQuestions,
	initialChoices: readonly number[] = [],
): UseQuizReturn
```

- `initialChoices` 為接續作答時已選的索引：由第 `initialChoices.length` 題開始，`answers` 由索引重算；`restart()` 不沿用。

- `createInitialState(bank, createQuestions)` 以 `createQuestions(bank)` 取得 `questions`；`restart()` 用同一個函式。
- `UseQuizReturn` 加 `choices: number[]`（既有的內部狀態，直接回傳）。
- `collectWrongAnswers` 改為具名匯出，參數型別放寬為 `{ questions: readonly ShuffledQuestion[]; answers: readonly boolean[]; choices: readonly number[] }`，供重看成績時重算錯題。

**Rationale**：題庫仍由呼叫端傳入、預設行為完全不變；每日挑戰只需傳入 `getDailyQuestions`。

**Alternatives considered**：
- 另寫 `useDailyQuiz`：會重複整個作答狀態機，還要改 hooks 歸屬清單。不選。
- 直接傳入洗好的題組陣列：`bank` 參數會變成沒有用途。不選。

### Decision D4：`QuizShell` 以一個選用物件支援每日挑戰

**Choice**：

```ts
export interface QuizChallenge {
	createQuestions: CreateQuestions;
	/** 上次作答到一半時已選的選項索引，從下一題接續。 */
	initialChoices: readonly number[];
	/** 每選完一題時呼叫，參數為到目前為止每題所選的選項索引。 */
	onAnswer: (choices: number[]) => void;
	/** 放在結果頁鼓勵文字與按鈕之間的內容。 */
	renderSummary: (answers: readonly boolean[]) => ReactNode;
}

interface QuizShellProps {
	questionBank: readonly Question[];
	/** 每日挑戰：固定題組、只作答一次。未提供時為隨機 10 題的練習。 */
	challenge?: QuizChallenge;
}
```

- `useQuiz(questionBank, challenge?.createQuestions, challenge?.initialChoices)`。
- `onSelect` 改接：

```ts
function handleSelect(index: number) {
	// 選完就通知，不等「下一題」或「看結果」：看過正解後關掉頁面，也不能重新作答這一題。
	if (phase === "answering") challenge?.onAnswer([...choices, index]);
	selectOption(index);
}
```

- 結果頁：`onRestart={challenge ? undefined : restart}`；`onRetryWrong` 只在沒有 `challenge` 且有錯題時傳入；`challenge?.renderSummary(answers)` 作為 `ResultScreen` 的 `children`。焦點、進度條與 `WrongAnswerReview` 沿用。
- `ResultScreen`：`onRestart` 改為選用，未提供時不顯示「再試一次」；新增 `children?: ReactNode`，渲染在鼓勵文字與按鈕區之間。其餘按鈕與連結（含前面 change 加上的）不動。

**Rationale**：四個欄位缺一不可，放在同一個物件就不會只傳一半。結果頁共用既有元件，前面 change 加的「下一步」連結自然保留。

**Alternatives considered**：
- 每日挑戰另寫外殼：會重複焦點與進度條邏輯，還得把焦點處理抽成 hook。不選。
- 讓 `renderSummary` 取代整個結果頁：要把 `scoreRef` 傳出去，且會漏掉共用按鈕。不選。
- 在「看結果」時才記錄：看完正解後關掉頁面就能重玩。不選。

### Decision D5：紀錄格式與畫面流程

**Choice**：`lib/quiz/daily/record.ts` 為純函式，`storage.ts` 只負責讀寫：

```ts
export interface DailyResult { number: number; choices: number[] }
export interface DailyRecord { last: DailyResult | null; streak: number; bestStreak: number }
export const EMPTY_DAILY_RECORD: DailyRecord = { last: null, streak: 0, bestStreak: 0 };

/** 回傳加入這次結果後的紀錄；不該改寫時原樣回傳。`today` 為寫入當下的編號。 */
export function recordResult(record: DailyRecord, result: DailyResult, today: number): DailyRecord {
	const { last } = record;
	if (last !== null) {
		// 只有當天第一次作答算數。
		if (last.number === result.number) return record;
		// 停在舊題的分頁較晚完成時，不可蓋掉較新的紀錄。晚於今天的紀錄來自調快過的時鐘，不受保護，否則會一直無法記錄。
		if (last.number > result.number && last.number <= today) return record;
	}
	const streak = last?.number === result.number - 1 ? record.streak + 1 : 1;
	return { last: result, streak, bestStreak: Math.max(record.bestStreak, streak) };
}

/** 今天或昨天有完成才算還在連續中。 */
export function currentStreak(record: DailyRecord, challengeNumber: number): number {
	const lastNumber = record.last?.number;
	const isAlive = lastNumber === challengeNumber || lastNumber === challengeNumber - 1;
	return isAlive ? record.streak : 0;
}
```

```ts
export const DAILY_RECORD_KEY = "quiz:daily:v1";
export function loadDailyRecord(): DailyRecord; // 沒有、損壞、不可用 → EMPTY_DAILY_RECORD
export function saveDailyRecord(record: DailyRecord): void; // 失敗時靜默略過
```

`storage.ts` 的檢查寫法比照 `lib/live-board/share-cache.ts`（型別守衛＋整段 `try/catch`，不印 console）：`last` 為 `null`，或 `number` 為 ≥ 1 的整數且 `choices` 為長度 `DAILY_QUESTION_COUNT` 的非負整數陣列；`streak`、`bestStreak` 為非負整數，`last` 不為 `null` 時 `streak` ≥ 1。

作答進度另存 `quiz:daily:progress:v1`（`loadDailyProgress`／`saveDailyProgress`），格式同 `DailyResult`，`choices` 為 1～4 個；與紀錄分開，連續天數的規則不必處理未完成的狀態。改寫前以 `canReplaceProgress(stored, next, today)` 判斷：同編號時已存的索引須為新進度的開頭，且不以舊題蓋掉較新的進度（晚於今天者除外）。兩個分頁各自作答時，畫面照各自所選，先完成的那次算數。完成後以 `clearDailyProgress(challengeNumber)` 清除當天的進度：留著的話，題庫變動而撤回當天結果時，前 4 題會被當成有效進度。進度屬於其他編號時不動。

只存所選索引，不存對錯與分數：題組可由編號重算，單一來源不會互相矛盾，重看成績時也能列出錯題回顧。

`components/quiz/DailyChallenge.tsx`（props：`{ questionBank: readonly Question[] }`）：

```tsx
// 編號在載入時決定後就不再變：作答中跨過午夜，仍算開始的那一天。
const [challengeNumber] = useState(() => getChallengeNumber(Date.now()));
const [questions] = useState(() => getDailyQuestions(questionBank, challengeNumber));
// 當天所選索引超出題目的選項範圍時，紀錄以 withdrawResult 撤回當天，進度當作沒有。
const [record, setRecord] = useState(() => loadUsableRecord(questions, challengeNumber));
const [initialChoices] = useState(() => { /* 進度的編號等於 challengeNumber 時為其 choices，否則為 [] */ });
// 只看載入當下：完成後 record 也會變成今天，但畫面要留在 QuizShell，讓使用者看完最後一題的解說。
const [savedChoices] = useState(() => (record.last?.number === challengeNumber ? record.last.choices : null));
const streak = currentStreak(record, challengeNumber);

function handleAnswer(choices: number[]) {
	const today = getChallengeNumber(Date.now());
	const result: DailyResult = { number: challengeNumber, choices };
	if (choices.length < DAILY_QUESTION_COUNT) {
		// 重新讀取再比對：另一個分頁可能已有進度，蓋掉它會讓看過正解的題目在重新載入後能重選。
		if (canReplaceProgress(loadUsableProgress(questions, challengeNumber), result, today)) saveDailyProgress(result);
		return;
	}
	// 重新讀取而不用 state：另一個分頁可能已經完成今天的挑戰，先完成的那次才算。
	const next = recordResult(loadUsableRecord(questions, challengeNumber), result, today);
	saveDailyRecord(next);
	clearDailyProgress(challengeNumber);
	setRecord(next);
}
```

- 最外層 `<div className="flex flex-col gap-6">`；第一個子元素為 `<p className="flex flex-wrap gap-x-3 text-sm font-medium">`，內含 `<span>{t("number", { challenge: challengeNumber })}</span>`，`streak > 0` 時再加 `<span className="text-muted-foreground">{t("streak", { count: streak })}</span>`。
- `savedChoices` 為 `null` → `<QuizShell questionBank={questionBank} challenge={{ createQuestions: () => questions, initialChoices, onAnswer: handleAnswer, renderSummary }} />`。
- 否則直接顯示成績，`answers` 為每題 `choices[i] === question.shuffledCorrectIndex`，渲染 `ResultScreen`（不傳 `onRestart`、`onRetryWrong`，`children` 為同一個摘要）與 `WrongAnswerReview`（`collectWrongAnswers({ questions, answers, choices })`）。
- `renderSummary(answers)` 回傳 `<DailyResultSummary challengeNumber={challengeNumber} answers={answers} streak={record.streak} bestStreak={record.bestStreak} />`。摘要只在完成後出現，顯示完成當時的連續天數；不用 `streak`，因為紀錄屬於較新的編號時它會是 0。

兩個分頁作答同一天的題目時，後完成的分頁顯示該次作答的分數，紀錄維持第一次。舊分頁停在前一天的題目、另一個分頁已完成今天的挑戰時亦同：舊分頁顯示舊題的分數與紀錄中的連續天數，上方那一行不顯示連續天數，重新整理後回到今天的成績。兩者都是可接受的少見情況。

**Alternatives considered**：
- 允許當天重做但不計入：多一組按鈕與說明，還要區分分享的是哪一次；想多練習已有 `/quiz`。不選。
- 連續天數要求全對或達標才累積：新手很快中斷，失去回訪理由；所以中文寫「連續 N 天」而不寫「連勝」。不選。
- 保存每一天的歷史：沒有畫面使用。不選。
- 編號比紀錄小時一律拒絕寫入：裝置時鐘曾調到未來的人，要等到那一天才能再記錄。只保護不晚於今天的紀錄就能自行恢復。不選。

### Decision D6：頁面、metadata 與入口

**Choice**：

- `app/[locale]/quiz/daily/page.tsx`：寫法與 `app/[locale]/quiz/page.tsx` 相同（`main`、`max-w-[640px]` 容器、`setRequestLocale`、巢狀 `NextIntlClientProvider`）。`h1` 為 `daily.heading`，下接 `daily.intro`（`mt-2 text-muted-foreground`）與 `daily.recordNote`（`mt-2 text-sm text-muted-foreground`）。client 訊息用既有的 `CLIENT_NAMESPACES.quiz`。
- `app/[locale]/quiz/daily/DailyQuizClient.tsx`：與 `QuizClient.tsx` 相同的 `dynamic(…, { ssr: false })`，改載入 `DailyChallenge`，載入中畫面相同。
- metadata：`return pageMetadata(locale, "quiz.daily", { alternates: canonicalFor(locale, "/quiz/daily") })`；`i18n/page-metadata.ts` 的 `PageNamespace` 在 `"quiz"` 之後加 `"quiz.daily"`；`i18n/seo.ts` 的 `PUBLIC_PATHS` 在 `"/quiz"` 之後加 `"/quiz/daily"`，網站地圖隨之更新。
- `/quiz` 入口：`app/[locale]/quiz/page.tsx` 在 `intro` 段落後加 `<Link href="/quiz/daily" transitionTypes={["nav-forward"]} className="mt-4 inline-block text-sm font-medium underline underline-offset-4">{t("daily.entryLink")}</Link>`，`Link` 取自 `@/i18n/navigation`。

**Rationale**：文案放在 `quiz.daily` 而不是新 namespace，`CLIENT_NAMESPACES` 與 `i18n`「client 元件只收到所需的 namespace」的八個範圍與成員都不必改；該規格 Scenario「登記的範圍」逐一列出傳入位置，所以 delta 只在 `quiz` 補上 `app/[locale]/quiz/daily/page.tsx`。`/quiz` 只多帶約 1 KB 未壓縮的文案。

**Alternatives considered**：
- 把每日挑戰放進 `/quiz` 並以分頁切換：分享連結無法直接開到每日題目，也會改動 `/quiz` 的既有行為。不選。
- 在 navbar 加一項：窄螢幕已無空間（`site-navbar` 規格）。不選。

### Decision D7：分享內容與按鈕

**Choice**：`components/quiz/DailyResultSummary.tsx`，props 為 `{ challengeNumber: number; answers: readonly boolean[]; streak: number; bestStreak: number }`，由上到下：

1. `<p className="font-medium">` 連續天數說明（`streakSummary`）
2. `<p className="select-all whitespace-pre-line break-words rounded-lg border bg-muted px-4 py-3 text-left text-sm">`：分享文字換行加網址，與實際送出的內容相同；點一下即全選，供手動複製
3. `<Button size="lg" className="w-full">` 分享成績
4. `<p role="status" className="min-h-5 text-sm text-muted-foreground">`：`copied` → `shareCopied`、`failed` → `shareFailed`、其餘為空
5. `<Button variant="secondary" size="lg" className="w-full" asChild><Link href="/quiz" transitionTypes={["nav-forward"]}>` 再練習 10 題
6. `<p className="text-sm text-muted-foreground">` 已完成的編號與換題說明（`comeBack`，帶 `challenge`）。不寫「今天已完成」：跨過午夜才做完，或分頁停留到隔天時，新題目已經開放

容器為 `<div className="flex w-full max-w-xs flex-col gap-3">`。

- 方格：`answers.map((isCorrect) => (isCorrect ? "■" : "□")).join("")`。
- 網址：`${window.location.origin}${getPathname({ href: "/quiz/daily", locale })}`，與看板分享連結同一寫法；元件只在 `ssr: false` 之下渲染。
- 按下時：

```ts
async function handleShare() {
	// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
	if (isSharing) return;
	setIsSharing(true);
	setResult(null);
	setResult(await shareText({ text, url }, browserShareDeps()));
	setIsSharing(false);
}
```

  按鈕為 `aria-disabled={isSharing}`，不用 `disabled`：分享選單開啟期間按鈕會失去焦點（與 `QuestionCard` 的選項同一理由），半透明樣式以 `aria-disabled:` 補上；`setResult(null)` 讓再次複製時狀態區重新讀出。helper 複製時以換行連接文字與網址，與畫面上顯示的內容相同。
- 分享的連續天數為完成後的天數，至少為 1。

**Rationale**：純文字貼到任何聊天軟體都能顯示，不依賴預覽圖。先把內容顯示出來，使用者知道會送出什麼，複製失敗時也能自行選取。

**Alternatives considered**：
- 彩色方塊：違反 `emoji-free-ui`，也不利色覺異常者。不選。
- 分享與複製各一顆按鈕：內容已可直接選取，多一顆只增加選擇。不選。
- 產生圖片：需要畫布與字型處理，純文字已足夠。不選。

### Decision D8：`nextjs-pickball/CLAUDE.md` 的改動

「目錄約定」的 `data/` 一條之後新增一條：

```
- **每日挑戰**（`/quiz/daily`）：`lib/quiz/daily/challenge.ts` 以台北時間日期算出編號，再以編號為種子從題庫取 5 題，全站與兩語系相同；起始日、種子、洗牌順序（`lib/quiz/shuffle.ts`，與 `useQuiz` 共用）**不可改**，改了所有日期的題目都會變。**增減題目或調整 `data/quiz/` 的題目順序，部署後會立即改變當天題組**，只改文字不影響。紀錄只存 `localStorage` 的 `quiz:daily:v1`（`lib/quiz/daily/storage.ts`），只記所選索引，分數與錯題由題組重算。測驗文案在 `quiz.daily`，不另開 client namespace 範圍
```

### Decision D9：TDD 分層與預期紅燈

| 檔案 | it 數 | 寫入時的預期 | 失敗原因 |
|---|---|---|---|
| `lib/quiz/daily/challenge.test.ts` | 4 | 整檔載入失敗 | 模組不存在 |
| `lib/quiz/daily/record.test.ts` | 6（第 4 輪審查補 1 個 regression guard） | 整檔載入失敗 | 模組不存在 |
| `lib/quiz/daily/storage.test.ts` | 4 | 整檔載入失敗 | 模組不存在 |
| `hooks/useQuiz.custom-questions.test.ts` | 2 | 1 failed | 第二個參數被忽略，仍抽 10 題 |
| `components/quiz/DailyResultSummary.test.tsx` | 4 | 整檔載入失敗 | 模組不存在 |
| `components/quiz/DailyChallenge.test.tsx` | 12 | 6 個為整檔載入失敗；審查第 1 輪補的 1 個為 1 failed | 模組不存在；結果頁宣稱今天已完成 |
| `app/[locale]/quiz/daily/page.test.tsx` | 2 | 整檔載入失敗 | 模組不存在 |
| `app/[locale]/quiz/daily-entry.test.tsx` | 1 | 1 failed | 找不到連結 |

合計 8 檔、35 個 it；第 3 輪審查補的「提供已選的索引時從下一題接續，重新開始時不沿用」為 regression guard，其餘寫入時全部是真紅燈；審查第 1 輪另修改 `DailyResultSummary.test.tsx` 與 `daily-entry.test.tsx` 的斷言，it 名稱與數量不變（見「審查處置」）；「整檔載入失敗」時 vitest 顯示 1 個 failed suite、0 個 it，照實記錄。`canonical.test.ts` 與 `sitemap.test.ts` 加入新路由後同樣先紅（前者整檔載入失敗、後者 1 failed），隨頁面實作轉綠。擴大題庫匯入守門範圍、`layout.metadata.test.ts` 加一筆皆為加入即綠的 regression guard。洗牌函式搬移是重構，由既有 `useQuiz*.test.ts` 守住。E2E 由合併前 gate 驗收，不宣稱紅燈。

## Risks / Trade-offs

- [Risk] 題庫只有 25 題，常客幾輪後會記住答案 → Mitigation: 選項順序每天不同；proposal 已列為已知限制，擴充題庫另案處理。
- [Risk] 日後改動題庫會改變當天題組 → Mitigation: D2 寫明生效方式，並記入前端 `CLAUDE.md`。
- [Risk] 不同瀏覽器算出不同題目 → Mitigation: 只用 `Math.imul` 與位元運算，不依賴引擎實作；同一個 E2E 在五個瀏覽器以同一份期望題目驗收。
- [Risk] iPhone 的系統分享只能由真機確認 → Mitigation: 單元測試守住呼叫內容；真機確認列入 Open Questions。
- [Risk] 部分聊天軟體的系統分享只取網址、丟掉文字 → Mitigation: 分享內容可直接選取複製。
- [Risk] 清除瀏覽器資料或 Safari 長期未造訪時清除儲存，連續天數歸零 → Mitigation: 頁面說明紀錄只存在這台裝置。
- [Trade-off] 頁面停留到隔天不會自動換題，要重新整理 → 接受；作答中換題反而會弄丟進度。結果頁寫明換題時間與要重新整理。

## Migration Plan

沒有資料與設定變更。回復方式為 revert 合併 commit；使用者裝置上留下的 `quiz:daily:v1`、`quiz:daily:progress:v1` 不影響其他功能。

## Open Questions

1. iPhone、Android 真機的系統分享畫面，分享選單關閉後焦點是否留在按鈕，以及貼到 LINE 後的實際排版未驗證，需要實體裝置；不阻擋合併。
2. （已處理）happy-dom 的 `localStorage` 不理會 `vi.restoreAllMocks()`：替身的方法刪不掉，之後的測試仍會丟例外。`DailyChallenge.test.tsx` 的「無法保存時仍可完成作答並看到成績」改以 `onTestFinished` 逐一呼叫 `mockRestore()`。`storage.test.ts` 同樣寫法的 it 是該檔最後一個，不受影響；日後在它後面加測試時要一併改。

## 審查處置

### 第 1 輪（2026-12-23；WARNING 2／SUGGESTION 3，全部採納）

- **起點紀錄與實際不符**（warning）：成立。前置 change 尚未全部併入 `pre-develop`；前端 1840 是累加的推算值，全套單元測試沒有在起點實跑。tasks 1.1 與 environment.md 改為照實記載，Setup commands 的起點改為實際分支。8.2 改以前置 change 驗收後的實測值為基準；本 change 的增量另以單獨執行新增的 8 個檔確認（8 檔 27 passed）。
- **跨過午夜後結果頁仍說「今天的挑戰完成了，明天再來」**（warning）：成立，照做會漏掉一天、連續天數歸零。改為說明已完成的編號、換題時間與要重新整理，不論何時看到都正確。先寫失敗測試：新增 it「跨過午夜後結果頁不宣稱今天已完成，重新載入即為新題目」，英文文案加在「英文語系下成績與分享內容為英文且單複數正確」，兩者皆紅。沒有採用「切回分頁時重新計算編號並顯示重新載入按鈕」：要多一組狀態、事件監聽與按鈕，改文案已能避免誤導。
- **分享進行中按鈕失去焦點**（suggestion）：成立，改用 `aria-disabled` 並在 `handleShare` 開頭擋重複點擊。「支援系統分享時送出編號、分數、連續天數、方格與網址」先改斷言並看到紅燈。單元測試只能守住屬性與不重複呼叫；真機分享選單關閉後的焦點列入 Open Questions 第 1 點。`LiveShareSection.tsx` 的同樣寫法屬既有程式，不在本 change 範圍。
- **入口位置只驗了一半**（suggestion）：成立。測驗內容的替身改為輸出元素，多斷言連結在說明之後、測驗內容之前；實作原本就正確，屬 regression guard，沒有紅燈。
- **`i18n` 主 spec 的傳入位置不完整**（suggestion）：成立。delta 加入 MODIFIED「client 元件只收到所需的 namespace」，與主 spec 的差異只有 `quiz` 的傳入位置。閱讀核對：`CLIENT_NAMESPACES` 恰有八個範圍，成員與規格相同；以 `CLIENT_NAMESPACES.` 搜尋 `app/`，共 9 個傳入處，`quiz` 有兩處、其餘範圍各一處，與規格相符。

### 第 2 輪（2026-12-23；WARNING 1／SUGGESTION 2，全部採納）

- **答完前 4 題後重新整理就能重選**（warning）：成立，題組與選項順序每次相同，看過正解後可以重做拿滿分；不小心重新整理也會遺失進度。改為每選一題即保存進度、重新載入從下一題接續。沒有採用「列為已知限制」：分享成績的可信度依賴這一點，而修正只多一個 `localStorage` key。清除瀏覽器資料後仍可重玩，屬既有已知限制。
- **所選索引超出選項範圍時顯示空白答案**（suggestion）：成立，改為視為沒有紀錄；`last` 存在但連續天數為 0 同樣視為損壞。
- **舊分頁隔兩天以上才做完時的連續天數**（suggestion）：採用建議，規格寫明結果頁顯示完成當時的連續天數，行為不變。

### 第 3 輪（2026-12-23；WARNING 1／SUGGESTION 4，全部採納）

- **停在前一天的分頁會蓋掉今天的進度**（warning）與**同一天兩個分頁能改掉已選的答案**（suggestion）：成立。判斷移到純函式 `canReplaceProgress`，規則與 `recordResult` 一致。
- **題庫變動當天連續天數歸零**（suggestion）：成立，改為只撤回當天的結果（`withdrawResult`）。
- **是非題的選項上限沒有被測到**（suggestion）：進度案例改為是非題的索引 2。
- **`CLAUDE.md` 與 `useQuiz` 規格沒有跟上**（suggestion）：已補，並加接續作答的 hook 測試。

### 第 4 輪（2026-12-23；SUGGESTION 3，全部採納）

- **題庫變動當天只有第 5 題對不上時從第 5 題接續**：成立，完成後清除當天的進度。沒有改成「紀錄對不上就忽略進度」：撤回只在記憶體，重做到一半再重新整理會回到第 1 題而能重選。
- **題庫變動時未完成的進度會套到新題目**：D2 補充說明，行為不變。
- **`canReplaceProgress` 的「晚於今天」分支沒有測試、本文件兩處沒同步**：已補 regression guard 與更正。
