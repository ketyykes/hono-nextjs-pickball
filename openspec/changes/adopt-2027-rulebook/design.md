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

6.G 的條件是回發球擊出前，而且球還沒有成為死球，以先發生者為準。發球掛網或出界時球已經結束，發球員不能再以沒報分為由要求重打，所以指南與爭議頁都寫明「已經結束就照算」。可以喊停的是場上任何球員，不限接球方。速查表空間有限，只寫回發球前。

### D3：規格名稱不帶年份

規則書每年改版。Requirement 名稱去掉年份，版次只寫在本文。

### D4：核對範圍

以程式比對兩版條文，並逐項看過官方變更清單：站上指南、速查表與題庫引用的規則（場地、發球站位與揮拍、計分、發球輪轉、雙彈跳、廚房與動量、碰網、球打到人、壓線）在 2027 年版內容相同或只改用詞。需要修改的有兩處：

- 沒有報分的發球（6.G，新增）。
- 落地得分制：2026 年版 14.A 與 15.C.2 標題前有「(Provisional Rule)」，2027 年版已拿掉，只剩第一節簡介寫 provisionally approved；變更清單沒有列出這一項。站上改為只稱「選擇性規則」，兩種讀法都成立。雙敗淘汰制的雙打與全國錦標賽不採用仍正確。

2027 年版把球的規格移到 Equipment Standards Manual，規則書不再寫室內球孔洞較大；站上說法沒有錯，依據改為該手冊與品牌資料，文案不改。

## 文案

| key | zh-TW | en |
|---|---|---|
| `guide.scoring.calloutRule` | 發球前要先報完比分，邊報分邊發球是犯規。完全沒有報分就發球不算犯規：對方回發球前，任何球員都可以喊停，報分後重打；沒有人喊停，或這一球已經結束，結果照算。 | Finish calling the score before you serve; serving while the score is still being called is a fault. Serving without calling it at all is not a fault: any player can stop play before the return is hit, and the rally is replayed after the score is called. If no one stops play, or the rally is already over, the result stands. |
| `guide.fouls.serveFaults（最後一項）` | 邊報分邊發球 | serving while the score is still being called |
| `cheatsheet.intro` | 依 USA Pickleball 2027 年版規則書簡化 | Simplified from the 2027 USA Pickleball rulebook |
| `cheatsheet.faultsCall` | 邊報分邊發球（完全沒報不算犯規；對方回發球前，任何球員都可喊停重打） | Serving while the score is still being called (not calling it at all is not a fault; before the return, any player can stop play for a replay) |
| `rulings.noScoreCall.question` | 沒有報分就發球，算犯規嗎？ | Is it a fault to serve without calling the score? |
| `rulings.noScoreCall.answer` | 不算。對方回發球前，任何球員都可以喊停，報分後重打。 | No. Any player can stop play before the return is hit; then call the score and replay the rally. |
| `rulings.noScoreCall.reason` | 沒有人喊停，或發球已經出界、沒過網，結果都照算。對方回發球之後才為了沒報分喊停，是喊停的人犯規。報分報到一半就發球，則是發球方犯規。 | The result stands if no one stops play, or if the serve is already out or did not clear the net. Stopping play for this after the return is a fault on the player who stopped. Serving while the score is still being called is a fault on the server. |
| `guide.scoring.tip（拿掉一句）` | 單打與雙打皆可採用 | It can be used for singles and doubles |
| `guide.fouls.otherFaults（英文用詞）` | （不變） | distracting an opponent |
| `kitchenMyths 第 3 筆的 fact` | 球拍可以伸入上空截擊，只要你和身上、手上的東西都沒碰到廚房 | Your paddle can reach over it to volley, as long as neither you nor anything you wear or carry touches it |

`guide.fouls.serveFaults` 與 `cheatsheet.intro` 只替換表中的片段，其餘不變。`rulings` 新條目的錨點為 `no-score-call`，條號 `6.C.1, 6.G`，排在「重打還是繼續打」的第三條。

## 新增翻譯用語

無。

## 既有測試

- 首頁中文快照因四處改寫而更新，差異只限這四處。
- 爭議頁測試的條目表加一列。

## Risks

- [Risk] 2027 年版生效前上線，和現行版次不同 → Mitigation：頁面寫明版次；2026 年版對這個情況沒有規定，新說法不與它衝突。
- [Risk] 速查表多一行而印成兩頁 → Mitigation：既有的列印 E2E 檢查 A4 與 Letter 為一頁。

### 審查處置

獨立審查（opus）0 critical、5 warning、7 suggestion，全部處理：

- 補上「這一球已經結束就照算」；「對方回發球前喊停」會被讀成只有對方能喊，改為「任何球員都可以喊停」。
- 落地得分制拿掉「暫行規則」；球場示意圖的規格拿掉年份。
- 測驗頁描述仍寫 25 題，在 `expand-quiz-question-bank` 修正。
- 測驗規格補回「接球方贏得 rally 不得分」；爭議頁的規格直接列出 12 條，並以測試固定新條目的中英內容。
- 換版說明加上速查表、指南與題庫。
- 廚房迷思與英文 `hindering` 為既有的不準確說法，一併修正。
