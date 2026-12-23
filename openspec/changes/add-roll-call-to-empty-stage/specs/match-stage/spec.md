# Specification: match-stage

## MODIFIED Requirements

### Requirement: 空白球場狀態

尚無目前回合時，對戰頁 MUST 顯示空白球場狀態，SHALL NOT 顯示任何假名單、假比分或假場次
（`prd.md` 7.5、13.1）。

空白狀態 MUST 提供操作入口，且入口內容依名單狀態分流：
- 已有可出場參賽者時 MUST 提供「建立第一輪」，按下即等同「產生本輪對戰」。
- 名單為空（或全員暫停出場）時 MUST 以「貼上接龍點名」為主要動作（見 `player-roster`「對戰頁的接龍點名入口」），
  並保留導向 `/matchmaker/players` 的「加入參賽者」為次要入口，
  SHALL NOT 只給一顆按不動的「建立第一輪」——那會讓使用者停在死路上。

手機斷點下，空白狀態各入口的觸控高度 MUST 不小於 44px。

#### Scenario: 有參賽者但尚無回合

- **GIVEN** 名單有 4 位可出場參賽者、尚未產生任何回合
- **WHEN** 開啟 `/matchmaker`
- **THEN** 顯示空白球場與「建立第一輪」入口
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「有可出場參賽者但尚無回合時顯示空白球場與建立第一輪入口」

#### Scenario: 名單為空時導向加入參賽者

- **GIVEN** 名單為空
- **WHEN** 開啟 `/matchmaker`
- **THEN** 空白狀態提供「加入參賽者」入口，點擊後導向 `/matchmaker/players`
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「名單為空時空白狀態提供前往參賽者名單的入口」

#### Scenario: 名單為空時以貼上接龍為主要動作

- **GIVEN** 名單為空、尚無回合
- **WHEN** 渲染空白球場
- **THEN** 依序提供主要樣式的「貼上接龍點名」按鈕與次要樣式的「加入參賽者」連結，說明文字告知可貼上接龍；沒有「建立第一輪」
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「名單為空時以貼上接龍點名為主要動作並保留加入參賽者連結」

#### Scenario: 全員暫停出場時同樣可貼上接龍

- **GIVEN** 名單有 2 位參賽者，皆為暫停出場
- **WHEN** 渲染空白球場，開啟「貼上接龍點名」並貼上其中一位的名字後預覽
- **THEN** 同時提供「加入參賽者」連結；預覽把該位標示為恢復出場
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「全員暫停出場時同樣提供貼上接龍點名並可恢復出場」

#### Scenario: 有可出場者時只有建立第一輪

- **GIVEN** 名單有可出場參賽者、尚無回合
- **WHEN** 渲染空白球場
- **THEN** 只提供「建立第一輪」，沒有「貼上接龍點名」與「加入參賽者」
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「有可出場參賽者時只提供建立第一輪」

#### Scenario: 空白狀態不顯示假資料

- **GIVEN** 名單為空、無任何本機資料
- **WHEN** 開啟 `/matchmaker`
- **THEN** 畫面上不存在任何球員色塊、比分欄位或場地區塊
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「空白狀態不顯示任何球員色塊或比分欄位」

### Requirement: 對戰頁與區段導覽依語系呈現

matchmaker 區段導覽（`MatchmakerTabs`）的 `aria-label` 與五個分頁名稱、對戰頁的標題與說明、空白球場（`EmptyStage`）與本輪無場次（`EmptyMatches`）的標題、說明、按鈕與連結文字 SHALL 取自翻譯檔（`matchmakerNav`、`matchStage`，空白球場的「貼上接龍點名」取自 `players.rollCall`）：`/en` 顯示英文，`/` 顯示中文。分頁的 `href` 與 active 判定不變；`lib/matchmaker/section-nav.ts` 回傳 `labelKey`，由元件翻譯（見 `i18n`「對戰分配區段的邏輯模組只回傳翻譯 key」）。

#### Scenario: 英文語系的區段導覽

- **GIVEN** 測試語系為 `en`，目前路徑為 `/matchmaker`
- **WHEN** 渲染 `MatchmakerTabs`
- **THEN** 導覽的可及名稱為 `en.json` 的 `matchmakerNav.ariaLabel`；五個連結文字依序為 `matchmakerNav.tabs` 的 `play`、`players`、`history`、`data`、`stats` 英文值；第一個連結帶 `aria-current="page"`；整個導覽的文字不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/MatchmakerTabs.en.test.tsx`，it 名稱「英文語系下區段導覽的可及名稱與五個分頁名稱為英文」

#### Scenario: 中文分頁清單與 active 判定不變

- **WHEN** 以 `/matchmaker` 與 `/matchmaker/stats` 呼叫 `matchmakerSectionTabs`，並以 `tests/zh-text/section-nav.ts` 換回中文名稱
- **THEN** 結果與變更前相同：依序為對戰、參賽者、歷史、資料、統計五筆，`href` 與 active 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/section-nav.test.ts`，it 名稱「目前路徑對應的分頁為 active，其餘分頁為非 active」「分頁清單依序為對戰、參賽者、歷史、資料與統計五筆」「統計頁路徑下只有統計分頁為 active」

#### Scenario: 英文對戰頁的標題與空白球場

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單為空，沒有本機回合
- **WHEN** 開啟 `/en/matchmaker`
- **THEN** 頁面標題與說明、區段導覽、空白球場的標題與說明、「加入參賽者」連結皆為 `en.json` 的值；這些區塊的文字不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文對戰頁的標題、區段導覽與空白球場為英文」（E2E 驗收，合併前 gate）

#### Scenario: 英文語系的空白球場入口

- **GIVEN** 測試語系為 `en`，名單為空
- **WHEN** 渲染 `EmptyStage`
- **THEN** 說明、「貼上接龍點名」按鈕與「加入參賽者」連結皆為 `en.json` 的值，整個區塊不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.en.test.tsx`，it 名稱「英文語系的空白球場以英文提供貼上接龍與加入參賽者」
