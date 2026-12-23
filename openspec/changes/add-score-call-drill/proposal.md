# Proposal: add-score-call-drill

## Why

報分是新手上場就會卡住的動作：每一球都要先報分才能發球（規則書 6.B、6.C），而雙打要在得分、換第二發球員、換邊發球之間換三個數字的順序。本站現有的練習是 25 題固定題庫的測驗與每日 5 題，做完就沒有新題目。這個 change 新增「報分練習」：看目前的報分和這一球誰贏，選出下一球怎麼報。題目由計分引擎即時產生，不會用完；結果是一個數字，容易口頭比較，也容易貼到群組。

| 依據 | 內容 | 限定 |
|---|---|---|
| [Chess.com Puzzle Rush](https://www.chess.com/news/view/puzzle-rush-chess-coms-new-addictive-feature) | [錯三題結束](https://support.chess.com/en/articles/8608686-how-do-puzzles-work-on-chess-com)、越來越難；[官方 2019-11-21](https://www.chess.com/news/view/new-puzzle-rush-chess) 稱為最受歡迎的功能之一 | 自述，未給次數 |
| [Zetamac](https://arithmetic.zetamac.com/) | 題目即時產生、單一數字可比較；2026-11 約 103 萬次造訪 | [Semrush](https://www.semrush.com/website/arithmetic.zetamac.com/overview/) 估算值 |
| [Monkeytype](https://kbd.news/Interview-3-years-of-Monkeytype-2019.html) | 隨時重來，只在破紀錄時特別提示；2026-11 約 2,043 萬次造訪 | [Semrush](https://www.semrush.com/website/monkeytype.com/overview/) 估算值 |
| [Strike or Ball](https://kyleduongg.github.io/umpiring) | 前 3 球練習、錯 3 次結束的判決練習 | 只參考玩法 |

以上是大型網站或其他主題的案例，不代表本站會有相同效果。

規則依據為 [2026 USA Pickleball Official Rulebook](https://usapickleball.org/docs/rules/USAP-Official-Rulebook.pdf)：6.B.1 單打報兩個數字（發球員、接發球員）；6.B.2 雙打報三個數字（發球隊、接球隊、發球員編號），開局為 0-0-2；4.A 只有發球方得分；5.B 雙打發球輪轉。

## What Changes

- **新增公開頁 `/quiz/score-call`（中英各一）**。需要自己的頁面，因為成績要能分享一個「點開就能玩」的網址，也要能被搜尋到；`/quiz` 現有的測驗與每日挑戰不變。
- **題目**：目前的報分、發球方這一球贏或輸，三個選項選一個。依序是單打、雙打得分、換第二發球員、換邊發球、開局 0-0-2、10 分以上的延長，之後輪流加問「下一球從哪一側發」。
- **一輪**：第一次先做 3 題有欄位說明、不計分的練習題；計分題錯 3 題結束，也可提前結束。每題答完立即看到正解與一句原因。
- **成績**：答對題數、這台裝置的最佳紀錄、最常錯的類別與指南連結、分享、再試一次。
- **入口**：測驗頁的第三個連結，以及指南計分段落。

不做：限時、同題挑戰連結、名次、百分位、實力級距；落地得分制題目（左右場規則尚待使用者裁決）；需要人工判決的情境題；導覽列入口。

### 與評審建議不同之處

| 評審建議 | 本 change | 原因 |
|---|---|---|
| 路徑 `/drill` | `/quiz/score-call` | 與 `/quiz/daily`、`/quiz/type` 一致；導覽列「測驗」自動標示為目前頁；沿用 `quiz` 翻譯範圍，不會漏登記 |
| 顯示發球方是哪一隊、第幾發球員 | 顯示目前的報分與「發球方贏了／輸了」 | 報分本身就含比分與發球員編號；真實場上也是聽報分判斷，另外標隊名反而多一層對照。練習題會說明每個數字的意思 |
| 每一輪前三題都是練習題 | 只有第一次；有最佳紀錄或再玩一輪時略過 | 「再試一次」要立即開始，重複說明會拖慢節奏 |
| 出題函式自己帶種子 | 接受既有的 `RandomSource` | `lib/quiz/shuffle.ts` 已有這個介面，測試傳入固定種子即可 |
| 錯三題才結束 | 另加「結束這一輪」 | 沒有題數上限，全對的人否則看不到成績也不能分享 |

## Capabilities

### New Capabilities

- `score-call-drill`：出題、一輪的規則、作答回饋、成績與最佳紀錄、分享、頁面

### Modified Capabilities

- `quiz`：ADDED「測驗頁提供前往報分練習的入口」
- `pickleball-guide-page`：ADDED「計分段落的報分練習入口」；MODIFIED「首頁的英文語系呈現」（中文首頁逐字不變的例外加入本入口）
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

**與其他未封存 change 的關係**（同名衝突，tasks 1.2 開工前再比對）：

| Requirement | 現文來源 | 說明 |
|---|---|---|
| 首頁的英文語系呈現 | `add-serve-rotation-demo` 的 delta（它以 `add-next-step-and-live-share-entry` 為底） | 本 change 只再加一個例外 |
| 英文版各路由不含中日韓字元 | `add-player-type-quiz` 的 delta（它以 `add-daily-quiz-challenge` 為底） | 只在路由清單加「報分練習」 |

`add-error-pages-and-landmarks` 要求每個公開頁恰有一個 `main` 與一個 `h1`，本頁符合；它的 E2E 網址清單是手寫的，本 change 加一筆。

`i18n`「client 元件只收到所需的 namespace」不必修改：`add-player-type-quiz` 已把 `quiz` 範圍的傳入位置寫成 `app/[locale]/quiz/` 下的每個 `page.tsx`，本頁包含在內（tasks 1.2 確認）。

## Impact

- **產品程式碼**（`nextjs-pickball/` 下）：新增 `lib/quiz/score-call/{question,session,storage}.ts`、`components/quiz/{ScoreCallDrill,ScoreCallResult}.tsx`、`app/[locale]/quiz/score-call/{page,ScoreCallClient}.tsx`；修改 `app/[locale]/quiz/page.tsx`、`components/guide/ScoringSection.tsx`、`i18n/seo.ts`、`i18n/page-metadata.ts`、`messages/{zh-TW,en}.json`（各 42 個 key）、`CLAUDE.md`
- **測試**：新增 8 個單元測試檔（29 個 it）、helper `tests/helpers/seeded-random.ts` 與 `tests/e2e/helpers/score-call.ts`、2 個 E2E 檔；修改 4 個既有測試檔與首頁中文快照（逐項列在 design「授權修改的既有測試」）
- 網站地圖由 34 個網址變 36 個
- 測驗相關的四種頁面共用 `quiz` 翻譯範圍，每頁 HTML 會多帶本練習的文案
- 沒有新相依、資料庫變更或 **BREAKING** 變更；後端與核心套件不改
