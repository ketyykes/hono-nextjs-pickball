# Design: guide-sign-in-from-in-app-browser

## Context

- `LoginForm` 在 session 載入完成前不輸出內容，提示因此只在瀏覽器端渲染，可直接讀 `navigator.userAgent`，不會有 hydration 不一致。
- LINE 一般內建瀏覽器的 User-Agent 結尾為 `Safari Line/15.12.1`（iOS 實例，[Classmethod](https://dev.classmethod.jp/articles/liff-vs-line-inappbrowser-user-agent/)）。Facebook 為 `FBAN/`、`FBAV/`、`FB_IAB/`，Instagram 為 `Instagram <版本>`（[HackerNoon](https://hackernoon.com/how-to-detect-instagram-facebook-and-tiktok-in-app-browsers)）。Android WebView 帶 `; wv)`。

## Goals

- 使用者在按下去失敗之前，就知道該怎麼做。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：提示放在 Google 按鈕上方，按鈕保留

User-Agent 可能誤判，App 也可能改版。隱藏按鈕會把誤判的人鎖在外面。

### D2：LINE 用連結，其他 App 只寫說明

`openExternalBrowser=1` 是 LINE 專屬參數。官方寫「適用於從 LINE 開啟的所有網址」，LIFF 應用除外（本站不是），但沒有明說頁面內的連結，因此附上手動方法，並列入實機確認。

連結用一般的 `<a>` 做整頁導覽：站內 `Link` 是 client 端換頁，App 不會看到新網址。

### D3：告知資料不會帶過去

本機資料存在各瀏覽器自己的儲存空間。換到手機瀏覽器會看到空的名單，要先講清楚，不讓人以為資料不見了。App 可能自行清除內建瀏覽器的資料，所以只說切換不會刪除，不保證一直都在。

### D4：其他 App 的說明用「可能」

Google 封鎖內嵌瀏覽器是通則，但只有 LINE 有官方說明，其他 App 沒有逐一查證。

## 文案

以下 key 都在 `login` 下。

| key | zh-TW | en |
|---|---|---|
| `inAppLine` | LINE 內建的瀏覽器不能使用 Google 登入，請改用手機的瀏覽器開啟這一頁。 | Google sign-in doesn't work in LINE's built-in browser. Open this page in your phone's browser instead. |
| `inAppOther` | 這個 App 內建的瀏覽器可能無法使用 Google 登入，請從 App 的選單選擇用瀏覽器開啟，再登入。 | Google sign-in may not work in this app's built-in browser. Use the app's menu to open this page in your phone's browser, then sign in. |
| `openInBrowser` | 用瀏覽器開啟 | Open in browser |
| `openInBrowserFallback` | 沒有跳出瀏覽器時，請從 LINE 的選單選擇用瀏覽器開啟。 | If your browser doesn't open, use LINE's menu to open this page in it. |
| `inAppDataNotice` | 改用手機的瀏覽器後，看不到在這個 App 裡建立的名單與紀錄，但它們不會因此被刪除。 | After you switch, you won't see the rosters and records you created in this app, but switching doesn't delete them. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 內建的瀏覽器（App） | built-in browser |

### 審查處置（2026-12-24）

critical 0、warning 3、suggestion 8，全部處理：

- 補上 Android 的 LINE 與 Messenger 樣本、說明與按鈕的順序及描述關係；資料說明改寫。
- 從 Google 返回後按鈕一直停用是既有問題，正好影響忽略提示的人，在這裡一併修正。
- 漏判範圍、LIFF 例外、實機確認與術語表追加補進文件。

## Risks

- [Risk] 頁面內的連結不會讓 LINE 跳出 → Mitigation：附手動方法；實機確認。
- [Risk] iOS 上只認得 LINE、Facebook、Messenger、Instagram，其他 App 會漏判 → Mitigation：維持現狀，不影響登入。
- [Risk] LINE 改變 User-Agent → Mitigation：辨識不到時維持現狀，不影響登入。
