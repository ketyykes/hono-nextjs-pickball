## Purpose

定義匹克球計分板功能（`/scoreboard`）的完整規格，包含計分規則、Undo 機制、持久化、RWD 排版、專注模式、視覺回饋 Toast 與版面穩定性。

本頁為場邊實際計分用的工具頁：使用者多半以手機橫放、在比賽空檔快速連點操作。
因此除了 2026 USA Pickleball Traditional（side-out）規則的正確性之外，
誤觸防護（版面穩定、重置二次確認）、狀態不遺失（localStorage 持久化）
與賽前設定的階段鎖定，同樣視為功能需求而非體驗優化。

## Requirements

### Requirement: 計分規則 — Traditional Side-Out

計分方式為發球得分制（`scoringMode === "sideOut"`，預設值）時，系統 SHALL 依 2026 USA Pickleball 官方 Traditional（side-out）規則計分：僅發球方可得分；比賽到**使用者設定的目標分數**（`targetScore`，可選 11／15／21，預設 11），需贏 2 分（延長賽持續到差距 ≥ 2）。三種分制的延長賽規則一致，且 SHALL NOT 設定分數上限（cap）—— 官方規則的 11／15／21 分制皆為 win by 2 且無 cap。落地得分制的得分與發球權規則見「計分規則 — 落地得分制」Requirement；目標分數與勝利判定兩種計分方式共用。

勝利判定 `isGameWon(scores, targetScore)` 的第二個參數 MUST 為必填，SHALL NOT 提供預設值 —— 給定預設值會讓任何漏傳的呼叫點靜默退回 11 分制，且既有測試會直接通過而失去 TDD 紅燈。

實作位於 `packages/pickball-core/src/scoreboard/rules.ts` 與 `packages/pickball-core/src/scoreboard/reducer.ts`；驗收錨點為 `nextjs-pickball/lib/scoreboard/rules.test.ts` 與 `nextjs-pickball/lib/scoreboard/reducer.test.ts`。

#### Scenario: 發球方得分

- **WHEN** 使用者按下「贏這球+」且當前發球方與按鈕對應隊伍相同
- **THEN** 該隊分數 +1，發球權不變，`history` push 一筆 RALLY_WON
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方贏 → 該方 +1，發球權不變」

#### Scenario: 接發方贏球 — 單打 side-out

- **WHEN** 單打模式，使用者按下接發方的「贏這球+」
- **THEN** 分數不變，發球權移交給接發方（side-out）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「接發方贏 → side-out，雙方分數不變」

#### Scenario: 接發方贏球 — 雙打 server #1 失球

- **WHEN** 雙打，目前發球員為 #1，接發方贏球
- **THEN** 發球權不轉移，同隊改由 #2 接手發球（serverNumber 1→2）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方 #1 輸 → 同隊 #2 接手」

#### Scenario: 接發方贏球 — 雙打 server #2 失球

- **WHEN** 雙打，目前發球員為 #2，接發方贏球
- **THEN** side-out，對方獲得發球權，serverNumber 重置為 1
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方 #2 輸 → side-out 給對方，serverNumber 重置為 1」

#### Scenario: 0-0-2 起手規則

- **WHEN** 雙打比賽開始（isFirstServiceOfGame=true，serverNumber=2），開賽方失球
- **THEN** 直接 side-out，不給該隊 #1 機會（isFirstServiceOfGame 變 false）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「預設為雙打、我方先發、0-0-2 起手」

#### Scenario: 發球位置推導

- **GIVEN** 單打，發球方當局得分為 N
- **WHEN** 顯示發球指示
- **THEN** N 為偶數 → 從右場發（right）；N 為奇數 → 從左場發（left）；雙打見「發球得分制雙打的發球位置」Requirement
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方分數偶數時從右場發」與「發球方分數奇數時從左場發」

#### Scenario: 首球由 setup 轉入 playing

- **WHEN** `status === "setup"` 時發生第一次 RALLY_WON
- **THEN** `status` 變 `"playing"` 並記錄第一筆 history
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「首次 RALLY_WON 從 setup → playing 並記錄 history」

#### Scenario: 勝利條件

- **WHEN** 任一方分數 ≥ `targetScore` 且差距 ≥ 2
- **THEN** `status` 變 `"finished"`，GameOverDialog 自動開啟顯示勝方與比分
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「達到勝利條件時 → status=finished, winner 設定」

#### Scenario: 15 分制與 21 分制的勝利判定

- **GIVEN** `targetScore` 為 15 或 21
- **WHEN** 呼叫 `isGameWon({ us, them }, targetScore)`
- **THEN** 15 分制下 `{us:15, them:13}` → 我方勝、`{us:15, them:14}` → 未勝（延長）、`{us:16, them:14}` → 我方勝；21 分制下 `{us:21, them:19}` → 我方勝、`{us:21, them:20}` → 未勝
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「15 分制：達 15 且差距 ≥ 2 → 勝，差距 1 → 延長」與「21 分制：達 21 且差距 ≥ 2 → 勝，差距 1 → 延長」

#### Scenario: 未達目標分數不判勝

- **GIVEN** `targetScore` 為 15
- **WHEN** 比分達到 11-0
- **THEN** `isGameWon` 回傳未勝，`status` 維持 `"playing"`，GameOverDialog 不開啟
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「15 分制：11-0 尚未達標 → 未贏」；E2E 為 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「15 分制下連贏 11 球不觸發 GameOverDialog」

#### Scenario: 結束後不再接受計分

- **WHEN** `status === "finished"` 時再 dispatch RALLY_WON
- **THEN** state 不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「finished 後 RALLY_WON 被 ignore」

### Requirement: Undo 機制

系統 SHALL 提供 Undo 以撤銷上一分，且 MUST 以「重建初始 state 後 replay `history.slice(0,-1)`」實作，SHALL NOT 使用反向運算 —— 因為 side-out 與 serverNumber 的轉移不可逆推。

`history` 為空時 Undo 按鈕 MUST 停用。實作位於 `nextjs-pickball/lib/scoreboard/reducer.ts` 與 `nextjs-pickball/components/scoreboard/ActionBar.tsx`。

#### Scenario: Undo 上一分

- **WHEN** 使用者按下撤銷按鈕且 history.length > 0
- **THEN** 以 `createInitialState({mode, firstServer})` 重建初始 state，replay `history.slice(0,-1)` 還原上一步
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 後 state 等於少做一次 RALLY_WON 的結果」

#### Scenario: Undo 後回到開賽狀態

- **WHEN** 使用者按下撤銷按鈕且 history.length === 1（只打過一球）
- **THEN** 分數回到 0-0，status 回到 `"setup"`，Undo 按鈕停用
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 退到開賽時 status 回到 setup」

#### Scenario: 空 history 不能 Undo

- **WHEN** history.length === 0
- **THEN** state 不變；Undo 按鈕以原生 `disabled` 屬性停用（`ActionBar.tsx` 的 `disabled={!canUndo}`，非 `aria-disabled`）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「空 history 時 UNDO 不變 state」

### Requirement: RWD 排版

系統 SHALL 依 `(orientation: landscape)` 切換兩種排版：橫式時兩隊面板左右並排，直式時上下排並顯示「建議橫向使用」提示橫幅。該橫幅 MUST 可關閉，且關閉狀態 MUST 存於 `sessionStorage`（分頁存活期間有效），SHALL NOT 使用 localStorage —— 換裝置方向的偏好不應跨分頁持久保留。

版面 SHALL 鎖定於視口高度且零垂直捲動：外層容器 MUST 使用 `h-dvh` + `overflow-hidden`（SHALL NOT 使用 `min-h-screen`／100vh —— 行動瀏覽器工具列展開時 100vh 大於可視高度），flex 鏈 MUST 補 `min-h-0` 使子項可收縮。手機直向、手機橫向、平板直向與桌機（含 1024x600 臨界尺寸）MUST 滿足 `scrollHeight <= clientHeight + 1`（容許 1px 次像素誤差），且「贏這球+」與 Undo／重置按鈕的 boundingBox MUST 完整落在 viewport 內（水平與垂直兩軸皆須檢查） —— `overflow-hidden` 使排版錯誤的失敗模式從「可捲動」變成「內容被裁切」，此驗收是唯一防線。

設定列（`ScoreboardSetup`）在窄視口下 MAY 折行為多列：未綁定時的設定控制項（比賽形式、先發球方、計分方式、目標分數）加上專注模式按鈕於 390px 寬視口無法單列容納，此折行為**預期行為而非缺陷**（實測折行後設定列約 115px，單列時約 60px）。折行後設定列高度增加，MUST 由多 viewport 零捲動驗收確認分數面板仍完整可見；SHALL NOT 為避免折行而縮減控制項尺寸或控制項間距 —— 縮減設定列容器自身的上下 padding 不在此限。

面板內的**所有**流體尺寸（分數字級、`gap`、`padding`）MUST 以同一基準收斂，即容器查詢單位（cqh/cqw）而非 `dvh`：`dvh` 反映整個視口高度，不會隨設定列折行擠壓掉的面板可用高度而縮小，與會縮小的分數字級步調不一致，內容總高度將超出面板實際可用高度。`justify-content: center` 在無 `safe` 關鍵字時會向頭尾**對稱溢出**，使相鄰面板在分隔線處互相重疊。

由於容器查詢單位在容器**自身**查不到自己（規格上會 fallback 回視口），`gap`／`padding` MUST 掛在 `@container-size` 容器的**內層 wrapper** 而非容器自身。容器自身 MUST 加 `overflow-hidden` 作為次像素殘差的最後防線，使溢出裁切在自己格內而不侵犯相鄰面板的可點擊區域。

**支援範圍下限為 390px 寬**（下方 Scenario 列出的四個 viewport 之最小寬度）。實測 320x568（初代 iPhone SE 尺寸）下名稱行會溢出面板頂部約 0.83px 並被裁切；該尺寸不在支援清單內，**此為已知且接受的限制**。成因是固定尺寸元素（名稱行 + 分數 + 發球指示 + 按鈕）的總高超出面板可用高度，屬結構性問題，SHALL NOT 以調整 `gap`／`padding` 係數嘗試補救 —— 真要支援 390px 以下需重新設計面板組成（例如在極矮面板隱藏發球指示文字），應另案提出。

分數字級 SHALL 隨面板實際可用高度流體縮放：每個 TeamPanel MUST 為 size container（`@container-size`，需 tailwindcss >= 4.3），分數字級 MUST 以容器查詢單位（cqh/cqw）搭配 `clamp()` 表達，`gap`／`padding` 同步流體化；SHALL NOT 以寬度斷點決定字級（如 `md:text-[14rem]` —— 平板直向與橫向手機以寬度誤中大字級正是溢出根因）。

上述禁令**僅及於字級**。`gap`／`padding` MAY 以 orientation 疊加寬度斷點分流密度：直向兩面板垂直對切、橫向並排，同一 cqh 係數在兩種形態下的「面板高度佔比」需求相差近兩倍（平板直向約 5.15%、桌機橫向約 2.83%），單一線性係數只能擇一。分流條件 MUST 精確到不牽動其他形態（實作採 `portrait:md:`，只命中「直向且寬 ≥768px」，手機直向與橫向手機皆不受影響）。字級 SHALL NOT 比照辦理 —— 字級已用 `min(37cqh,38cqw)` 讓兩種形態共用同一組平滑曲線，重新引入斷點正是先前的溢出根因。

實作位於 `nextjs-pickball/hooks/useOrientation.ts` 與 `nextjs-pickball/components/scoreboard/`。

#### Scenario: 橫式排版（landscape）

- **WHEN** `window.matchMedia("(orientation: landscape)").matches === true`
- **THEN** 兩隊面板左右並排（flex-row），分數大字，發球指示顯示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「橫式 viewport 兩隊面板左右並排」

#### Scenario: 直式排版（portrait）

- **WHEN** `window.matchMedia("(orientation: landscape)").matches === false`
- **THEN** 兩隊面板上下排（flex-col），上方顯示「建議橫向使用」提示橫幅
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「直式 viewport 顯示「建議橫向使用」提示橫幅」

#### Scenario: 提示橫幅可關閉

- **WHEN** 使用者按下提示橫幅的關閉按鈕（`X` 圖示，accessible name「關閉提示」）
- **THEN** 橫幅消失，`sessionStorage["scoreboard:hint-dismissed"]` 設為 "1"；分頁存活期間不再顯示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「直式提示橫幅可關閉並記入 sessionStorage」

#### Scenario: 多 viewport 零捲動

- **GIVEN** viewport 為 390x844（手機直向）、844x390（手機橫向）、768x1024（平板直向）或 1024x600（桌機臨界）之一
- **WHEN** 開啟 `/scoreboard`
- **THEN** `document.scrollingElement.scrollHeight <= clientHeight + 1`（容許次像素誤差），且「贏這球+」（兩顆）與「撤銷上一分」「重置比賽」按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見」

#### Scenario: 設定列折行不破壞零捲動

- **GIVEN** viewport 為 390x844（手機直向），設定列因設定控制項而折為兩列（未綁定時的組成見「加入計分方式後的版面」）
- **WHEN** 開啟 `/scoreboard`
- **THEN** 仍滿足零捲動驗收，且兩顆「贏這球+」與 Undo／重置按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見」（既有 test 涵蓋，本情境為其在設定列折行下的再確認）

#### Scenario: 核心按鈕不得被其他元素遮蔽

- **GIVEN** 任一支援的 viewport，**特別是高度最受限者**（Playwright `mobile-safari` project 的預設 viewport 為 390x664，是五個 project 中最矮；`mobile-chrome` 為 390x727）
- **WHEN** 點擊「贏這球+」、Undo 或重置按鈕
- **THEN** 點擊 MUST 實際命中目標按鈕，SHALL NOT 被隊伍面板名稱行或其他元素的 subtree 攔截
- **理由**：boundingBox 落在 viewport 內**不等於**可點擊 —— 兩個元素可以各自都在 viewport 內卻互相重疊。本 change 曾因設定列折行增高使 TeamPanel 內容溢出自身 box 約 10px、在分隔線處與相鄰面板碰頭，當時「多 viewport 零捲動」驗收全數通過卻仍無法點擊按鈕，即為此缺口的實例
- **與瀏覽器引擎無關**：同一組 390x664 尺寸下，webkit 與 chromium 引擎量測到的 `panelRect`／`buttonRect` 數值完全相同。`mobile-safari` 之所以是唯一失敗的 project，純粹因其預設 viewport 比 `mobile-chrome` 矮 63px，headroom 不足以吸收折行擠壓。驗收 SHALL NOT 僅跑高度較寬裕的 project 就宣告通過
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts` 的既有互動測試（Undo、重置二次確認、localStorage 持久化、連贏觸發 GameOverDialog）在 `--project=mobile-safari` 下 MUST 全數通過；Playwright 的 `subtree intercepts pointer events` 錯誤即為此情境失效的訊號

#### Scenario: 面板內容須保留邊界安全餘量

- **GIVEN** viewport 為 390x664（`mobile-safari` project 的預設尺寸，五個 project 中最矮）
- **WHEN** 量測兩個 TeamPanel 的 boundingBox 與其內容（名稱行、「贏這球+」按鈕）的 boundingBox
- **THEN** 內容距面板頂部與底部的餘量 MUST ≥ 4px
- **理由**：「有沒有重疊」是布林判定，餘量被壓到 0.94px 時它仍然回答「沒有」。本 change 曾一度處於這個狀態 —— 全部驗收皆綠，但任何 label 文案加長、按鈕 padding 微調或平台字型 hinting 差異都會使版面重新破裂，且因面板帶 `overflow-hidden` 而表現為靜默裁切。量化餘量使「防護正在變薄」本身成為可偵測的事件，SHALL NOT 僅以「目前沒有重疊」作為通過條件
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「面板內容不得貼齊邊界：底部餘量須保留安全值」。該 test MUST 自行 `setViewportSize(390, 664)` 而非依賴 project 預設值，使五個引擎都在已知最脆弱尺寸下受驗

#### Scenario: 分數字級隨面板高度縮放而非寬度斷點

- **GIVEN** TeamPanel 的可用高度因 orientation 切換、提示橫幅顯示／關閉而改變
- **WHEN** 檢視分數數字的字級來源
- **THEN** TeamPanel 根節點帶 `@container-size`，分數字級以 cqh/cqw + `clamp()` 表達；程式碼中不存在以寬度斷點（`md:` 等）指定分數字級的 class
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.contract.test.ts`（讀取原始碼的契約測試，剝除註解後斷言不存在 `sm|md|lg|xl:text-`，並反向驗證剝除邏輯未空轉）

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

### Requirement: 視覺回饋 Toast

系統 SHALL 僅在「分數未變但發球狀態改變」時顯示 toast，SHALL NOT 在得分時顯示 —— 分數大字本身已是足夠的視覺回饋，額外 toast 會造成資訊重複。

啟用 `prefers-reduced-motion: reduce` 時，toast SHALL 只淡入淡出、SHALL NOT 位移，顯示時長不變，並 SHALL 維持水平置中。

#### Scenario: Side-out toast

- **WHEN** RALLY_WON 後 servingTeam 換邊（分數不變）
- **THEN** 頂部顯示「Side Out · 換 X 發球」toast，1.6s 滑入停留滑出後消失
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.en.test.tsx`，it 名稱「中文語系的 Side Out 與換發球員提示與變更前逐字相同」

#### Scenario: 換發球員 toast

- **WHEN** RALLY_WON 後 serverNumber 1→2（同隊換人，分數不變）
- **THEN** 頂部顯示「換發球員 #2」toast，1.6s 後消失
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.en.test.tsx`，it 名稱「中文語系的 Side Out 與換發球員提示與變更前逐字相同」

#### Scenario: 得分不顯示 toast

- **WHEN** RALLY_WON 後分數有變動
- **THEN** 不顯示 toast
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」（E2E 驗收，合併前 gate）

#### Scenario: 減少動態時 toast 改用只改透明度的動畫

- **GIVEN** 使用者啟用 `prefers-reduced-motion: reduce`
- **WHEN** 檢查 `nextjs-pickball/app/globals.css` 的減少動態區塊與所用的 keyframes
- **THEN** `.animate-rally-feedback` 改用 `rallyFeedbackFade`，該 keyframes 只含 `opacity`、不含 `transform`；水平置中的位移改由該 class 自身提供
- **驗收**：`nextjs-pickball/app/globals.reduced-motion.test.ts`，it 名稱「減少動態時計分板提示只淡入淡出並保留置中」

#### Scenario: 減少動態時 toast 在瀏覽器中不位移且置中

- **GIVEN** 瀏覽器啟用 `prefers-reduced-motion: reduce`，位於 `/scoreboard`
- **WHEN** 接發方贏球而出現 toast，取動畫的起點、停留與終點
- **THEN** 各時間點 toast 的上緣位置相同、水平中心等於視窗中心（誤差 1px 內）；停留時不透明度為 1，起點與終點為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「減少動態時換發提示只淡入淡出且維持置中」（E2E 驗收，合併前 gate）

---

### Requirement: 按鈕版面穩定性

發球指示（ServeIndicator）SHALL 永遠佔據版面空間，非發球方 MUST 以 `invisible` 隱藏而非條件式不渲染，使「贏這球+」按鈕在發球權轉移時 SHALL NOT 上下跳動。

計分板是比賽中快速連點的介面，按鈕位移會直接造成誤觸，因此版面穩定性視為功能需求而非美觀偏好。

#### Scenario: 發球指示切換不引起版面位移

- **GIVEN** 計分板正在進行
- **WHEN** 發球權在兩隊之間切換（ServeIndicator 顯示/隱藏）
- **THEN** 「贏這球+」按鈕位置不上下跳動（indicator 永遠佔位，非發球方用 invisible 隱藏）

### Requirement: 賽前設定與階段鎖定

系統 SHALL 於 `status === "setup"` 期間允許調整比賽形式（`mode`：單打／雙打）、先發球方（`firstServer`）與目標分數（`targetScore`：11／15／21），並 MUST 在 `playing` 與 `finished` 階段忽略這三個 action。計分方式（`scoringMode`）的調整與鎖定另見「計分方式設定與階段鎖定」。

`mode` 與 `firstServer` 中途變更會使 `serverNumber` 與發球權推導失去基準，已累積的分數隨之失去意義；`targetScore` 中途變更雖不影響既有分數的有效性，仍 MUST 一併鎖定 —— 各項賽前設定行為一致可避免使用者建立「有些設定改得動」的錯誤心智模型，並使 `finished → playing` 的反向狀態轉換不必存在（11 分制已判勝後改為 15 分制是否要讓比賽復活，是本規格刻意不引入的複雜度）。比賽中變更分制的唯一路徑為經二次確認的重置。

**綁定對戰場次時目標分數額外鎖定**：`matchId !== null` 時，系統 MUST 在**所有階段**（含 `setup`）忽略 `SET_TARGET_SCORE`。目標分數為每輪設定、同一輪所有場地共用（`prd.md` 6.3.1），若允許單一場地在 setup 階段改掉分制，同一輪的三個場地會打不同分制，回填後的歷史紀錄也會失去可比性。`mode` 同樣由該輪的對戰方式決定，UI MUST NOT 提供切換入口；`firstServer` 仍 SHALL 於 `setup` 階段可調整——先發球方是每場現場決定的事，且不影響回填的比分。

`matchId` MUST 隨 `mode`、`firstServer`、`targetScore` 一併被視為「重建初始狀態時要原樣帶入」的欄位：UNDO 以「重建初始 state 後 replay」實作（見「Undo 機制」Requirement），RESET 亦重建初始 state，兩者若未帶入 `matchId`，狀態會在使用者按下 Undo 或重置的瞬間**靜默脫離綁定**並改寫獨立槽 `scoreboard:current:v1`，同時汙染獨立計分板的進度。

UI MUST 以原生 `disabled` 屬性表達鎖定狀態（`nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx` 的 `disabled={locked}`），未綁定時各控制項 MUST 有 `aria-label`（「比賽形式」「先發球方」「計分方式」「目標分數」）。綁定模式下目標分數 MUST 改以**唯讀文字**呈現（形如「本輪 15 分制」）而非 disabled 的 radiogroup，SHALL NOT 只把 radiogroup 設為 disabled —— disabled 的互動控制項仍向使用者暗示「這裡本來可以改」，而綁定模式下它永遠不會解鎖，唯讀文字才是誠實的表達，且少三顆按鈕可讓出高度預算給「返回對戰」入口（見「對戰場次綁定與失效處理」Requirement）。

目標分數 MUST 以 `role="radiogroup"` + 三顆 `role="radio"`（帶 `aria-checked`）表達 —— 三個分制為互斥單選，此語意使讀屏能告知「三選一」而非三個獨立開關。該群組 MUST 實作 WAI-ARIA APG 的 radio group 鍵盤模式：roving tabindex（僅選中項 `tabIndex=0`，使 Tab 進入群組即落在選中項、再按 Tab 離開整組）、方向鍵移動即選取並循環。索引計算 MUST 抽為純函式（`nextjs-pickball/lib/scoreboard/radio-navigation.ts`）並於該層 TDD，SHALL NOT 只寫在元件內 —— 依專案分層規範，元件的行為邏輯須下放到可單元測試的層級。此段僅適用於**未綁定**（`matchId === null`）的獨立計分板。

比賽形式、先發球方與計分方式的下拉選單 MUST 以 `position="popper"` 展開（`SelectContent` 的 prop），SHALL NOT 使用 shadcn 的預設值 `"item-aligned"` —— 後者會移動面板使**目前選中項**對齊觸發器，當選中的是第二個選項時面板整體上移約一格，而設定列緊貼 navbar 下方（觸發器 top 約 67px、navbar bottom 為 56px，僅 11px 間隙），面板上緣因此落入 navbar 範圍、第一個選項被遮掉一半。`popper` 固定在觸發器下方展開並自帶碰撞偵測，選中項不再影響面板位置。

此約束 MUST 於使用端（`ScoreboardSetup.tsx`）傳入，SHALL NOT 修改 `nextjs-pickball/components/ui/select.tsx` —— 該檔為 shadcn 原生元件，專案慣例為不自行修改其結構、更新走 shadcn CLI，且改動預設值會波及全站所有 Select。

重置（RESET）MUST 保留 `mode`、`firstServer`、`scoringMode`、`targetScore` 與 `matchId`、清空分數與 history、將 `status` 回到 `setup`，且 MUST 經二次確認才執行 —— 誤觸重置會讓整場比賽的分數消失且無法 Undo。**唯一例外**為獨立計分板（`matchId === null`）比賽結束對話框的「再來一局」：此時比賽已結束（`status === "finished"`）、終局比分已在對話框呈現，且該按鈕只在對話框內出現、按下本身即為明確意圖，SHALL 直接執行 RESET 而不再經二次確認；綁定對戰場次時比賽結束對話框 SHALL NOT 提供任何會觸發 RESET 的動作（見「比賽結束對話框的動作」Requirement）。ActionBar 的「重置」在任何階段、任何模式下仍 MUST 經二次確認。

UNDO 同樣 MUST 保留 `targetScore` 與 `matchId`：`UNDO` 以「重建初始 state 後 replay」實作（見「Undo 機制」Requirement），重建時若未帶入 `targetScore`，目標分數會靜默退回 11，使 15／21 分制的比賽在 Undo 後可能立即誤判為結束。此失效路徑僅在使用者按下 Undo 時顯現，正常計分完全正常，MUST 有獨立測試覆蓋。

#### Scenario: setup 階段可切換比賽形式

- **GIVEN** `status === "setup"` 且 `matchId === null`
- **WHEN** dispatch SET_MODE 切換為 singles
- **THEN** `mode` 更新，且 `serverNumber` 設為 1、`isFirstService` 設為 false（單打無 #2 發球員），`targetScore` 與 `matchId` 維持不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「setup 階段可切換 mode；切換到 singles 時 serverNumber=1、isFirstService=false」

#### Scenario: setup 階段可切換先發球方

- **GIVEN** `status === "setup"`
- **WHEN** dispatch SET_FIRST_SERVER
- **THEN** `firstServer` 更新，`mode`、`targetScore` 與 `matchId` 維持不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「setup 階段可切換 firstServer」

#### Scenario: setup 階段可切換目標分數

- **GIVEN** `status === "setup"` 且 `matchId === null`
- **WHEN** dispatch SET_TARGET_SCORE 切換為 15
- **THEN** `targetScore` 變為 15，`mode` 與 `firstServer` 維持不變，分數維持 0-0
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「setup 階段可切換 targetScore 且保留 mode 與 firstServer」

#### Scenario: 綁定對戰場次時 setup 階段仍不得變更目標分數

- **GIVEN** `matchId === "m1"`、`targetScore === 15` 且 `status === "setup"`
- **WHEN** dispatch SET_TARGET_SCORE 切換為 11
- **THEN** state 完全不變（`targetScore` 仍為 15）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「綁定場次時 setup 階段 ignore SET_TARGET_SCORE」

#### Scenario: 綁定模式的目標分數以唯讀文字呈現

- **GIVEN** 以 `/scoreboard?match=<有效 matchId>` 開啟且該輪為 15 分制
- **WHEN** 檢視設定列
- **THEN** 設定列顯示「本輪 15 分制」唯讀文字，`role="radiogroup"` 的目標分數群組 SHALL NOT 存在，比賽形式的下拉選單亦 SHALL NOT 存在
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式設定列以唯讀文字顯示目標分數且無比賽形式下拉」

#### Scenario: 下拉選單不得被 navbar 遮擋

- **GIVEN** 目前選中的是下拉選單的**第二個**選項（如比賽形式選「單打」、先發球方選「先發：對方」）
- **WHEN** 再次展開該下拉選單
- **THEN** 面板的上緣 MUST 不小於 navbar 的下緣，所有選項完整可見
- **理由**：「可互動」不等於「可見」。面板被遮住一半時選項仍可點擊，Playwright 的 `.click()` 也會照常通過（它只在 pointer events 真被攔截時失敗），因此功能測試對此類缺陷完全無感 —— 本 change 之前的 80 個 E2E 全數通過卻沒抓到。驗收 MUST 直接比較幾何座標，SHALL NOT 以「點得到」作為通過條件
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「下拉選單展開時不被 navbar 遮擋」

#### Scenario: 比賽進行中鎖定設定

- **GIVEN** `status === "playing"`
- **WHEN** dispatch SET_MODE、SET_FIRST_SERVER 或 SET_TARGET_SCORE
- **THEN** state 完全不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「playing 階段 ignore SET_MODE」、「playing 階段 ignore SET_FIRST_SERVER」與「playing 階段 ignore SET_TARGET_SCORE」

#### Scenario: 比賽結束後仍鎖定設定

- **GIVEN** `status === "finished"`
- **WHEN** dispatch SET_MODE、SET_FIRST_SERVER 或 SET_TARGET_SCORE
- **THEN** state 完全不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「finished 階段 ignore SET_MODE」、「finished 階段 ignore SET_FIRST_SERVER」與「finished 階段 ignore SET_TARGET_SCORE」

#### Scenario: UNDO 保留目標分數

- **GIVEN** `targetScore === 21`、比賽進行中且 `history.length > 0`
- **WHEN** dispatch UNDO
- **THEN** replay 後的 state 之 `targetScore` 仍為 21（SHALL NOT 退回 11），`status` 不因此誤判為 `finished`
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 後保留 targetScore，不退回預設 11」

#### Scenario: UNDO 與 RESET 保留 matchId

- **GIVEN** `matchId === "m1"`、比賽進行中且 `history.length > 0`
- **WHEN** dispatch UNDO，接著 dispatch RESET
- **THEN** 兩次的結果 state 之 `matchId` 皆為 `"m1"`（SHALL NOT 退回 `null`）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 與 RESET 後保留 matchId，不退回 null」

#### Scenario: 重置需二次確認且解除鎖定

- **GIVEN** 比賽進行中，設定控制項為 disabled
- **WHEN** 使用者按下「重置」
- **THEN** 先顯示標題為「確定要重置比賽？」的 AlertDialog；確認後分數與 history 清空、`status` 回到 `setup`、設定控制項恢復 enabled，且 `mode`、`firstServer` 與 `targetScore` 維持不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「RESET 保留 mode、firstServer 與 targetScore，清空分數與 history、status 回 setup」；E2E 為 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「重置含二次確認；確認後 mode toggle 解鎖（enabled）」

#### Scenario: 目標分數群組支援方向鍵導覽與 roving tabindex

- **GIVEN** `status === "setup"`、`matchId === null`、目前選中 11 分制
- **WHEN** 焦點位於目標分數群組並按下 ArrowRight 或 ArrowDown
- **THEN** 選取移至 15 分制、焦點同步移到該按鈕；再按兩次依序到 21 並循環回 11。ArrowLeft／ArrowUp 反向循環；Home／End 跳至首／末項
- **AND** 任一時刻僅選中項的 `tabIndex` 為 0，其餘為 -1
- **驗收**：`nextjs-pickball/lib/scoreboard/radio-navigation.test.ts`（索引計算的純函式層）；E2E 為 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「目標分數 radiogroup 支援方向鍵導覽與 roving tabindex」

#### Scenario: 比賽中方向鍵不得變更目標分數

- **GIVEN** `status === "playing"`（設定控制項皆為 disabled）
- **WHEN** 於目標分數群組按下任一方向鍵
- **THEN** 選取不變 —— 按鈕雖為原生 `disabled`，但 `onKeyDown` 掛在群組容器上仍會收到事件，實作 MUST 自行 guard `locked` 狀態
- **驗收**：同上 E2E test 的後段

#### Scenario: 目標分數控制項於比賽中為 disabled

- **GIVEN** 比賽已開始（`status === "playing"`）且 `matchId === null`
- **WHEN** 檢視設定列
- **THEN** 「目標分數」控制項與其餘設定控制項同為原生 `disabled`，使用者無法變更分制
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「比賽開始後三個賽前設定控制項皆為 disabled」（計分方式下拉的鎖定另由 test「計分方式在比賽開始後鎖定且重置後保留」驗收）

### Requirement: 目標分數可見性

系統 SHALL 在每個隊伍面板的名稱行同時顯示當前目標分數（形如「我方 · 15 分制」），SHALL NOT 僅依賴設定列呈現目標分數 —— 專注模式不渲染 `ScoreboardSetup`（見「專注模式」Requirement），若分制只出現在設定列，使用者進入專注模式後將無從判斷比賽何時結束（例如 21 分制打到 11-9 未結束時會誤以為程式故障）。

顯示位置 MUST 為既有的名稱行（`nextjs-pickball/components/scoreboard/TeamPanel.tsx` 的 label 節點），SHALL NOT 新增獨立的列或區塊 —— 頁面為 `h-dvh` + `overflow-hidden` 鎖高，新增節點會壓縮分數面板的高度預算，且溢出時的失敗模式是靜默裁切而非出現捲軸。

#### Scenario: 名稱行顯示目標分數

- **GIVEN** `targetScore === 15`
- **WHEN** 檢視任一隊伍面板
- **THEN** 名稱行呈現「我方 · 15 分制」／「對方 · 15 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「一般模式下隊伍面板顯示目標分數」

#### Scenario: 專注模式下目標分數仍可見

- **GIVEN** `targetScore === 21` 且已進入專注模式（設定列未渲染）
- **WHEN** 檢視計分板
- **THEN** 兩個隊伍面板的名稱行仍顯示「· 21 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「專注模式下隊伍面板仍顯示目標分數」

### Requirement: `/scoreboard` 之 metadata

系統 SHALL 為 `nextjs-pickball/app/[locale]/scoreboard/page.tsx` 以依語系的 `generateMetadata` 提供獨立 metadata（經 `nextjs-pickball/i18n/page-metadata.ts` 取翻譯檔 `scoreboard.metaTitle`、`scoreboard.metaDescription`；英文值見 `messages/en.json`）。中文 title 為「計分板 | 匹克球指南」、description 為「匹克球計分板，支援單打與雙打、發球得分與落地得分，還能用手機錄影並把比分顯示在影片上。」。

`/scoreboard` 為公開內容頁，SHALL 對搜尋引擎開放索引，SHALL NOT 設定 `robots.index: false` —— noindex 只適用於 `/health` 這類內部診斷路由（見 `api-connectivity` capability）。

#### Scenario: `/scoreboard` 匯出 metadata 且開放索引

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 呼叫 `nextjs-pickball/app/[locale]/scoreboard/page.tsx` 匯出的 `generateMetadata`
- **THEN** 回傳值的 title 與 description 如上；回傳值不含 `robots` key（layout 兩語系皆不設定 robots，見 `i18n`「兩個語系的公開頁開放搜尋索引並宣告語系對應」）
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」與「公開內容頁的 generateMetadata 不設定 robots」

### Requirement: 對戰場次綁定與失效處理

系統 SHALL 支援以 URL search parameter `?match=<matchId>` 開啟綁定特定對戰場次的計分板；未帶該參數時 `/scoreboard` MUST 維持既有的獨立計分板行為，SHALL NOT 因本功能而改變任何既有互動。

`matchId` MUST 由頁面（server component）自 `searchParams` 讀出後以 prop 傳入計分板元件，SHALL NOT 於 client 端以 `useSearchParams()` 取得 —— prop 注入使綁定值可在單元測試直接餵入而不需 mock `next/navigation`，也不必為靜態預渲染補 Suspense 邊界（見 design Decision 3）。

**綁定的建立**：計分板 SHALL NOT 以回合資料（本機 `matchmaker:round:v1` 或雲端回合）推導場次是否存在，也 SHALL NOT 以它建立初始狀態。該場次的初始狀態（`mode`、`targetScore`、`matchId`）MUST 由對戰頁在導向前寫入分槽（seed，見 `match-stage` capability）。唯一的回合讀取是綁定有效且分槽仍為 `"setup"` 時，依「綁定場次的計分板頁重讀本輪設定的時機」對齊目標分數與計分方式；回合中找不到該場時不對齊，綁定是否有效仍只看分槽。因此對計分板而言：

> **該 `matchId` 在 `scoreboard:matches:v1` 有條目 ⟺ 綁定有效。**

此等價關係 MUST 由「重排本輪或重置名單時清除對應計分板進度」維持（見 `round-lifecycle` capability）。採此不變式而非反查回合資料，是為了不讓 `scoreboard` capability 反向相依於 matchmaker 的回合模型——該相依會使回合 schema 的任何調整都波及獨立計分板（見 design Decision 2）。對齊的判定 MUST 集中於 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`，頁面事件訂閱與雲端回合讀取 MUST 集中於 `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts`；回合讀取（本機 `readRound`、雲端經上述讀取器）只由 `nextjs-pickball/hooks/useScoreboardStore.ts` 發起，`nextjs-pickball/hooks/useRemoteMatchSlotStore.ts` 只以 `applySlotAction` 套用對齊動作、不讀取回合；`nextjs-pickball/lib/scoreboard/` 與 `nextjs-pickball/components/scoreboard/` SHALL NOT import 回合模型，獨立計分板不讀取回合。

**失效處理**（`prd.md` §11「由計分板返回時該場次已被刪除或該輪已重設」）：以 `?match=<matchId>` 開啟但該 `matchId` 無對應條目時，系統 MUST 顯示繁體中文說明，指出可能原因（該輪已重設或該場次已被刪除）並提供兩個出口：「回到對戰頁」與「改用獨立計分板」。訊息 SHALL NOT 顯示技術錯誤碼、SHALL NOT 顯示空白畫面，也 SHALL NOT 靜默退回獨立計分板——靜默退回會讓使用者以為自己仍在計那一場，最後把分數計在無人接收的獨立槽裡。

失效狀態下系統 SHALL NOT 建立該 `matchId` 的新條目，亦 SHALL NOT 寫入 `scoreboard:current:v1`；使用者選擇「改用獨立計分板」後 MUST 導向不帶參數的 `/scoreboard`，此後才恢復獨立槽的讀寫。

**返回動線**：綁定模式的設定列 MUST 提供「返回對戰」入口導回對戰頁，並 MUST 顯示該場的場地標示（形如「場地 3」），使多場地並行時使用者能確認自己正在計哪一場。專注模式不渲染設定列（見「專注模式」Requirement），此時返回入口與場地標示一併隱藏為**預期行為**——目標分數仍由隊伍面板名稱行呈現（見「目標分數可見性」Requirement），退出專注模式即可返回。

綁定模式 SHALL NOT 改變 Undo、全螢幕、專注模式與計分規則的任何行為。

實作位於 `nextjs-pickball/app/[locale]/scoreboard/page.tsx`（讀 `searchParams`）、`nextjs-pickball/components/scoreboard/Scoreboard.tsx`、`nextjs-pickball/components/scoreboard/MatchBindingNotice.tsx` 與 `nextjs-pickball/hooks/useScoreboardStore.ts`。

#### Scenario: 綁定模式讀寫對應場次的槽

- **GIVEN** `scoreboard:matches:v1` 內存在 `m1` 的條目（15 分制、進行中）
- **WHEN** 以 `matchId = "m1"` 呼叫 `useScoreboardStore` 並在 mount 後計一分
- **THEN** hydrate 後的 state 為 `m1` 的既有進度、`matchId` 為 `"m1"`、綁定狀態為 `bound`，且計分後只有 `m1` 的條目被更新，`scoreboard:current:v1` 不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「帶 matchId 時 hydrate 自對應槽且只寫回該槽」

#### Scenario: 未帶 matchId 時維持獨立計分板

- **GIVEN** `scoreboard:current:v1` 有合法的既有進度
- **WHEN** 不帶 `matchId` 呼叫 `useScoreboardStore`
- **THEN** hydrate 後的 state 為該進度、`matchId` 為 `null`、綁定狀態為 `standalone`，`scoreboard:matches:v1` 不被讀取也不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「未帶 matchId 時沿用獨立槽且不觸碰分槽 key」

#### Scenario: 場次已失效時回報 missing 且不寫入任何槽

- **GIVEN** `scoreboard:matches:v1` 內不存在 `gone` 這個 matchId
- **WHEN** 以 `matchId = "gone"` 呼叫 `useScoreboardStore`
- **THEN** 綁定狀態為 `missing`，`scoreboard:matches:v1` 不新增條目，`scoreboard:current:v1` 亦不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「matchId 無對應槽時回報 missing 且不建立新條目」

#### Scenario: 失效時顯示繁體中文說明與兩個出口

- **WHEN** 使用者開啟 `/scoreboard?match=gone`（該場次已被刪除或該輪已重設）
- **THEN** 畫面顯示繁體中文說明，內容指出可能原因並提供「回到對戰頁」與「改用獨立計分板」兩個按鈕，畫面中不出現任何技術錯誤碼或堆疊訊息
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「場次失效時顯示繁中說明與兩個出口且不顯示技術錯誤碼」

#### Scenario: 選擇改用獨立計分板

- **GIVEN** 正處於場次失效的畫面
- **WHEN** 使用者按下「改用獨立計分板」
- **THEN** 導向不帶參數的 `/scoreboard`，計分板恢復可操作並讀寫 `scoreboard:current:v1`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「失效畫面可切換為獨立計分板並恢復計分」

#### Scenario: 綁定模式顯示場地標示與返回入口

- **GIVEN** 以 `/scoreboard?match=<場地 3 的 matchId>` 開啟
- **WHEN** 檢視設定列
- **THEN** 顯示「場地 3」標示與「返回對戰」按鈕；按下後回到對戰頁
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式顯示場地標示且返回對戰可回到對戰頁」

#### Scenario: 綁定模式下多 viewport 仍零捲動

- **GIVEN** viewport 為 390x844（手機直向）、844x390（手機橫向）、768x1024（平板直向）或 1024x600（桌機臨界）之一
- **WHEN** 開啟 `/scoreboard?match=<有效 matchId>`
- **THEN** `document.scrollingElement.scrollHeight <= clientHeight + 1`，且兩顆「贏這球+」與「撤銷上一分」「重置比賽」按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見」

### Requirement: 綁定場次的隊伍標示

以 `?match=<matchId>` 開啟且綁定有效（`bindingStatus === "bound"`）時，兩隊面板 SHALL 顯示該隊球員的姓名與雙色漸層色塊：單打每隊 1 筆、雙打每隊 2 筆，資料來源為對戰頁在建立 seed 時寫入 `state.teamPlayers` 的球員顯示資訊（見 `match-stage` capability 的「場地區塊的計分板入口」Requirement）。

`teamPlayers` 為 `null` 時（獨立 `/scoreboard`，或本次變更前已建立的舊版計分板槽）MUST 維持既有的「我方」／「對方」純文字呈現，SHALL NOT 因本 Requirement 而改變任何既有互動——這是為既有的獨立計分板使用者與已在使用中的綁定場次保留的向後相容路徑，也是本 Requirement 唯一涉及的行為分歧點。

計分板 SHALL NOT 自行計算球員姓名色塊的前景文字色，MUST 直接採用 `teamPlayers` 內已算好的 `foreground` 欄位——`nextjs-pickball/lib/scoreboard/` 與 `nextjs-pickball/components/scoreboard/` 不得 import `lib/matchmaker/` 的計算邏輯（`matchmaker-scoreboard-binding` design Decision 2 的單向相依；綁定場次的回合對齊例外見「對戰場次綁定與失效處理」）。若計分板自行判斷亮度，日後 `pickTextColor` 的公式調整將只影響對戰頁而不影響計分板，兩處的文字可讀性會逐漸分歧。

`teamPlayers` 為 seed 建立當下的**快照**：球員之後改名或改色不會回頭同步既有分槽內容，需等該場次重新走一次「進入計分板」的 seed 建立流程才會更新（且該流程 SHALL NOT 覆蓋既有進度，見 `match-stage` capability 的「已有進度時再次進入不覆蓋」Scenario，因此進行中的場次即使重新進入也不會更新已顯示的姓名色塊）。此為刻意接受的限制：與 `match-history` capability「姓名快照優先於即時查表」的既有設計精神一致（球員被刪除或改名後，快照仍需完整呈現當時狀態），但兩者各自獨立實作、不共用 schema。

`teamPlayers` MUST 隨 `mode`、`firstServer`、`targetScore`、`matchId`、`courtNumber` 一併被視為「重建初始狀態時要原樣帶入」的欄位：UNDO 以「重建初始 state 後 replay」實作（見「Undo 機制」Requirement），RESET 亦重建初始狀態，兩者若未帶入 `teamPlayers`，球員姓名色塊會在使用者按下 Undo 或重置的瞬間**靜默消失**，此失效路徑僅在使用者操作 Undo／重置時顯現，正常計分完全正常，MUST 有獨立測試覆蓋。

顯示位置 MUST 為 `nextjs-pickball/components/scoreboard/TeamPanel.tsx` 既有的名稱行，SHALL NOT 新增獨立的列或區塊——理由與「目標分數可見性」Requirement 相同：頁面為 `h-dvh` + `overflow-hidden` 鎖高，新增節點會壓縮分數面板的高度預算，且溢出時的失敗模式是靜默裁切而非出現捲軸。加入球員姓名色塊後，多 viewport 零捲動的既有驗收基準（見「RWD 排版」Requirement）MUST 於綁定模式下重新確認仍然成立。

姓名色塊 MUST 顯示姓名文字，SHALL NOT 只呈現色塊而無文字——色彩不得作為唯一資訊來源（`prd.md` 12.5）。

實作位於 `nextjs-pickball/lib/scoreboard/types.ts`（`teamPlayers` 欄位與其型別）、`nextjs-pickball/lib/scoreboard/reducer.ts`（UNDO／RESET／HYDRATE 保留）與 `nextjs-pickball/components/scoreboard/TeamPanel.tsx`（既有名稱行的渲染）；seed 的建立邏輯屬 `match-stage` capability。

#### Scenario: 綁定模式兩隊面板顯示球員姓名色塊

- **GIVEN** 由對戰頁的「進入計分板」入口進入某場雙打對戰的計分板
- **WHEN** 檢視兩隊面板的名稱行
- **THEN** 每隊面板顯示該隊兩位球員的姓名，且各自帶有以其 `colorFrom`／`colorTo` 為漸層背景、`foreground` 為文字色的色塊
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「由對戰頁進入時面板顯示球員姓名」

#### Scenario: UNDO 與 RESET 保留 teamPlayers

- **GIVEN** `teamPlayers` 不為 `null`、比賽進行中且 `history.length > 0`
- **WHEN** dispatch UNDO，接著 dispatch RESET
- **THEN** 兩次的結果 state 之 `teamPlayers` 皆與原值相同（SHALL NOT 退回 `null`）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 與 RESET 後保留 teamPlayers，不退回 null」

#### Scenario: HYDRATE 保留 teamPlayers

- **GIVEN** localStorage 中儲存的 state 含非 `null` 的 `teamPlayers`
- **WHEN** 頁面重整後 dispatch HYDRATE
- **THEN** 還原後的 state 之 `teamPlayers` 與儲存值相同
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「HYDRATE 原樣保留帶入的 teamPlayers」

#### Scenario: 綁定模式含球員姓名色塊時多 viewport 仍零捲動

- **GIVEN** viewport 為 390x844（手機直向）、844x390（手機橫向）、768x1024（平板直向）或 1024x600（桌機臨界）之一
- **WHEN** 以帶球員姓名色塊的雙打對戰開啟 `/scoreboard?match=<有效 matchId>`
- **THEN** `document.scrollingElement.scrollHeight <= clientHeight + 1`，且兩顆「贏這球+」與「撤銷上一分」「重置比賽」按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式含球員姓名色塊時多 viewport 仍零捲動」

### Requirement: 登入時獨立計分板以雲端為準

`useScoreboardStore(matchId)` SHALL 為選擇器：`resolveStorageMode(useSession())` 為 `"remote"` 時，`matchId === null` 回傳
`hooks/useRemoteScoreboardStore.ts` 的狀態、`matchId` 非 `null` 回傳 `hooks/useRemoteMatchSlotStore.ts` 的狀態；`"pending"` 時回傳等待中結果（初始狀態、不做事的 `dispatch`、`bindingStatus` 為 `standalone`／`pending`、`syncStatus` 為 `"pending"`（session 無法確認時為 `"unavailable"`），見 `user-data-sync`「資料來源確定前的等待中畫面」與「session 無法確認時的阻擋畫面與本機備援」）；本機模式回傳本機實作（`hooks/useScoreboardStore.ts` 內的 `useLocalScoreboardStore`，除改以 `applySlotAction` 接受「本機綁定場次的計分板頁對齊本輪設定」的對齊動作外，程式碼與 B5 前的
`useScoreboardStore` 相同）。回傳值 MUST 為 `[state, dispatch, bindingStatus, syncStatus]`：前三個元素語意不變，`syncStatus` 型別為 `DataStatus`，本機模式在本機計分讀入前為 `"pending"`、讀入後恆為 `"local"`。

雲端實作 `useRemoteScoreboardStore({ enabled, onUnauthorized })` MUST：

1. `enabled` 由 false 變 true 時 `GET /api/scoreboard/current`（`syncStatus` 為 `loading`）；成功且 `data` 非 `null` 時 dispatch `HYDRATE`，
   `data` 為 `null` 時維持 `createInitialState()`；記下 `version`，狀態轉為 `synced`。載入成功後 SHALL NOT 立即把狀態寫回雲端。
2. 載入失敗（`failed`／`rejected`）時狀態為 `load-failed`，SHALL NOT 送出任何 PUT——在不知道雲端版本的情況下寫入只會得到 409 或覆蓋未知資料。
3. 使用者動作（dispatch）造成的狀態變更，經「最新優先的雲端儲存」以 `{ data: state, version }` PUT；成功後以回應的 `version` 更新記錄。
4. PUT 回 409 時依 `user-data-sync`「同步狀態與提示」處理衝突：重新 GET、以雲端狀態取代（`HYDRATE`；雲端 `data` 為 `null` 時回到初始狀態）、狀態為 `conflict`。
5. GET 或 PUT 回 401 時呼叫 `onUnauthorized` 並停止送出。
6. `enabled` 為 false 時不發出任何請求。

雲端分槽實作 `useRemoteMatchSlotStore({ enabled, matchId, onUnauthorized })` MUST 比照上列 1～6，差異如下：

- 讀取為 `GET /api/matchmaker/slots/:matchId`；`data` 為 `null` 時 `bindingStatus` 為 `missing`（場次已失效、已完成或已被重排），非 `null` 時 dispatch `HYDRATE` 並為 `bound`；
  載入完成前 `bindingStatus` 為 `pending`。`missing` 時 SHALL NOT 送出任何 PUT（與本機分槽「不為失效場次建立條目」一致）。
- 寫入為 `PUT /api/matchmaker/slots/:matchId`，body `{ data: state, version }`。
- 409 時重新 GET：回 `null`（該場已被送出比分或重排）時 `bindingStatus` 轉為 `missing`，畫面顯示既有的失效說明；非 `null` 時以雲端狀態取代並回報 `conflict`。
- 分槽的**建立**不由本 hook 負責：由 `CourtCard` 在導向前完成（`round-lifecycle`「登入時回合與場次分槽以雲端為準」）。
- 載入為 `bound` 後，「雲端綁定場次的計分板頁對齊本輪設定」dispatch 的對齊動作若改變狀態，MUST 視為使用者變更並以目前 version 寫入；對齊動作未改變狀態時 SHALL NOT 寫入。第 1 點「載入成功後 SHALL NOT 立即把狀態寫回雲端」只禁止把載入結果原樣寫回，不適用於與雲端內容不同的對齊結果。

後端 `PUT /api/scoreboard/current` 只存獨立計分板：`data.matchId` 非 `null` 時 MUST 回 `400 { "error": "INVALID_BODY" }`（場次分槽走 `/api/matchmaker/slots/*`，見 `round-lifecycle`「回合與送出比分的雲端 API」）。

`components/scoreboard/Scoreboard.tsx` 在 `isContentBlocked(syncStatus)`（`pending`、`unavailable`、`loading` 或 `load-failed`）時 MUST 以 `SyncStatusNotice` 取代計分畫面（此時沒有可信的比分可顯示）；
其餘非 `local` 狀態照常顯示計分畫面，並在畫面上方疊加 `SyncStatusNotice`。非 `local` 時計分板根元素 MUST 帶 `data-sync-status={syncStatus}`（E2E 等待依據），
`local` 時 SHALL NOT 帶此屬性。

#### Scenario: 後端拒絕寫入綁定場次的狀態

- **GIVEN** 已登入
- **WHEN** 以 `{ data: <matchId 為 "m1" 的合法 ScoreboardState>, version: 0 }` 呼叫 `PUT /api/scoreboard/current`
- **THEN** 回 400 與 `{ "error": "INVALID_BODY" }`，之後 GET 仍為 `{ data: null, version: 0 }`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「data.matchId 非 null 時回 400 INVALID_BODY」

#### Scenario: 選擇器在已登入且未綁定場次時改用雲端

- **GIVEN** mock `useSession` 為已登入，fetch 的 GET 回 `{ data: <比分 4:2 的狀態>, version: 3 }`
- **WHEN** `useScoreboardStore(null)` mount
- **THEN** 最終 `state.scores` 為 `{ us: 4, them: 2 }`、`syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「已登入且未帶 matchId 時改用雲端並回傳 syncStatus」

#### Scenario: 訪客或 session 載入中時走本機

- **GIVEN** mock `useSession` 分別為 `loading`（不帶上次登入提示 `signedInHint`） 與 `ready`／`authEnabled: false`
- **WHEN** `useScoreboardStore(null)` mount 並 dispatch `RALLY_WON`
- **THEN** `syncStatus` 為 `local`；分數寫入 `localStorage["scoreboard:current:v1"]`；沒有任何對 `/api/scoreboard/*` 的請求
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「session 載入中或訪客時走本機且 syncStatus 為 local」

#### Scenario: 雲端載入成功即還原且不立即寫回

- **GIVEN** `enabled: true`，GET 回 `{ data: <比分 7:5 的狀態>, version: 2 }`
- **WHEN** hook mount 並等待載入完成
- **THEN** `state.scores` 為 `{ us: 7, them: 5 }`、`syncStatus` 依序經過 `loading` 到 `synced`；沒有任何 PUT
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「啟用後 GET 成功即 HYDRATE 並回報 synced，且不立即寫回」

#### Scenario: 雲端尚無資料時以初始狀態起手

- **GIVEN** GET 回 `{ data: null, version: 0 }`
- **WHEN** hook mount，之後 dispatch `RALLY_WON`
- **THEN** 載入後 state 等於 `createInitialState()`；dispatch 後送出的 PUT body 之 `version` 為 0
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「雲端無資料時維持初始狀態，第一次儲存帶 version 0」

#### Scenario: 計分後以目前版本儲存

- **GIVEN** 已載入 `version: 2`
- **WHEN** dispatch `RALLY_WON`，PUT 回 `{ data, version: 3 }`，再 dispatch 一次
- **THEN** 第一次 PUT 的 `version` 為 2、第二次為 3；`syncStatus` 最後為 `synced`
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「dispatch 後以目前 version PUT 新狀態，成功後沿用回應的 version」

#### Scenario: 版本衝突時重新載入雲端狀態

- **GIVEN** 已載入 `version: 2`
- **WHEN** dispatch 後 PUT 回 409，接著的 GET 回 `{ data: <比分 9:9 的狀態>, version: 5 }`
- **THEN** `state.scores` 為 `{ us: 9, them: 9 }`、`syncStatus` 為 `conflict`；下一次 dispatch 的 PUT 帶 `version: 5`
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「PUT 回 409 時重新 GET 並以雲端狀態取代，狀態為 conflict」

#### Scenario: 載入失敗時不寫入

- **GIVEN** GET 回 500
- **WHEN** hook mount 後 dispatch `RALLY_WON`
- **THEN** `syncStatus` 為 `load-failed`，沒有任何 PUT
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「GET 失敗時狀態為 load-failed 且不送出任何 PUT」

#### Scenario: 401 時交回 session 處理

- **WHEN** 分別在 GET 與 PUT 收到 401
- **THEN** `onUnauthorized` 各被呼叫一次，之後不再送出請求
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「GET 或 PUT 回 401 時呼叫 onUnauthorized 且不再送出」

#### Scenario: 停用時不發請求

- **WHEN** 以 `enabled: false` mount 並 dispatch
- **THEN** fetch 未被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「enabled 為 false 時不發出任何請求」

#### Scenario: 登入後計分可在重新整理後還原

- **GIVEN** 以測試帳號的 storage state 開啟 `/scoreboard`，雲端資料已清空
- **WHEN** 得分三次、等到 `[data-sync-status="synced"]`，重新整理頁面
- **THEN** 比分仍為 3:0；`localStorage["scoreboard:current:v1"]` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「登入後計分在重新整理後由雲端還原且不寫入本機」

#### Scenario: 另一個裝置看到同一場比賽

- **GIVEN** context A 已得分兩次並同步完成
- **WHEN** 以同一 storage state 開新的 context B 開啟 `/scoreboard`
- **THEN** B 顯示比分 2:0
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「另一個瀏覽器 context 載入同一份雲端比分」

#### Scenario: 另一裝置先寫入時顯示衝突並載入最新比分

- **GIVEN** context A 與 B 都已載入同一版本
- **WHEN** A 得分一次並同步完成，之後 B 得分一次
- **THEN** B 顯示「資料已在其他裝置更新，已重新載入最新資料」，B 的比分等於 A 的比分
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「另一裝置先寫入時顯示衝突提示並載入最新比分」

#### Scenario: 儲存失敗時提示並自動重試

- **GIVEN** 以 `page.route` 讓第一次 `PUT /api/scoreboard/current` 回 503
- **WHEN** 得分一次
- **THEN** 顯示「尚未儲存到雲端，將自動重試」；解除攔截後提示消失、`data-sync-status` 回到 `synced`，重新整理後比分保留
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「儲存失敗時顯示重試提示並於恢復後自動送出」

#### Scenario: 雲端載入失敗時不顯示計分畫面

- **GIVEN** 以 `page.route` 讓 `GET /api/scoreboard/current` 回 500
- **WHEN** 開啟 `/scoreboard`
- **THEN** 顯示「無法載入雲端資料，請重新整理頁面」，計分按鈕不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「雲端載入失敗時顯示錯誤提示且不顯示計分畫面」

#### Scenario: 雲端分槽載入後為 bound 且以目前版本儲存

- **GIVEN** `enabled: true`，`GET /api/matchmaker/slots/m1` 回 `{ data: <m1 比分 2:1 的狀態>, version: 4 }`
- **WHEN** hook mount 並 dispatch `RALLY_WON`
- **THEN** `bindingStatus` 依序為 `pending`、`bound`；PUT `/api/matchmaker/slots/m1` 的 `version` 為 4；載入後沒有立即寫回
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「雲端分槽載入後為 bound 並以目前 version 儲存」

#### Scenario: 雲端分槽不存在時為 missing 且不寫入

- **GIVEN** GET 回 `{ data: null, version: 0 }`
- **WHEN** hook mount 並 dispatch `RALLY_WON`
- **THEN** `bindingStatus` 為 `missing`；沒有任何 PUT
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「雲端分槽不存在時 bindingStatus 為 missing 且不送出 PUT」

#### Scenario: 雲端分槽衝突後已被送出時轉為 missing

- **GIVEN** 已載入 `m1`（version 4）
- **WHEN** PUT 回 409，重新 GET 回 `{ data: null, version: 0 }`
- **THEN** `bindingStatus` 為 `missing`；之後的 dispatch 不送出 PUT
- **AND** 若重新 GET 回非 null 的狀態，則以其取代並回報 `conflict`
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「分槽 PUT 衝突後依重新載入結果轉為 missing 或 conflict」

#### Scenario: 雲端分槽的 401 與停用

- **WHEN** GET 回 401；另一次以 `enabled: false` mount 並 dispatch
- **THEN** 前者呼叫 `onUnauthorized` 一次；後者 fetch 未被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「分槽 GET 回 401 時呼叫 onUnauthorized，enabled 為 false 時不發請求」

#### Scenario: 登入時場次計分板的進度由雲端還原

- **GIVEN** 以測試帳號登入，已產生一輪
- **WHEN** 從場地 1 的場地卡進入計分板、得分兩次並等到同步完成、重新整理
- **THEN** 比分仍為 2:0；本機 `scoreboard:matches:v1` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入時場次計分板的進度在重新整理後由雲端還原且不寫入本機」

### Requirement: 本機模式的 localStorage 持久化

系統 SHALL 於每次 state 變更後把計分狀態寫入 localStorage，並 SHALL 於頁面 mount 後還原。寫入的**槽位**由 state 的 `matchId` 決定：

| `matchId` | 槽位 | 用途 |
|---|---|---|
| `null` | `localStorage["scoreboard:current:v1"]`（單一物件） | 獨立使用 `/scoreboard`，行為與本次變更前逐字相同 |
| 非 `null` | `localStorage["scoreboard:matches:v1"]` 內以 `matchId` 為鍵的條目 | 由對戰場次進入的計分板，一場一槽 |

分槽是**必要**而非最佳化：現行單一場次的設計下，主持人開多個場地並依序進入計分板時，後一場的第一球會覆蓋前一場的進度，且既有的「損壞資料 fallback」機制會讓覆蓋**靜默發生**——使用者只看到分數消失，沒有任何錯誤提示（`prd.md` 6.3.1、13.4）。

寫入的槽位 MUST 由 `state.matchId` 推導，SHALL NOT 由呼叫端另外傳入槽位參數——兩個真實來源會讓「寫錯槽」成為可能的失效模式，而該失效同樣是靜默的。

寫入前與讀取後 MUST 經 zod schema 驗證。`scoreboard:current:v1` 驗證失敗 MUST 清除該 key 並以 `createInitialState()` 起手，SHALL NOT 讓損壞資料使頁面崩潰。`scoreboard:matches:v1` MUST **逐筆降級**：整份不是合法 JSON 或不是物件時清除整個 key；能解析為物件時，僅丟棄無法通過 `ScoreboardStateSchema` 的條目並以 `console.warn` 記錄被丟棄的筆數，其餘場地的進度 MUST 保留——一個場地的損壞資料 SHALL NOT 連坐清空其他正在進行中的場地。

**向後相容策略**：往 `ScoreboardStateSchema` 新增欄位時 MUST 以 zod `.default()` 提供預設值，使既有的 v1 資料在缺少該欄位時被補值而非判定為損壞；SHALL NOT 因新增欄位而 bump storage key —— 兩種做法都會讓已在進行中的比賽在使用者重整頁面時分數歸零，而「清除損壞資料」的既有機制會讓這件事**靜默發生**（`safeParse` 失敗 → `removeItem` → 回 null → 以初始 state 起手），使用者只會看到分數消失，沒有任何錯誤提示。本次新增的 `matchId` 欄位 MUST 為 `z.string().nullable().default(null)`，使本次變更前寫入 `scoreboard:current:v1` 的資料被補為 `null`（即獨立計分板）而非判定為損壞。本次變更新增的 `teamPlayers` 欄位比照 `matchId`／`courtNumber` 的既有先例，同為 `.nullable().default(null)`，使本次變更前寫入的資料與獨立計分板皆被補為 `null`（不顯示球員姓名色塊）而非判定為損壞。

**儲存模式**（`user-data-sync`「前端依 session 選擇儲存模式」）：本 Requirement 只規範**本機模式**的行為。
雲端模式（已登入）下，不論 `matchId` 是否為 `null`，計分狀態皆改由「登入時獨立計分板以雲端為準」Requirement 規範：使用者操作（dispatch）SHALL NOT 改變
`localStorage["scoreboard:current:v1"]` 與 `localStorage["scoreboard:matches:v1"]` 的內容——兩個 key 保留的是訪客時期的資料（作為本機資料匯入雲端的來源），雲端模式把比分寫進它們會讓登出後的訪客看到登入時的比賽。
選擇器仍會掛載本機實作（hooks 不可條件式呼叫），因此 mount 時本機實作仍依本 Requirement 讀取這兩個 key：損壞資料照既有規則清除或逐筆降級，讀到的合法狀態可能以相同內容重新序列化寫回；這些讀寫不改變使用者可見的訪客資料。
場次分槽的生命週期與對戰回合綁定（建立、自動送出、鎖定目標分數、清除），分槽 MUST 與回合留在同一個儲存位置：本機模式皆在 LocalStorage，雲端模式皆在後端（`round-lifecycle`「回合與送出比分的雲端 API」）。

實作位於 `nextjs-pickball/lib/scoreboard/storage.ts`（依 `matchId` 分派的唯一對外入口）與 `nextjs-pickball/lib/scoreboard/match-slots.ts`（分槽 key 的 schema、逐筆降級與批次清除），驗收錨點為 `nextjs-pickball/lib/scoreboard/storage.test.ts` 與 `nextjs-pickball/lib/scoreboard/match-slots.test.ts`。

#### Scenario: 分數自動保存

- **WHEN** 使用者更新分數（dispatch RALLY_WON / UNDO / RESET）且 `matchId === null`
- **THEN** 當前 state 寫入 `localStorage["scoreboard:current:v1"]`（zod 驗證後序列化），保存內容含分數、發球狀態、history、`mode`、`firstServer`（起手方設定，UNDO replay 必要）、`targetScore`、`matchId` 與 `teamPlayers`
- **驗收**：`nextjs-pickball/lib/scoreboard/storage.test.ts`，it 名稱「write 後 read 可取回相同 state」

#### Scenario: 頁面重整回復

- **WHEN** 使用者重整頁面，localStorage 有合法的 state
- **THEN** 頁面 mount 後 dispatch HYDRATE，恢復分數、發球狀態與目標分數
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「localStorage 持久化：reload 後分數保留」

#### Scenario: 舊版資料缺少 targetScore 時補預設值

- **GIVEN** `localStorage["scoreboard:current:v1"]` 存有本次變更前寫入的資料（不含 `targetScore` 欄位）且其餘欄位合法
- **WHEN** 呼叫 `readScoreboard()`
- **THEN** 回傳的 state 之 `targetScore` 為 `11`，該 key SHALL NOT 被清除，比賽的分數與 history 完整保留
- **驗收**：`nextjs-pickball/lib/scoreboard/storage.test.ts`，it 名稱「舊版資料缺 targetScore 時補為 11 且不清除 key」

#### Scenario: 舊版資料缺少 matchId 時補為 null

- **GIVEN** `localStorage["scoreboard:current:v1"]` 存有本次變更前寫入的資料（不含 `matchId` 欄位）且其餘欄位合法
- **WHEN** 呼叫 `readScoreboard()`
- **THEN** 回傳的 state 之 `matchId` 為 `null`（即獨立計分板），該 key SHALL NOT 被清除，比賽的分數與 history 完整保留
- **驗收**：`nextjs-pickball/lib/scoreboard/storage.test.ts`，it 名稱「舊版資料缺 matchId 時補為 null 且不清除 key」

#### Scenario: 舊版資料缺少 teamPlayers 時補為 null

- **GIVEN** `localStorage["scoreboard:matches:v1"]` 內某條目為本次變更前寫入的資料（不含 `teamPlayers` 欄位）且其餘欄位合法
- **WHEN** 呼叫讀取全部槽位的函式
- **THEN** 該條目的 `teamPlayers` 為 `null`（維持我方／對方純文字呈現），不因缺少此欄位被判為損壞而丟棄
- **驗收**：`nextjs-pickball/lib/scoreboard/match-slots.test.ts`，it 名稱「舊版資料缺 teamPlayers 時補為 null 且不清除該筆」

#### Scenario: 損壞資料 fallback

- **WHEN** `scoreboard:current:v1` 的資料無法通過 zod schema 驗證
- **THEN** 清除 key，以 `createInitialState()` 起手，console.warn 記錄錯誤
- **驗收**：`nextjs-pickball/lib/scoreboard/storage.test.ts`，it 名稱「資料為非 JSON 時 read 回 null 並清 key，且 warn」與「資料 schema 不合法時 read 回 null 並清 key，且 warn」

#### Scenario: 多場地各自存槽互不覆蓋

- **GIVEN** 兩個 `matchId`（`m1`、`m2`）各自有進行中的計分狀態
- **WHEN** 對 `m2` 寫入新的 state
- **THEN** `scoreboard:matches:v1` 內 `m1` 的條目分數、history 與 `targetScore` 完全不變，`scoreboard:current:v1` 亦不被寫入
- **驗收**：`nextjs-pickball/lib/scoreboard/match-slots.test.ts`，it 名稱「寫入某場次的槽不影響其他場次與獨立槽」

#### Scenario: 分槽逐筆降級

- **GIVEN** `scoreboard:matches:v1` 為合法 JSON 物件，其中 `m1` 的條目缺少必要欄位、`m2` 的條目合法
- **WHEN** 呼叫讀取全部槽位的函式
- **THEN** 回傳只含 `m2` 的條目、`droppedCount` 為 1，並 console.warn 記錄；`m2` 的進度 SHALL NOT 被清除
- **驗收**：`nextjs-pickball/lib/scoreboard/match-slots.test.ts`，it 名稱「單筆損壞只丟該筆並回報 droppedCount，其餘場次保留」

#### Scenario: 整份分槽資料非 JSON 時清除整個 key

- **GIVEN** `scoreboard:matches:v1` 的內容不是合法 JSON（或解析後不是物件）
- **WHEN** 呼叫讀取全部槽位的函式
- **THEN** 移除該 key、回傳空的槽位集合並 console.warn；`scoreboard:current:v1` SHALL NOT 被連帶清除
- **驗收**：`nextjs-pickball/lib/scoreboard/match-slots.test.ts`，it 名稱「整份非 JSON 時清除分槽 key 且不動獨立槽」

#### Scenario: 批次清除指定場次的槽

- **GIVEN** `scoreboard:matches:v1` 內有 `m1`、`m2`、`m3` 三個條目
- **WHEN** 以 `["m1", "m3"]` 呼叫批次清除
- **THEN** 只剩 `m2` 的條目；清除不存在的 `matchId` SHALL NOT 拋錯
- **驗收**：`nextjs-pickball/lib/scoreboard/match-slots.test.ts`，it 名稱「批次清除只移除指定場次且忽略不存在的 id」

#### Scenario: 登入且未綁定場次時不寫入本機獨立槽

- **GIVEN** session 為已登入（mock `useSession`），且雲端 GET 回 `{ data: null, version: 0 }`
- **WHEN** `useScoreboardStore(null)` dispatch `RALLY_WON`
- **THEN** `localStorage["scoreboard:current:v1"]` 不存在（未被寫入）
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「雲端模式下 dispatch 不寫入 scoreboard:current:v1」

#### Scenario: 登入且帶 matchId 時不寫入本機分槽

- **GIVEN** session 為已登入（mock `useSession`），`GET /api/matchmaker/slots/m1` 回 `m1` 的分槽（version 1）
- **WHEN** `useScoreboardStore("m1")` mount 並 dispatch `RALLY_WON`
- **THEN** `localStorage["scoreboard:matches:v1"]` 不存在（未被寫入）；送出 `PUT /api/matchmaker/slots/m1`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「已登入且帶 matchId 時改用雲端分槽且不寫入 scoreboard:matches:v1」

### Requirement: 比賽結束對話框的動作

比賽結束（`status === "finished"`）時自動開啟的比賽結束對話框（`nextjs-pickball/components/scoreboard/GameOverDialog.tsx`）SHALL 顯示勝方與終局比分，並依計分板是否綁定對戰場次提供不同的動作。

**綁定模式的判斷來源**：是否為綁定模式 MUST 以頁面傳入計分板元件的 `matchId` prop 判斷（非 `null` 即綁定），與設定列（`ScoreboardSetup`）同一個判斷來源；SHALL NOT 改以 reducer 的 `state.matchId` 判斷——prop 在 mount 當下即已知，`state.matchId` 要等讀取完成才有值，兩處若用不同來源，會出現設定列與對話框對「是否綁定」看法不一致的過渡期。

**獨立模式**（`matchId === null`）：對話框 MUST 提供「關閉」與「再來一局」兩個按鈕。「再來一局」SHALL 直接執行 RESET、不再經二次確認（「賽前設定與階段鎖定」RESET 二次確認規則的唯一例外：比賽已結束、終局比分已在對話框呈現，按下該按鈕即為明確意圖）。

**綁定模式**（`matchId !== null`）：對話框 SHALL NOT 渲染「再來一局」或任何會觸發 RESET 的動作，MUST 改以「返回對戰」為主要動作，並保留「關閉」。理由：對戰頁依該場分槽的 `finished` 狀態自動回填比分（見 `match-stage` capability），RESET 會把分槽改回 `setup` 並清空分數，使這場比分無法回填，登入時還會把清空後的分槽寫回雲端；綁定場次打完後的下一步一律是回對戰頁。

- 「返回對戰」MUST 為連到對戰頁（`/matchmaker`）的連結，寫法與設定列既有的「返回對戰」入口一致；按下後 SHALL 只導航，SHALL NOT 觸發 RESET、SHALL NOT 寫入任何分槽或 `scoreboard:current:v1`。
- 「關閉」MUST 只關閉對話框、保留 `finished` 狀態，讓使用者檢視終局分數；關閉後不提供重新開啟對話框的入口（既有行為）。

**專注模式**：對話框為 portal 至 `body` 的元素，不受專注模式隱藏設定列影響，上述兩種模式的動作在專注模式下 MUST 相同。綁定模式在專注模式下，比賽結束對話框的「返回對戰」即為不退出專注模式而回到對戰頁的入口；「對戰場次綁定與失效處理」所述設定列返回入口在專注模式下隱藏的規則不變。

**錄影中**：計分板 MUST 把錄影工作階段是否「錄影中」傳給對話框（見 `scoreboard-recording` capability）。錄影中時，對話框 MUST 在終局比分下方顯示「錄影仍在進行中」，並在動作區提供「停止錄影並存檔」按鈕；獨立模式、綁定模式與專注模式皆同。按下後 MUST 停止錄影並關閉對話框，讓錄影懸浮框顯示存檔畫面。未錄影時 SHALL NOT 顯示這段文字與按鈕。比賽結束 SHALL NOT 自動停止錄影：獨立模式按「再來一局」時照常 RESET，錄影與字幕記錄繼續；綁定模式按「返回對戰」時，依 `scoreboard-recording`「防止跳離與中斷處理」先開啟離開確認。

**場次失效**：綁定狀態為 `missing` 時計分板以失效說明取代整個畫面（「對戰場次綁定與失效處理」），不渲染比賽結束對話框；本 Requirement 不為失效狀態另設對話框分支。

實作位於 `nextjs-pickball/components/scoreboard/GameOverDialog.tsx` 與 `nextjs-pickball/components/scoreboard/Scoreboard.tsx`（把 `matchId` prop 與錄影中狀態、停止錄影的動作傳給對話框）。

#### Scenario: 綁定模式的比賽結束對話框提供返回對戰且不提供再來一局

- **GIVEN** `status === "finished"` 的計分狀態，且對話框收到 `matchId = "m1"`
- **WHEN** 渲染比賽結束對話框
- **THEN** 對話框內有名稱為「返回對戰」的連結且其 `href` 為 `/matchmaker`，有「關閉」按鈕，SHALL NOT 有「再來一局」按鈕
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「綁定模式顯示返回對戰連結且不顯示再來一局」

#### Scenario: 綁定模式按關閉後對話框關閉且不重置

- **GIVEN** `status === "finished"` 的計分狀態，且對話框收到 `matchId = "m1"`
- **WHEN** 使用者按下「關閉」
- **THEN** 對話框關閉，`onPlayAgain` 未被呼叫
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「綁定模式按關閉後對話框關閉且不呼叫 onPlayAgain」

#### Scenario: 獨立模式維持關閉與再來一局且再來一局不經二次確認

- **GIVEN** `status === "finished"` 的計分狀態，且對話框收到 `matchId = null`（或未傳入）
- **WHEN** 渲染比賽結束對話框並按下「再來一局」
- **THEN** 對話框有「關閉」與「再來一局」兩個按鈕、SHALL NOT 有「返回對戰」連結；按下「再來一局」後 `onPlayAgain` 恰被呼叫一次，且畫面上不出現二次確認的 `alertdialog`
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「獨立模式顯示再來一局且點擊即呼叫 onPlayAgain 而不經二次確認」

#### Scenario: 綁定場次打到結束後由對話框返回對戰且比分已回填

- **GIVEN** 訪客模式下名單有四位、已產生一輪 11 分制對戰，由某場地的「進入計分板」進入 `/scoreboard?match=<該場 matchId>`
- **WHEN** 我方連贏 11 球使比賽結束，使用者在比賽結束對話框按下「返回對戰」
- **THEN** 對話框內 SHALL NOT 有「再來一局」按鈕；按下後回到 `/matchmaker`，該場比分顯示 `11:0`、第一隊為勝方，且不再提供進入計分板的入口
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定場次比賽結束時對話框以返回對戰取代再來一局且返回後比分已回填」

#### Scenario: 專注模式下綁定場次結束後可由對話框返回對戰

- **GIVEN** 同上的綁定場次，使用者已進入專注模式（設定列與其「返回對戰」不渲染）
- **WHEN** 我方連贏 11 球使比賽結束，使用者在比賽結束對話框按下「返回對戰」
- **THEN** 回到 `/matchmaker`，該場比分顯示 `11:0` 且第一隊為勝方
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「專注模式下綁定場次比賽結束後可由對話框返回對戰」

#### Scenario: 錄影中顯示錄影仍在進行中並提供停止錄影並存檔

- **GIVEN** `status === "finished"` 的計分狀態，對話框收到錄影中為 `true`；分別以 `matchId = null` 與 `matchId = "m1"` 渲染
- **WHEN** 渲染比賽結束對話框
- **THEN** 兩種模式的對話框皆出現「錄影仍在進行中」與名稱為「停止錄影並存檔」的按鈕；獨立模式仍有「再來一局」，綁定模式仍有「返回對戰」
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「錄影中顯示錄影仍在進行中並提供停止錄影並存檔」

#### Scenario: 按下停止錄影並存檔後呼叫停止並關閉對話框

- **GIVEN** 同上，獨立模式且錄影中
- **WHEN** 按下「停止錄影並存檔」
- **THEN** 停止錄影的 callback 恰被呼叫一次，對話框關閉，`onPlayAgain` 未被呼叫
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「按下停止錄影並存檔後呼叫停止並關閉對話框」

#### Scenario: 未錄影時不顯示錄影提示

- **GIVEN** `status === "finished"` 的計分狀態，對話框收到錄影中為 `false`（或未傳入）
- **WHEN** 渲染比賽結束對話框
- **THEN** 不出現「錄影仍在進行中」，也沒有「停止錄影並存檔」按鈕
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「未錄影時不顯示錄影提示」

#### Scenario: 比賽結束時錄影不自動停止，可由對話框停止錄影並存檔

- **GIVEN** 以 Desktop Chrome 與假攝影機開啟獨立計分板、目標分數 11 分，開始錄影
- **WHEN** 我方連贏 11 球使比賽結束；確認錄影仍在進行後，在對話框按「停止錄影並存檔」
- **THEN** 比賽結束對話框出現「錄影仍在進行中」且懸浮框仍顯示「錄影中」；按下後對話框關閉，懸浮框顯示「存影片」按鈕
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「比賽結束時錄影不自動停止，可由對話框停止錄影並存檔」

### Requirement: 計分板英文語系呈現

`/en/scoreboard` 的計分板介面 SHALL 以 `messages/en.json` 的 `scoreboard` namespace 呈現可見文字與 accessible name：兩隊面板、發球指示、設定列、動作列、重置與比賽結束對話框、Side Out 與換發球員提示、綁定失效說明、轉向提示。中文語系 MUST 與加入英文版之前逐字相同，唯「計分板的中文用語」列出的兩處例外。`components/scoreboard/` 下 SHALL NOT 有寫死的漢字；`lib/scoreboard/` 只允許 `storage.ts`、`match-slots.ts`（開發者 log）與 `missing-player.ts`（儲存佔位值）三個逐檔永久項目。

#### Scenario: 英文面板與發球指示

- **GIVEN** 測試語系為 `en`，雙打、我方發球、我方 3 分、發球員 #2
- **WHEN** 渲染我方面板與發球指示
- **THEN** 名稱行含「Us」與「Play to 11」；按鈕文字為「Won rally +」、accessible name 以「Rally to Us」開頭；發球指示為「Server #2 · Left court」；面板文字與 accessible name 不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.en.test.tsx`，it 名稱「英文語系的隊伍面板顯示英文標籤、目標分數與贏球按鈕」；`nextjs-pickball/components/scoreboard/ServeIndicator.en.test.tsx`，it 名稱「英文語系的發球指示顯示發球員編號與英文場邊」

#### Scenario: 英文設定列

- **GIVEN** 測試語系為 `en`
- **WHEN** 分別渲染獨立模式與綁定模式（場地 2、目標 15 分）的設定列
- **THEN** 獨立模式的控制項 accessible name 為「Match format」「Serving first」「Scoring」「Target score」「Enter focus mode」，選項含「Doubles」「Singles」；綁定模式顯示「Court 2」「Round: play to 15」與「Back to matches」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.en.test.tsx`，it 名稱「英文語系的設定列控制項與綁定模式標示為英文」；計分方式下拉另見同檔 it 名稱「英文計分方式下拉的名稱為 Scoring」

#### Scenario: 英文 Side Out 與換發球員提示

- **GIVEN** 測試語系為 `en`，計分板進行中
- **WHEN** 狀態依序變為「發球權換到對方、分數不變」與「同隊發球員 #1 換 #2、分數不變」
- **THEN** 依序顯示「Side Out · Their serve」與「Switch to server #2」
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.en.test.tsx`，it 名稱「英文語系的 Side Out 與換發球員提示為英文」

#### Scenario: 英文動作列與對話框

- **GIVEN** 測試語系為 `en`
- **WHEN** 按下重置開啟確認框；另渲染我方獲勝的比賽結束對話框（獨立與綁定模式）
- **THEN** 動作列 accessible name 為「Undo last point」「Reset match」「Open recording」；確認框為「Reset the match?」與「Cancel」「Reset」；結束對話框標題為「We win」，按鈕為「Play again」或「Back to matches」與「Close」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/ActionBar.en.test.tsx`，it 名稱「英文語系的動作列與重置確認對話框為英文」；`nextjs-pickball/components/scoreboard/GameOverDialog.en.test.tsx`，it 名稱「英文語系的比賽結束對話框顯示英文勝方與動作」

#### Scenario: 英文綁定失效說明與轉向提示

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染綁定失效說明與直向的轉向提示
- **THEN** 失效說明的標題、說明與兩個出口（「Back to matches」「Use standalone scoreboard」）為英文；轉向提示為 `scoreboard.orientationHint.message` 的英文值、關閉鈕 accessible name 為「Dismiss hint」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/MatchBindingNotice.en.test.tsx`，it 名稱「英文語系的綁定失效說明與兩個出口為英文」；`nextjs-pickball/components/scoreboard/OrientationHint.en.test.tsx`，it 名稱「英文語系的轉向提示與關閉按鈕為英文」

#### Scenario: 中文語系維持原文

- **GIVEN** 測試語系為預設的 `zh-TW`
- **WHEN** 渲染面板、發球指示、設定列、動作列、Side Out 與換發球員提示、比賽結束對話框、綁定失效說明與轉向提示
- **THEN** 文字與 accessible name 與加入英文版之前逐字相同（例：「贏這球 +」「我方贏這一球，當前 0 分」「本輪 15 分制」「確定要重置比賽？」「Side Out · 換對方發球」「對方獲勝」「改用獨立計分板」「關閉提示」）；例外為撤銷按鈕的可見文字「撤銷」與發球指示「發球員 #2 · 左場」
- **驗收**：各 `*.en.test.tsx` 內 it 名稱以「中文語系」開頭的 regression guard（見 test-plan），以及既有 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`、`scoreboard-binding.spec.ts`

#### Scenario: 英文計分板頁不含中日韓字元

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en/scoreboard`，打出一分、按重置開啟確認框
- **THEN** `body` 內 `header` 以外的可見文字與所有按鈕的 accessible name 不含中日韓字元（計分板頁沒有 `main` landmark；navbar 所在的 `header` 先排除），「Won rally +」可見
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文計分板的面板、設定列與對話框為英文且不含中日韓字元」（E2E 驗收，合併前 gate）

#### Scenario: 計分板的允許項目只剩逐檔永久項目

- **WHEN** 讀取寫死漢字的允許清單
- **THEN** 沒有 `removeIn` 為 `i18n-scoreboard` 的項目；涵蓋 `nextjs-pickball/components/scoreboard/` 的項目為零；涵蓋 `nextjs-pickball/lib/scoreboard/` 的項目恰為 `storage.ts`、`match-slots.ts`、`missing-player.ts` 三個逐檔項目且 `removeIn` 皆為 `null`
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-scoreboard.test.ts`，it 名稱「計分板的允許項目只剩 3 個逐檔永久項目且沒有待 i18n-scoreboard 移除的項目」

### Requirement: 計分板英文介面的版面

英文文案較長，`/en/scoreboard` MUST 維持「RWD 排版」的鎖高零捲動驗收：手機直向 390x844、手機橫向 844x390、平板直向 768x1024、桌機 1024x600 皆滿足 `scrollHeight <= clientHeight + 1`，兩顆贏球鈕與 Undo、重置按鈕完整落在 viewport 內；專注模式與綁定模式（含雙打球員姓名色塊）同樣成立；390x664 下面板內容距面板上下緣 MUST ≥ 4px。修正溢出 SHALL NOT 以寬度斷點指定分數字級。

#### Scenario: 英文計分板多 viewport 零捲動

- **GIVEN** viewport 為 390x844、844x390、768x1024、1024x600 之一
- **WHEN** 開啟 `/en/scoreboard`；再進入專注模式
- **THEN** 兩種模式下都零捲動，「Rally to Us」「Rally to Them」（前綴比對）「Undo last point」「Reset match」四顆按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文計分板與專注模式在四種 viewport 皆零捲動且核心按鈕完整可見」（E2E 驗收，合併前 gate）

#### Scenario: 英文面板內容保留邊界餘量

- **GIVEN** viewport 為 390x664
- **WHEN** 開啟 `/en/scoreboard`，量測兩個面板與其名稱行、贏球鈕的 boundingBox
- **THEN** 內容距面板頂部與底部的餘量皆 ≥ 4px
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文計分板在 390x664 面板內容保留邊界餘量」（E2E 驗收，合併前 gate）

#### Scenario: 英文綁定模式含球員姓名色塊時零捲動

- **GIVEN** viewport 為 390x844、844x390、768x1024、1024x600 之一，計分板槽為雙打且其中一位球員為已離開名單的佔位值
- **WHEN** 開啟 `/en/scoreboard?match=<有效 matchId>`
- **THEN** 零捲動且四顆核心按鈕完整可見；名稱行顯示 `scoreboard.missingPlayer` 的英文值
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文綁定模式含雙打球員姓名色塊時多 viewport 零捲動」（E2E 驗收，合併前 gate）

#### Scenario: 英文綁定失效畫面零捲動

- **GIVEN** viewport 為 390x844 與 844x390
- **WHEN** 以不存在的 matchId 開啟 `/en/scoreboard?match=<id>`
- **THEN** 失效說明與兩個出口完整落在 viewport 內且零捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文綁定失效畫面多 viewport 零捲動」（E2E 驗收，合併前 gate）

### Requirement: 已離開名單的球員依語系顯示

綁定 seed 對查無此人的球員寫入的佔位名稱「已離開名單」SHALL 維持為儲存值（LocalStorage 與雲端計分板槽皆不遷移）。佔位值 MUST 只定義在 `nextjs-pickball/lib/scoreboard/missing-player.ts`（`lib/matchmaker/scoreboard-binding.ts` 由此匯入），該檔 MUST 提供辨識此佔位值的函式；面板顯示球員姓名色塊時，佔位值 MUST 改以 `scoreboard.missingPlayer` 的當前語系文字呈現（含 `title`），其他名稱原樣顯示。

#### Scenario: 綁定 seed 的佔位名稱可被辨識

- **GIVEN** 某場雙打的一位球員已不在名單
- **WHEN** 以 `lib/matchmaker/scoreboard-binding.ts` 的 `buildMatchSlotSeed` 建立 seed，再以 `isMissingPlayerName` 檢查各球員名稱
- **THEN** 查無此人那筆回 `true`，其餘真實球員名稱回 `false`
- **驗收**：`nextjs-pickball/lib/scoreboard/missing-player.test.ts`，it 名稱「綁定 seed 中查無此人的球員名稱會被辨識為已離開名單的佔位值」

#### Scenario: 佔位名稱依語系顯示

- **GIVEN** `teamPlayers.us` 為一位真實球員與一筆佔位值
- **WHEN** 分別以 `en` 與 `zh-TW` 渲染我方面板
- **THEN** `en` 顯示真實姓名與「Left the roster」，色塊 `title` 同值；`zh-TW` 顯示「已離開名單」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.en.test.tsx`，it 名稱「已離開名單的球員依語系顯示佔位文字」

### Requirement: 計分規則 — 落地得分制

計分方式為落地得分制（`scoringMode === "rally"`）時，系統 SHALL 讓贏得該球的一方 +1 分（不論是否為發球方），並由贏球方取得或保有發球權。雙打 SHALL NOT 有第二發球員與 0-0-2 起手：`serverNumber` 恆為 1、`isFirstServiceOfGame` 恆為 `false`。目標分數、贏 2 分與不設上限沿用 `isGameWon`；致勝分 SHALL NOT 要求在發球時取得（不採 freeze）。發球位置沿用 `getServeSide`（發球方分數偶數右場、奇數左場）。實作位於 `packages/pickball-core/src/scoreboard/`。

#### Scenario: 發球方贏球得分且續發

- **GIVEN** 落地得分制、我方發球、比分 3：2
- **WHEN** 我方贏得這一球
- **THEN** 比分為 4：2，發球方仍為我方
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「落地得分制：發球方贏球 +1 且續發」

#### Scenario: 接發方贏球得分並取得發球權

- **GIVEN** 落地得分制、我方發球、比分 3：2
- **WHEN** 對方贏得這一球
- **THEN** 比分為 3：3，發球方改為對方
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「落地得分制：接發方贏球 +1 並取得發球權」

#### Scenario: 雙打沒有第二發球員

- **GIVEN** 落地得分制雙打、我方發球
- **WHEN** 對方贏一球，接著我方贏一球
- **THEN** 兩次都直接換發（發球方依序為對方、我方），`serverNumber` 始終為 1
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「落地得分制：雙打連續失球都直接換發，發球員編號維持 1」

#### Scenario: 雙打起手沒有 0-0-2

- **WHEN** 以雙打、落地得分制建立初始狀態
- **THEN** `serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「落地得分制雙打起手為發球員 1 且沒有 0-0-2」

#### Scenario: 接發方取得致勝分

- **GIVEN** 落地得分制、11 分制、對方發球、比分我方 10：對方 9
- **WHEN** 我方贏得這一球
- **THEN** 比分為 11：9，`status` 為 `"finished"`，勝方為我方
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「落地得分制：接發方取得致勝分時比賽結束」

#### Scenario: 取得發球權後依該隊分數決定發球位置

- **GIVEN** 落地得分制、我方發球、比分 2：0
- **WHEN** 對方贏得這一球
- **THEN** 發球方為對方、對方 1 分，`getServeSide(1)` 為左場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「落地得分制：取得發球權後依該隊分數決定發球位置」

### Requirement: 計分方式設定與階段鎖定

系統 SHALL 於 `status === "setup"` 且未綁定對戰場次（`matchId === null`）時接受 `SET_SCORING_MODE`，並 MUST 在 `playing`、`finished` 階段與綁定對戰場次的所有階段忽略它：計分方式中途變更會使已累積的分數與發球權失去基準，綁定場次的計分方式不由單一場地決定。`scoringMode` MUST 列入賽前設定（`MatchSettings`）：`SET_MODE`、`SET_FIRST_SERVER`、`SET_TARGET_SCORE`、UNDO 的重建與 RESET 都 MUST 原樣保留，否則按下 Undo 會靜默退回發球得分制。`createInitialState` 未指定時為 `"sideOut"`。

#### Scenario: setup 階段切換計分方式

- **GIVEN** 雙打、`setup` 階段、發球得分制
- **WHEN** dispatch `SET_SCORING_MODE` 為 `"rally"`，再改回 `"sideOut"`
- **THEN** 第一次之後 `scoringMode` 為 `"rally"`、`serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`；改回後 `serverNumber` 為 2、`isFirstServiceOfGame` 為 `true`；比賽形式、先發球方與目標分數不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「setup 階段可切換計分方式並重建起手狀態」

#### Scenario: 比賽開始後不可切換

- **GIVEN** `status` 為 `"playing"` 或 `"finished"`
- **WHEN** dispatch `SET_SCORING_MODE`
- **THEN** state 不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「playing 與 finished 階段忽略 SET_SCORING_MODE」

#### Scenario: 綁定對戰場次時不可切換

- **GIVEN** `matchId` 不為 `null`、`setup` 階段
- **WHEN** dispatch `SET_SCORING_MODE` 為 `"rally"`
- **THEN** state 不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「綁定對戰場次時任何階段都忽略 SET_SCORING_MODE」

#### Scenario: Undo 與重置保留計分方式

- **GIVEN** 落地得分制、已打三球
- **WHEN** dispatch UNDO；再 dispatch RESET
- **THEN** UNDO 後 `scoringMode` 仍為 `"rally"` 且比分等於以落地得分制重播前兩球的結果；RESET 後 `scoringMode` 仍為 `"rally"`、比分 0：0
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「落地得分制下 Undo 與重置後仍為落地得分制」

#### Scenario: 變更其他設定時保留計分方式

- **GIVEN** `setup` 階段、落地得分制
- **WHEN** 依序 dispatch `SET_MODE`、`SET_FIRST_SERVER`、`SET_TARGET_SCORE`
- **THEN** 每次之後 `scoringMode` 都是 `"rally"`
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「變更比賽形式、先發球方或目標分數時保留計分方式」

### Requirement: 計分方式的設定控制項

未綁定的計分板設定列 SHALL 提供計分方式下拉選單（`aria-label`「計分方式」，選項「發球得分」「落地得分」），位於先發球方之後、目標分數之前。比賽開始後 MUST 以原生 `disabled` 鎖定；`SelectContent` MUST 使用 `position="popper"`（理由同「賽前設定與階段鎖定」）。綁定對戰場次時 SHALL NOT 渲染此控制項。選取後 MUST dispatch `SET_SCORING_MODE`。實作位於 `nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx`。

#### Scenario: 未綁定時顯示並隨比賽開始鎖定

- **WHEN** 以 `matchId` 為 `null` 渲染設定列，分別給 `locked` 為 `false` 與 `true`
- **THEN** 兩者都有名稱為「計分方式」的下拉；`locked` 為 `true` 時該下拉為 disabled
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.test.tsx`，it 名稱「未綁定時顯示計分方式下拉並在比賽開始後停用」

#### Scenario: 綁定對戰場次時不顯示

- **WHEN** 以非 `null` 的 `matchId` 渲染設定列
- **THEN** 畫面上沒有名稱為「計分方式」的控制項
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.test.tsx`，it 名稱「綁定對戰場次時不顯示計分方式下拉」

#### Scenario: 選擇落地得分後依落地得分制計分

- **GIVEN** 開啟 `/scoreboard`、雙打、我方先發
- **WHEN** 在「計分方式」選擇「落地得分」，按下對方的「贏這球+」
- **THEN** 對方 1 分、發球指示移到對方面板，且不出現 Side Out 提示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」（E2E 驗收，合併前 gate）

#### Scenario: 比賽開始後鎖定、重置後保留

- **GIVEN** 已選擇「落地得分」
- **WHEN** 打一球；再經二次確認重置
- **THEN** 打一球後「計分方式」下拉為 disabled；重置後恢復可操作且仍為「落地得分」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「計分方式在比賽開始後鎖定且重置後保留」（E2E 驗收，合併前 gate）

#### Scenario: 計分方式下拉展開時不被 navbar 遮擋

- **GIVEN** viewport 為 1280x800，「計分方式」目前選中第二個選項「落地得分」
- **WHEN** 再次展開「計分方式」下拉
- **THEN** 選單面板的上緣不小於 navbar 的下緣
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「計分方式下拉展開時不被 navbar 遮擋」（E2E 驗收，合併前 gate）

### Requirement: 落地得分制的發球指示與提示

落地得分制下發球指示 SHALL 只顯示發球位置（`scoreboard.serve.sideOnly`），雙打亦 SHALL NOT 顯示發球員編號；發球得分制雙打 MUST 維持顯示發球員編號。「視覺回饋 Toast」的規則不變：落地得分制每一球都會改變分數，因此 SHALL NOT 顯示換發或換發球員提示，發球權的移轉由發球指示與發球方面板的底色、外框表達。

#### Scenario: 落地得分制雙打不顯示發球員編號

- **GIVEN** 雙打、落地得分制、我方發球、我方 2 分
- **WHEN** 渲染我方面板
- **THEN** 發球指示為「右場」，不含「發球員 #」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「落地得分制雙打的發球指示不顯示發球員編號」

#### Scenario: 發球得分制雙打仍顯示發球員編號

- **GIVEN** 雙打、發球得分制、我方發球、發球員 #2、我方 0 分
- **WHEN** 渲染我方面板
- **THEN** 發球指示為「發球員 #2 · 右場」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「發球得分制雙打的發球指示仍顯示發球員編號」

#### Scenario: 落地得分制換發時不顯示提示

- **GIVEN** 落地得分制、我方發球
- **WHEN** 對方贏得這一球
- **THEN** 不出現「Side Out」或「換發球員」提示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」（E2E 驗收，合併前 gate）

### Requirement: 計分方式可見性

落地得分制時，隊伍面板名稱行的目標分數文字 SHALL 改為帶計分方式的寫法（中文「落地 15 分制」，取自 `scoreboard.panel.targetScoreRally`），使專注模式下仍看得出計分方式；發球得分制 MUST 維持現行文字（「15 分制」）不變。SHALL NOT 為此新增獨立的列或區塊（理由同「目標分數可見性」）。

#### Scenario: 落地得分制的名稱行

- **GIVEN** 落地得分制、`targetScore` 為 15
- **WHEN** 渲染我方面板
- **THEN** 名稱行含「落地 15 分制」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「落地得分制的名稱行顯示落地與目標分數」

#### Scenario: 發球得分制的名稱行不變

- **GIVEN** 發球得分制、`targetScore` 為 15
- **WHEN** 渲染我方面板
- **THEN** 名稱行含「15 分制」且不含「落地」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「發球得分制的名稱行維持只顯示目標分數」

#### Scenario: 專注模式下仍看得出落地得分制

- **GIVEN** 已選擇「落地得分」、21 分制
- **WHEN** 進入專注模式
- **THEN** 兩個隊伍面板的名稱行都顯示「落地 21 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「專注模式下名稱行仍顯示落地得分制」（E2E 驗收，合併前 gate）

### Requirement: 計分方式欄位的向後相容

`ScoreboardStateSchema` 的 `scoringMode` MUST 帶預設值 `"sideOut"`：欄位加入前寫入 `scoreboard:current:v1`、場次分槽與雲端 `scoreboard_current` 的資料不含此欄位，讀回時 MUST 補為發球得分制，SHALL NOT 判為損壞而清除，也 SHALL NOT 因此變更 storage key 版本或新增資料庫 migration。欄位值不在 `"sideOut"`／`"rally"` 內時 MUST 視為驗證失敗。後端 `PUT /api/scoreboard/current` MUST 保存並回傳 `scoringMode`。

#### Scenario: 舊資料補為發球得分制

- **GIVEN** `scoreboard:current:v1` 內是一份不含 `scoringMode` 的進行中比賽
- **WHEN** 讀取計分板狀態
- **THEN** 讀回的狀態 `scoringMode` 為 `"sideOut"`，其餘欄位不變，key 未被清除
- **驗收**：`nextjs-pickball/lib/scoreboard/storage.test.ts`，it 名稱「舊版資料缺 scoringMode 時補為 sideOut 且不清除 key」

#### Scenario: 未知的計分方式視為損壞

- **GIVEN** `scoreboard:current:v1` 內的 `scoringMode` 為 `"freeze"`
- **WHEN** 讀取計分板狀態
- **THEN** 回傳 `null` 並清除該 key
- **驗收**：`nextjs-pickball/lib/scoreboard/storage.test.ts`，it 名稱「scoringMode 為未知值時 read 回 null 並清 key」

#### Scenario: 雲端保存落地得分制

- **GIVEN** 已登入
- **WHEN** PUT 一份 `scoringMode` 為 `"rally"` 的狀態，再 GET
- **THEN** GET 回傳的資料 `scoringMode` 為 `"rally"`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「PUT 落地得分制的狀態後 GET 取回 scoringMode 為 rally」

#### Scenario: 雲端接受不含計分方式的舊版請求

- **GIVEN** 已登入
- **WHEN** PUT 一份不含 `scoringMode` 的狀態，再 GET
- **THEN** PUT 成功；GET 回傳的資料經 `ScoreboardStateSchema` 解析後 `scoringMode` 為 `"sideOut"`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「PUT 不含 scoringMode 的狀態仍被接受並視為 sideOut」

#### Scenario: 重新整理後保留落地得分制

- **GIVEN** 已選擇「落地得分」並打了兩球
- **WHEN** 重新整理頁面
- **THEN** 「計分方式」仍為「落地得分」，比分與發球方不變
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「重新整理後保留落地得分制」（E2E 驗收，合併前 gate）

### Requirement: 落地得分制的英文呈現

英文語系下計分方式下拉的名稱 SHALL 為「Scoring」、選項為「Side-out」「Rally」；落地得分制的名稱行 SHALL 為「Rally to {targetScore}」。新增文案 MUST 以相同 key 同時存在於 `messages/zh-TW.json` 與 `en.json`，元件 SHALL NOT 寫死中文或英文。

#### Scenario: 英文設定列的計分方式下拉

- **WHEN** 以英文語系渲染未綁定的設定列
- **THEN** 有名稱為「Scoring」的下拉，目前值顯示「Side-out」
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.en.test.tsx`，it 名稱「英文計分方式下拉的名稱為 Scoring」

#### Scenario: 英文落地得分制的名稱行

- **GIVEN** 英文語系、落地得分制、`targetScore` 為 15
- **WHEN** 渲染我方面板
- **THEN** 名稱行含「Rally to 15」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.en.test.tsx`，it 名稱「英文落地得分制的名稱行顯示 Rally to 與目標分數」

#### Scenario: 英文計分板切換為落地得分

- **WHEN** 開啟 `/en/scoreboard`，在「Scoring」選擇「Rally」
- **THEN** 兩個面板的名稱行顯示「Rally to 11」，頁面沒有中文字
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文計分板切換為 Rally 後名稱行顯示 Rally to」（E2E 驗收，合併前 gate）

### Requirement: 加入計分方式後的版面

加入計分方式下拉後，「RWD 排版」與「計分板英文介面的版面」的零捲動、核心按鈕可見與 390x664 邊界餘量 ≥ 4px MUST 仍成立，兩種計分方式皆然。390 寬下設定列 MUST 維持兩列：計分方式下拉、目標分數 radiogroup 與專注模式按鈕位於同一列。SHALL NOT 為此縮減既有控制項的尺寸或間距。

#### Scenario: 390 寬設定列仍為兩列

- **GIVEN** viewport 為 390x844
- **WHEN** 開啟 `/scoreboard`
- **THEN** 「計分方式」下拉、目標分數 radiogroup 與專注模式按鈕的 boundingBox 垂直範圍互相重疊，且位於比賽形式下拉的下方
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「加入計分方式後 390 寬設定列仍為兩列」（E2E 驗收，合併前 gate）

#### Scenario: 落地得分制保留邊界餘量

- **GIVEN** viewport 為 390x664、已選擇「落地得分」
- **WHEN** 量測兩個面板與其名稱行、贏球鈕的 boundingBox
- **THEN** 內容距面板頂部與底部的餘量皆 ≥ 4px，且整頁零捲動
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制在 390x664 面板內容保留邊界餘量」（E2E 驗收，合併前 gate）

#### Scenario: 英文落地得分制多 viewport 零捲動

- **GIVEN** viewport 為 390x844、844x390、768x1024、1024x600 之一
- **WHEN** 開啟 `/en/scoreboard` 並選擇「Rally」
- **THEN** 零捲動，兩顆贏球鈕與 Undo、重置按鈕完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文落地得分制在四種 viewport 皆零捲動且核心按鈕完整可見」（E2E 驗收，合併前 gate）

### Requirement: 綁定場次顯示該輪的計分方式

綁定對戰場次時，設定列的唯讀目標分數文字 SHALL 在落地得分制下改為帶計分方式的寫法（`scoreboard.setup.roundTargetScoreRally`：中文「本輪落地 15 分制」、英文「Round: rally to 15」）；發球得分制 MUST 維持現行文字（「本輪 15 分制」）。綁定模式仍 SHALL NOT 渲染計分方式下拉（見「計分方式的設定控制項」）。隊伍面板名稱行沿用「計分方式可見性」。落地得分制的綁定模式（含雙打球員姓名色塊）MUST 維持「RWD 排版」的零捲動與核心按鈕可見。

#### Scenario: 綁定落地得分制的唯讀文字

- **GIVEN** `matchId` 不為 `null`、落地得分制、`targetScore` 為 15
- **WHEN** 渲染設定列
- **THEN** 顯示「本輪落地 15 分制」，且沒有名稱為「計分方式」的控制項
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.test.tsx`，it 名稱「綁定落地得分制的場次時唯讀文字顯示本輪落地與目標分數」

#### Scenario: 綁定發球得分制的唯讀文字不變

- **GIVEN** `matchId` 不為 `null`、發球得分制、`targetScore` 為 15
- **WHEN** 渲染設定列
- **THEN** 顯示「本輪 15 分制」且不含「落地」
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.test.tsx`，it 名稱「綁定發球得分制的場次時唯讀文字維持本輪與目標分數」

#### Scenario: 英文綁定落地得分制的唯讀文字

- **GIVEN** 英文語系、綁定、落地得分制、`targetScore` 為 15
- **WHEN** 渲染設定列
- **THEN** 顯示「Round: rally to 15」
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.en.test.tsx`，it 名稱「英文綁定落地得分制的唯讀文字為 Round: rally to」

#### Scenario: 綁定落地得分制多 viewport 零捲動

- **GIVEN** viewport 為 390x844、844x390、768x1024、1024x600 之一，計分板槽為落地得分制的雙打並含球員姓名色塊
- **WHEN** 開啟 `/scoreboard?match=<有效 matchId>`
- **THEN** 零捲動，兩顆贏球鈕與 Undo、重置按鈕完整落在 viewport 內，名稱行含「落地」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定落地得分制含球員姓名色塊時多 viewport 仍零捲動」（E2E 驗收，合併前 gate）

### Requirement: 綁定場次的計分板頁重讀本輪設定的時機

綁定模式下，`bindingStatus` 為 `bound` 且計分狀態為 `"setup"` 時，計分板頁 SHALL 在下列時機讀取本輪設定並 dispatch 對齊動作：綁定判定完成時、`visibilitychange` 後 `document.visibilityState` 為 `"visible"` 時、`window` 的 `focus` 時；本機模式另含 key 為 `matchmaker:round:v1` 的 `storage` 事件，雲端模式 SHALL NOT 回應 `storage` 事件。其餘情況（含已開打、未判定或失效的綁定）SHALL NOT 讀取；SHALL NOT 定時輪詢或訂閱推播。事件訂閱 MUST 由 `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts` 的 `subscribePageRevisit(onRevisit, { watchLocalRound })` 提供，`useScoreboardStore` 於卸載或綁定、儲存模式、帳號改變時以其回傳值取消。

#### Scenario: 頁面重新可見或取得焦點時通知重讀

- **GIVEN** 以 `subscribePageRevisit(onRevisit, { watchLocalRound: false })` 訂閱
- **WHEN** 依序在 `visibilityState` 為 `"visible"` 時 dispatch `visibilitychange`、在 `"hidden"` 時 dispatch `visibilitychange`、dispatch `window` 的 `focus`，之後呼叫取消函式並再 dispatch 一次 `focus`
- **THEN** `onRevisit` 共被呼叫 2 次（可見與焦點各 1 次；隱藏與取消後皆不呼叫）
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「頁面重新可見或取得焦點時通知重讀，隱藏或取消訂閱後不通知」

#### Scenario: 只有監看本機回合時回應 storage 事件

- **WHEN** 分別以 `watchLocalRound: true` 與 `false` 訂閱，各 dispatch key 為 `matchmaker:round:v1` 與 key 為 `scoreboard:matches:v1` 的 `storage` 事件
- **THEN** 只有 `watchLocalRound: true` 且 key 為 `matchmaker:round:v1` 的那一次呼叫 `onRevisit`
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「只在監看本機回合時回應回合 key 的 storage 事件」

#### Scenario: 本機綁定場次在切回頁面或其他分頁改設定時重讀

- **GIVEN** 訪客；`scoreboard:matches:v1` 有 `m1` 的 `"setup"` 槽（11 分制、發球得分制），`matchmaker:round:v1` 的回合含 `m1` 且設定相同；以 `useScoreboardStore("m1")` mount
- **WHEN** 把回合改為 15 分制後 dispatch `visibilitychange`（`visible`）；再改為落地得分制後 dispatch `focus`；再改為 21 分制後 dispatch key 為 `matchmaker:round:v1` 的 `storage` 事件
- **THEN** 每次事件後 state 與 `scoreboard:matches:v1` 的 `m1` 依序為 15 分制、15 分制落地得分制、21 分制落地得分制，`status` 仍為 `"setup"`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「本機綁定場次在頁面重新可見、取得焦點或其他分頁改了回合時對齊」

### Requirement: 本機綁定場次的計分板頁對齊本輪設定

本機模式下，重讀 MUST 以 `readRound()` 讀取 `matchmaker:round:v1` 並 dispatch 對齊動作（`match-stage` 的 `applySlotAction` 之 `ALIGN_WITH_ROUND`）；對齊後的狀態 MUST 經既有寫入路徑寫回 `scoreboard:matches:v1` 的該場條目，畫面隨之顯示該輪的目標分數與計分方式。判定在 reducer 內以當下最新狀態進行：先處理的計分動作使狀態離開 `"setup"` 時，對齊 MUST 不改變狀態。每次對齊前 MUST 重讀 `scoreboard:matches:v1` 的該場條目，條目不存在或其 `status` 不是 `"setup"` 時 SHALL NOT 讀取回合、對齊或寫入（避免漏收事件的分頁把他處已開打的槽寫回）。重複觸發讀到相同回合時 SHALL NOT 再改變狀態或寫入。回合不存在或損壞時不對齊，計分板照常可用。雲端模式 SHALL NOT 以本機回合對齊，也 SHALL NOT 因對齊改寫 `scoreboard:matches:v1`。

#### Scenario: 本機綁定場次載入時對齊並寫回分槽

- **GIVEN** 訪客；`m1` 的槽為 `"setup"`、11 分制、發球得分制、先發球方為對方；`matchmaker:round:v1` 的回合含 `m1`，為 15 分制、落地得分制
- **WHEN** 以 `useScoreboardStore("m1")` mount
- **THEN** `bindingStatus` 為 `bound`；state 與 `scoreboard:matches:v1` 的 `m1` 皆為 15 分制、`"rally"`、`serverNumber` 1、`firstServer` `"them"`、`"setup"`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「本機綁定場次載入時依本機回合對齊尚未開打的槽並寫回分槽」

#### Scenario: 已開打、場次失效或獨立計分板時不受本輪設定影響

- **GIVEN** 訪客；回合含 `m1`、`m2`，為 15 分制、落地得分制；`m1` 的槽為 `"playing"`、11 分制、比分 3-1；`m2` 沒有槽；`scoreboard:current:v1` 為 11 分制的 `"setup"`
- **WHEN** 分別以 `useScoreboardStore("m1")`、`useScoreboardStore("m2")`、`useScoreboardStore(null)` mount，並各 dispatch `visibilitychange`（`visible`）、`focus` 與回合 key 的 `storage` 事件
- **THEN** `m1` 的 state 與槽維持 11 分制、3-1；`m2` 為 `missing` 且不建立槽；獨立計分板維持 11 分制
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「已開打、場次失效或獨立計分板時不因本輪設定改變計分狀態也不寫入分槽」

#### Scenario: 本機對齊前分槽已在其他分頁開打或移除時不對齊

- **GIVEN** 訪客；`m1` 的槽為 `"setup"`、11 分制、發球得分制，回合含 `m1` 且設定相同；以 `useScoreboardStore("m1")` mount 後為 `bound`、`"setup"`
- **WHEN** 不觸發 `storage` 事件，直接把 `m1` 的槽改為 `"playing"`、11 分制、比分 3-1，並把回合改為 15 分制後 dispatch `visibilitychange`（`visible`）；再移除 `m1` 的槽、把回合改為落地得分制後 dispatch `focus`
- **THEN** 兩次事件後 state 皆維持 11 分制、發球得分制、`"setup"`；第一次後 `m1` 的槽仍為 `"playing"`、11 分制、3-1，第二次後 `scoreboard:matches:v1` 不含 `m1`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「本機對齊前重讀分槽，分槽已開打或已移除時不對齊也不寫回」

#### Scenario: 直接輸入網址開啟未開打的場次時採用本輪設定

- **GIVEN** 訪客產生 11 分制、發球得分制的一輪，進入第一場的計分板後不打球，返回對戰頁，把本輪改為 15 分制、落地得分
- **WHEN** 不經場地卡，以 `page.goto` 直接開啟該場的 `/scoreboard?match=<id>`
- **THEN** 設定列顯示「本輪落地 15 分制」，隊伍面板名稱行含「落地 15 分制」；`scoreboard:matches:v1` 的該場為 15 分制、`"rally"`、`"setup"`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「直接輸入網址開啟未開打的場次時採用本輪目前的設定」（E2E 驗收，合併前 gate）

#### Scenario: 計分板頁重新可見時採用改過的本輪設定

- **GIVEN** 訪客已開著某場未開打的計分板（本輪 11 分制、發球得分制）
- **WHEN** 在同一頁以 `page.evaluate` 把 `matchmaker:round:v1` 的回合改為 15 分制、落地得分（同一頁的寫入不觸發 `storage` 事件），確認畫面仍為「本輪 11 分制」後 dispatch `visibilitychange`
- **THEN** 設定列改為「本輪落地 15 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「計分板頁重新可見時採用另一處改過的本輪設定」（E2E 驗收，合併前 gate）

#### Scenario: 同一瀏覽器另一分頁改了本輪設定時即時採用

- **GIVEN** 訪客在分頁 A 開著某場未開打的計分板（本輪 11 分制、發球得分制），同一 context 的分頁 B 開著對戰頁
- **WHEN** 在分頁 B 把本輪改為 15 分制、落地得分，分頁 A 不做任何操作
- **THEN** 分頁 A 的設定列改為「本輪落地 15 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「同一瀏覽器另一分頁改了本輪設定時已開著的計分板即時採用」（E2E 驗收，合併前 gate）

#### Scenario: 已開打的場次重讀後仍維持原設定與比分

- **GIVEN** 訪客已開著某場計分板（本輪 11 分制、發球得分制）並得 1 分
- **WHEN** 在同一頁以 `page.evaluate` 把回合改為 15 分制、落地得分，dispatch `visibilitychange`，再得 1 分
- **THEN** 比分為 2:0，設定列仍為「本輪 11 分制」且頁面不含「本輪落地 15 分制」；`scoreboard:matches:v1` 的該場仍為 11 分制、`"sideOut"`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「已開打的場次在計分板頁重讀本輪設定後仍維持原設定與比分」（E2E 驗收，合併前 gate）

### Requirement: 雲端綁定場次的計分板頁對齊本輪設定

雲端模式下，重讀 MUST 經 `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts` 的 `createRemoteRoundReader(userId, { onRound, onUnauthorized })` 以 `fetchRemoteRound` 讀取：同一時間只允許一個在途請求，在途期間的觸發 MUST 忽略。成功且 `data` 非 `null` 時以該回合 dispatch 對齊動作；狀態因此改變時 MUST 視為使用者變更，經分槽既有的最新優先儲存以目前 version PUT，409 沿用既有衝突重載。讀取失敗、被拒絕或 `data` 為 `null` 時 SHALL NOT 改變狀態、`syncStatus` 或顯示提示；401 時呼叫 `onUnauthorized`。讀取器以該世代的 `userId` 建立，`userId`、`matchId`、儲存模式改變或卸載時 MUST 釋放，之後到達的結果 SHALL NOT 套用。

#### Scenario: 雲端回合讀取同一時間只有一個在途請求

- **GIVEN** 以 `createRemoteRoundReader("user-a", handlers)` 建立讀取器，`fetchRemoteRound` 的回應由測試決定何時完成
- **WHEN** 連續呼叫 `read()` 兩次（模擬 `focus` 與 `visibilitychange` 同時發生），完成回應後再呼叫一次
- **THEN** 前兩次只發出 1 個請求且參數為 `"user-a"`；完成後的第三次發出第 2 個請求
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「雲端回合讀取同一時間只有一個在途請求」

#### Scenario: 雲端回合讀取成功才交出回合

- **WHEN** `fetchRemoteRound` 分別回傳 `ok`（`data` 為回合）、`ok`（`data` 為 `null`）、`ok`（`value` 為 `undefined`）、`failed`、`rejected`、`unauthorized`
- **THEN** 只有第一種呼叫 `onRound` 且參數為該回合；`unauthorized` 呼叫 `onUnauthorized` 一次；其餘皆不呼叫任何處理函式
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「雲端回合讀取成功才交出回合，失敗不交出，未授權時通知」

#### Scenario: 釋放後才到達的讀取結果被忽略

- **GIVEN** 已呼叫 `read()` 且請求在途
- **WHEN** 呼叫 `dispose()` 後請求才以成功回應完成，之後再呼叫 `read()`
- **THEN** 釋放前發出 1 個請求；`onRound` 未被呼叫；釋放後的 `read()` 不發出請求
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「釋放後才到達的雲端回合讀取結果被忽略」

#### Scenario: 分槽 store 只在對齊改變狀態時寫入

- **GIVEN** `useRemoteMatchSlotStore` 已載入 version 4 的 `m1`（`"setup"`、11 分制、發球得分制）
- **WHEN** dispatch 以 15 分制、落地得分制回合的對齊動作，PUT 回 version 5；再 dispatch 同一個對齊動作
- **THEN** 只有一次 PUT，`version` 為 4、資料 `targetScore` 15、`scoringMode` `"rally"`；state 為對齊結果、`syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「對齊動作只在分槽改變時以目前 version 寫入」

#### Scenario: 雲端綁定場次載入後對齊並以目前版本寫入

- **GIVEN** 已登入；`GET /api/matchmaker/slots/m1` 回 version 4 的 `"setup"` 槽（11 分制、發球得分制）；`GET /api/matchmaker/round` 回含 `m1` 的回合（15 分制、落地得分制）；本機另有 `m1` 的舊槽與舊回合
- **WHEN** 以 `useScoreboardStore("m1")` mount，之後 dispatch key 為 `matchmaker:round:v1` 的 `storage` 事件
- **THEN** 分槽 PUT 一次、`version` 為 4、資料為 15 分制 `"rally"`；state 為對齊結果、`syncStatus` 為 `synced`；回合 GET 帶 `X-Expected-User-Id` 且 `storage` 事件不增加回合 GET；本機兩個 key 的內容不變
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「雲端綁定場次載入後讀取雲端回合並以目前版本寫入對齊後的分槽，且不讀寫本機回合與分槽」

#### Scenario: 讀取回合期間開打則不覆寫

- **GIVEN** 已登入；分槽為 `"setup"`、11 分制；回合 GET 在途
- **WHEN** dispatch `RALLY_WON`，之後回合 GET 才以 15 分制、落地得分制完成，再 dispatch `focus`
- **THEN** state 為 `"playing"`、11 分制、比分 1-0；所有分槽 PUT 的資料皆為 11 分制、`"playing"`；回合 GET 只有載入時那 1 次
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「雲端回合讀取在途時開打則不覆寫已開打的分槽，之後也不再讀取回合」

#### Scenario: 雲端回合讀取失敗時計分板照常可用

- **GIVEN** 已登入；分槽載入成功（`"setup"`），`GET /api/matchmaker/round` 回 500
- **WHEN** mount 後等回合 GET 完成，再 dispatch `RALLY_WON`
- **THEN** 回合 GET 被發出 1 次；`syncStatus` 維持 `synced`（不為 `load-failed`）；計分後分槽 PUT 照常送出
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「雲端回合讀取失敗時計分板照常可用且不改變同步狀態」

#### Scenario: 登入時直接輸入網址開啟未開打的場次採用雲端本輪設定

- **GIVEN** 已登入，產生 11 分制、發球得分制的一輪，進入第一場的計分板後不打球，返回對戰頁，把本輪改為 15 分制、落地得分並等到同步完成
- **WHEN** 不經場地卡，以 `page.goto` 直接開啟該場的 `/scoreboard?match=<id>`，等到帶非 0 version 的分槽 PUT 成功
- **THEN** 設定列顯示「本輪落地 15 分制」；`GET /api/matchmaker/slots/<id>` 的分槽 `targetScore` 為 15、`scoringMode` 為 `"rally"`、`status` 為 `"setup"`；本機 `scoreboard:matches:v1` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入時直接輸入網址開啟未開打的場次採用雲端本輪設定並寫回分槽」（E2E 驗收，合併前 gate）

#### Scenario: 登入時已開著的計分板頁重新可見後採用新設定

- **GIVEN** 已登入，產生 11 分制、發球得分制的一輪；同一 context 的第二個分頁經場地卡進入第一場的計分板後停留
- **WHEN** 在第一個分頁把本輪改為 15 分制、落地得分並等到同步完成，之後在第二個分頁 dispatch `visibilitychange`
- **THEN** 第二個分頁的設定列改為「本輪落地 15 分制」，且回到 `synced`
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入時已開著的計分板頁重新可見後採用雲端本輪設定」（E2E 驗收，合併前 gate）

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

### Requirement: 發球得分制雙打的發球位置

雙打且為發球得分制時，發球位置 SHALL 依 2026 USA Pickleball 規則書 5.B 判定，以發球方**本次取得發球權後的得分數**為準：第一發球員偶數分在右場、奇數分在左場；第二發球員相反。開局第一輪只有先發球員一人發球，SHALL 依該隊分數判定，偶數右場、奇數左場。

此判定 SHALL 由核心 `resolveServeSide(state)` 提供（`packages/pickball-core/src/scoreboard/rules.ts`），得分數由 `history` 重播得出，SHALL NOT 為此新增儲存欄位。單打與落地得分制 SHALL 沿用 `getServeSide`。重播結果與狀態的比分、發球方或發球員編號不符時，SHALL 退回分數奇偶且不拋錯。計分板發球指示與錄影字幕 SHALL 使用此函式。

#### Scenario: 換發後由右場先發

- **GIVEN** 我方先發，我方連贏 3 球、對方贏 1 球、我方再贏 2 球，我方以 3 分拿回發球權
- **WHEN** 判定發球位置
- **THEN** 發球員為 #1，位置為右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「換發後第一發球員從右場先發，與該隊分數奇偶無關」

#### Scenario: 同一輪得分後左右交替

- **GIVEN** 承上，我方 3 分、第一發球員在右場
- **WHEN** 我方再贏 1 球，接著再贏 1 球
- **THEN** 4 分時為左場，5 分時為右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「同一輪每得一分左右交替」

#### Scenario: 第二發球員從另一側接手

- **GIVEN** 對方先發且第一球即失去發球權
- **WHEN** 我方第一發球員分別在得 0 分與得 1 分後失球
- **THEN** 我方第二發球員接手時，0 分者在左場、1 分者在右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「第一發球員失球後，第二發球員從另一側發球」

#### Scenario: 開局第一輪依分數奇偶

- **GIVEN** 雙打以 0-0-2 開局
- **WHEN** 先發方尚未得分，以及連得 1 分、2 分
- **THEN** 位置依序為右場、左場、右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「開局 0-0-2 從右場發，第一輪依分數奇偶交替」

#### Scenario: 單打與落地得分制沿用分數奇偶

- **GIVEN** 單打發球得分制，以及雙打落地得分制，發球方換發後皆為奇數分
- **WHEN** 判定發球位置
- **THEN** 兩者皆為左場，與 `getServeSide` 相同
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「單打與落地得分制雙打沿用分數奇偶」

#### Scenario: 得分歷史對不上時退回分數奇偶

- **GIVEN** 雙打發球得分制、我方 7 分、對方 5 分、對方發球、發球員 #2、`history` 為空
- **WHEN** 判定發球位置
- **THEN** 回傳左場（5 為奇數），不拋錯；對方為 4 分時回傳右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「得分歷史與狀態不符時退回分數奇偶且不拋錯」

#### Scenario: 所有短局面與實際站位一致

- **GIVEN** 只依規則書搬動四位球員的站位追蹤器，不使用分數計算位置
- **WHEN** 窮舉 10 球以內、兩種先發方的所有局面
- **THEN** 每個局面的發球位置都與追蹤器中發球員所站的一側相同；各隊開局在右側的球員，於該隊偶數分時都在右側（5.B.3）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「十球以內的所有局面都與四人站位追蹤器一致」

#### Scenario: 計分板發球指示採用新判定

- **GIVEN** 雙打發球得分制：（一）我方以 3 分拿回發球權；（二）我方 0 分、第二發球員接手
- **WHEN** 渲染我方面板
- **THEN** 發球指示依序為「發球員 #1 · 右場」與「發球員 #2 · 左場」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「換發後的第一發球員顯示右場」與「第二發球員接手後顯示另一側」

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

### Requirement: 發球方面板的標示與可讀性

兩隊面板的分數 SHALL 使用相同的深色文字（`text-foreground`），SHALL NOT 以分數顏色表示發球權。發球方面板 SHALL 以淺萊姆底色加 4px 深萊姆外框標示，外框與面板內外的對比 MUST ≥ 3:1；外框 MUST 以不佔版面的方式繪製，發球權轉移時 SHALL NOT 改變任何元素的位置或尺寸，「面板內容須保留邊界安全餘量」照舊成立。發球方面板 SHALL 帶 `data-serving` 屬性，非發球方 SHALL NOT 帶。面板上的分數、名稱行與發球指示文字對面板底色的對比 MUST ≥ 4.5:1，SHALL NOT 以透明度淡化。發球權另有發球指示文字說明，SHALL NOT 只靠顏色。

#### Scenario: 兩隊分數都是深色字

- **GIVEN** 比賽進行中、我方發球
- **WHEN** 渲染兩隊面板
- **THEN** 兩邊分數的文字色相同，對各自面板底色的對比皆 ≥ 4.5:1
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.contrast.test.tsx`，it 名稱「發球方與非發球方的分數都是深色字」

#### Scenario: 以底色與外框標示發球方

- **GIVEN** 比賽進行中、我方發球
- **WHEN** 渲染兩隊面板並比較最外層元素
- **THEN** 只有我方帶 `data-serving`、淺萊姆底色與 4px 內側外框，外框對白色與對面板底色皆 ≥ 3:1；除此之外兩者的 class 完全相同
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.contrast.test.tsx`，it 名稱「發球方面板以底色與不佔版面的外框標示」

#### Scenario: 名稱行與發球指示的文字清楚

- **WHEN** 渲染發球方面板
- **THEN** 名稱行（含「11 分制」）與發球指示的文字對面板底色 ≥ 4.5:1，且名稱行內沒有任何透明度樣式
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.contrast.test.tsx`，it 名稱「名稱行與發球指示的文字對面板底色至少 4.5:1」

#### Scenario: 發球權轉移後標示跟著移動

- **GIVEN** 落地得分制、我方先發
- **WHEN** 對方贏得這一球；之後重新整理頁面
- **THEN** 帶 `data-serving` 的面板恰為一個，且為對方面板
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」與「重新整理後保留落地得分制」（E2E 驗收，合併前 gate）

### Requirement: 計分板的中文用語

中文介面的撤銷按鈕可見文字 SHALL 為「撤銷」、accessible name 維持「撤銷上一分」；發球指示的發球員編號 SHALL 寫作「發球員 #N」。動作列每個按鈕的 accessible name SHALL 以其可見文字開頭（WCAG 2.5.3），使語音控制說出畫面上的字即可操作；錄影按鈕（可見「錄影」、accessible name「開啟錄影」）包含可見文字即可。英文介面的文字 SHALL NOT 改變。

#### Scenario: 撤銷按鈕的可見文字與名稱一致

- **WHEN** 分別以中文與英文渲染動作列
- **THEN** 撤銷按鈕的可見文字為「撤銷」與「Undo」，accessible name 為「撤銷上一分」與「Undo last point」；撤銷與重置按鈕的 accessible name 都以可見文字開頭
- **驗收**：`nextjs-pickball/components/scoreboard/ActionBar.en.test.tsx`，it 名稱「撤銷與重置按鈕的名稱以可見文字開頭」

#### Scenario: 中文發球指示

- **GIVEN** 雙打、發球得分制、發球員 #2
- **WHEN** 以中文渲染發球指示
- **THEN** 文字以「發球員 #2 · 」開頭，不含「Server」
- **驗收**：`nextjs-pickball/components/scoreboard/ServeIndicator.en.test.tsx`，it 名稱「中文語系的發球指示與變更前逐字相同」

### Requirement: 語音報分

計分板 SHALL 提供語音報分的開關，每次載入 MUST 預設關閉。開啟時 SHALL 先念目前的比分，之後每一球（含撤銷）SHALL 念下一球的報分；開賽前改變單雙打或計分方式時，SHALL 念更新後的報分。報分依序為發球方、接球方的分數，發球得分制雙打再加第幾位發球員。比賽結束時 SHALL 念出勝方與比分。語音 SHALL 使用畫面的語系。關閉、離開、場次失效、資料未就緒或念到一半就進入下一球時，MUST 停止還沒念完的內容。瀏覽器不支援時 SHALL NOT 顯示開關。

#### Scenario: 雙打的報分

- **WHEN** 發球得分制雙打由開局起，依序由我方、我方、對方、對方、我方贏球
- **THEN** 開局為 0、0、2，第二球後為 2、0、2，之後依序為 0、2、1；1、2、1；1、2、2
- **驗收**：`nextjs-pickball/lib/scoreboard/score-call.test.ts`，it 名稱「發球得分制雙打依序為發球方、接球方與第幾位發球員」

#### Scenario: 兩個數字的報分

- **WHEN** 單打與落地得分制各打兩球
- **THEN** 只有發球方與接球方的分數
- **驗收**：`nextjs-pickball/lib/scoreboard/score-call.test.ts`，it 名稱「單打與落地得分制只有兩個數字」

#### Scenario: 開啟後每一球都念

- **WHEN** 先得一分，再開啟語音報分，之後對方贏一球，再以相同狀態重新渲染
- **THEN** 開啟前沒有聲音；開啟時念 1、0、2，下一球念 0、1、1；重新渲染不重念
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「預設不出聲，開啟後先念目前的比分，之後每一球都念」

#### Scenario: 文字相同的下一球

- **WHEN** 單打 0 比 0 時換發
- **THEN** 再念一次 0、0
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「單打換發而兩邊同分時也要再念一次」

#### Scenario: 比賽結束與離開

- **WHEN** 我方以 11 比 0 獲勝，念到一半時離開頁面
- **THEN** 念出我方獲勝與比分；離開時停止
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「比賽結束時念出勝方，關閉或離開時停止」

#### Scenario: 關閉

- **WHEN** 念到一半時關閉，之後再得一分
- **THEN** 立即停止，之後沒有聲音
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「關閉後不再出聲」

#### Scenario: 撤銷

- **WHEN** 開啟後得一分再撤銷
- **THEN** 依序念 0、0、2；1、0、2；0、0、2
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「撤銷後念回上一次的報分」

#### Scenario: 被下一球打斷

- **WHEN** 還沒念完時又得一分
- **THEN** 停掉舊的，稍後念出新的報分一次
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「念到一半就進入下一球時，停掉舊的再念新的」

#### Scenario: 連續打斷

- **WHEN** 停掉舊的、還沒念新的時又過一球；之後再次打斷並在等待時關閉
- **THEN** 只念最新的一次；關閉後不再補念
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「等待重念時又過一球只念最新的，關閉後不再補念」

#### Scenario: 場次失效或資料未就緒

- **WHEN** 念到一半時綁定的場次失效，或雲端資料重新載入
- **THEN** 立即停止，不念新的報分
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「場次失效或資料未就緒時停止出聲」

#### Scenario: 英文語音

- **WHEN** 以 `en` 開啟並打完比賽
- **THEN** 以 `en-US` 念出英文的報分與結果
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「英文語系以英文念」

#### Scenario: 不支援語音

- **WHEN** 瀏覽器沒有 `speechSynthesis`
- **THEN** 沒有語音報分的按鈕
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.voice.test.tsx`，it 名稱「瀏覽器不支援語音時不顯示按鈕」

#### Scenario: 在瀏覽器中報分

- **WHEN** 在兩語系的計分板開啟語音報分並得一分
- **THEN** 交給瀏覽器的文字依序為 0、0、2 與 1、0、2，語言為該語系
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard-voice.spec.ts`，test 名稱「開啟後每一球都念出比分」（E2E 驗收，合併前 gate）

### Requirement: 語音報分按鈕的位置

語音報分的按鈕 SHALL 位於第一個隊伍面板左側，一般與專注模式都看得到，寬高至少 44px，SHALL NOT 佔用版面高度，也 SHALL NOT 蓋到分數、文字或其他按鈕。按鈕 SHALL 有可見文字，並以 `aria-pressed` 表示開關。

#### Scenario: 不蓋到其他內容

- **WHEN** 以 320×568、390×664、667×375、844×390、768×1024、1280×720 開啟兩語系的獨立計分板，以及綁定場次、比分兩位數且每隊兩位球員的計分板，並進入專注模式
- **THEN** 按鈕完整在畫面內，寬高至少 44px，沒有與其他文字或按鈕重疊
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard-voice.spec.ts`，test 名稱「按鈕夠大，一般與專注模式都不蓋到面板的內容」（E2E 驗收，合併前 gate）
