## ADDED Requirements

### Requirement: 個人戰績的統計

`nextjs-pickball/lib/matchmaker/player-recap.ts` 的 `computePlayerRecap(entries, player)` SHALL 只計算該球員（以 id 辨識）上場的紀錄，結果 MUST 與傳入順序無關，MUST NOT 修改輸入。內容為第一場與最後一場的時間、出場數、勝場數、所在隊伍的得分總和、最長連勝、最常搭檔、贏得最驚險的一場。平手與落敗 MUST 中斷連勝；搭檔只計雙打同隊；連勝與搭檔的最高值小於 2 時 MUST 為空，搭檔並列時 MUST 全部列出。贏得最驚險的一場 SHALL 為獲勝場次中分差最小者，同分差取總分較高者，再相同取較晚者，該球員所在的隊伍 MUST 排在前面；沒有獲勝時為空。輸出 MUST NOT 含強度分數、敗場數或勝率。呼叫端 MUST 只在該球員至少上場一次時呼叫。

#### Scenario: 統計一位球員

- **GIVEN** 五場雙打，甲上場五場、四勝一敗，其中一場在第二隊；另有一場甲沒有上場
- **WHEN** 分別以由舊到新、由新到舊的順序計算甲的戰績
- **THEN** 兩次結果相同：出場 5、勝場 4、得分只加總甲所在的隊伍，沒有上場的一場不計，最常搭檔為同隊次數最多的人，最驚險的一場中甲的隊伍在前
- **驗收**：`nextjs-pickball/lib/matchmaker/player-recap.test.ts`，it 名稱「只統計該球員上場的紀錄，結果與傳入順序無關」

#### Scenario: 沒有結果的項目

- **WHEN** 分別計算只有一場敗場、只有一場單打勝場、勝平勝三場的球員
- **THEN** 第一種三個項目皆為空；第二種只有最驚險的一場；第三種連勝為空
- **驗收**：`nextjs-pickball/lib/matchmaker/player-recap.test.ts`，it 名稱「沒有獲勝、只有一場或連勝中斷時，對應的項目為空」

#### Scenario: 搭檔並列

- **WHEN** 該球員與兩位搭檔各同隊 2 次
- **THEN** 最常搭檔列出兩人，次數為 2
- **驗收**：`nextjs-pickball/lib/matchmaker/player-recap.test.ts`，it 名稱「最常搭檔並列時全部列出，結果不含強度分數」

### Requirement: 個人戰績圖片的內容

圖片 SHALL 沿用今日戰報的版面：寬 1080，依序為站名、球員姓名、「個人戰績」與日期、三個總計、有結果的項目與網址。日期 MUST 取自實際的第一場與最後一場，同一天只寫一個日期；MUST NOT 寫「本週」「本月」等區間名稱。過長的姓名 MUST 以「…」截斷。選擇隱藏姓名時，標題 SHALL 改為「個人戰績」，其他人以「球員 N」取代，圖上 MUST NOT 含任何原姓名。

#### Scenario: 完整內容

- **GIVEN** 三個項目都有結果的統計
- **WHEN** 組出圖片內容
- **THEN** 文字依上述順序排列；沒有任何項目時，圖片仍為 1080 × 1080
- **驗收**：`nextjs-pickball/lib/matchmaker/player-recap-scene.test.ts`，it 名稱「依序排出姓名、日期、總計與有結果的項目」

#### Scenario: 隱藏姓名

- **WHEN** 以隱藏姓名組出圖片內容
- **THEN** 標題為「個人戰績」且不重複出現，其他人依序編號且同一人編號相同，所選球員自己以隊伍位置呈現時也編號，所有文字都不含原姓名
- **驗收**：`nextjs-pickball/lib/matchmaker/player-recap-scene.test.ts`，it 名稱「隱藏姓名時標題不寫姓名，圖上不含任何原姓名」

#### Scenario: 過長姓名

- **GIVEN** 所有球員都是 40 個字的姓名
- **WHEN** 組出圖片內容
- **THEN** 標題以「…」結尾，每段文字的左右緣都在 0～1080 之內
- **驗收**：`nextjs-pickball/lib/matchmaker/player-recap-scene.test.ts`，it 名稱「過長的姓名截斷，文字不超出畫布」

### Requirement: 在統計頁製作個人戰績圖

統計頁（本機與雲端模式）SHALL 在目前區間有人上場時提供「製作個人戰績圖」按鈕，沒有人上場時 MUST NOT 顯示。視窗 SHALL 以下拉選單列出目前區間內上過場的球員，MUST NOT 預選；選定後才產生預覽。更換球員 MUST 立即收起舊圖並重新產圖。預覽、隱藏姓名、分享與下載的行為 SHALL 與今日戰報相同。過程 MUST NOT 寫入儲存空間，MUST NOT 送出紀錄、姓名或圖片。

#### Scenario: 選擇球員後產圖

- **GIVEN** 區間內有兩人上過場、名單另有一人沒有上場
- **WHEN** 開啟視窗，選擇其中一人，再換成另一人
- **THEN** 選單只列上過場的兩人且未預選，選擇前沒有預覽與分享按鈕；選擇後以該球員產圖；更換後舊圖立即消失並重新產圖
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerRecapDialog.test.tsx`，it 名稱「只列出上過場的球員，選擇後才產生該球員的圖片」

#### Scenario: 沒有人上場

- **GIVEN** 目前區間沒有任何紀錄
- **WHEN** 渲染統計頁的內容
- **THEN** 沒有「製作個人戰績圖」按鈕
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerRecapDialog.test.tsx`，it 名稱「區間內沒有人上場時不顯示按鈕」

#### Scenario: 隱藏姓名的說明與檔案

- **GIVEN** 已選擇球員
- **WHEN** 勾選隱藏姓名後下載
- **THEN** 說明改為個人戰績的隱藏說明，重新產圖，並下載 `pickleball-recap-YYYYMMDD.png`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerRecapDialog.test.tsx`，it 名稱「隱藏姓名後重新產圖並可下載」

#### Scenario: 實際繪製與手機版面

- **GIVEN** 寬 375，今日有五場雙打紀錄且含長姓名
- **WHEN** 分別在 `/matchmaker/stats` 與 `/en/matchmaker/stats` 開啟視窗、選擇球員並下載
- **THEN** 按鈕與選單高度至少 44px；得到寬 1080 的 PNG；每段文字都在畫布內，英文版不含中日韓字元；沒有水平捲動；`localStorage` 不變且沒有送出 GET 以外的請求
- **驗收**：`nextjs-pickball/tests/e2e/i18n/player-recap.spec.ts`，test 名稱「個人戰績圖可選擇球員並下載」（E2E 驗收，合併前 gate）
