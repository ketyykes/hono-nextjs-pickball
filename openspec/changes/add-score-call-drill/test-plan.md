# Test Plan: add-score-call-drill

> 路徑除另註明外皆在 `nextjs-pickball/` 下。種子一律指 `tests/helpers/seeded-random.ts` 的 `createSeededRandom(seed)`。
> 共 31 個新 it，全部是真紅燈；E2E 2 個檔、7 個 test（含 `no-cjk` 一條）由合併前 gate 驗收。

種子為 2、從練習題開始、依序按第 1、2、3 個選項循環時的題目（已在 repo 外試跑取得，元件測試以此寫死）：

| 題 | 種類 | 目前報分 | 發球方 | 選項 | 正解 | 所選 |
|---|---|---|---|---|---|---|
| 練習 1 | 單打 | 2-1 | 輸 | 1-3、1-2、2-1 | 1-2 | 1-3 |
| 練習 2 | 發球方得分 | 2-4-2 | 贏 | 3-5-2、4-4-2、3-4-2 | 3-4-2 | 4-4-2 |
| 練習 3 | 換邊發球 | 2-0-2 | 輸 | 1-2-1、0-2-1、0-2-2 | 0-2-1 | 0-2-2 |
| 計分 1 | 單打 | 2-8 | 輸 | 8-2、9-2、8-3 | 8-2 | 8-2 對 |
| 計分 2 | 單打 | 3-3 | 輸 | 3-4、3-3、4-3 | 3-3 | 3-3 對 |
| 計分 3 | 發球方得分 | 3-2-1 | 贏 | 3-2-1、5-2-1、4-2-1 | 4-2-1 | 4-2-1 對 |
| 計分 4 | 發球方得分 | 1-4-1 | 贏 | 1-4-1、2-4-2、2-4-1 | 2-4-1 | 1-4-1 |
| 計分 5 | 換第二發球員 | 4-2-1 | 輸 | 4-3-2、4-2-2、4-2-1 | 4-2-2 | 4-2-2 對 |
| 計分 6 | 換第二發球員 | 7-4-1 | 輸 | 7-4-2、8-4-2、4-7-2 | 7-4-2 | 4-7-2 |
| 計分 7 | 換邊發球 | 6-3-2 | 輸 | 4-6-1、3-6-1、3-7-1 | 3-6-1 | 4-6-1 |

結果為答對 4 題，錯題類別依序為發球方得分、換第二發球員、換邊發球。

## score-call-drill

### Requirement: 報分題目由計分規則產生

檔案：`lib/quiz/score-call/question.test.ts`（本節與下一節）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 每一種題目的正解都符合計分規則 | 正解符合規則 | 8 種 × 種子 0～499；`options[correctIndex]` 等於下方 `expectedAnswer`；報分題為發球方得分時，正解不是「至少 11 分且領先 2 分」 | 教錯比沒有更糟 | unit |
| 報分題固定三個選項且恰有一個正解 | 選項互不重複 | `ask` 為 `call` 者選項 3 個、`Set` 大小 3；`ask` 為 `side` 者恰為 `["left","right"]` | 同分時最容易重複 | unit |
| 相同種子得到相同的題目 | 同名 | 8 種各以種子 7 出題兩次，`toEqual` | 測試與除錯的前提 | unit |

獨立的期望值，只看題目欄位，不呼叫核心：

```ts
function expectedAnswer({ ask, currentCall, currentSide, outcome }: DrillQuestion): string {
	if (ask === "side") {
		if (outcome === "sideOut") return "right";
		return currentSide === "right" ? "left" : "right";
	}
	const [serving, receiving, server] = currentCall.split("-").map(Number);
	let scores = [serving, receiving];
	let nextServer = 2;
	if (outcome === "point") {
		scores = [serving + 1, receiving];
		nextServer = server;
	}
	if (outcome === "sideOut") {
		scores = [receiving, serving];
		nextServer = 1;
	}
	return (server === undefined ? scores : [...scores, nextServer]).join("-");
}
```

### Requirement: 題目由單打逐步加入雙打輪轉

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 計分題由單打開始逐步變難，最後輪流出發球側與綜合題 | 出題順序 | `stageAt(0)`～`stageAt(13)` 等於寫死的 14 個值 | 順序即規格 | unit |
| 各種題目只出該種局面 | 每一種只出該種局面 | 各 500 個種子：`singles` 為單打且報分兩段；`secondServer` 的 `currentCall` 以 `-1` 結尾；`sideOut` 以 `-2` 結尾；`opening` 恆為 `0-0-2`；`deuce` 前兩個數字都 ≥ 10；`point`、`secondServer`、`sideOut` 的 `outcome` 等於種類；`side` 的 `ask` 為 `side` | 防止出錯種類 | unit |

### Requirement: 一輪練習的進行與結束

檔案：`lib/quiz/score-call/session.test.ts`。`answerRight`／`answerWrong` 為測試內小函式，依 `question.correctIndex` 選對或選錯。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 前三題為練習題，答錯不計次 | 練習題不計分 | 三題的 `practiceLeft` 依序 3、2、1，種類依序為單打、發球方得分、換邊發球；全錯後第四題 `practiceLeft` 0、`correctCount` 0、`missedTopics` 空 | golden path | unit |
| 不含練習題時直接從計分題開始 | 略過練習題 | `practiceLeft` 0、`mode` 為 `singles` | 再玩一輪的前提 | unit |
| 答錯三題後結束，之前答對的題數保留 | 答錯三題後結束 | 對、對、錯、錯、錯 → 第三次錯後 `isFinished` 仍為 `false`（要能看原因），`nextQuestion` 後為 `true`、`correctCount` 2 | 核心規則 | unit |
| 作答後不能改答案，未作答不能前往下一題 | 每題只能作答一次 | 回傳與輸入為同一個物件；選項索引超出範圍時也相同 | 防連點與多餘按鍵 | unit |
| 最常錯的類別取次數最多者，次數相同取最近錯的 | 最常錯的類別（成績與最佳紀錄） | 規格的三組輸入 | 同次數的規則 | unit |

檔案：`components/quiz/ScoreCallDrill.test.tsx`（本節 3 個，其餘見下）。以 `render(<ScoreCallDrill random={createSeededRandom(2)} />)` 渲染，每個 it 前清空 `localStorage`；`scrollIntoView` 在 happy-dom 可用，不需替身。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 有最佳紀錄時跳過練習題 | 略過練習題 | 先存 5；畫面為「答對 0 題，再錯 3 題就結束」，沒有「練習題」 | 回訪體驗 | integration |
| 再試一次直接出計分題且不再出練習題 | 再玩一輪 | 依上表玩到結束後按「再試一次」→ 狀態列同上一列、報分只有兩個數字、焦點在 `h2` | 重來零等待 | integration |
| 結束這一輪可提前看成績 | 提前結束 | 練習題期間沒有該按鈕；做完練習題、答對計分 1 後按下 → 「這一輪答對 1 題」 | 全對的人的出口 | integration |

### Requirement: 報分練習的作答與回饋

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 第一題顯示報分、這一球輸贏、欄位說明與三個選項 | 第一題的內容 | 依上表練習 1；三個按鈕的可及名稱恰為 `1-3`、`1-2`、`2-1`；`document.activeElement` 為 `body` | golden path | integration |
| 答對與答錯都顯示結果與原因，答錯時標出正解 | 對錯與原因 | 練習 1 選 `1-3` → 狀態含「答錯了，正確答案是 1-2」與 `reasonSinglesSideOut`；名稱含「1-2 正確答案」「1-3 你的答案」的按鈕各一；練習 2 選 `3-4-2` → 「答對了」與 `reasonPoint`；三個選項 `aria-disabled="true"` 且 `disabled` 為 `false`；`role="status"` 在作答前已存在 | 學習的核心 | integration |
| 數字鍵作答後焦點移到下一題，換題後移到題目 | 鍵盤作答 | 聚焦練習區；Ctrl＋1、4 後仍沒有「下一題」；按 2 → 焦點文字為「下一題」；按下後焦點為 `h2` 且含 `2-4-2`；焦點在練習區外時對 `document.body` 按 1 沒有作用 | 連續作答 | integration |
| 發球側題顯示這一球從哪一側發，選項與原因依語系顯示 | 發球側題 | 種子 29、先存 5；標題整句寫死；第 11 題按 3 無作用、按 2 為正解；第 13 題正解為左側 | 第 11 題起才出現，容易漏測 | integration |
| 英文語系的題目、回饋與成績為英文 | 英文語系 | `setTestLocale("en")`；做完練習題、答對計分 1、按「End this round」；每一步 `container.textContent` 不命中 `CJK_PATTERN`；標題為 `1 correct call this round` | 雙語 | integration |

### Requirement: 報分練習的成績與最佳紀錄

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 答錯三題後顯示答對題數、最佳紀錄與最常錯的類別（`components/quiz/ScoreCallDrill.test.tsx`） | 三次答錯後的成績 | 依上表以數字鍵作答；第三次錯後按鈕為「看結果」且沒有「結束這一輪」；標題「這一輪答對 4 題」取得焦點；含「這是這台裝置的最佳紀錄」與「最常錯的是「雙打換邊發球」。」；`localStorage` 為 `4` | 整合流程 | integration |
| 刷新紀錄時立即寫入，儲存不可用時仍可練習（同檔） | 刷新紀錄時立即寫入 | 答對計分 1 後 `localStorage` 為 `1`；另一次渲染時 `vi.spyOn(Storage.prototype, "setItem")` 拋錯，答對計分 1 後仍可到下一題，結束後「再試一次」再立刻結束，顯示「這台裝置的最佳紀錄是 1 題」 | 無痕模式 | integration |
| 超過最佳紀錄才顯示刷新，沒有紀錄又答對 0 題時不顯示紀錄（`components/quiz/ScoreCallResult.test.tsx`） | 成績頁的紀錄文字 | 四組數字各渲染一次 | 平紀錄與 0 題的邊界 | integration |
| 寫入後讀回最佳紀錄（`lib/quiz/score-call/storage.test.ts`） | 讀寫最佳紀錄 | 寫 12 讀 12，再寫 5 仍為 12；key 為 `quiz:score-call:best:v1` | golden path | unit |
| 沒有紀錄、內容損壞或儲存不可用時為 0 且不拋錯（同檔） | 紀錄不存在或損壞 | 空、`{`、`-1`、`1.5`、`"3"`（含引號）皆為 0；`getItem`、`setItem` 拋錯時不拋出 | 不可讓頁面壞掉 | unit |
| 依最常錯的類別連到發球或計分段落，沒有錯題時不顯示（`components/quiz/ScoreCallResult.test.tsx`） | 複習連結 | 五種類別各渲染一次，核對類別文字、連結名稱與 `href`；空陣列時沒有連結 | 接回指南 | integration |

### Requirement: 報分練習的成績分享

檔案：`components/quiz/ScoreCallResult.test.tsx`。分享與剪貼簿替身比照 `DailyResultSummary.test.tsx` 的 `stubShare`、`setupUser`。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 系統分享送出題數與練習頁網址 | 系統分享 | 以同步的 `fireEvent.click` 觸發；`share` 恰收到 `{ text, url }`；進行中再按不重複呼叫；`writeText` 未呼叫；畫面內容等於文字換行加網址 | golden path | integration |
| 不支援時複製並提示，無法複製時提示手動複製 | 複製與失敗 | `writeText` 收到文字換行加網址、狀態為 `quiz.daily.shareCopied`；寫入失敗 → `quiz.daily.shareFailed` | 常見環境 | integration |
| 英文語系的分享內容為英文且網址帶語系前綴 | 英文語系的分享 | 文字寫死；網址以 `/en/quiz/score-call` 結尾；`container.textContent` 不命中 `CJK_PATTERN` | 雙語 | integration |

### Requirement: 報分練習頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 報分練習頁以 main 包住標題、玩法與計分方式說明（`app/[locale]/quiz/score-call/page.test.tsx`） | 頁面結構 | `vi.mock("./ScoreCallClient")`；兩語系各一次；一個 `main` 內有 `h1`、`intro`、`recordNote`；英文不命中 `CJK_PATTERN` | 頁面骨架 | integration |
| 報分練習頁的標題、描述與主要網址依語系產生且開放索引（同檔） | 標題、描述與主要網址 | 標題與主要網址寫死；沒有 `robots`、`openGraph` 鍵 | 搜尋與分享 | unit |
| 每個頁面檔都列為公開頁或不索引的頁面（`app/[locale]/canonical.test.ts`，加一筆） | 列入公開頁與網站地圖 | 頁面檔集合等於公開頁加不索引頁 | 真紅燈：匯入的頁面不存在 | unit |
| 網站地圖恰為兩語系的公開頁（`app/sitemap.test.ts`，加兩筆） | 列入公開頁與網站地圖 | 共 36 個網址 | 真紅燈：1 failed | unit |

E2E（不宣稱紅燈）。共同寫法：console 監看先過 `isBrowserNoise`；分享與剪貼簿替身比照 `daily-quiz.spec.ts` 的 `stubShare`；正解由 helper `tests/e2e/helpers/score-call.ts` 從畫面上的報分與「贏了／輸了」文字算出（前 5 題計分題不會出現發球側題）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 從測驗頁進入報分練習，答錯三題後看成績、分享並再玩一輪（`tests/e2e/specs/score-call.spec.ts`） | 瀏覽器中的完整流程 | 從 `/quiz` 點入口；3 題練習、對 2、錯 3 → 「這一輪答對 2 題」；分享後剪貼簿內容為文字換行加網址；再試一次 → 計分題；重新整理 → 仍為計分題；console、page error 為 0 | 真實流程 | e2e |
| 英文報分練習在手機寬度不溢出且全程為英文（`tests/e2e/i18n/score-call.spec.ts`） | 英文版在手機寬度 | 375 × 667；同樣流程；每題與成績 `scrollWidth <= clientWidth`、移除 `header` 後的文字不命中 `CJK_PATTERN`；每題作答後「下一題」`toBeInViewport({ ratio: 1 })`；選項、下一題、再試一次高度 ≥ 44 | 版面只有瀏覽器量得到 | e2e |

## quiz

### Requirement: 測驗頁提供前往報分練習的入口

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 測驗頁在球友類型測驗連結之後提供前往報分練習的連結（`app/[locale]/quiz/score-call-entry.test.tsx`） | 測驗頁的報分練習連結 | 寫法比照 `daily-entry.test.tsx`；兩語系各一次；恰一個連結、名稱與位置 | 接線 | integration |

## pickleball-guide-page

### Requirement: 計分段落的報分練習入口

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 計分段落在唱報說明之後提供報分練習的連結，列印時不顯示（`components/guide/ScoringSection.drill-link.test.tsx`） | 計分段落的連結 | 兩語系各一次；恰一個連結、`href`、名稱；位於 `calloutRule` 之後、p2 的 `strong` 之前；`closest('[data-print="hide"]')` 存在 | 接線 | integration |

### Requirement: 首頁的英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文首頁的文字與無障礙名稱與變更前逐字相同（`app/[locale]/page.zh-text.test.tsx`，只更新快照） | 中文首頁逐字不變 | 差異只有入口文字 | regression guard：接上入口後轉紅屬預期，核對後以 `-u` 更新 | integration |

其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

## i18n

### Requirement: 英文版各路由不含中日韓字元

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文版 /en/quiz/score-call 的可見文字與可及名稱不含中日韓字元（`tests/e2e/i18n/no-cjk.spec.ts`，加一筆） | 英文版每個路由不含中日韓字元 | 既有寫法，等待第一題練習題出現 | E2E 驗收 | e2e |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（依本 repo 慣例以繁體中文描述行為）
