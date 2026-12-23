# Design: warn-guests-about-idle-data-loss

## Context

- 官方文件列出的刪除範圍包含 LocalStorage，互動只算點擊、輕觸與鍵盤輸入，捲動不算；主畫面網頁 App 不受影響。
- 文件沒有說明天數是日曆天還是使用 Safari 的天數，所以文案寫「可能」。

## Goals

- 訪客在資料消失前就知道，並有兩個可行的做法。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：只在會發生的瀏覽器顯示

Android 與電腦版 Chrome 沒有這項刪除，顯示了只是干擾。iPhone 與 iPad 上的瀏覽器幾乎都用 WebKit，一律視為會刪除。iPad 預設送出 Mac 的 User-Agent，以觸控點數分辨。認不得的瀏覽器不顯示。

### D2：放在參賽者頁、名單上方

名單是最難重建的資料，也是主揪每次都會看的頁面。名單為空時沒有東西可以損失，不顯示。

### D3：不能關閉

要記住「已關閉」就得寫進同一個會被清掉的儲存空間。提示只有兩三行，不擋操作。

### D4：本機備援不顯示

那時畫面底部已有常駐提示說明資料只在這台裝置，而且使用者有雲端資料。

## 文案

| key | zh-TW | en |
|---|---|---|
| `players.idleStorage.message` | 名單和歷史只存在這個瀏覽器。在 iPhone、iPad 或 Safari 上，超過 7 天沒操作這個網站，瀏覽器可能會把它們清掉。 | Your roster and history are saved only in this browser. On iPhone, iPad, or Safari, the browser may delete them after 7 days without using this site. |
| `players.idleStorage.signIn` | 登入改存雲端 | Sign in to save to the cloud |
| `players.idleStorage.backup` | 到資料頁匯出備份 | Export a backup on the Data page |

沒有新術語。

## Risks

- [Risk] 天數或規則改變 → Mitigation：前端 `CLAUDE.md` 記下來源，改版時核對。
- [Risk] 登入後以為名單會自動搬上去 → Mitigation：登入後參賽者頁已有「匯入本機資料」的提示，接得上。
