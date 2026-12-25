# Design: explain-separate-home-screen-data

## Context

- `lib/idle-storage-deletion.ts` 已能分辨使用 WebKit 的裝置與是否由主畫面開啟，參賽者頁已有同樣位置的閒置資料提示；兩者條件互斥（名單有無、是否由主畫面開啟）。

## Goals

- 讓人知道名單沒有不見，並知道怎麼搬過來。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：判定放在同一個模組

「會刪除閒置資料」與「主畫面資料分開」都取決於是不是 WebKit，所以共用同一份判定。

`navigator.standalone` 與 `display-mode` 任一成立就算由主畫面開啟。WebKit 的 `display-mode` 取自 manifest，沒有時固定回報 `browser`（[原始碼](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/css/query/MediaQueryFeatures.cpp)），而本站刻意不提供 manifest，只看它在真機上不會成立。前一個 change 的閒置資料提示有同樣問題，一併修正。

### D2：文案用「如果之前建過名單」

網頁 App 無法知道瀏覽器裡有沒有名單，第一次來的人也會看到，不能說成一定有；太久沒用瀏覽器版時名單也可能已被清掉，所以寫「儘早」，不寫「還在」。

### D3：等登入狀態確認後才顯示

加到主畫面時會複製 cookie、不複製 localStorage（[WebKit](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/)），所以已登入的人第一次開啟時沒有上次登入提示，會先被當成訪客。等確認後再顯示，才不會對他們閃過錯誤的說明。代價是說明晚一點出現，會把下方的空白狀態往下推一次。

## 文案

| key | zh-TW | en |
|---|---|---|
| `players.homeScreen.message` | 從主畫面開啟時，資料和瀏覽器分開保存。如果之前在瀏覽器建過名單，請儘早在那裡匯出 JSON 備份，再到這裡匯入。 | When opened from the Home Screen, this site keeps its data separate from your browser. If you made a roster in your browser before, export a JSON backup there soon, then import it here. |
| `players.homeScreen.restore` | 匯入備份 | Import a backup |
| `players.homeScreen.signIn` | 已有帳號？登入 | Have an account? Sign in |

沒有新術語。

## Risks

- [Risk] iOS 26 沒有 manifest 的網頁 App，`navigator.standalone` 是否為 true 沒有實機驗證 → Mitigation：這是說明會不會出現的前提，列為 iPhone 實機確認的第一項；不成立時只是不顯示，不影響其他功能。
- [Risk] 由主畫面開啟時的下載與選檔行為無法自動驗證，尤其 `downloadTextFile` 觸發下載後立刻釋放網址，iPhone 詢問是否下載時可能已失效（既有行為） → Mitigation：列入 iPhone 實機確認。
- [Risk] 網頁 App 內以 Google 登入的來回未驗證 → Mitigation：導覽列本來就有同一個登入入口，風險沒有增加；一併列入實機確認。

### 審查處置（2026-12-25）

critical 1、warning 4、suggestion 6，全部處理：判定改用 `navigator.standalone` 並先補真紅燈（D1）；測試改以真實訊號模擬；文案不再斷言名單還在（D2）；登入狀態確認前不顯示（D3）；範圍縮為 iPhone 與 iPad；其餘為文案與文件更正。
