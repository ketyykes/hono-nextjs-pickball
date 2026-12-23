# Test Plan: guide-sign-in-from-in-app-browser

> 路徑皆在 `nextjs-pickball/` 下。`in-app-browser.test.ts` 為整檔載入失敗，`LoginForm.in-app.test.tsx` 前兩個 it 為斷言失敗，皆是真紅燈；最後一個 it 與審查後補的 LINE Android、Messenger 樣本加入即綠（regression guard），其餘審查後補的斷言先看到失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| auth | 辨識 LINE 與其他內嵌瀏覽器，一般瀏覽器不誤判 | 辨識內嵌瀏覽器 | 十一種字串 | 誤判會打擾一般使用者 | unit |
| auth | 在 LINE 內提示改用瀏覽器，並提供開啟連結 | 在 LINE 內開啟 | 文字、連結、按鈕 | 主要情境 | unit |
| auth | 在其他 App 內只顯示說明，不提供開啟連結 | 在其他 App 內開啟 | 文字、無連結 | 參數只有 LINE 認得 | unit |
| auth | 由上一頁快取返回時，Google 按鈕恢復可用 | 從 Google 返回 | 按鈕 | 失敗後要能再試 | unit |
| auth | 一般瀏覽器、沒有 Google 登入或已登入時不提示 | 不需要提示 | 沒有提示 | regression guard | unit |
| auth | LINE 內的登入頁提示改用瀏覽器且不溢出 | 手機版面 | 高度、寬度、網址 | 版面只有瀏覽器算得出來 | e2e |

## 既有測試涵蓋（regression guard）

- 登入表單的四個既有測試檔與 `tests/e2e/i18n/login.spec.ts`，零修改

## Coverage gaps

- iPhone 與 Android 的 LINE 實際是否跳出瀏覽器：須由人確認
