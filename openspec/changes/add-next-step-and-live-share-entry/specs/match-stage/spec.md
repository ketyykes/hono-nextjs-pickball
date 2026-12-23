# Delta Spec: match-stage

## ADDED Requirements

### Requirement: 分享對話框的系統分享按鈕

分享對話框顯示看板連結時，瀏覽器提供 `navigator.share` 者 SHALL 另外顯示「分享」按鈕與公開範圍提醒（`matchStage.liveShare.shareNote`）；不提供者 SHALL NOT 顯示兩者。複製鈕與 QR code SHALL 照常。按下時 MUST 在同一個點擊事件內直接呼叫系統分享，內容只有看板網址；分享進行中按鈕 SHALL 停用。使用者取消 SHALL NOT 顯示任何結果；分享完成或取消 SHALL NOT 清除分享期間按複製鈕得到的結果；其他失敗 SHALL 改為複製連結並顯示既有的已複製或無法複製訊息。分享期間對話框關閉或換成其他畫面時，晚到的結果 SHALL NOT 影響新畫面。內容高於視窗時 SHALL 可在框內捲動，標題與關閉鈕 SHALL 固定。

#### Scenario: 支援系統分享時以看板連結分享

- **GIVEN** 已登入、對話框顯示有效的看板連結，瀏覽器提供 `navigator.share`
- **WHEN** 按「分享」
- **THEN** 按鈕旁顯示 `shareNote`，且按鈕以它為說明；點擊後未經任何等待就已呼叫 1 次系統分享，參數恰為 `{ url: <畫面上的看板連結> }`；分享完成後不顯示已複製或無法複製
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「支援系統分享時顯示分享鈕與公開範圍提醒，按下即以看板連結分享」

#### Scenario: 取消分享不視為失敗

- **GIVEN** 系統分享尚未結束
- **WHEN** 檢查分享鈕，再讓系統分享以 `AbortError` 結束
- **THEN** 進行中按鈕為停用；結束後恢復可按，結果訊息為空，且沒有寫入剪貼簿
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「分享進行中按鈕停用，使用者取消後不顯示任何結果」

#### Scenario: 分享期間的複製結果保留

- **GIVEN** 系統分享尚未結束，使用者按「複製連結」並看到 `copied`
- **WHEN** 系統分享以 `AbortError` 結束；再重做一次，改為分享成功
- **THEN** 兩次結束後都仍顯示 `copied`，分享鈕恢復可按；重新按「分享」時先清除上一次的結果
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「分享進行中按了複製，分享取消或完成後仍顯示已複製」

#### Scenario: 系統分享失敗時改為複製

- **GIVEN** 系統分享以 `AbortError` 以外的錯誤結束
- **WHEN** 剪貼簿可寫入；再以剪貼簿寫入失敗的情況重做
- **THEN** 前者剪貼簿內容等於看板連結並顯示 `copied`；後者顯示 `copyFailed`
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「系統分享失敗時改為複製連結，連複製也失敗時顯示無法複製」

#### Scenario: 不支援系統分享時維持原樣

- **GIVEN** 瀏覽器沒有 `navigator.share`
- **WHEN** 對話框顯示有效的看板連結
- **THEN** 對話框的按鈕恰為複製連結、重新產生連結、停止分享與關閉，QR code 仍顯示
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「不支援系統分享時對話框的按鈕與變更前相同」

#### Scenario: 晚到的分享結果不影響新畫面

- **GIVEN** 系統分享尚未結束
- **WHEN** 關閉對話框後重新開啟，連結重新顯示；再讓先前的系統分享失敗
- **THEN** 新畫面不顯示已複製或無法複製，分享鈕可按
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「分享途中關閉再重開對話框，晚到的結果不影響新畫面」

#### Scenario: 英文語系的分享按鈕與提醒

- **GIVEN** 測試語系為 `en`，瀏覽器提供 `navigator.share`
- **WHEN** 對話框顯示有效的看板連結
- **THEN** 分享鈕與提醒等於 `en.json` 的 `matchStage.liveShare.share` 與 `shareNote`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「英文語系的分享鈕與公開範圍提醒為英文」

#### Scenario: E2E 手機尺寸下分享與捲動

- **GIVEN** 已登入的主持人有一輪回合，視窗為 375×667，系統分享以記錄參數後回 `AbortError` 的替身取代
- **WHEN** 建立看板連結後按「分享」，再捲到「停止分享」
- **THEN** 替身收到的參數恰為畫面上的看板網址；結果訊息為空；「停止分享」可完整捲入視窗，此時關閉鈕仍完整可見
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「主持人在手機尺寸按分享會送出看板連結，且對話框可捲到停止分享」（E2E 驗收，合併前 gate）

### Requirement: 文字與網址的分享 helper

`nextjs-pickball/lib/share/share-text.ts` SHALL 提供 `shareText(payload, deps)`，以注入的系統分享與剪貼簿寫入函式分享文字、網址或兩者，回傳 `shared`、`copied`、`cancelled` 或 `failed`。有系統分享時 MUST 在第一次等待之前呼叫它；使用者取消（`AbortError`）SHALL 回傳 `cancelled` 且 SHALL NOT 複製；沒有系統分享或其他失敗時 SHALL 複製文字與網址（兩者皆有時以換行相接）。剪貼簿不可用或寫入失敗 SHALL 回傳 `failed`，SHALL NOT 拋出例外。同檔的 `browserShareDeps()` SHALL 只帶入瀏覽器實際提供的功能。

#### Scenario: 系統分享成功

- **WHEN** 以系統分享與剪貼簿皆可用的替身呼叫，且尚未等待回傳值
- **THEN** 系統分享已被呼叫 1 次並收到原本的內容；等待後結果為 `shared`，剪貼簿沒有被寫入
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「有系統分享時立即呼叫並回傳 shared，不寫入剪貼簿」

#### Scenario: 使用者取消

- **WHEN** 系統分享以 `AbortError` 拒絕
- **THEN** 結果為 `cancelled`，剪貼簿沒有被寫入
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「使用者取消時回傳 cancelled 且不改為複製」

#### Scenario: 退回複製

- **WHEN** 沒有系統分享，或系統分享以 `NotAllowedError` 拒絕；內容分別為只有網址、只有文字、兩者皆有
- **THEN** 結果皆為 `copied`；剪貼簿內容分別為網址、文字、「文字換行網址」
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「沒有系統分享或分享失敗時複製文字與網址並回傳 copied」

#### Scenario: 無法複製

- **WHEN** 沒有系統分享，且剪貼簿不存在或寫入被拒絕
- **THEN** 結果為 `failed`，沒有拋出例外
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「剪貼簿不存在或寫入失敗時回傳 failed」

#### Scenario: 只帶入瀏覽器提供的功能

- **WHEN** 分別在兩者皆有、皆無的 `navigator` 替身下呼叫 `browserShareDeps()`
- **THEN** 前者的兩個函式會轉呼叫 `navigator` 的對應方法；後者回傳空物件
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「browserShareDeps 只帶入瀏覽器提供的功能」
