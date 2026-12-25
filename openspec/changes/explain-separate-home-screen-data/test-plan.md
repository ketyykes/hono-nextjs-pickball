# Test Plan: explain-separate-home-screen-data

> 路徑皆在 `nextjs-pickball/` 下。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| player-roster | iPhone 與 iPad 由主畫面開啟時資料分開保存 | 判定資料是否與瀏覽器分開 | 各裝置 | 判定規則 | unit |
| player-roster | 由主畫面開啟且名單為空時說明原名單在瀏覽器裡 | 名單為空時看到說明 | 文案、連結 | 主要行為 | unit |
| player-roster | 名單為空、等待資料、已登入、本機備援、主畫面 App 或其他瀏覽器時不顯示 | 沒有 manifest 的主畫面 App 不顯示閒置資料提示 | 不存在 | 判定訊號 | unit |
| player-roster | 名單不為空、以瀏覽器開啟、Android、登入狀態未確認、本機備援或已登入時不顯示 | 不需要說明的情況 | 不存在 | 避免誤導 | unit |
| player-roster | 由主畫面開啟的說明不溢出，匯入連結可到達資料頁 | 窄螢幕的說明 | 版面、導覽 | 版面 | e2e |

## Coverage gaps

- 真正由主畫面開啟：測試都假設 `navigator.standalone` 為 true，沒有 manifest 的網頁 App 在 iOS 26 是否成立，須以 iPhone 實機確認
