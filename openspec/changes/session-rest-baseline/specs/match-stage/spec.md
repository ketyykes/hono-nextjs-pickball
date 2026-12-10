# Specification: match-stage

## ADDED Requirements

### Requirement: 開新球聚的操作入口與二次確認

對戰頁 SHALL 在回合控制區之後顯示「開新球聚」按鈕（`nextjs-pickball/components/matchmaker/NewSessionDialog.tsx`），有無回合都顯示、列印時隱藏，手機斷點觸控高度 MUST ≥ 44px。`canStartNewSession(players, round)` 為 `false` 時按鈕 MUST `disabled` 並顯示停用說明。按下後 MUST 以確認框二次確認；確認才呼叫 `startNewSession()`，取消不做任何事。開新球聚前 MUST 把目前生效的本輪設定存成設定區草稿，之後設定區沿用原本的對戰方式、場地數、目標分數、計分方式與計時長度；草稿只存在於目前頁面，SHALL NOT 新增儲存 key。

#### Scenario: 無法開新球聚時按鈕停用並顯示說明

- **WHEN** 以 `disabled` 為 `true` 渲染開新球聚元件，之後改為 `false` 重新渲染
- **THEN** `disabled` 為 `true` 時按鈕為停用且顯示停用說明，點擊不開啟確認框；改為 `false` 後按鈕可用且不顯示停用說明
- **驗收**：`nextjs-pickball/components/matchmaker/NewSessionDialog.test.tsx`，it 名稱「無法開新球聚時按鈕停用並顯示說明」

#### Scenario: 確認後才開新球聚

- **WHEN** 點擊按鈕開啟確認框後按取消；再次開啟後按確認
- **THEN** 確認框顯示標題與說明；按取消後 `onConfirm` 未被呼叫且確認框關閉；按確認後 `onConfirm` 被呼叫 1 次
- **驗收**：`nextjs-pickball/components/matchmaker/NewSessionDialog.test.tsx`，it 名稱「確認後才呼叫開新球聚，取消則不呼叫」

#### Scenario: 開新球聚後設定區沿用原本回合的設定

- **GIVEN** 對戰頁的回合 store 替身持有一個雙打、3 場地、目標分數 15、計時 12 分鐘的回合，`startNewSession` 被呼叫時把回合改為 `null`
- **WHEN** 按「開新球聚」並確認
- **THEN** `startNewSession` 被呼叫 1 次；之後傳給回合控制區的 `settings` 為雙打、3 場地、目標分數 15、計時 12 分鐘，不是預設值
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.new-session.test.tsx`，it 名稱「開新球聚後設定區沿用原本回合的設定」

### Requirement: 開新球聚依語系呈現

開新球聚的按鈕、停用說明與確認框文案 SHALL 取自 `matchStage.newSession` 的 `trigger`、`disabledHint`、`title`、`description`、`cancel`、`confirm` 六個 key，zh-TW 與 en 同 key；元件 SHALL NOT 寫死任何語系文字。英文用語依術語表：球聚為 session、開新球聚為 Start new session、休息次數為 rest count。

#### Scenario: 英文介面的開新球聚元件

- **GIVEN** 測試語系為 `en`
- **WHEN** 以 `disabled` 為 `true` 渲染後讀取文字，再以 `false` 渲染並開啟確認框
- **THEN** 按鈕、停用說明、確認框標題、說明、取消與確認皆為 `en.json` 的 `matchStage.newSession` 對應值，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/NewSessionDialog.en.test.tsx`，it 名稱「英文介面的開新球聚按鈕與確認框顯示英文文案」

#### Scenario: E2E 英文對戰頁的開新球聚

- **GIVEN** 訪客，名單預置 4 位且其中一位 `restCount` 為 1，開啟 `/en/matchmaker`
- **WHEN** 按 `en.json` 的 `matchStage.newSession.trigger` 按鈕，讀取確認框後按取消
- **THEN** 確認框的標題、說明、取消與確認文字與 `en.json` 相同；取消後 `matchmaker:roster:v1` 不變
- **驗收**：`nextjs-pickball/tests/e2e/i18n/new-session.spec.ts`，test 名稱「英文對戰頁的開新球聚按鈕與確認框顯示英文」
