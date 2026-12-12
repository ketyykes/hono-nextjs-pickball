# Specification: scoreboard

## ADDED Requirements

### Requirement: 計分進行中保持螢幕常亮

計分板（`nextjs-pickball/components/scoreboard/Scoreboard.tsx`）SHALL 在「計分畫面本體顯示中且計分狀態為 `"playing"`」期間持有螢幕常亮：此條件成立時 MUST 呼叫 `nextjs-pickball/lib/scoreboard/screen-wake-lock.ts` 的 `holdScreenWakeLock()`；條件不再成立（回到 `"setup"`、變成 `"finished"`，或因 `bindingStatus` 為 `"missing"`、`isContentBlocked(syncStatus)` 為真而以提示取代計分畫面）或計分板卸載時，MUST 呼叫其回傳的停止函式。計分狀態為 `"setup"` 或 `"finished"` 時 SHALL NOT 申請。獨立計分板與綁定計分板（`?match=`）、本機與雲端模式一律適用。此 effect MUST 排在所有早退之前，hook 呼叫順序不因早退改變。

#### Scenario: 計分進行中持有螢幕常亮，離開進行中即停止持有

- **GIVEN** 獨立計分板、本機模式，`holdScreenWakeLock` 以替身記錄呼叫並回傳停止函式的替身
- **WHEN** 依序以計分狀態 `"setup"`、`"playing"`、`"setup"`、`"playing"`、`"finished"` 渲染計分板
- **THEN** `"setup"` 時未呼叫；第一次 `"playing"` 後呼叫 1 次；回到 `"setup"` 後停止函式被呼叫 1 次；第二次 `"playing"` 後共呼叫 2 次；`"finished"` 後停止函式共被呼叫 2 次
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`，it 名稱「計分進行中申請螢幕常亮，回到 setup 或比賽結束時釋放」

#### Scenario: 卸載計分板時停止持有螢幕常亮

- **GIVEN** 計分狀態為 `"playing"` 的計分板已渲染，`holdScreenWakeLock` 已被呼叫 1 次
- **WHEN** 卸載計分板
- **THEN** 停止函式被呼叫 1 次
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`，it 名稱「卸載計分板時釋放螢幕常亮」

#### Scenario: 綁定場次與雲端模式的計分進行中同樣持有螢幕常亮

- **WHEN** 計分狀態為 `"playing"`，分別以「綁定場次（`matchId` 為 `"m1"`、`bindingStatus` 為 `"bound"`）且本機模式」「綁定場次且雲端模式（`syncStatus` 為 `"synced"`）」「獨立計分板且雲端模式」渲染計分板
- **THEN** 三種情況各呼叫 `holdScreenWakeLock` 1 次
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`，it 名稱「綁定場次與雲端模式計分進行中同樣申請螢幕常亮」

#### Scenario: 提示畫面取代計分畫面時不持有螢幕常亮

- **WHEN** 計分狀態為 `"playing"`：先以 `bindingStatus` 為 `"missing"`（場次失效）渲染後卸載；再以獨立計分板、`syncStatus` 為 `"loading"`（雲端載入中）渲染，之後把 `syncStatus` 改為 `"synced"` 重新渲染，再改為 `"load-failed"`（雲端載入失敗）重新渲染
- **THEN** 場次失效與載入中時皆未呼叫 `holdScreenWakeLock`；改為 `"synced"` 後呼叫 1 次；改為 `"load-failed"` 後停止函式被呼叫 1 次，`holdScreenWakeLock` 仍為 1 次
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`，it 名稱「提示畫面取代計分板時不申請螢幕常亮，回到計分畫面才申請」

#### Scenario: E2E 計分進行中持有螢幕常亮且重置比賽後釋放

- **GIVEN** 訪客開啟 `/scoreboard`，頁面載入前以 `page.addInitScript` 換上會記錄申請與釋放的假 `navigator.wakeLock`
- **WHEN** 尚未計分時讀取紀錄；按我方贏一球後讀取紀錄；重置比賽並確認後讀取紀錄
- **THEN** 尚未計分時申請 0 次；贏一球後持有中的 sentinel 恰為 1 個且申請時以 `"screen"` 為參數；重置後持有中的 sentinel 為 0 個；全程沒有頁面錯誤與未處理的 rejection
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`，test 名稱「計分進行中持有螢幕常亮，重置比賽後釋放」

### Requirement: 計分板螢幕常亮的申請與重新申請

`holdScreenWakeLock()` SHALL 開始持有螢幕常亮並回傳停止函式；瀏覽器 API MUST 只在函式內觸碰，模組層級零觸碰。持有期間，`document.visibilityState` 為 `"visible"`、未持有 sentinel 且沒有申請進行中時，MUST 以 `navigator.wakeLock.request("screen")` 申請；頁面隱藏時 SHALL NOT 申請。瀏覽器自行釋放 sentinel（`release` 事件，例如頁面進入背景）後，MUST 在 `visibilitychange` 後頁面為 `"visible"` 時重新申請。呼叫停止函式時 MUST 釋放自己持有的 sentinel 並移除 `visibilitychange` 監聽，之後 SHALL NOT 再申請；停止時若申請尚未完成，晚到的 sentinel MUST 立即釋放。

#### Scenario: 頁面可見時以 screen 申請並於停止時釋放

- **GIVEN** 頁面可見，`navigator.wakeLock.request` 為回傳假 sentinel 的替身
- **WHEN** 呼叫 `holdScreenWakeLock()`，待申請完成後呼叫回傳的停止函式
- **THEN** `request` 以 `"screen"` 被呼叫 1 次；停止後該 sentinel 的 `release` 被呼叫 1 次
- **驗收**：`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`，it 名稱「頁面可見時以 screen 申請螢幕常亮，停止時釋放自己的 sentinel」

#### Scenario: 頁面隱藏時延後到重新可見才申請

- **GIVEN** 頁面隱藏
- **WHEN** 呼叫 `holdScreenWakeLock()`；之後頁面改為可見並 dispatch `visibilitychange`
- **THEN** 隱藏期間 `request` 未被呼叫；回到可見後被呼叫 1 次
- **驗收**：`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`，it 名稱「頁面隱藏時不申請，回到可見時才申請」

#### Scenario: 瀏覽器自行釋放後回到可見時重新申請

- **GIVEN** 已持有 sentinel
- **WHEN** 觸發該 sentinel 的 `release` 事件並把頁面改為隱藏、dispatch `visibilitychange`；再改為可見並 dispatch；之後呼叫停止函式，再改為隱藏、可見各 dispatch 一次
- **THEN** 隱藏時不申請；回到可見後 `request` 共被呼叫 2 次；停止後不再增加
- **驗收**：`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`，it 名稱「瀏覽器自行釋放後回到可見時重新申請，停止後不再申請」

#### Scenario: 申請尚未完成就停止時立即釋放晚到的 sentinel

- **GIVEN** `request` 回傳尚未完成的 promise
- **WHEN** 呼叫 `holdScreenWakeLock()` 後立刻呼叫停止函式，之後才讓 promise 以假 sentinel 完成
- **THEN** 晚到的 sentinel 的 `release` 被呼叫 1 次
- **驗收**：`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`，it 名稱「申請尚未完成就停止時，晚到的 sentinel 立即釋放」

### Requirement: 計分板螢幕常亮不支援或被拒時靜默降級

`navigator.wakeLock` 不存在、`request` 拒絕（例如 `NotAllowedError`），或 sentinel 的 `release()` 拒絕時，`holdScreenWakeLock()` 與其停止函式 SHALL NOT 拋出例外，也 SHALL NOT 留下未處理的 promise rejection。計分板 SHALL NOT 為此顯示任何提示或錯誤（本 Requirement 不新增使用者可見文案），計分照常。申請被拒後仍在持有期間時，下一次頁面回到可見 MUST 再申請一次。

#### Scenario: 不支援螢幕常亮時靜默略過

- **GIVEN** `navigator.wakeLock` 不存在
- **WHEN** 呼叫 `holdScreenWakeLock()`，頁面隱藏再可見各 dispatch 一次 `visibilitychange`，之後呼叫停止函式
- **THEN** 全程不拋出例外
- **驗收**：`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`，it 名稱「不支援螢幕常亮時靜默略過」

#### Scenario: 申請或釋放被拒時不留下未處理的 rejection

- **GIVEN** 第一次 `request` 拒絕、第二次回傳 `release()` 會拒絕的假 sentinel
- **WHEN** 呼叫 `holdScreenWakeLock()`；頁面隱藏再可見各 dispatch 一次 `visibilitychange`；之後呼叫停止函式
- **THEN** 全程不拋出例外；回到可見後 `request` 共被呼叫 2 次；停止後 sentinel 的 `release` 被呼叫 1 次；未發生任何未處理的 promise rejection
- **驗收**：`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`，it 名稱「申請或釋放被拒時靜默略過，回到可見時再試」

#### Scenario: E2E 瀏覽器不支援螢幕常亮時計分照常

- **GIVEN** 頁面載入前以 `page.addInitScript` 讓 `navigator.wakeLock` 為 `undefined`
- **WHEN** 訪客開啟 `/scoreboard` 並按我方贏兩球
- **THEN** 我方比分顯示為 2；沒有頁面錯誤與未處理的 rejection
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`，test 名稱「瀏覽器不支援螢幕常亮時計分照常且頁面無錯誤」

#### Scenario: E2E 螢幕常亮申請被拒時計分照常

- **GIVEN** 頁面載入前以 `page.addInitScript` 換上 `request` 一律拒絕（`NotAllowedError`）的假 `navigator.wakeLock`
- **WHEN** 訪客開啟 `/scoreboard` 並按我方贏兩球
- **THEN** 我方比分顯示為 2；假 `request` 至少被呼叫 1 次；沒有頁面錯誤與未處理的 rejection
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`，test 名稱「螢幕常亮申請被拒時計分照常且頁面無錯誤」

### Requirement: 計分板螢幕常亮與錄影螢幕常亮各自持有

計分板的螢幕常亮與錄影的螢幕常亮（`scoreboard-recording`「防止跳離與中斷處理」的**螢幕常亮**）SHALL 各自申請並持有自己的 `WakeLockSentinel`；任一方的停止或釋放 SHALL NOT 釋放另一方的 sentinel，兩者 SHALL NOT 共用狀態。錄影的螢幕常亮實作（`nextjs-pickball/hooks/useRecordingSession.ts`）、「無法保持螢幕常亮」提示與其顯示條件 SHALL 維持不變；計分板常亮的降級 SHALL NOT 觸發該提示。

#### Scenario: 兩個持有者各自持有 sentinel

- **GIVEN** 頁面可見，`request` 每次回傳新的假 sentinel
- **WHEN** 呼叫 `holdScreenWakeLock()` 兩次得到兩個停止函式，待兩次申請完成後只呼叫第一個停止函式
- **THEN** `request` 被呼叫 2 次；第一個 sentinel 的 `release` 被呼叫 1 次，第二個未被呼叫；再呼叫第二個停止函式後第二個 sentinel 的 `release` 被呼叫 1 次
- **驗收**：`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`，it 名稱「兩個持有者各自持有 sentinel，停止其中一個不釋放另一個」

#### Scenario: 錄影的螢幕常亮行為與提示維持不變

- **GIVEN** 本 change 不修改 `nextjs-pickball/hooks/useRecordingSession.ts` 與其測試
- **WHEN** 執行錄影 hook 既有的螢幕常亮測試
- **THEN** 開啟相機時以 `"screen"` 申請、關閉後釋放、申請失敗時回報不可用，與本 change 前相同
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.test.tsx`，it 名稱「開啟相機且頁面可見時申請螢幕常亮，關閉後釋放」
