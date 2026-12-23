# Design: warn-guests-about-idle-data-loss

## Context

- 官方文件列出的刪除範圍包含 LocalStorage，互動只算點擊、輕觸與鍵盤輸入，捲動不算；主畫面網頁 App 不受影響。
- 天數以有使用 Safari 的日子計算，實際何時刪除因人而異，所以文案寫「可能」。

## Goals

- 訪客在資料消失前就知道，並有兩個可行的做法。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：只在會發生的瀏覽器顯示

Android 與電腦版 Chrome 沒有這項刪除，顯示了只是干擾。iPhone 與 iPad 上的瀏覽器幾乎都用 WebKit；官方沒有逐一說明 Safari 以外的 App，保守地一律視為會刪除。iPad 預設送出 Mac 的 User-Agent，以觸控點數分辨。認不得的瀏覽器不顯示。

### D2：放在參賽者頁、名單上方

名單是最難重建的資料，也是主揪每次都會看的頁面。名單為空時不顯示；此時可能仍有歷史，但這種情況少見，影響也小。

### D3：不能關閉

要記住「已關閉」就得寫進同一個會被清掉的儲存空間。提示只有兩三行，不擋操作。

### D4：本機備援不顯示

那時畫面底部已有常駐提示說明資料只在這台裝置，而且使用者有雲端資料。

### D5：備份在前，登入在後，App 內建的瀏覽器不提供登入

登入連結要等 session 回應才出現，放後面才不會讓正要點備份的人點錯。文字寫明登入後還要匯入。在 LINE 內不能用 Google 登入，改到 Safari 登入後那裡沒有這份名單，所以只留備份。

### 審查處置（2026-12-24）

critical 0、warning 4、suggestion 6，全部處理：登入連結的文字、順序與 LINE 例外；補上主畫面 App、iPad、讀取中、等待資料的測試；E2E 固定為可登入並量兩個連結；更正天數的說明與保守推定。

## 文案

| key | zh-TW | en |
|---|---|---|
| `players.idleStorage.message` | 名單和歷史只存在這個瀏覽器。在 iPhone、iPad 或 Safari 上，超過 7 天沒有點按或輸入，瀏覽器可能會把它們清掉。 | Your roster and history are saved only in this browser. On iPhone or iPad, or in Safari, the browser may delete them after 7 days without a tap, click, or typing on this site. |
| `players.idleStorage.backup` | 匯出備份 | Export a backup |
| `players.idleStorage.signIn` | 登入後匯入雲端 | Sign in, then import |

沒有新術語。

## Risks

- [Risk] 天數或規則改變 → Mitigation：前端 `CLAUDE.md` 記下來源，改版時核對。
- [Risk] 登入後以為名單會自動搬上去 → Mitigation：連結寫明「登入後匯入雲端」；登入後會到首頁，回到參賽者頁或對戰頁才看得到匯入提示。登入後回到原頁屬於 auth 的行為，另案處理。
- [Risk] 雲端已有資料時無法匯入本機名單 → Mitigation：匯出備份排在前面，備份檔可以附加到雲端。
- [Risk] LINE 內能否下載備份檔未驗證 → Mitigation：列入實機確認；不能下載時另案改用系統分享。
