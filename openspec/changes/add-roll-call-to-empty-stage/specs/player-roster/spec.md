# Specification: player-roster

## ADDED Requirements

### Requirement: 對戰頁的接龍點名入口

對戰頁的空白球場狀態沒有可出場參賽者時 SHALL 提供「貼上接龍點名」，與參賽者頁使用同一個 `RollCallDialog`；解析、比對、預覽與確認規則不變。兩頁 MUST 以同一個函式 `applyRollCallChanges` 套用變更：先依序套用全部 `updates`，再依序新增 `additions`（見「點名寫入的變更與休息次數基準」）。

確認後名單有可出場參賽者時，空白狀態 MUST 在同一頁切換為「建立第一輪」。系統 SHALL NOT 自動產生回合，也 SHALL NOT 預填任何名字。取消或關閉 SHALL NOT 改變名單。

#### Scenario: 套用順序

- **WHEN** 以兩筆 `updates` 與兩筆 `additions` 呼叫 `applyRollCallChanges`
- **THEN** 依序呼叫 `updatePlayer` 兩次、`addPlayer` 兩次，參數與傳入的相同
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.apply.test.ts`，it 名稱「先依序套用狀態變更，再依序新增參賽者」

#### Scenario: 空名單時在對戰頁點名並建立第一輪

- **GIVEN** 訪客、名單為空、尚無回合
- **WHEN** 在對戰頁以 `1. 甲\n2. 乙\n3. 丙` 點名並確認，再按「建立第一輪」
- **THEN** 確認後 LocalStorage 的名單依序為甲、乙、丙，仍沒有回合；按下後才產生回合，回合中的參賽者都在名單內
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「名單為空時在對戰頁點名後可直接建立第一輪」

#### Scenario: 全員暫停時在對戰頁點名

- **GIVEN** 訪客，名單為 D（暫停，`restCount` 3）、E（暫停，5）
- **WHEN** 在對戰頁以 `1. D\n2. 新人` 點名並確認
- **THEN** D 恢復出場且 `restCount` 為 3；E 仍為暫停；新人為出場中且 `restCount` 為 3
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「全員暫停時在對戰頁點名會先恢復出場再新增」

#### Scenario: 取消點名

- **GIVEN** 訪客、名單為空
- **WHEN** 在對戰頁貼上接龍並預覽後取消
- **THEN** 名單仍為空，畫面維持「貼上接龍點名」與「加入參賽者」
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「在對戰頁取消點名時名單與空白狀態不變」

#### Scenario: E2E 訪客在手機上貼名單並排出第一輪

- **GIVEN** 訪客、無本機資料，viewport 為 390x844
- **WHEN** 在 `/matchmaker` 貼上四個名字並確認，以鍵盤 Enter 啟動取得焦點的「建立第一輪」，再重新整理
- **THEN** 全程網址不變；空白狀態的兩個入口與「建立第一輪」高度皆不小於 44px，頁面無水平捲動；重新整理後名單與回合不變，沒有 console 錯誤
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage-roll-call.spec.ts`，test 名稱「訪客在對戰頁貼上接龍後不換頁就能建立第一輪」

#### Scenario: E2E 英文語系在對戰頁點名

- **GIVEN** 訪客、無本機資料，viewport 寬度為 320
- **WHEN** 在 `/en/matchmaker` 貼上英文名字並確認
- **THEN** 入口、對話框與確認後的空白狀態皆為英文，不含中日韓字元，頁面無水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/match-stage-roll-call.spec.ts`，test 名稱「英文對戰頁的接龍點名為英文且窄螢幕不溢出」

### Requirement: 對戰頁點名後的焦點

在對戰頁確認點名、名單因此出現可出場參賽者時，鍵盤焦點 MUST 移到「建立第一輪」：原入口按鈕已從畫面移除，不處理會讓焦點落到文件開頭。點名因雲端名單正在重新載入而未套用時，待名單載入後出現可出場參賽者，焦點 MAY 移到「建立第一輪」，但使用者已把焦點移到其他控制項時 SHALL NOT 移動。沒有確認過點名的名單變動 SHALL NOT 移動焦點。

#### Scenario: 確認點名後焦點移到建立第一輪

- **GIVEN** 空名單的空白球場
- **WHEN** 貼上接龍並確認，等對話框的關閉流程結束
- **THEN** 焦點在「建立第一輪」
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「確認點名後焦點移到建立第一輪」

#### Scenario: 其他原因造成的名單變動

- **GIVEN** 空名單的空白球場，焦點在頁面上另一個輸入框
- **WHEN** 名單由父層改為有可出場參賽者
- **THEN** 畫面切換為「建立第一輪」，焦點仍在原輸入框
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「不是點名造成的名單變動不移動焦點」

#### Scenario: 焦點在文件本身時的名單變動

- **GIVEN** 焦點不在任何控制項上，也沒有確認過點名
- **WHEN** 名單由父層改為有可出場參賽者，或開啟頁面時就有可出場參賽者
- **THEN** 顯示「建立第一輪」，焦點仍在文件本身
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「焦點在文件本身時，不是點名造成的名單變動也不移動焦點」

#### Scenario: 點名未套用且焦點已在其他控制項

- **GIVEN** 空名單的空白球場；已確認點名但名單沒有改變，使用者把焦點移到頁面上另一個輸入框
- **WHEN** 名單之後由父層改為有可出場參賽者
- **THEN** 畫面切換為「建立第一輪」，焦點仍在原輸入框
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「點名未套用且焦點已移到其他控制項時不移動焦點」

### Requirement: 雲端模式在對戰頁點名後立刻建立回合

雲端模式在對戰頁點名 SHALL 沿用「雲端模式的接龍點名」的逐筆 `PUT`，SHALL NOT 新增端點。名單與回合各有自己的送出佇列，回合 MAY 先於名單送達；確認後立刻建立第一輪時，回合中的每位參賽者 MUST 都在送出的名單內，全部送達並重新載入後，名單與回合 MUST 與重新載入前一致。

#### Scenario: 回合先於名單送達

- **GIVEN** 已登入、雲端名單為空；名單的 `PUT` 在回合 `PUT` 完成前都不回應
- **WHEN** 在對戰頁點名三位並立刻按「建立第一輪」，之後名單的 `PUT` 才成功，再重新載入頁面
- **THEN** 回合 `PUT` 帶的參賽者 id 都屬於送出的名單；重新載入後三位的名字與回合和之前相同
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「雲端模式點名後立刻建立第一輪，回合先送達時重新載入仍一致」

#### Scenario: E2E 登入時點名後立刻建立第一輪

- **GIVEN** 以測試帳號登入、雲端資料已清空
- **WHEN** 在 `/matchmaker` 點名四位、立刻建立第一輪，等名單與回合的寫入都成功後重新整理
- **THEN** 雲端名單為這四位；雲端回合中的參賽者 id 都在名單內；畫面顯示同一輪
- **驗收**：`nextjs-pickball/tests/e2e/user-data/match-stage-roll-call-sync.spec.ts`，test 名稱「登入時在對戰頁點名並立刻建立第一輪，重新整理後名單與回合一致」
