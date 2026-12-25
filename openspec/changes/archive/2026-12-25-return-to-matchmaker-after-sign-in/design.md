# Design: return-to-matchmaker-after-sign-in

## Context

- 登入入口有兩個：導覽列的帳號圖示，以及參賽者頁的閒置資料提示。登入方式有兩種：Google（離站再導回）與本機測試帳號（站內換頁）。
- 後端（better-auth）只接受同源相對路徑作為導回網址，且容許查詢字串；`/en/login?from=/matchmaker/players` 符合它的格式檢查。失敗時它會在網址後加上 `&error=…`。

## Goals

- 登入後不必自己走回去，並看得到匯入提示。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：放在網址，不存 sessionStorage

重新整理、離站到 Google 再回來都還在，也看得出會去哪裡，不需要清除時機。

### D2：只接受固定清單

`from` 由網址帶入，任何人都能改。只接受與五個對戰分配頁完全相同的值，就不會被用來導向站外，也不必處理各種編碼寫法。清單沿用 `lib/matchmaker/section-nav.ts`，新增子頁時自動納入。

### D3：在瀏覽器讀 `window.location.search`

`LoginForm` 等 session 回應後才顯示內容，那時一定在瀏覽器，與同一處讀 `navigator.userAgent` 相同。用 `useSearchParams` 會讓靜態頁需要 Suspense 外框。

### D4：導向 Google 前先寫入上次登入提示

Google 登入後是整頁載入。沒有提示時，session 回應前會當成訪客：先顯示並可操作本機名單，接著名單消失。以前落在首頁，沒有名單可閃，這個 change 讓它出現在對戰分配頁。先寫入既有的提示，等待期間就顯示「正在載入資料…」。

代價：中途放棄 Google 登入的人，下一次載入會先短暫顯示等待中，session 回應後恢復並清除提示。

### D5：MODIFIED 四段過長的既有 Requirement

三段登入與一段導覽列的 Requirement 原本就超過 500 字，MODIFIED 必須貼全文，所以 `openspec validate --strict` 會有 4 個「本文過長」的 WARNING、0 個 ERROR，不帶 `--strict` 則通過。沿用 `spec-hygiene` 的例外：改用 ADDED 會讓主 spec 留下「一律回首頁」的矛盾句子，拆分既有 Requirement 則超出範圍。

沒有新增文案，也沒有新術語。

## Risks

- [Risk] 登入後回到對戰分配頁時，先閃過本機資料再切成雲端 → Mitigation：Google 登入見 D4；測試帳號登入先等 `refresh()` 完成才換頁。
- [Risk] 日後 better-auth 收緊導回網址的規則 → Mitigation：後端測試以帶語系與來源頁的網址呼叫，升級時會轉紅。

### 審查處置（2026-12-24）

critical 0、warning 1、suggestion 5：導回後閃現本機資料（D4）、`CLAUDE.md` 的句子、規格的適用範圍、後端的 regression guard 與引用數字都已處理；已登入時的「回首頁」連結列入「不做」。
