# Design: add-award-maker

## Context

- 臨打告示頁已建立「預覽就是印出來的東西」的做法，列印樣式集中在 `globals.css`。

## Goals

- 一分鐘內印出一張可以頒的獎狀。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：獎項附一句賀詞

只有「冠軍」兩個字太空。每個獎項配一句話，與匹克球有關、善意、不取笑得獎人。自己寫的獎項沒有賀詞，不勉強套用。

### D2：名字可以留空

現場才知道誰得獎時，先印好再手寫。得獎人的位置固定有一條底線。

### D3：橫式，但直式也要能印

以具名的 `@page` 指定橫式，只影響這一頁。`page` 屬性設在 `body`：只設在 `main` 時，它前面的跳轉錨點屬於另一種頁面，會先多印一張空白的直式紙。Safari 不一定支援，頁面提示使用者自行改方向；直式也確保印成一頁。

### D4：不印網址

獎狀是給得獎人的紀念，印上網址像廣告。

### D5：不儲存、不送出

名字是個人資料，只留在畫面上，重新整理就消失，頁面說明也寫清楚。

### D6：下拉選單抽成共用元件

告示與獎狀都需要「標籤加原生下拉選單」，第二次用到時才抽出來。

### 審查處置（2026-12-29）

critical 2、warning 4、suggestion 5，全部處理：

- critical：會印成三張 → 依 D3 把 `page` 設在 `body`；年份多打一位時整頁當掉 → 沿用開團文的 `isCalendarDate`，不是真的日期就不顯示。
- warning：E2E 的直式改以樣式模擬；規格寫明以 1 公分邊界為準並縮小字級；列印樣式改用 `data-print` 選取；自己寫的名稱留空時改成底線，不留空標題。
- suggestion：五處英文改寫；加測其他頁面的列印方向。

## 文案

| key | zh-TW | en |
|---|---|---|
| `award.metaTitle` | 匹克球獎狀產生器：填名字就能列印 \| 匹克球指南 | Printable Pickleball Award Certificates \| Pickleball Guide |
| `award.metaDescription` | 冠軍、最佳搭檔、廚房守護者、撿球王，12 種獎項任選，也能自己寫。填上名字印成一張，球團活動就能頒獎。免費，不用登入。 | First Place, Best Partners, Kitchen Guardian, and more. Pick from 12 awards or write your own, add a name, and print. Free, with no sign-in. |
| `award.heading` | 獎狀產生器 | Award Maker |
| `award.intro` | 選獎項、填名字，印成一張就能頒獎。名字只留在你的裝置上，不會傳出去。 | Pick an award, add a name, and print. Names stay on your device. |
| `award.entryLink` | 打完要頒獎？印一張獎狀 | Handing out awards? Print a certificate |
| `award.award` | 獎項 | Award |
| `award.custom` | 自己寫 | Write your own |
| `award.customTitle` | 獎項名稱 | Award name |
| `award.customExample` | 例如：最佳開球獎 | e.g. Best First Serve |
| `award.recipient` | 得獎人 | Recipient |
| `award.recipientHint` | 留空就印出底線，可以手寫。 | Leave it blank to print a line you can write on. |
| `award.event` | 活動名稱（可不填） | Event (optional) |
| `award.eventExample` | 例如：週三夜間團年終賽 | e.g. Wednesday Night Year-End Cup |
| `award.date` | 日期（可不填） | Date (optional) |
| `award.print` | 列印 | Print |
| `award.printBlocked` | 無法開啟列印，請改用瀏覽器選單的「列印」。 | Couldn't open the print window. Use Print in your browser's menu instead. |
| `award.printHint` | 橫式比較好看。如果印成直的，在列印視窗把方向改成橫向。 | It looks best in landscape. If it comes out upright, switch the layout in the print window. |
| `award.previewLabel` | 獎狀預覽 | Certificate preview |
| `award.certificate` | 獎狀 | Certificate |
| `award.presentedTo` | 頒給 | Presented to |
| `award.championTitle` | 冠軍 | First Place |
| `award.championLine` | 今天的最後一分，由你拿下。 | You won the last point of the day. |
| `award.runnerUpTitle` | 亞軍 | Second Place |
| `award.runnerUpLine` | 只差一步，下次再戰。 | One step away. See you next time. |
| `award.thirdTitle` | 季軍 | Third Place |
| `award.thirdLine` | 站上頒獎台，實至名歸。 | A well-earned spot on the podium. |
| `award.partnersTitle` | 最佳搭檔 | Best Partners |
| `award.partnersLine` | 中間的球，從來不用喊。 | No one ever had to call the middle ball. |
| `award.kitchenTitle` | 廚房守護者 | Kitchen Guardian |
| `award.kitchenLine` | 短吊球再多，你都接得回來。 | You sent every dink right back. |
| `award.sportTitle` | 運動精神獎 | Best Sport |
| `award.sportLine` | 贏得漂亮，輸得也漂亮。 | Gracious in every win and every loss. |
| `award.rallyTitle` | 最長來回獎 | Longest Rally |
| `award.rallyLine` | 全場都停下來看你們打。 | The other courts stopped to watch. |
| `award.saveTitle` | 最佳救球 | Best Save |
| `award.saveLine` | 大家都以為那球沒了。 | Everyone thought that ball was gone. |
| `award.improvedTitle` | 進步最多 | Most Improved |
| `award.improvedLine` | 和第一次上場完全不一樣了。 | You've come a long way since day one. |
| `award.scoreTitle` | 報分最大聲 | Loudest Score Call |
| `award.scoreLine` | 隔壁場都知道現在幾比幾。 | Even the next court knew the score. |
| `award.ballFinderTitle` | 撿球王 | Top Ball Chaser |
| `award.ballFinderLine` | 跑最遠的，永遠是你。 | Always the one to chase it down. |
| `award.laughsTitle` | 笑聲最多 | Most Laughs |
| `award.laughsLine` | 有你在，輸球也開心。 | Losing is still fun when you're around. |
| `tools.award.name` | 獎狀產生器 | Award maker |
| `tools.award.text` | 12 種獎項任選，填上名字就能印。 | Pick from 12 awards, add a name, and print. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 獎狀 | certificate |
| 獎項 | award |

## Risks

- [Risk] 各瀏覽器的列印邊界不同而多出空白頁 → Mitigation：高度取紙張的 88%，以 1 公分邊界測試；列入真機確認。
- [Risk] 獎項不合口味 → 可以自己寫，清單也集中在一個檔案。
