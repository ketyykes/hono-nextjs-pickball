# Delta：scoreboard

## MODIFIED Requirements

### Requirement: 專注模式

系統 SHALL 提供手動切換的「專注模式」：設定列右側按鈕 MUST 永遠渲染（SHALL NOT 因 `document.fullscreenEnabled === false` 而隱藏），`aria-label` 為「進入專注模式」／「退出專注模式」、`aria-pressed` 反映當前狀態。

進入專注模式時：系統 MUST 於 `document.documentElement` 掛上 `sb-focus` class（SiteNavbar 據此隱藏，見 site-navbar capability）、不渲染 ScoreboardSetup 設定列、改渲染一顆 fixed 浮動退出鈕、ActionBar 收為浮動縮小版（按鈕 role 與 name 不變）、外層容器頂部 padding 歸零。SHALL NOT 以「整頁 fixed 高 z-index 覆蓋 navbar」實作 —— 重置確認 AlertDialog 與 GameOverDialog 為 portal 至 body（層級 130，見 `site-navbar`「對話框與下拉選單疊在導覽列之上」），覆蓋層若更高會把它們蓋死。

瀏覽器支援 Fullscreen API（`fullscreenEnabled === true`）時，切換專注模式 MUST 附帶呼叫 `requestFullscreen()`／`exitFullscreen()` 作 progressive enhancement；不支援時只切換版面。使用者以 Esc／系統手勢退出全螢幕（`isFullscreen` 由 true 變 false）時系統 MUST 同步退出專注模式；判定 MUST 以「前值為 true」為條件，SHALL NOT 在 `isFullscreen` 恆為 false 的裝置（如 iPhone Safari）誤退。

專注模式 SHALL NOT 依 `status` 自動觸發 —— localStorage 恢復（HYDRATE 後 status=playing）會讓使用者一進頁 navbar 就消失。

行為邏輯 MUST 抽為 `nextjs-pickball/hooks/useFocusMode.ts`（`useFocusMode({ isFullscreen })` → `{ focusMode, toggleFocusMode }`），`sb-focus` 為全域副作用，unmount 時 MUST 清除。

#### Scenario: 專注模式按鈕永遠顯示

- **GIVEN** `document.fullscreenEnabled === false`（如 iPhone Safari）
- **WHEN** 開啟 `/scoreboard`
- **THEN** 設定列右側仍顯示「進入專注模式」按鈕；點擊後進入專注模式（僅版面切換，不呼叫 Fullscreen API）

#### Scenario: 切換 focus state 並同步 sb-focus class

- **WHEN** 呼叫 `toggleFocusMode()`
- **THEN** `focusMode` 反轉，且 `document.documentElement.classList` 同步含有／移除 `sb-focus`
- **驗收**：`nextjs-pickball/hooks/useFocusMode.test.ts`，it 名稱「toggleFocusMode 切換 focusMode 並同步 documentElement 的 sb-focus class」

#### Scenario: 退出全螢幕同步退出專注模式

- **GIVEN** `focusMode === true` 且 `isFullscreen === true`
- **WHEN** `isFullscreen` 變為 false（Esc／系統手勢）
- **THEN** `focusMode` 自動變為 false，`sb-focus` class 移除
- **驗收**：`nextjs-pickball/hooks/useFocusMode.test.ts`，it 名稱「isFullscreen 由 true 變 false 時自動退出 focus mode」

#### Scenario: 不支援全螢幕的裝置不誤退

- **GIVEN** `isFullscreen` 自始至終為 false（裝置不支援 Fullscreen API）
- **WHEN** 呼叫 `toggleFocusMode()` 進入專注模式後經歷多次 re-render
- **THEN** `focusMode` 維持 true，不被誤退
- **驗收**：`nextjs-pickball/hooks/useFocusMode.test.ts`，it 名稱「isFullscreen 恆為 false（不支援裝置）時不會誤退 focus mode」

#### Scenario: unmount 清除全域 class

- **GIVEN** `focusMode === true`（`sb-focus` 已掛上）
- **WHEN** 元件 unmount（如導航離開 `/scoreboard`）
- **THEN** `document.documentElement.classList` 不含 `sb-focus`
- **驗收**：`nextjs-pickball/hooks/useFocusMode.test.ts`，it 名稱「unmount 時移除 sb-focus class」

#### Scenario: E2E 專注模式進出

- **WHEN** 點擊「進入專注模式」
- **THEN** navbar 連結與「比賽形式」combobox 皆 hidden、浮動的「退出專注模式」鈕 visible；點擊退出鈕後 navbar 與設定列恢復 visible
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「專注模式：進入後隱藏 navbar 與設定列、退出後恢復」

## ADDED Requirements

### Requirement: 專注模式的轉向提示與退出鈕不重疊

直向的「建議橫向使用」提示橫幅在專注模式 SHALL 照常顯示，其關閉鈕 SHALL NOT 與浮動退出鈕重疊，兩顆按鈕 MUST 各自點得到。一般模式的橫幅版面不變。

SHALL NOT 以隱藏橫幅來避開重疊：橫幅消失會讓上方的贏球鈕上移，在窄螢幕與錄影懸浮框的預設位置相交（見 `scoreboard-recording`「窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕」）。

#### Scenario: 直向專注模式的提示橫幅讓出退出鈕的位置

- **GIVEN** 直向且尚未關閉提示橫幅
- **WHEN** 進入專注模式，再退出
- **THEN** 專注模式中橫幅仍存在，右側內距為 `pr-14`（56px，大於退出鈕佔用的 44px）；退出後橫幅沒有 `pr-14`
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.focus-mode.test.tsx`，it 名稱「直向專注模式的提示橫幅右側讓出退出鈕的位置」

#### Scenario: 直向專注模式可以關閉轉向提示

- **GIVEN** 瀏覽器不支援全螢幕（`document.fullscreenEnabled === false`，同 iPhone Safari），專注模式只切換版面；viewport 分別為 375×667 與 320×568，尚未關閉提示橫幅
- **WHEN** 進入專注模式後點「關閉提示」，再點「退出專注模式」
- **THEN** 點擊前兩顆按鈕的 bounding box 不相交；點「關閉提示」後橫幅消失，且仍在專注模式；點「退出專注模式」後回到一般模式
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「直向專注模式可以關閉轉向提示」（E2E 驗收，合併前 gate）

### Requirement: 重置確認關閉後焦點回到重置按鈕

計分板「重置比賽」的確認框關閉後，不論取消、按 Esc 或確認重置，鍵盤焦點 MUST 回到「重置比賽」按鈕，SHALL NOT 落到 `body`。一般與專注模式皆同。重置的行為與文案不變。

#### Scenario: 取消或確認重置後的焦點

- **WHEN** 按「重置比賽」後取消；再按一次後確認重置
- **THEN** 兩次關閉後焦點都在「重置比賽」按鈕；`onReset` 只在確認時被呼叫一次
- **驗收**：`nextjs-pickball/components/scoreboard/ActionBar.focus.test.tsx`，it 名稱「取消或確認重置後焦點回到重置按鈕」
