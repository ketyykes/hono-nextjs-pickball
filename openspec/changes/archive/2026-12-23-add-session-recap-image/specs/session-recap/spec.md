# Specification: session-recap

## Purpose

把歷史頁上今日的對戰紀錄整理成一張可分享的戰報圖片：統計規則、圖片內容、隱藏姓名，以及在瀏覽器內預覽、分享與下載。

## ADDED Requirements

### Requirement: 戰報統計只取自傳入的紀錄

`nextjs-pickball/lib/matchmaker/session-recap.ts` 的 `computeSessionRecap(entries)` SHALL 只依傳入的對戰紀錄計算，結果 MUST 與傳入順序無關。總得分為各場兩隊比分的總和；球員 MUST 以 id 辨識，姓名採該球員最後一場的快照。輸出 MUST NOT 含強度分數（隊伍合計、賽前與賽後）。呼叫端 MUST 只在至少有一筆紀錄時呼叫。

#### Scenario: 總計與傳入順序無關

- **GIVEN** 五場雙打，共 5 位球員，比分為 11:9、11:4、11:7、13:11、6:11
- **WHEN** 分別以由舊到新、由新到舊的順序傳入
- **THEN** 兩次結果相同：總場次 5、上場人數 5、總得分 94，最後一場的對戰時間為第五場
- **驗收**：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`，it 名稱「統計總場次、上場人數與總得分，且結果與傳入順序無關」

#### Scenario: 改名後採最後的姓名且不含強度

- **GIVEN** 同一位球員在當天兩場之間改名，紀錄含強度分數
- **WHEN** 計算戰報
- **THEN** 該球員只算一人、姓名為最後一場的姓名；結果的任何欄位都不含強度
- **驗收**：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`，it 名稱「同一人當天改名時採最後一場的姓名，結果不含強度分數」

### Requirement: 最接近的一場取分差最小者

最接近的一場 SHALL 為兩隊分差最小的一場，平手視為分差 0；分差相同時取總分較高者，再相同時取較晚者。0 比 0 的紀錄 MUST NOT 被選為最接近的一場；當天只有這種紀錄時，此項目為空。

#### Scenario: 依分差、總分、時間選出

- **WHEN** 紀錄分別含：分差不同的兩場；分差相同但總分不同的兩場；分差與總分都相同的兩場；一場 0 比 0 與一場 11 比 3
- **THEN** 依序選出分差較小者、總分較高者、較晚者、11 比 3 的一場；只有 0 比 0 時為 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`，it 名稱「最接近的一場取分差最小者，同分差取總分較高者，再相同取較晚者」

### Requirement: 連勝、出場與搭檔列出所有並列者

最長連勝 SHALL 取每位球員當天由舊到新的連續勝場，平手與落敗 MUST 中斷；當天未滿 5 場的球員 MUST NOT 列入。出場最多取出場數最高者；最常搭檔取雙打中同隊次數最多的兩人，不分先後，單打不計。三項都 MUST 列出所有並列者，且最高值小於 2 時為空。戰報 MUST NOT 提供墊底、最差或勝率排名的項目。

#### Scenario: 連勝門檻與中斷

- **GIVEN** 甲出場 5 場，結果為勝、勝、平、勝、敗；乙出場 4 場且全勝
- **WHEN** 計算最長連勝
- **THEN** 結果為甲的 2 連勝，乙不列入；移除甲的第一場後甲只有 4 場，此項目為 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`，it 名稱「最長連勝以平手與落敗中斷，未滿 5 場的球員不列入」

#### Scenario: 出場與搭檔的並列

- **WHEN** 以前述五場雙打計算，另以單獨一場雙打、兩場相同球員的單打計算
- **THEN** 五場時出場最多為 5 場的三人、最常搭檔為同隊 3 次的一組；一場雙打時兩項皆為 `null`；兩場單打時出場最多為兩人各 2 場、最常搭檔為 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`，it 名稱「出場最多與最常搭檔列出所有並列者，最高只有 1 次時不列」

### Requirement: 圖片內容與版面由純函式決定

`nextjs-pickball/lib/matchmaker/recap-scene.ts` 的 `buildRecapScene` SHALL 依序排出站名、標題、日期、三個總計、有結果的項目與頁尾網址文字，寬固定 1080，高度依項目數量變化且不小於 1080。沒有結果的項目 MUST NOT 佔版面。只有一場時，最接近的一場 MUST 改標示為本場比分。並列者合計超過 2 位球員時，MUST 只寫並列數量，不寫姓名。過長的姓名 MUST 以「…」截斷，兩人同列時較短者用不到的寬度 MUST 讓給另一人，文字 MUST NOT 超出畫布或與同一列的比分、數字重疊。

#### Scenario: 完整戰報的內容順序

- **GIVEN** 四個項目都有結果的統計
- **WHEN** 組出圖片內容
- **THEN** 文字依序為站名、標題、日期、三組總計、四個項目、網址，尺寸為 1080 × 1520，第一個矩形為涵蓋整張圖的底色
- **驗收**：`nextjs-pickball/lib/matchmaker/recap-scene.test.ts`，it 名稱「依序排出站名、標題、日期、總計與各項目，頁尾為網址」

#### Scenario: 只有一場

- **GIVEN** 只有一場紀錄的統計
- **WHEN** 組出圖片內容
- **THEN** 該場標示為本場比分，沒有連勝、出場與搭檔的標題，尺寸為 1080 × 1080
- **驗收**：`nextjs-pickball/lib/matchmaker/recap-scene.test.ts`，it 名稱「只有一場時標示為本場比分，沒有結果的項目不佔版面」

#### Scenario: 過長姓名

- **GIVEN** 所有球員都是 40 個字的姓名
- **WHEN** 組出圖片內容
- **THEN** 姓名以「…」結尾，每段文字的左右緣都在 0～1080 之內，同一列的姓名與比分、數字不重疊
- **驗收**：`nextjs-pickball/lib/matchmaker/recap-scene.test.ts`，it 名稱「過長姓名截斷加刪節號，文字不超出畫布也不互相重疊」

#### Scenario: 一短一長的姓名

- **GIVEN** 最常搭檔的兩人一個姓名很短、一個較長，兩人合計放得下
- **WHEN** 組出圖片內容
- **THEN** 兩個姓名都完整寫出；合計放不下時只截斷較長的姓名，兩個都長時平分寬度
- **驗收**：`nextjs-pickball/lib/matchmaker/recap-scene.test.ts`，it 名稱「較短姓名用不到的寬度讓給另一人」

#### Scenario: 多人並列

- **GIVEN** 出場最多有兩人並列、三人並列，最常搭檔有兩組並列三種統計
- **WHEN** 分別組出圖片內容
- **THEN** 兩人並列時寫出兩個姓名，三人並列與兩組並列時只寫並列數量
- **驗收**：`nextjs-pickball/lib/matchmaker/recap-scene.test.ts`，it 名稱「並列超過兩人時只寫並列數量」

### Requirement: 隱藏姓名時圖片不含任何原姓名

選擇隱藏姓名時，圖片 SHALL 以「球員 N」取代姓名，N 依在圖上首次出現的順序從 1 起連續編號，同一位球員在各項目的編號 MUST 相同。圖片內容 MUST NOT 含任何球員的原姓名。

#### Scenario: 以編號取代姓名

- **GIVEN** 同一位球員同時出現在最接近的一場、最長連勝與最常搭檔
- **WHEN** 以隱藏姓名組出圖片內容
- **THEN** 該球員在三處的編號相同，編號從 1 開始且不跳號，所有文字都不含原姓名
- **驗收**：`nextjs-pickball/lib/matchmaker/recap-scene.test.ts`，it 名稱「隱藏姓名時同一人編號相同且文字不含任何原姓名」

### Requirement: 分享前可預覽並選擇隱藏姓名

`nextjs-pickball/components/matchmaker/SessionRecapDialog.tsx` SHALL 在開啟視窗後即產生圖片並顯示預覽，預設顯示姓名，並提示圖片包含球員姓名。切換隱藏姓名 MUST 立即收起舊圖並重新產圖；完成前分享按鈕 MUST 停用，較晚完成的舊圖 MUST NOT 取代新圖。產圖完成 MUST 以常駐的狀態列通知；重新產圖期間 MUST 保留圖片高度。等待字型 MUST 有時間上限，逾時以可用的字型繪製。產圖失敗時 MUST 顯示說明並停用分享按鈕。關閉視窗 MUST 釋放預覽圖，重新開啟時恢復預設。

#### Scenario: 開啟視窗

- **WHEN** 按下「製作今日戰報」
- **THEN** 先顯示產圖中且分享按鈕停用；完成後狀態列改為可以分享，並顯示預覽圖，替代文字含總場次、人數與總得分，畫面提示圖片包含球員姓名
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「開啟後產生預覽並提示圖片包含球員姓名」

#### Scenario: 切換隱藏姓名

- **GIVEN** 預覽已顯示
- **WHEN** 勾選「隱藏姓名」
- **THEN** 舊圖立即消失、分享按鈕停用，並以隱藏姓名重新產圖；完成後顯示新圖，提示改為說明姓名已改為編號
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「勾選隱藏姓名後收起舊圖並重新產圖，完成前不能分享」

#### Scenario: 重新產圖期間的版面

- **GIVEN** 預覽已顯示
- **WHEN** 勾選「隱藏姓名」且新圖尚未完成
- **THEN** 預覽框仍在且長寬比不變；「隱藏姓名」的文字在手機寬度至少 44px 高
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「重新產圖期間保留圖片高度，隱藏姓名的文字也有 44px 觸控高度」

#### Scenario: 字型沒有回應

- **WHEN** 等待的字型一直沒有完成，或提早完成
- **THEN** 前者在時間上限時繼續，後者立即繼續且不留下計時器
- **驗收**：`nextjs-pickball/lib/wait-at-most.test.ts`，it 名稱「一直沒有完成時，到時間上限即繼續」「提早完成時立即繼續且不留下計時器」

#### Scenario: 舊圖較晚完成

- **GIVEN** 第一張圖尚未完成就勾選「隱藏姓名」
- **WHEN** 隱藏姓名的圖先完成，第一張圖後完成
- **THEN** 預覽與分享的檔案都是隱藏姓名的圖
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「較晚完成的舊圖不會取代隱藏姓名的圖」

#### Scenario: 產圖失敗

- **WHEN** 產圖丟出錯誤
- **THEN** 顯示無法產生圖片的說明，分享按鈕維持停用
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「產圖失敗時顯示說明且不能分享」

#### Scenario: 關閉後重新開啟

- **GIVEN** 已勾選「隱藏姓名」且預覽已顯示
- **WHEN** 關閉視窗後重新開啟
- **THEN** 前一張預覽圖的網址已釋放，「隱藏姓名」恢復為未勾選
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「關閉後釋放預覽圖，重新開啟時恢復顯示姓名」

### Requirement: 以系統分享或下載取得圖片

圖片 SHALL 為 PNG，檔名為 `pickleball-recap-YYYYMMDD.png`，日期取最後一場的裝置時區日期。瀏覽器可分享該檔案時，按下按鈕 MUST 在點擊當下呼叫系統分享；使用者取消時 MUST NOT 改為下載；分享進行中 MUST NOT 重複呼叫，按鈕 MUST 保留焦點。不支援分享檔案，或分享以取消以外的原因失敗時，MUST 改為下載。

#### Scenario: 檔名日期

- **GIVEN** 最後一場為裝置時區 2026-12-03 07:00
- **WHEN** 產生檔名
- **THEN** 為 `pickleball-recap-20261203.png`
- **驗收**：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`，it 名稱「檔名日期採裝置時區」

#### Scenario: 系統分享

- **GIVEN** 瀏覽器支援分享該檔案
- **WHEN** 按下「分享或下載圖片」，之後使用者取消
- **THEN** 點擊處理結束前已呼叫系統分享，內容為該 PNG 檔；取消後沒有下載，按鈕恢復可用
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「支援分享檔案時在點擊當下開啟系統分享，取消時不下載」；`nextjs-pickball/tests/e2e/specs/session-recap.spec.ts`，test 名稱「支援分享檔案時把戰報圖片交給系統分享」

#### Scenario: 分享進行中再按一次

- **GIVEN** 系統分享已開啟且尚未結束
- **WHEN** 再按一次「分享或下載圖片」
- **THEN** 不會再次呼叫系統分享，也不下載；按鈕以 `aria-disabled` 標示停用
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「分享期間按鈕以 aria-disabled 停用，再點一次不會重複開啟系統分享」

#### Scenario: 下載

- **GIVEN** 瀏覽器不支援分享檔案
- **WHEN** 按下「分享或下載圖片」
- **THEN** 以上述檔名下載該 PNG 檔
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`，it 名稱「不支援分享檔案時下載圖片」

### Requirement: 戰報只在瀏覽器內產生

製作、預覽、分享與下載戰報的過程 MUST NOT 寫入 `localStorage` 或雲端紀錄，MUST NOT 把紀錄、姓名或圖片送到任何伺服器。

#### Scenario: 製作過程不留下資料

- **GIVEN** 訪客有今日紀錄
- **WHEN** 開啟戰報、勾選隱藏姓名並下載
- **THEN** 下載到寬 1080、高度不小於 1080 的 PNG；`localStorage` 內容不變；從開啟視窗到下載完成，頁面沒有送出 GET 以外的請求，也沒有呼叫 `/api/matchmaker/`
- **驗收**：`nextjs-pickball/tests/e2e/specs/session-recap.spec.ts`，test 名稱「今日戰報可預覽、隱藏姓名並下載 PNG，過程不寫入也不送出資料」

### Requirement: 戰報依語系呈現

視窗與圖片的文字 SHALL 取自 `matchmakerHistory.recap`，日期依目前語系格式化。英文語系下，除使用者自訂的姓名外，視窗與圖片 MUST NOT 含中日韓字元。

#### Scenario: 中文圖片文字

- **WHEN** 以中文翻譯組出圖片文字
- **THEN** 日期、場次標籤、並列與連勝文字符合 design 的中文文案，網址為正式站網域
- **驗收**：`nextjs-pickball/components/matchmaker/recap-text.test.ts`，it 名稱「中文戰報文字依翻譯檔組成」

#### Scenario: 英文圖片文字

- **WHEN** 以英文翻譯組出圖片文字
- **THEN** 日期為英文格式，單場與多場的標示不同，所有文字都不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/recap-text.test.ts`，it 名稱「英文戰報文字不含中日韓字元」

#### Scenario: 英文視窗

- **GIVEN** 英文語系，球員姓名為英文
- **WHEN** 開啟戰報視窗並切換隱藏姓名
- **THEN** 視窗內所有文字與替代文字都不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/SessionRecapDialog.en.test.tsx`，it 名稱「英文語系的戰報視窗文字皆為英文」

#### Scenario: 英文版實際繪製

- **GIVEN** 寬 375 的英文歷史頁，含長姓名的今日雙打紀錄
- **WHEN** 開啟戰報視窗
- **THEN** 實際繪製的文字不含中日韓字元，每段文字的左右緣都在畫布內；頁面與視窗沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/session-recap.spec.ts`，test 名稱「英文戰報圖片文字為英文且不超出畫布，手機寬度不溢出」
