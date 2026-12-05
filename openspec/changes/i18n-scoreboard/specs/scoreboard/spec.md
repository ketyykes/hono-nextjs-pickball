# Specification: scoreboard

## ADDED Requirements

### Requirement: 計分板英文語系呈現

`/en/scoreboard` 的計分板介面 SHALL 以 `messages/en.json` 的 `scoreboard` namespace 呈現可見文字與 accessible name：兩隊面板、發球指示、設定列、動作列、重置與比賽結束對話框、Side Out 與換發球員提示、綁定失效說明、轉向提示。中文語系 MUST 與變更前逐字相同。`components/scoreboard/` 下 SHALL NOT 有寫死的漢字；`lib/scoreboard/` 只允許 `storage.ts`、`match-slots.ts`（開發者 log）與 `missing-player.ts`（儲存佔位值）三個逐檔永久項目。

#### Scenario: 英文面板與發球指示

- **GIVEN** 測試語系為 `en`，雙打、我方發球、我方 3 分、發球員 #2
- **WHEN** 渲染我方面板與發球指示
- **THEN** 名稱行含「Us」與「Play to 11」；按鈕文字為「Won rally +」、accessible name 以「Rally to Us」開頭；發球指示為「Server #2 · Left court」；面板文字與 accessible name 不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.en.test.tsx`，it 名稱「英文語系的隊伍面板顯示英文標籤、目標分數與贏球按鈕」；`nextjs-pickball/components/scoreboard/ServeIndicator.en.test.tsx`，it 名稱「英文語系的發球指示顯示發球員編號與英文場邊」

#### Scenario: 英文設定列

- **GIVEN** 測試語系為 `en`
- **WHEN** 分別渲染獨立模式與綁定模式（場地 2、目標 15 分）的設定列
- **THEN** 獨立模式的控制項 accessible name 為「Match format」「Serving first」「Target score」「Enter focus mode」，選項含「Doubles」「Singles」；綁定模式顯示「Court 2」「Round: play to 15」與「Back to matches」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.en.test.tsx`，it 名稱「英文語系的設定列控制項與綁定模式標示為英文」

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
- **THEN** 文字與 accessible name 與變更前逐字相同（例：「贏這球 +」「我方贏這一球，當前 0 分」「Server #2 · 左場」「本輪 15 分制」「確定要重置比賽？」「Side Out · 換對方發球」「對方獲勝」「改用獨立計分板」「關閉提示」）；既有中文單元測試與 E2E 不改斷言仍通過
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
