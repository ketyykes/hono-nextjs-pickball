# Specification: match-history

## MODIFIED Requirements

### Requirement: 歷史頁的導覽入口

歷史頁 SHALL 可從 matchmaker 區段的既有導覽以連結抵達，SHALL NOT 只能靠手動輸入網址。

該入口 MUST 由本 capability 自行提供，SHALL NOT 修改 `site-navbar` 或對戰畫面 capability 的既有 requirement——全站 navbar 的 matchmaker 入口屬於其他 milestone 的職責範圍，並行變更同一條 requirement 會造成規格衝突（見 design Decision 6）。

`/matchmaker/history` MUST 可被直接開啟：路由不得相依於任何前一個畫面留下的記憶體狀態。

實作位於 `nextjs-pickball/app/[locale]/matchmaker/history/page.tsx` 與 matchmaker 區段的既有導覽。

#### Scenario: 可由 matchmaker 區段的連結進入歷史頁

- **WHEN** 於 matchmaker 區段點擊歷史紀錄連結
- **THEN** 進入 `/matchmaker/history` 並顯示歷史頁內容
- **驗收**：`nextjs-pickball/tests/e2e/specs/matchmaker-history.spec.ts`，test 名稱「可由對戰頁的連結進入歷史頁」

#### Scenario: 直接開啟網址即可載入歷史頁

- **WHEN** 直接在網址列輸入 `/matchmaker/history`
- **THEN** 歷史頁正常載入並顯示五個區間篩選
- **驗收**：`nextjs-pickball/tests/e2e/specs/matchmaker-history.spec.ts`，test 名稱「直接開啟 /matchmaker/history 可載入歷史頁」

---

### Requirement: 歷史頁唯讀消費既有紀錄

歷史頁 SHALL 只**讀取**歷史，SHALL NOT 寫入、修改、刪除或回寫任何歷史紀錄，亦 SHALL NOT 觸發評分更新或回合狀態變更。

**本機模式**下讀取來源為 `matchmaker:history:v1`（本 Requirement 以下各段）；**雲端模式**（`user-data-sync`「前端依 session 選擇儲存模式」）下讀取來源為 `GET /api/matchmaker/history`（見「登入時歷史以雲端為準」），歷史頁 MUST 只發出該 GET，SHALL NOT 發出任何寫入請求，也 SHALL NOT 讀寫 `matchmaker:history:v1`。

讀取 MUST 透過 M4 的 `readHistory()`（`nextjs-pickball/lib/matchmaker/round-storage.ts`）進行，SHALL NOT 自行 `JSON.parse(localStorage.getItem(...))`，也 SHALL NOT 於本 capability 重複寫死 key 字串（key 常數由 `nextjs-pickball/lib/matchmaker/storage-keys.ts` 單一來源匯出）——繞過 reader 會讓損壞資料的逐筆降級規則出現第二套實作，兩套一旦不一致就是資料靜默漏失。

讀取 MUST 在 client 端的 effect 中進行，首次伺服器輸出與讀取完成前 SHALL 為等待中提示（`data-sync-status="pending"` 的容器與「正在載入資料…」，見 `user-data-sync`「資料來源確定前的等待中畫面」），SHALL NOT 為區間篩選或空狀態；SHALL NOT 於 render 期間直接讀 LocalStorage 或取用系統時鐘，否則 SSR 與 CSR 的輸出必然不一致而產生 hydration 錯誤（沿用 `player-roster` 的 HYDRATE 模式）。

LocalStorage 不可用（私密模式）或無資料時，讀取完成後 SHALL 顯示空狀態，SHALL NOT 拋出例外中斷畫面（伺服器端沒有 LocalStorage，輸出依上一段為等待中提示）。

實作位於 `nextjs-pickball/components/matchmaker/HistoryView.tsx`（本機）與 `nextjs-pickball/components/matchmaker/RemoteHistoryView.tsx`（雲端）；`nextjs-pickball/app/[locale]/matchmaker/history/page.tsx` 依儲存模式擇一渲染。

#### Scenario: 瀏覽與切換區間不改動持久化資料

- **GIVEN** `matchmaker:history:v1` 中已有數筆紀錄
- **WHEN** 開啟歷史頁並依序切換五個區間
- **THEN** `matchmaker:history:v1` 的內容與操作前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/matchmaker-history.spec.ts`，test 名稱「瀏覽與切換區間後 matchmaker:history:v1 內容不變」

#### Scenario: 紀錄於 hydration 後才出現且無 console error

- **GIVEN** `matchmaker:history:v1` 中已有今日的紀錄
- **WHEN** 開啟 `/matchmaker/history` 並等待載入完成
- **THEN** 紀錄正確顯示
- **AND** 整個載入過程沒有任何 console error（含 hydration mismatch 警告）
- **驗收**：`nextjs-pickball/tests/e2e/specs/matchmaker-history.spec.ts`，test 名稱「紀錄於 hydration 後顯示且無 console error」

#### Scenario: StrictMode 重跑 effect 時保留損毀筆數提示

- **GIVEN** `matchmaker:history:v1` 中有 2 筆損毀紀錄與 1 筆合法紀錄
- **WHEN** 歷史頁在 React StrictMode 下全新掛載，hydration 的 effect 被執行兩次（第二次 `readHistory()` 因已回寫清理結果而回報 `droppedCount` 為 0）
- **THEN** 損毀提示仍顯示「2」筆，合法紀錄正常顯示
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryView.test.tsx`，it 名稱「StrictMode 重跑 effect 時仍保留第一次偵測到的損毀筆數提示」

#### Scenario: 歷史頁唯讀：登入時瀏覽歷史頁只發出 GET 且不寫入本機

- **GIVEN** 以測試帳號登入，雲端已有一筆今日的歷史；本機 `matchmaker:history:v1` 有一份訪客歷史
- **WHEN** 開啟 `/matchmaker/history` 並依序切換五個區間
- **THEN** 對 `/api/matchmaker/*` 的請求全部為 GET；本機 `matchmaker:history:v1` 的內容與操作前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/user-data/history-sync.spec.ts`，test 名稱「登入時瀏覽歷史頁只發出 GET 且不改動本機歷史」

### Requirement: 損毀歷史紀錄的可見提示

歷史頁 SHALL 在 `readHistory()`（`nextjs-pickball/lib/matchmaker/round-storage.ts`）回傳的 `droppedCount` 大於 0 時，顯示非阻斷的繁體中文提示，告知使用者有歷史紀錄因損毀被略過，且其餘紀錄不受影響，SHALL NOT 靜默處理（`prd.md` 第 11 節）。提示 MUST 不阻斷正常紀錄的瀏覽——合法紀錄仍照常顯示，五個時間區間篩選仍可正常操作。

`droppedCount` MUST 直接取自 `readHistory()` 既有的回傳欄位，SHALL NOT 於本 capability 重複解析 LocalStorage 或另行計算——該欄位在回合與歷史的持久化與損壞降級機制中已存在（`round-storage.ts` 的逐筆降級：外層合法但個別紀錄不合法時保留合法者、捨棄不合法者並回報丟棄筆數），只是此前尚無任何畫面消費它。

提示樣式與文字語彙 MUST 與 `player-roster` capability 既有的損毀提示一致（`nextjs-pickball/app/[locale]/matchmaker/players/page.tsx` 的 `droppedCount > 0` 區塊）：帶 `role="alert"`，內容為「有 N 筆損毀的歷史紀錄已略過，其餘歷史紀錄不受影響。」，SHALL NOT 另創第二種樣式或語彙——全站對「本機資料損毀」使用同一套視覺與文案，使用者不必重新學習第二種提示的意思。

`droppedCount` 為 0 時 SHALL NOT 顯示任何損毀提示。

**雲端模式**下 `droppedCount` MUST 取自 `GET /api/matchmaker/history` 回應的同名欄位（後端逐列驗證後略過的筆數，見「登入時歷史以雲端為準」），提示的樣式與文案 MUST 與本機模式相同；後端 SHALL NOT 因此刪除或改寫任何列——雲端沒有「回寫清理」的對應行為，損毀列保留以便日後以新版 schema 救回。

實作位於 `nextjs-pickball/components/matchmaker/HistoryView.tsx` 與 `nextjs-pickball/components/matchmaker/RemoteHistoryView.tsx`。

#### Scenario: 有損毀歷史紀錄時顯示提示

- **WHEN** 開啟歷史頁時 `readHistory()` 回傳的 `droppedCount` 大於 0
- **THEN** 畫面顯示帶 `role="alert"` 的繁體中文提示，內容含損毀筆數且說明其餘紀錄不受影響
- **AND** 合法的歷史紀錄仍正常顯示
- **驗收**：`nextjs-pickball/tests/e2e/specs/matchmaker-history.spec.ts`，test 名稱「有損毀歷史紀錄時顯示提示且其餘紀錄正常顯示」

#### Scenario: 沒有損毀歷史紀錄時不顯示提示

- **WHEN** `droppedCount` 為 0
- **THEN** 畫面不出現任何損毀提示
- **驗收**：`nextjs-pickball/tests/e2e/specs/matchmaker-history.spec.ts`，test 名稱「沒有損毀歷史紀錄時不顯示損毀提示」

#### Scenario: 損毀提示：雲端回應的 droppedCount 大於 0 時顯示相同提示

- **GIVEN** 雲端模式，`GET /api/matchmaker/history` 回 `{ items: [一筆合法紀錄], total: 3, droppedCount: 2 }`
- **WHEN** 渲染 `RemoteHistoryView`
- **THEN** 畫面有 `role="alert"` 且內容為「有 2 筆損毀的歷史紀錄已略過，其餘歷史紀錄不受影響。」；那一筆合法紀錄仍顯示
- **驗收**：`nextjs-pickball/components/matchmaker/RemoteHistoryView.test.tsx`，it 名稱「雲端回應的 droppedCount 大於 0 時顯示與本機相同的損毀提示」
