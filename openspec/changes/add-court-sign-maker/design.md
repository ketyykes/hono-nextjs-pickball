# Design: add-court-sign-maker

## Context

- 站上已有伺服器端產生的 QR code（`PageQrCode`）、列印按鈕（`PrintButton`）與集中在 `globals.css` 的列印樣式。

## Goals

- 主揪或球館人員一分鐘內印出一張看得清楚的告示。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：預覽就是告示

畫面上的告示與印出來的是同一個元素，列印時隱藏其他部分並放大字級。不另做一份只在紙本出現的內容，才不會兩邊不同步。

### D2：只給三個選項和一行補充

選項是各球場真正不同的地方：打完怎麼換人、連打上限、一局幾分。其他五條是共通做法，與第一次去臨打頁的說法一致。特殊規定寫在補充，上限 60 字，超過可能印到第二張。

### D3：不保存

告示印好就用很久，不需要記住上次的選項；也因此可以由伺服器直接渲染。

### D4：QR code 指向第一次去臨打頁

看告示的人要的是排隊的說明，不是這個產生器。QR code 由伺服器產生後以元件傳入，瀏覽器不必下載產生 QR code 的程式。網址不印 `https://`，手打比較短。

### D5：「打到幾分」都寫贏 2 分

三種分數都是要贏 2 分才結束，與指南一致。有時間限制的球場可以寫在補充。

### 審查處置（2026-12-29）

critical 0、warning 3、suggestion 5，全部處理：

- warning：贏的留場補上換下兩個人與連打滿之後要下場；QR code 的指向以逐格比對測試；字級放大，條列為 30px、標題 56px、QR code 11rem，仍印成一頁。
- suggestion：英文入口文字改寫；更新列印樣式的註解；E2E 補查選項已隱藏，並加測 60 個不可斷行的寬字元。tasks 於驗收時勾選。

## 文案

| key | zh-TW | en |
|---|---|---|
| `courtSign.metaTitle` | 匹克球臨打告示：選好規則就能列印 \| 匹克球指南 | Printable Pickleball Open Play Sign \| Pickleball Guide |
| `courtSign.metaDescription` | 選四上四下或贏的留場、一局打幾分，印成一張 A4 貼在球場。附 QR code，第一次來的人掃了就知道怎麼排隊。免費，不用登入。 | Pick how players rotate and how many points you play to, then print a one-page sign for your courts. A QR code shows first-timers how the line works. Free, with no sign-in. |
| `courtSign.heading` | 臨打告示 | Open Play Sign |
| `courtSign.intro` | 選好你們球場的做法，印成一張紙貼在場邊，就不用每次重講。 | Choose how your courts run, then print one page and post it courtside. No more explaining it every time. |
| `courtSign.entryLink` | 現場要排隊？印一張臨打告示 | Managing a paddle queue? Print an open play sign |
| `courtSign.rotation` | 打完怎麼換人 | After each game |
| `courtSign.fourOff` | 四上四下 | Four on, four off |
| `courtSign.winnersStay` | 贏的留場 | Winners stay |
| `courtSign.maxGames` | 最多連打幾局 | Most games in a row |
| `courtSign.points` | 一局幾分 | Points per game |
| `courtSign.pointsOption` | {count} 分 | {count} points |
| `courtSign.note` | 補充一行（可不填） | Extra line (optional) |
| `courtSign.noteExample` | 例如：週三晚上是新手場 | e.g. Wednesday nights are for beginners |
| `courtSign.print` | 列印 | Print |
| `courtSign.printBlocked` | 無法開啟列印，請改用瀏覽器選單的「列印」。 | Couldn't open the print window. Use Print in your browser's menu instead. |
| `courtSign.previewLabel` | 告示預覽 | Sign preview |
| `courtSign.signTitle` | 臨打排隊方式 | How Open Play Works |
| `courtSign.stepQueue` | 把球拍放進球拍架，或照順序排在場邊。一人放一支。 | Put your paddle in the rack or line it up courtside. One paddle per person. |
| `courtSign.stepEnter` | 有空位時，從排最前面的人開始上場。 | When a spot opens, the next in line plays. |
| `courtSign.stepGame` | 一局打到 {points} 分，要贏 2 分。 | Play one game to {points}, win by 2. |
| `courtSign.stepFourOff` | 打完四個人都下場，換下四個人。 | All four players come off, and the next four go on. |
| `courtSign.stepWinnersStay` | 輸的兩個人下場，換下兩個人。贏的留下來，拆開搭檔；連打滿 {count} 局也要下場。 | The losing pair comes off, and the next two go on. The winners stay but split up. After {count} games in a row, come off too. |
| `courtSign.stepAgain` | 還想打，就把球拍放到隊伍最後面。 | Want to play again? Put your paddle at the back of the line. |
| `courtSign.stepNoWait` | 沒有人在等，就可以繼續打。 | If no one is waiting, keep playing. |
| `courtSign.scan` | 第一次來？掃這裡看怎麼排隊和輪替 | First time here? Scan to see how the line works |
| `courtSign.qrLabel` | 第一次去臨打頁的 QR code | QR code for the first open play page |
| `tools.courtSign.name` | 臨打告示 | Open play sign |
| `tools.courtSign.text` | 選好換人方式和分數，印成一張貼在場邊。 | Choose the rotation and score, then print one page to post courtside. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 臨打告示 | open play sign |

## Risks

- [Risk] 球館有自己的規定，自行張貼會造成混亂 → Mitigation：說明寫「你們球場的做法」；內容不冒用球館或協會名義。
- [Risk] 某些瀏覽器的預設邊界較大而印成兩張 → Mitigation：以 1 公分邊界與內容最多的情況測試，並列入真機確認。
