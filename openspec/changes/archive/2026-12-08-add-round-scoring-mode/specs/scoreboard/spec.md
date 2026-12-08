# Specification: scoreboard

## ADDED Requirements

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
