# Design: adopt-2027-rulebook

## Context

- 2026 年版沒有規定「沒有報分就發球」怎麼處理；6.C 只要求報完才能發球，6.C.1 規定報分到一半就發球是犯規。2027 年版新增 6.G。
- 使用者 2026-12-07 曾裁決這句暫不處理，2026-12-24 改為採用 2027 年版。
- 官方變更文件標示 Final Edition - December 2026；媒體報導 2027-01-01 生效，規則書內沒有寫日期。使用者知道這一點並決定先採用。

## Goals

- 三處說法一致，且與爭議頁相同。
- 站上只有一個規則書版次。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：把兩種情況分開寫

「邊報分邊發球」仍是犯規（6.C.1），「完全沒有報分」不是（6.G）。只刪掉舊句子會讓人以為兩者都沒關係，所以犯規清單改列前者。

### D2：期限寫「對方回發球前」

6.G 的條件是回發球擊出前，而且球還沒有成為死球。發球直接掛網或出界時球已經結束，結果照算，由「沒有人喊停，結果照算」涵蓋，不另外寫死球。

### D3：規格名稱不帶年份

規則書每年改版。Requirement 名稱去掉年份，版次只寫在本文。

### D4：核對範圍

以程式比對兩版條文：站上指南、速查表與既有 25 題引用的規則（場地、發球站位與揮拍、計分、發球輪轉、雙彈跳、廚房與動量、碰網、球打到人、壓線、落地得分制）在 2027 年版內容相同或只改用詞。只有「沒有報分的發球」需要修改。落地得分制在 2027 年版仍屬暫行，全國錦標賽與雙敗淘汰制的雙打仍不採用（15.C.2 另列 Golden Ticket 賽事，站上寫「部分賽事不得採用，例如…」，仍正確）。

## 文案

| key | zh-TW | en |
|---|---|---|
| `guide.scoring.calloutRule` | 發球前要先報完比分，邊報分邊發球是犯規。完全沒有報分就發球不算犯規：對方回發球前，任何人都可以喊停，報分後重打；沒有人喊停，這一球的結果照算。 | Finish calling the score before you serve; serving while the score is still being called is a fault. Serving without calling it at all is not a fault: anyone can stop play before the return is hit, and the rally is replayed after the score is called. If no one stops play, the result stands. |
| `guide.fouls.serveFaults（最後一項）` | 邊報分邊發球 | serving while the score is still being called |
| `cheatsheet.intro` | 依 USA Pickleball 2027 年版規則書簡化 | Simplified from the 2027 USA Pickleball rulebook |
| `cheatsheet.faultsCall` | 邊報分邊發球（完全沒報不算犯規，對方回發球前喊停就重打） | Serving while the score is still being called (not calling it at all is not a fault; stop play before the return and replay) |
| `rulings.noScoreCall.question` | 沒有報分就發球，算犯規嗎？ | Is it a fault to serve without calling the score? |
| `rulings.noScoreCall.answer` | 不算。對方回發球前喊停，就報分重打。 | No. If anyone stops play before the return is hit, call the score and replay the rally. |
| `rulings.noScoreCall.reason` | 沒有人喊停，打完的結果照算。對方回發球之後才為了沒報分喊停，是喊停的人犯規。報分報到一半就發球，則是發球方犯規。 | If no one stops play, the result stands. Stopping play for this after the return is a fault on the player who stopped. Serving while the score is still being called is a fault on the server. |

`guide.fouls.serveFaults` 與 `cheatsheet.intro` 只替換表中的片段，其餘不變。`rulings` 新條目的錨點為 `no-score-call`，條號 `6.C.1, 6.G`，排在「重打還是繼續打」的第三條。

## 新增翻譯用語

無。

## 既有測試

- 首頁中文快照因兩句改寫而更新，差異只限這兩句。
- 爭議頁測試的條目表加一列。

## Risks

- [Risk] 2027 年版生效前上線，和現行版次不同 → Mitigation：頁面寫明版次；2026 年版對這個情況沒有規定，新說法不與它衝突。
- [Risk] 速查表多一行而印成兩頁 → Mitigation：既有的列印 E2E 檢查 A4 與 Letter 為一頁。
