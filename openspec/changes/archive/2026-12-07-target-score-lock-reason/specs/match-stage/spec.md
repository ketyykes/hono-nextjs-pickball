# Specification: match-stage

## RENAMED Requirements

- FROM: `### Requirement: 目標分數選擇器`
- TO: `### Requirement: 目標分數選擇器（拆分前的暫名）`

## REMOVED Requirements

### Requirement: 目標分數選擇器（拆分前的暫名）

**Reason**: 原 Requirement 本文 1,498 字，且寫明鎖定判定純函式「輸出為布林值與繁體中文鎖定原因」。openspec 的 MODIFIED 不允許把 Scenario 移到其他 Requirement（validate 與 archive 皆視為省略既有 Scenario），故先改為暫名再移除，由 ADDED 以原名與三條新 Requirement 重新加入；暫名只存在於本 delta，封存後不會出現在主 spec。

**Migration**: 本文依主題拆到本檔 ADDED 的四條 Requirement（原名保留給選項與選項來源），4 個 Scenario 名稱與內容逐字沿用、分配到對應的 Requirement。純函式的輸出改寫為只有 `{ locked }`；其餘規則語意不變。

## ADDED Requirements

### Requirement: 目標分數選擇器

對戰頁 SHALL 提供目標分數選擇器，選項 MUST 為 11、15、21 三者，預設 MUST 為 11（`prd.md` 6.3.1）。目標分數為**每輪設定**，同一輪的所有場地共用，於「產生本輪對戰」時寫入該輪。

目標分數的三個選項 MUST 取自回合 capability 匯出的具名常數（該 capability 的 Round schema 已把 `targetScore` 定為 `11 | 15 | 21`）。若該 capability 只匯出型別而沒有可迭代的選項清單，MUST 於其模組補一個具名匯出再由本 capability 取用，SHALL NOT 在元件內另寫 `[11, 15, 21]` 字面量——matchmaker 側只能有一個來源。

#### Scenario: 選項為 11／15／21 且預設 11

- **WHEN** 尚無目前回合時檢視目標分數選擇器
- **THEN** 顯示 11、15、21 三個選項，`aria-checked="true"` 者為 11
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「目標分數選項為 11／15／21 且預設選中 11」

### Requirement: 目標分數選擇器的鎖定委派與說明

選擇器**是否鎖定** MUST 委派 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的鎖定判定純函式 `isTargetScoreLocked`（輸入為目前回合與計分板槽集合，輸出只有 `{ locked }`；判定條件見 `round-lifecycle` capability 的「開始計分後鎖定本輪目標分數」），SHALL NOT 在元件內自行以「目前回合是否存在」判斷——兩處各判一次必然分岔，失敗模式是「該鎖沒鎖」（本輪打到一半換分制）或「該開沒開」（無法在開打前修正誤選的分制）。

鎖定生效時，選擇器 MUST 為 `disabled` 並顯示該輪已鎖定的目標分數，同時 MUST 顯示取自翻譯檔 `matchStage.controls.targetScoreLocked` 的鎖定原因（`zh-TW` 為「本輪已開始計分，目標分數不可更改。」），SHALL NOT 只把控制項變灰而不解釋原因（`prd.md` 12.3）。

#### Scenario: 本輪已開始計分時鎖定

- **GIVEN** 目前回合的目標分數為 15，且該輪已開始計分（任一場次已完成，或任一計分板槽的 `status !== "setup"`）
- **WHEN** 檢視目標分數選擇器
- **THEN** 三顆選項皆帶 `disabled` 屬性，`aria-checked="true"` 者為 15
- **AND** 畫面顯示取自翻譯檔 `matchStage.controls.targetScoreLocked` 的鎖定原因（`zh-TW` 為「本輪已開始計分，目標分數不可更改。」）
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「本輪已開始計分時目標分數選擇器 disabled 並顯示鎖定原因」

### Requirement: 目標分數選擇器在開始計分前可更改

**尚未鎖定時**（目前回合存在，但所有場次仍為 `pending`，且沒有任何計分板槽離開 `"setup"`）選擇器 MUST 為 enabled；變更 MUST 委派回合 capability 的 `setTargetScore(round, n)`，SHALL NOT 在 UI 層直接改寫回合物件。這是相對於更早版本的**放寬**：更早版本採「目前回合存在時一律鎖定」，其兩個前提（回合 capability 未承諾 `targetScore` 可事後修改、且「開始計分」在當時無可觀察的定義）皆已不成立——`setTargetScore` 已是回合 capability 的既有入口，計分板槽也讓「開始計分」有了明確且可觀察的判準。`prd.md` 6.3.1 的原文（「該輪一旦有場次**開始計分**即不可更改」）因此得以逐字落實。

#### Scenario: 回合存在但尚未開始計分時仍可更改

- **GIVEN** 目前回合存在、目標分數為 15，所有場次皆為 `pending`，且沒有任何計分板槽離開 `"setup"`
- **WHEN** 於目標分數選擇器選取 21
- **THEN** 三顆選項皆為 enabled，且回合 capability 的 `setTargetScore` 被以 `21` 呼叫一次
- **AND** 畫面不顯示鎖定說明
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「回合存在但尚未開始計分時目標分數選擇器 enabled 且變更委派 setTargetScore」

### Requirement: 目標分數選擇器的鍵盤操作

選擇器 MUST 以 `role="radiogroup"` + 三顆 `role="radio"`（帶 `aria-checked`）表達，並實作 WAI-ARIA APG 的 radio group 鍵盤模式：roving tabindex（僅選中項 `tabIndex=0`）、方向鍵移動即選取並循環。索引計算 MUST 重用 `nextjs-pickball/lib/scoreboard/radio-navigation.ts` 的 `nextRadioIndex`，SHALL NOT 另寫一份。

#### Scenario: 方向鍵導覽與 roving tabindex

- **GIVEN** 尚無目前回合、目標分數為 11
- **WHEN** 以 Tab 進入目標分數群組後按下方向鍵右鍵
- **THEN** 選取移到 15（移動即選取），且群組內僅選中項的 `tabIndex` 為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「目標分數 radiogroup 支援方向鍵導覽與 roving tabindex」
