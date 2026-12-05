# Specification: visual-export

## ADDED Requirements

### Requirement: 英文語系的匯出圖、列印版與匯出入口

`buildExportScene(round, players, text)` SHALL 由呼叫端注入文字物件（`components/matchmaker/export-scene-text.ts` 的 `createExportSceneText(t)` 以 `matchmakerExport` 產生），提供 App 名稱、標題、場地標示、比分狀態與已離開名單的替代姓名；`lib/matchmaker/export-scene.ts` 與 `scene-canvas.ts` SHALL NOT 含介面文字，`ExportCourt` 新增 `label` 供畫布繪製。
`PrintSheet`、`ExportActions` 與列印被阻擋提示 SHALL 依語系呈現；`zh-TW` 的標題、狀態、場地標示與提示與本 change 前逐字相同。英文標題 MUST 在 800px 畫布內完整繪製。
主 spec「匯出內容的組成」所稱以具名常數提供的 App 名稱與介面文字，自本 change 起由此文字物件提供，`buildExportScene` 的輸入為回合、名單與該文字物件。

#### Scenario: 英文語系的匯出內容文字

- **GIVEN** 以 `en` 的翻譯建立文字物件
- **WHEN** 以第 3 輪雙打、第 2 場地 11:7 第一隊勝、第 3 場地平局、第 4 場地未完成且含已刪除球員的回合呼叫 `buildExportScene`
- **THEN** `title` 為「Pickleball Matchmaker · Round 3 · Doubles」；三個場地的 `label` 為「Court 2」「Court 3」「Court 4」，`statusText` 依序為「11 : 7 · Team 1 wins」「9 : 9 · Draw」「Not finished」；已刪除球員的格子姓名為「Left the roster」
- **驗收**：`nextjs-pickball/components/matchmaker/export-scene-text.test.ts`，it 名稱「英文語系的匯出標題、場地標示、比分狀態與替代姓名為英文」

#### Scenario: 中文語系的匯出內容與搬移前相同

- **WHEN** 執行既有的 `export-scene.test.ts`（`buildExportScene` 與 `EXPORT_APP_NAME` 改由 `tests/zh-text/export-scene.ts` 提供，以中文文字物件呼叫正式實作）
- **THEN** 全部通過，it 名稱與斷言不變；另以中文文字物件建立的場地 `label` 為「場地 1」
- **驗收**：`nextjs-pickball/lib/matchmaker/export-scene.test.ts`（regression guard）與 `nextjs-pickball/components/matchmaker/export-scene-text.test.ts`，it 名稱「中文語系的場地標示與畫布原本繪製的文字相同」

#### Scenario: 英文語系的匯出入口與列印被阻擋提示

- **GIVEN** 測試語系設為 `en`
- **WHEN** 以 `scene` 為 `null` 渲染 `ExportActions`；再以有回合的 `scene` 與會拋錯的列印函式渲染並按「Print PDF」
- **THEN** 兩顆按鈕名稱為「Export JPG」「Print PDF」，停用說明等於 `matchmakerExport` 的英文值；按下後 `role="alert"` 等於列印被阻擋的英文提示，且提及 pop-up 權限與 Ctrl／Cmd + P
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.en.test.tsx`，it 名稱「英文語系的匯出按鈕、停用說明與列印被阻擋提示為英文」

#### Scenario: 英文語系的列印版

- **GIVEN** 測試語系設為 `en`；`scene` 含第 1、2 場地
- **WHEN** 渲染 `PrintSheet`
- **THEN** 場地標題為「Court 1」「Court 2」，隊伍標題為「Team 1」「Team 2」
- **驗收**：`nextjs-pickball/components/matchmaker/PrintSheet.en.test.tsx`，it 名稱「英文語系的列印版場地與隊伍標題為英文」

#### Scenario: 英文語系的匯出圖與列印版在瀏覽器中

- **GIVEN** 前後端 dev server 皆已啟動，訪客，名單為英文姓名，已產生一輪
- **WHEN** 在 `/en/matchmaker` 記錄畫布 `fillText` 後按「Export JPG」；再以列印媒體檢視
- **THEN** 畫布繪製的標題與場地標示為英文且以畫布字型量得的寬度不超過畫布寬；列印版可見「Court 1」「Team 1」
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，test 名稱「英文語系的匯出圖與列印版文字為英文且標題不超出畫布」（E2E 驗收，合併前 gate）
