# Test Plan: fix-mobile-blocked-controls

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗。**regression guard**：加入即綠，照實標註，不偽造紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。

單元測試新增 5 檔，共 15 個新 it（1 個在既有的 `PlayerForm.test.tsx`）：14 個真紅燈（其中 3 個以整檔載入失敗呈現）、1 個 regression guard。

測試資料與替身：

- 文案取自 `@/messages/zh-TW.json`。
- `page.focus.test.tsx`：`useSession` 的 mock、`makePlayer`、`guestSession` 寫法同 `page.roll-call.test.tsx`，檔內自備；名單以 `localStorage` 的 `ROSTER_STORAGE_KEY` 種入 `{ version: 1, players }`；每個 it 前後清空 `localStorage`。
- 焦點還原在 Radix 的 `setTimeout(0)` 之後才發生，斷言用 `await waitFor(() => expect(document.activeElement).toBe(…))`。按鈕在關閉後才重新查詢，避免比對到舊節點。
- `Scoreboard.focus-mode.test.tsx`：`useScoreboardStore`、`useRecordingSession`、`next/navigation` 的 mock 同 `Scoreboard.test.tsx`（錄影 snapshot 的 `phase` 改為 `"closed"`、`result` 為 `null`）；另 mock `@/hooks/useOrientation` 回傳 `"portrait"`；前後清空 `sessionStorage`。

## site-navbar

### Requirement: 對話框與下拉選單疊在導覽列之上

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 對話框、確認框與下拉選單的層級高於導覽列與換發提示（`components/ui/dialog.layout.test.tsx`） | 層級高於導覽列與換發提示 | 由 `data-slot` 為 `dialog-overlay`、`dialog-content`、`alert-dialog-overlay`、`alert-dialog-content`、`select-content` 的五個元素取出 `z-[n]`，五個值都存在且相同；從 `SiteNavbar.tsx`、`Scoreboard.tsx` 原始碼取「同一個字串內有 `fixed` 與 `z-[n]`」的值（各恰一個），五個值皆大於它們 | 真紅燈：目前為 `z-50`，取不到 `z-[n]` | unit |
| 直向小螢幕的對話框疊在導覽列之上且關閉鈕容易點中（`tests/e2e/specs/dialog-small-viewport.spec.ts`） | E2E 直向小螢幕的對話框疊在導覽列之上 | 見「E2E 內容」2 | E2E 驗收 | e2e |
| 英文新增參賽者對話框在 375x667 疊在導覽列之上（`tests/e2e/i18n/dialog-close.spec.ts`） | E2E 英文對話框的標題不被導覽列蓋住 | 見「E2E 內容」4 | E2E 驗收 | e2e |

既有 E2E（不修改）：`scoreboard.spec.ts` 的「下拉選單展開時不被 navbar 遮擋」「計分方式下拉展開時不被 navbar 遮擋」守住下拉選單的位置。

## player-roster

### Requirement: 參賽者對話框在矮視窗可完整操作

檔案：`components/ui/dialog.layout.test.tsx`（E2E 另註明）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 對話框與確認框都有視窗高度上限並可在框內捲動 | 高度上限與框內捲動 | `role="dialog"` 與 `role="alertdialog"` 的 `classList` 都含 `max-h-[calc(100dvh-2rem)]`、`overflow-y-auto` | 真紅燈：沒有這兩個 class | unit |
| 自訂高度上限的對話框維持自己的設定 | 已自訂高度的對話框不受影響 | 含 `max-h-[90dvh]`、`flex`；不含 `max-h-[calc(100dvh-2rem)]`、`grid` | regression guard：守住 class 合併的結果 | unit |
| 送出後驗證失敗時焦點移到錯誤訊息，再次送出亦同（`components/matchmaker/PlayerForm.test.tsx`） | 驗證失敗時看得到錯誤訊息 | 空白送出兩次，`document.activeElement` 皆為 `role="alert"` | 真紅燈（審查第 1 輪補）：焦點仍在送出鈕 | unit |
| 對話框關閉鈕的點擊範圍至少 44px | 關閉鈕的點擊範圍 | `data-slot="dialog-close"` 含 `after:absolute`、`after:-inset-3.5`、`top-4`、`right-4` 與 `[&_svg:not([class*='size-'])]:size-4` | 真紅燈：沒有偽元素 | unit |
| 手機橫放時可捲動新增參賽者對話框並送出（`tests/e2e/specs/dialog-small-viewport.spec.ts`） | E2E 手機橫放時新增參賽者 | 見「E2E 內容」1 | E2E 驗收：版面只能在真實瀏覽器判定 | e2e |
| 直向小螢幕的對話框疊在導覽列之上且關閉鈕容易點中（同檔） | E2E 點關閉圖示旁邊也能關閉 | 見「E2E 內容」2 | E2E 驗收 | e2e |

### Requirement: 參賽者對話框關閉後還原焦點

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 開啟的按鈕還在時焦點回到它且不捲動頁面（`lib/dialogFocus.test.ts`） | 還原規則 | 兩顆按鈕掛在 `document.body`；呼叫後 `event.defaultPrevented` 為 true、焦點在 opener；`opener.focus` 的 spy 收到 `{ preventScroll: true }` | 真紅燈：模組不存在 | unit |
| 開啟的按鈕已移除時焦點移到替代元素（同檔） | 還原規則 | opener 先 `remove()`；焦點在 fallback，參數同為 `{ preventScroll: true }` | 真紅燈：同上 | unit |
| 沒有可還原的元素時只取消預設行為（同檔） | 還原規則 | 兩者皆 `null`；不丟出錯誤，`defaultPrevented` 為 true | 真紅燈：同上 | unit |
| 取消新增參賽者後焦點回到頁首的新增按鈕（`app/[locale]/matchmaker/players/page.focus.test.tsx`） | 取消新增 | 種入一位；開啟後按 Esc；焦點在 `players.page.add` 按鈕 | 真紅燈：焦點在 `body` | integration |
| 由空名單入口取消時焦點回到入口，新增成功後移到名單標題（同檔） | 由空名單入口新增 | 取消後焦點在 `players.empty.addFirst`；再開啟、填姓名、按強度預設、送出後，該入口不存在，焦點在 `h1` | 真紅燈：同上 | integration |
| 編輯參賽者後焦點回到該列的編輯按鈕（同檔） | 編輯後 | 種入兩位；開啟第二位的編輯並儲存；焦點在第二個「編輯」 | 真紅燈：同上 | integration |
| 取消刪除後焦點回到刪除按鈕，確認刪除後移到名單標題（同檔） | 刪除後 | 種入一位；取消後焦點在「刪除」；確認後出現空名單畫面，焦點在 `h1` | 真紅燈：同上 | integration |
| 點擊未讓按鈕取得焦點時仍能還原（同檔） | 點擊未讓按鈕取得焦點 | 以 `fireEvent.click` 開啟頁首的新增（開啟前確認焦點在 `body`），按 Esc；焦點在該按鈕 | 真紅燈：同上 | integration |
| 刪除名單最後一位後焦點在名單標題且頁面不跳到頂端（`tests/e2e/specs/dialog-small-viewport.spec.ts`） | E2E 刪除名單最後一位 | 見「E2E 內容」3 | E2E 驗收 | e2e |

## scoreboard

### Requirement: 專注模式的轉向提示與退出鈕不重疊

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 直向專注模式的提示橫幅右側讓出退出鈕的位置（`components/scoreboard/Scoreboard.focus-mode.test.tsx`） | 直向專注模式的提示橫幅讓出退出鈕的位置 | 進入前橫幅（含 `orientationHint.message` 的 `role="status"`）不含 `pr-14`；按「進入專注模式」後橫幅仍在且含 `pr-14`；按「退出專注模式」後不含 | 真紅燈：進入後沒有 `pr-14` | integration |
| 直向專注模式可以關閉轉向提示（`tests/e2e/specs/scoreboard.spec.ts`） | 直向專注模式可以關閉轉向提示 | 見「E2E 內容」5 | E2E 驗收 | e2e |

### Requirement: 重置確認關閉後焦點回到重置按鈕

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 取消或確認重置後焦點回到重置按鈕（`components/scoreboard/ActionBar.focus.test.tsx`） | 取消或確認重置後的焦點 | 取消後焦點在重置按鈕、`onReset` 未呼叫；再開啟並確認後焦點同樣在該按鈕、`onReset` 恰 1 次 | 真紅燈：焦點在 `body` | unit |

### Requirement: 專注模式

本 change 只改層級敘述，六個 Scenario 不變，全部由既有測試守住（regression guard，不修改）：

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| toggleFocusMode 切換 focusMode 並同步 documentElement 的 sb-focus class、isFullscreen 由 true 變 false 時自動退出 focus mode、isFullscreen 恆為 false（不支援裝置）時不會誤退 focus mode、unmount 時移除 sb-focus class（`hooks/useFocusMode.test.ts`） | 切換 focus state、退出全螢幕同步、不支援全螢幕不誤退、unmount 清除 | 既有 | regression guard | unit |
| 專注模式：進入後隱藏 navbar 與設定列、退出後恢復（`tests/e2e/specs/scoreboard.spec.ts`） | 專注模式按鈕永遠顯示、E2E 專注模式進出 | 既有 | regression guard | e2e |

## scoreboard-recording

### Requirement: 相機預覽懸浮框

只改層級敘述，Scenario 不變，由既有測試守住（只有 D7 所列註解改動）：

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 開啟相機時以後鏡頭與所選畫質要求影像並同時要求聲音、相機權限被拒時回報 permission-denied 且不建立錄影、關閉相機時停止所有媒體軌道（`lib/scoreboard/recording/session-store.test.ts`） | 同名三個 Scenario | 既有 | regression guard | unit |
| 拖曳位置限制在視窗內（`lib/scoreboard/recording/drag-bounds.test.ts`） | 同名 | 既有 | regression guard | unit |
| 按住空白處拖曳會移動懸浮框，按在按鈕上不會開始拖曳、視窗尺寸改變時重新限制位置（`hooks/useDraggablePosition.test.tsx`） | 同名兩個 Scenario | 既有 | regression guard | unit |
| 開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕、懸浮框可拖曳、收合，且不會被拖出畫面（`tests/e2e/recording/scoreboard-recording.spec.ts`） | 同名兩個 Scenario | 既有；懸浮框 `z-index` 小於 50 不變 | regression guard：提示橫幅若被隱藏或變高會在此失敗 | e2e |

## user-data-sync

### Requirement: session 無法確認時的阻擋畫面與本機備援

只改一個層級數字，15 個 Scenario 不變，各由 delta「驗收」所列的既有測試守住。與層級直接相關者：

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 只在本機備援時顯示修改只存在這台裝置的提示，其餘快照不渲染（`components/sync/LocalFallbackBanner.test.tsx`） | 本機提示只在本機備援時出現 | 既有；仍為 `z-30` | regression guard | unit |
| 有上次登入提示而 session 請求失敗時先擋住畫面，按下先用這台裝置的資料後顯示本機名單與本機提示（`tests/e2e/specs/data-pending.spec.ts`） | 有上次登入提示而 session 請求失敗 | 既有 | regression guard | e2e |

## E2E 內容

共通：文案取自 `messages/*.json`；等待以可見性或 `expect.poll` 為準，不用固定延遲；收集 console 者先過 `isBrowserNoise`；不修改既有 test。開啟動畫會縮放對話框，量測前以 `expect.poll` 等 bounding box 穩定在條件內。

1. **橫放送出**（五個瀏覽器）：依序以 667×375、844×390 開 `/matchmaker/players`（每輪先清掉名單再重新載入）。由頁首開啟新增對話框，對話框 bounding box 的上緣 ≥ 0、下緣 ≤ 視窗高。填姓名、點性別下拉選「女」並確認下拉顯示「女」、按一個強度預設、點送出。對話框消失，名單出現該姓名，頁首的「新增參賽者」`toBeFocused()`。
2. **直向層級與關閉**（五個瀏覽器）：375×553，由頁首開啟新增對話框。標題 bounding box 的上緣小於 56（確認它確實落在導覽列範圍，測試才有意義）；標題中心的 `document.elementFromPoint(...).closest('[data-slot="dialog-title"]')` 不為 null；(8, 28) 命中 `[data-slot="dialog-overlay"]`。取關閉鈕 bounding box 中心，`page.mouse.click(中心 x − 16, 中心 y + 16)`；對話框消失，頁首的「新增參賽者」`toBeFocused()`。
3. **刪除最後一位**（五個瀏覽器）：375×667，以 `addInitScript` 種入 12 位（寫法同 `live-board.spec.ts` 的 `seedRoster`）。點最後一個「刪除」並確認；對話框消失，名單剩 11 位，`h1` `toBeFocused()`，`window.scrollY` 大於 0。
4. **英文**（`i18n` project，`dialog-close.spec.ts` 既有 describe 的最後）：375×667 開 `/en/matchmaker/players`，由 `main` 內的「Add player」開啟；標題上緣小於 56，中心命中標題。
5. **專注模式**（五個瀏覽器，`scoreboard.spec.ts` 既有 describe 的最後）：進頁前以 `page.addInitScript` 執行 `Object.defineProperty(document, "fullscreenEnabled", { get: () => false })`，專注模式只切版面、不進全螢幕；否則 Firefox 的視窗會變成橫向，提示橫幅不渲染（design Context 12）。依序以 375×667、320×568 開 `/scoreboard`，每輪先清掉 `sessionStorage` 再重新載入。進入專注模式，先確認「關閉提示」可見，再量「關閉提示」與「退出專注模式」的 bounding box 不相交；點「關閉提示」後橫幅消失、「退出專注模式」仍可見；最後點「退出專注模式」，「進入專注模式」重新出現（兩顆按鈕都點得到）。

`--list` 預期增加 21 個 test（3×5＋1×5＋1）、1 個檔。

## Checklist

- [x] 每個 Requirement 至少一個測試
- [x] 每個 Scenario（####）至少一個測試
- [x] 每一列都有 Tier
- [x] 測試名稱描述行為，與 delta 逐字一致
