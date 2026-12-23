# Test Plan: return-to-matchmaker-after-sign-in

> 路徑皆在 `nextjs-pickball/` 下。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| auth | 對戰分配頁的登入網址可還原成原頁 | 產生與解析來源頁 | 往返 | 契約 | unit |
| auth | 不在清單內的來源一律回首頁 | 產生與解析來源頁 | 站外、前綴、不存在 | 安全 | unit |
| auth | 帳密登入後回到來源頁 | 測試帳號登入後回到原頁 | replace 參數 | 主要行為 | unit |
| auth | Google 登入的導回網址依語系帶上來源頁 | Google 登入帶上來源頁 | 兩個導回網址 | 正式站的登入方式 | unit |
| site-navbar | 只有對戰分配頁的登入連結帶上來源頁 | 對戰分配頁的登入連結帶上來源頁 | href | 入口 | unit |
| auth | startGoogleSignIn 導向前寫入上次登入提示，失敗時不寫入 | 導向 Google 前寫入提示 | 導向當下的提示 | 避免閃現舊名單 | unit |
| auth | sign-in/social 接受帶語系與來源頁的導回網址 | Google 登入帶上來源頁 | 200 | regression guard（後端行為既有） | unit（後端） |
| player-roster | 訪客在 iPhone 上看到資料可能被清掉的提示 | 訪客看到提示 | href | 入口 | unit |
| auth | 訪客由參賽者頁登入後回到原頁並看到匯入提示 | 訪客登入後看到匯入名單的提示 | 網址、提示 | 完整流程 | e2e |

## Coverage gaps

- 真的 Google 登入來回：本機沒有 Google 用戶端，上線後以手機確認一次
