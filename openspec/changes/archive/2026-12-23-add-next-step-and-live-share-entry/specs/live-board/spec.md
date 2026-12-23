# Delta Spec: live-board

## ADDED Requirements

### Requirement: 看板頁的開場入口

看板頁有內容（含讀取失敗而保留上次內容）與連結無法使用時，SHALL 在內容最後提供連結「我也要安排球聚對戰」，導向目前語系的 `/matchmaker` 並使用前進過場（`nav-forward`），文案取自 `liveBoard.hostOwn`；載入中 SHALL NOT 顯示。連結 SHALL NOT 帶有分享碼或任何追蹤參數。看板的公開欄位、分享碼位置、到期時間與 noindex SHALL NOT 改變。

#### Scenario: 有內容與連結失效時提供開場入口

- **WHEN** 分別以有內容、保留上次內容、連結無法使用、載入中四種狀態渲染看板元件
- **THEN** 前三者的連結恰為 1 個，文字為「我也要安排球聚對戰」、`href` 恰為 `/matchmaker`、過場類型為 `nav-forward`，且是容器的最後一個元素；載入中沒有任何連結
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.next-step.test.tsx`，it 名稱「看板有內容與連結失效時底部提供開場入口，載入中不顯示」

#### Scenario: 英文語系的開場入口

- **GIVEN** 測試語系為 `en`
- **WHEN** 以連結無法使用的狀態渲染看板元件
- **THEN** 連結文字等於 `en.json` 的 `liveBoard.hostOwn`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.next-step.test.tsx`，it 名稱「英文語系的開場入口為英文」

#### Scenario: E2E 失效看板的入口導向對戰分配

- **GIVEN** 前後端 dev server 皆已啟動，訪客
- **WHEN** 開啟沒有分享碼的 `/live`，按「我也要安排球聚對戰」
- **THEN** 網址為 `/matchmaker` 且不帶查詢字串與 fragment
- **驗收**：`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`，test 名稱「互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 看板頁的唯讀呈現

看板頁 SHALL 以專用的唯讀元件（`nextjs-pickball/components/live-board/`）呈現，SHALL NOT 重用帶操作或強度分數的 `CourtCard`、`PlayerTile`、`RestingPanel`。內容為回合序號、各場地的兩隊（姓名與色塊）與狀態、已完成場次的比分與勝方、休息名單、標示為預估的下一輪預估（分層與 `play`／`partial`／`rest`／`unknown` 標籤）與最後更新時間。沒有回合時顯示尚未產生本輪；`unavailable` 時不顯示任何看板內容，只顯示連結無法使用與「看板頁的開場入口」；讀取失敗時保留上次內容並顯示重試提示。

#### Scenario: 看板呈現本輪內容

- **GIVEN** 看板資料含雙打 2 場地（一場已完成 11:7、勝方 teamA）、1 位休息、三層下一輪預估、一位 `name` 為 `null` 的參賽者
- **WHEN** 渲染看板元件
- **THEN** 畫面依序顯示回合序號、兩個場地與各自的四個姓名、已完成場次的比分與勝方標示、休息名單、下一輪預估標題與預估說明及三層標籤；`name` 為 `null` 者顯示 `liveBoard.leftRoster`；畫面不含 `matchStage`、`matchmakerLabels` 中與強度分數有關的文字
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.test.tsx`，it 名稱「看板呈現本輪各場地、休息名單、已完成比分與下一輪預估，不顯示強度分數」

#### Scenario: 沒有回合時的看板頁

- **WHEN** 以 `round` 為 `null`、各層 `outlook` 為 `unknown` 的看板資料渲染
- **THEN** 顯示 `liveBoard.noRound` 與 `liveBoard.nextUp.unknown`，不顯示任何場地
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.test.tsx`，it 名稱「沒有回合時顯示尚未產生本輪並說明下一輪無法預估」

#### Scenario: 連結無法使用與讀取失敗

- **WHEN** 以 `unavailable` 狀態渲染；再以「上次看板資料＋目前讀取失敗」狀態渲染
- **THEN** 前者顯示 `liveBoard.unavailableTitle` 與 `liveBoard.unavailableBody`，沒有場地、下一輪預估與頁首說明；後者顯示上次的場地內容與 `liveBoard.retrying`
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.test.tsx`，it 名稱「連結無法使用時只顯示失效說明，讀取失敗時保留上次內容並顯示重試提示」

#### Scenario: E2E 未登入的裝置看得到本輪對戰

- **GIVEN** 已登入的主持人有名單與一輪回合
- **WHEN** 主持人在對戰頁開啟分享對話框、建立連結；以未登入的瀏覽器 context 開啟對話框顯示的連結
- **THEN** 看板頁顯示本輪回合序號、各場地的參賽者姓名與休息名單；看板頁的請求皆未帶主持人的 session cookie
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「主持人建立分享後未登入的裝置看得到本輪對戰」（E2E 驗收，合併前 gate）

#### Scenario: E2E 撤銷後看板失效

- **GIVEN** 未登入的 context 正開著有效的看板頁
- **WHEN** 主持人在分享對話框停止分享並確認
- **THEN** 看板頁在 15 秒內顯示 `liveBoard.unavailableTitle`，場地內容消失
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「撤銷分享後看板顯示連結無法使用」（E2E 驗收，合併前 gate）

#### Scenario: E2E 頁面與 API 不含強度分數

- **GIVEN** 主持人的參賽者強度分數皆為互不相同的非整數，已建立分享
- **WHEN** 以未登入的 context 開啟看板頁並攔截 `POST /api/live-board` 的回應
- **THEN** 頁面 HTML 與 API 回應文字皆不含任何一個強度分數的字串與 `rating`；頁面可見文字不含 `matchmakerLabels.playerSummary` 的強度字樣
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「看板頁面 HTML 與公開 API 回應不含強度分數」（E2E 驗收，合併前 gate）
