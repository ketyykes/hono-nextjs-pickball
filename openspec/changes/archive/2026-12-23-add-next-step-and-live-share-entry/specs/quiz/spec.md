# Delta Spec: quiz

## ADDED Requirements

### Requirement: 結果頁的開計分板入口

測驗結果頁的按鈕區 SHALL 在「回到指南」之前提供連結「開計分板打一場」，導向目前語系的 `/scoreboard`，使用前進過場（`nav-forward`），文案取自 `quiz.result.openScoreboard`。不論得分與是否有錯題都 SHALL 顯示。既有的「再試一次」「只重考錯題」「回到指南」的文字、行為與相對順序 SHALL NOT 改變。本入口是「測驗 UI 呈現」所列行動按鈕之外的連結，該條的「兩個行動按鈕」不含本入口。

#### Scenario: 結果頁提供開計分板入口

- **WHEN** 分別以有錯題（提供重考動作）與全對（未提供）渲染結果頁
- **THEN** 兩者的連結依序為「開計分板打一場」（`href` 為 `/scoreboard`、過場類型 `nav-forward`）與「回到指南」（`href` 為 `/`）；按鈕數分別為 2 與 1，與變更前相同
- **驗收**：`nextjs-pickball/components/quiz/ResultScreen.next-step.test.tsx`，it 名稱「結果頁在回到指南之前提供開計分板入口」

#### Scenario: 英文語系的開計分板入口

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染結果頁
- **THEN** 連結文字等於 `en.json` 的 `quiz.result.openScoreboard`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/quiz/ResultScreen.next-step.test.tsx`，it 名稱「英文語系的開計分板入口為英文」

#### Scenario: E2E 結果頁的入口導向計分板

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在 `/quiz` 答完 10 題後按「開計分板打一場」
- **THEN** 網址為 `/scoreboard`，計分板的雙方面板可見
- **驗收**：`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`，test 名稱「互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面」（E2E 驗收，合併前 gate）
