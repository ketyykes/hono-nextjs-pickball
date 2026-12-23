# Proposal: add-error-pages-and-landmarks

## Why

頁面出錯時，訪客現在看到的是框架內建的英文畫面「This page couldn't load」，中文訪客不知道怎麼辦，也回不了首頁。另外，報讀器與鍵盤使用者缺少基本的頁面結構：

- `app/` 下沒有 `error.tsx` 與 `global-error.tsx`（已查證）。
- 首頁、計分板、即時看板沒有 `main`；計分板、登入、互動體驗沒有 `h1`。計分板兩者都缺。
- 沒有「跳到主要內容」，鍵盤使用者每一頁都要先走過導覽列的八個項目。
- 手機寬度下，左上角的標誌連結沒有名稱（報讀器只念「連結」），可點範圍只有 16×16px。

依據是本站自己的量測（`~/pickball-e2e-resume/research/round-3.json` 角度 C，Chromium 與 WebKit，中英文 12 頁）與程式碼查證，沒有外部流量數字可引用。這是品質修正，**不預期會明顯增加訪客**。

## What Changes

- **頁面錯誤頁**：頁面內容出錯時，保留導覽列，以目前語系顯示說明、「重試」與「回首頁」，版面沿用 404 頁。
- **全站錯誤頁**：連導覽列或文件外殼都出錯時，顯示一份獨立的文件，中英文並列（此時無法可靠取得語系）。
- **頁面結構**：首頁、計分板、即時看板的內容改放在 `main`；計分板、登入、互動體驗補上僅供報讀器的 `h1`。畫面外觀不變。
- **跳到主要內容**：每一頁按第一次 Tab 就出現，按下後焦點移到 `main`，不被固定導覽列蓋住，也不改網址。
- **標誌連結**：以品牌名稱作為無障礙名稱，點擊範圍擴大到約 36×44px，排版不動。
- 新增 6 個翻譯 key，兩語系同 key。不新增相依；沒有 **BREAKING** 變更。

不做：錯誤回報服務；`loading.tsx`；改 404 行為；改首頁既有標題層級與錨點；改導覽列排版與連結數；內部診斷頁 `/health` 的 `h1`；對戰分配頁在資料載入中暫時沒有 `h1` 的既有設計。

## Capabilities

### New Capabilities

- `site-error-pages`：頁面錯誤頁與全站錯誤頁的內容、語系與恢復方式。
- `site-page-structure`：每個公開頁的 `main` 與 `h1`、跳到主要內容。

### Modified Capabilities

- `site-navbar`：ADDED「標誌連結的名稱與點擊範圍」。
- `i18n`：MODIFIED「client 元件只收到所需的 namespace」，`shell` 範圍加入 `errorPage`。
- `tour-experience`：MODIFIED「互動體驗的英文語系呈現」，中文逐字不變的例外加上僅供報讀器的 `h1`。

評審建議把頁面結構分成五份 capability 各加一條。這裡集中成 `site-page-structure` 一份（做法同 `fix-contrast-and-dark-mode-leak` 的 `site-appearance`），規則相同就只寫一次。

**同名衝突**：
- `i18n`「client 元件只收到所需的 namespace」：`add-player-type-quiz` 也改這條（`quiz` 範圍的傳入位置），本 change 以它的 delta 為底，只再加 `errorPage` 與一個情境。其他未封存的 change 都沒有改這條。
- `tour-experience`「互動體驗的英文語系呈現」：現文以 `add-next-step-and-live-share-entry` 的 delta 為準。`improve-tour-two-bounce-and-landscape` 排在本 change 之後，以本 change 的 delta 為底再改。

## Impact

路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**
  - 新增 `app/[locale]/error.tsx`、`app/global-error.tsx`、`app/global-error-messages.json`、`components/layout/ErrorPanel.tsx`、`components/layout/{SkipToContentLink.tsx,content-anchor.ts}`
  - 修改 `app/site-document.tsx`、`app/globals.css`、`app/[locale]/page.tsx`、`app/[locale]/live/page.tsx`、`app/[locale]/scoreboard/page.tsx`、`app/[locale]/login/page.tsx`、`app/[locale]/tour/page.tsx`、`components/layout/SiteNavbar.tsx`、`i18n/client-namespaces.ts`、`messages/zh-TW.json`、`messages/en.json`
- **測試**
  - 調整既有 E2E 的量測：`tests/e2e/i18n/matchmaker-data.spec.ts`（排除標誌的偽元素）
  - 新增單元測試 5 檔；既有 3 檔各加 1 個 it；共 18 個新 it
  - 更新 1 個快照（`/tour` 多一個 `h1` 的文字）
  - 新增 E2E 2 檔、5 個 test（只在 `i18n` project 執行）
- **文件**：`nextjs-pickball/CLAUDE.md` 兩處
- **不動**：後端、核心套件、資料庫、部署設定、`package.json`、`i18n/hardcoded-han-allowlist.ts`
- **相依**：排在 `fix-contrast-and-dark-mode-leak`（使用它的全站焦點框，並與它同樣修改 `SiteNavbar.tsx`、`globals.css`）與 `add-player-type-quiz`（`i18n` 的底稿）之後。`page-structure.spec.ts` 的網址取自網站地圖，之後的 `add-score-call-drill` 會自動納入。`improve-quiz-answer-feedback-a11y`、`add-share-preview-and-search-metadata` 已在現有程式碼中。
- **已知限制**：全站錯誤頁在開發模式會被除錯視窗蓋住，真實畫面以 preview 驗證。沒有做真機報讀器測試。
