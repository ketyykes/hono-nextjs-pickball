# Specification: scoreboard-recording

## ADDED Requirements

### Requirement: 影片顯示比分開關與偏好

錄影懸浮框 SHALL 在預覽時提供「影片顯示比分」開關（`role="switch"`，可見文字「比分」、`aria-label`「影片顯示比分」），與畫質群組同一列呈現（中英文皆不換行），不得因此遮住兩顆「贏這球 +」按鈕。

- 預設 MUST 為關閉；選擇 MUST 寫入 localStorage key `scoreboard:recording-overlay:v1`（值為 `"on"` 或 `"off"`），開啟懸浮框時讀取。不存在或無效的值 MUST 視為關閉。此 key 只存介面偏好，SHALL NOT 納入資料匯出入與雲端同步
- 預覽中切換 MUST 立即生效且 SHALL NOT 重新向使用者要求相機
- 錄影中開關 MUST 停用，工作階段 SHALL NOT 接受切換

讀寫實作於 `nextjs-pickball/lib/scoreboard/recording/overlay-storage.ts`。

#### Scenario: 未存過或存了無效值時影片顯示比分預設為關閉

- **GIVEN** localStorage 沒有 `scoreboard:recording-overlay:v1`；另一次該 key 的值為 `"yes"`
- **WHEN** 讀取影片顯示比分偏好
- **THEN** 兩次皆回傳 `false`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/overlay-storage.test.ts`，it 名稱「未存過或存了無效值時影片顯示比分預設為關閉」

#### Scenario: 寫入的影片顯示比分選擇會在下次讀取時取回

- **WHEN** 寫入開啟後再讀取；接著寫入關閉後再讀取
- **THEN** 依序回傳 `true`、`false`，localStorage 的 `scoreboard:recording-overlay:v1` 依序為 `"on"`、`"off"`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/overlay-storage.test.ts`，it 名稱「寫入的影片顯示比分選擇會在下次讀取時取回」

#### Scenario: 預覽時可切換影片顯示比分

- **GIVEN** 懸浮框為預覽中、影片顯示比分為關閉
- **WHEN** 渲染懸浮框並按下名稱為「影片顯示比分」的開關
- **THEN** 開關的 `aria-checked` 為 `false` 且未停用；按下後以 `true` 呼叫工作階段的 `setOverlayEnabled` 一次
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「預覽時可切換影片顯示比分」

#### Scenario: 錄影中影片顯示比分開關停用

- **GIVEN** 懸浮框為錄影中、影片顯示比分為開啟
- **WHEN** 渲染懸浮框
- **THEN** 開關的 `aria-checked` 為 `true` 且為停用狀態
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「錄影中影片顯示比分開關停用」

#### Scenario: 預覽中切換影片顯示比分會寫入偏好且不重新開啟相機

- **GIVEN** 偏好為關閉，懸浮框已開啟並進入預覽
- **WHEN** 呼叫 `setOverlayEnabled(true)`，再呼叫 `setOverlayEnabled(false)`
- **THEN** 偏好依序以 `true`、`false` 寫入；第一次之後合成器已建立且輸出串流為合成串流；第二次之後合成器已釋放且輸出串流回到相機串流；`getUserMedia` 全程只被呼叫一次
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「預覽中切換影片顯示比分會寫入偏好且不重新開啟相機」

#### Scenario: 錄影中不接受影片顯示比分切換

- **GIVEN** 影片顯示比分為關閉且正在錄影
- **WHEN** 呼叫 `setOverlayEnabled(true)`
- **THEN** 快照的 `overlayEnabled` 仍為 `false`，偏好未被寫入，未建立合成器
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「錄影中不接受影片顯示比分切換」

#### Scenario: 影片顯示比分的選擇在重新整理後沿用

- **GIVEN** 開啟 `/scoreboard` 並開啟錄影懸浮框
- **WHEN** 開啟「影片顯示比分」，重新整理頁面後再開啟錄影懸浮框
- **THEN** 開關為開啟狀態
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「影片顯示比分的選擇在重新整理後沿用」

#### Scenario: 窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕

- **GIVEN** 中文語系、專注模式；一次為視窗 360×660、畫質 720p，另一次為視窗 360×740、畫質 1080p
- **WHEN** 開啟錄影懸浮框
- **THEN** 「影片顯示比分」開關與畫質群組在同一列；懸浮框完整位於視窗內，且不與兩顆贏球按鈕相交
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕」

### Requirement: 比分條的內容

比分條的內容 SHALL 由純函式 `buildScoreOverlayContent(state, texts)`（`nextjs-pickball/lib/scoreboard/recording/score-overlay.ts`）依計分狀態產生，每隊含隊名、分數、標記與是否醒目顯示：

- **隊名**：`teamPlayers` 為 `null` 時為「我方」「對方」；否則為該隊球員姓名，兩人以語系的分隔格式相連（中文「／」），查無此人的佔位值 MUST 換成當前語系的文字
- **標記**：比賽進行或未開始時只有發球方有標記——雙打發球得分制依發球員編號為一顆或兩顆點，單打與落地得分制一律一顆；比賽結束時只有獲勝方有「勝」標記，雙方皆無發球點
- **醒目顯示**：有標記的一方

本模組 SHALL NOT 匯入 next-intl，文字由呼叫端以 `texts` 傳入。

#### Scenario: 獨立計分板的比分條以我方與對方為隊名並帶入兩隊分數

- **GIVEN** 雙打發球得分制、進行中、比分我方 7 對方 5、我方發球、發球員編號 2、`teamPlayers` 為 `null`
- **WHEN** 產生比分條內容
- **THEN** 我方為隊名「我方」、分數 7、標記 `serve2`、醒目；對方為隊名「對方」、分數 5、標記 `none`、不醒目
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「獨立計分板的比分條以我方與對方為隊名並帶入兩隊分數」

#### Scenario: 只有雙打發球得分制以兩顆點表示第二發

- **WHEN** 分別以「雙打發球得分制、發球員編號 1」「雙打落地得分制、發球員編號 2」「單打、發球員編號 2」且皆為對方發球的狀態產生內容
- **THEN** 對方的標記三者皆為 `serve1`，我方皆為 `none`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「只有雙打發球得分制以兩顆點表示第二發」

#### Scenario: 比賽結束時只標記獲勝方

- **GIVEN** 比賽結束、比分我方 9 對方 11、`winner` 為 `them`；另一次 `winner` 為 `null` 且比分我方 11 對方 9
- **WHEN** 產生比分條內容
- **THEN** 第一次對方標記 `winner` 且醒目、我方標記 `none` 且不醒目；第二次我方標記 `winner`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「比賽結束時只標記獲勝方」

#### Scenario: 綁定場次的比分條顯示球員姓名

- **GIVEN** `teamPlayers` 的我方為「小明」「阿華」，對方為查無此人的佔位值與「胖虎」；另一次為單打、我方「小明」對方「胖虎」
- **WHEN** 以中文文字產生比分條內容
- **THEN** 第一次我方隊名為「小明／阿華」、對方為「已離開名單／胖虎」；第二次為「小明」與「胖虎」
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「綁定場次的比分條顯示球員姓名」

### Requirement: 比分條的版面

比分條的版面 SHALL 由純函式 `buildOverlayScene(content, size, measure)`（同檔）算成矩形、圓點與文字的繪圖清單，繪製端不含版面判斷。

- **位置與大小**：單列、水平置中於畫面上方。以畫面短邊的 7%（四捨五入）為高度 `u`，上緣距離為 `u` 的 0.4 倍（四捨五入）
- **對稱**：冒號 MUST 位於畫面水平正中央；我方分數靠右對齊於冒號左側、對方分數靠左對齊於冒號右側，兩側到中央的距離相同；隊名我方靠右、對方靠左
- **不跳動**：兩側 MUST 都預留兩位數分數與標記的寬度，比分條以較寬的一側隊名對稱計算寬度
- **寬度上限**：橫向（寬 ≥ 高）為畫面寬的 70%，直向為 90%；隊名超出時 MUST 以「…」截斷
- **顏色**：醒目的分數與標記為 `#facc15`，其餘文字 `#ffffff`；底色 `rgba(15, 23, 42, 0.82)`；底線我方 `#10b981`、對方 `#f43f5e`

#### Scenario: 比分的冒號在畫面正中央且兩隊左右對稱

- **GIVEN** 畫面 1280×720，我方「我方」7 分、標記 `serve2`、醒目，對方「對方」5 分
- **WHEN** 計算版面
- **THEN** 底色矩形高 50、上緣 20、水平中心為 640；冒號文字置中於 x 640；我方分數靠右對齊且 x 小於 640、對方分數靠左對齊且 x 大於 640，兩者到 640 的距離相同；我方分數顏色為 `#facc15`、對方為 `#ffffff`；有兩個 `#facc15` 的圓點且皆在我方分數左側；兩條底線顏色依序為 `#10b981`、`#f43f5e`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「比分的冒號在畫面正中央且兩隊左右對稱」

#### Scenario: 換發球、分數進位或比賽結束時比分條不跳動

- **GIVEN** 同一畫面與隊名下的三組內容：我方 7（`serve2`）對 5；我方 10 對 10（對方 `serve1`）；我方 11（`winner`）對 9
- **WHEN** 分別計算版面
- **THEN** 三者的底色矩形、兩隊分數的 x、兩隊隊名的 x 完全相同
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「換發球、分數進位或比賽結束時比分條不跳動」

#### Scenario: 隊名過長時截斷且比分條不超過寬度上限

- **WHEN** 以 30 個字的我方隊名分別在 1280×720 與 720×1280 計算版面；另以短隊名在 1280×720 計算
- **THEN** 長隊名的文字以「…」結尾且比原文短，底色矩形寬度分別不超過 896 與 648，且矩形完整位於畫面內；短隊名的文字與原文相同
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「隊名過長時截斷且比分條不超過寬度上限」

#### Scenario: 比分條大小依畫面短邊縮放

- **WHEN** 分別在 1920×1080、1280×720、720×1280 計算版面
- **THEN** 底色矩形的高度依序為 76、50、50，上緣依序為 30、20、20
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「比分條大小依畫面短邊縮放」

#### Scenario: 比賽結束時在獲勝方的標記位置顯示勝字且不畫發球點

- **GIVEN** 我方標記為 `winner`、勝字文字為「勝」
- **WHEN** 計算版面
- **THEN** 清單沒有任何圓點；有一段文字為「勝」、顏色 `#facc15`，位於我方分數左側
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/score-overlay.test.ts`，it 名稱「比賽結束時在獲勝方的標記位置顯示勝字且不畫發球點」

### Requirement: 影片顯示比分的合成與錄製

影片顯示比分開啟且相機已開啟時，工作階段 SHALL 以合成器把鏡頭畫面與比分條畫進 canvas，並以「canvas 的影像軌（`captureStream(30)`）＋相機的音軌」作為**輸出串流**；預覽與 `MediaRecorder` MUST 都使用輸出串流。關閉時輸出串流即相機串流，行為與未有此功能時相同。

- 合成用的 `<video>` 與 canvas SHALL NOT 掛在 React 元件樹內，懸浮框收合或卸載時錄影不受影響
- 計分狀態改變時 MUST 更新比分條；文字語系在開始錄影時鎖定
- 相機軌道結束仍 MUST 中斷錄影；停止錄影、關閉相機或重新開啟相機時 MUST 釋放合成器，且 MUST 等錄影成果組好才釋放
- 碼率、時間上限、字幕與存檔規則不變

合成器實作於 `nextjs-pickball/lib/scoreboard/recording/overlay-compositor.ts`（例外層，以 E2E 驗收）。

#### Scenario: 影片顯示比分關閉時預覽與錄影都使用相機串流

- **GIVEN** 偏好為關閉
- **WHEN** 開啟懸浮框並開始錄影
- **THEN** 快照的 `overlayEnabled` 為 `false`、輸出串流與相機串流為同一物件；未建立合成器；錄影器以相機串流建立
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「影片顯示比分關閉時預覽與錄影都使用相機串流」

#### Scenario: 影片顯示比分開啟時以合成串流預覽與錄影並帶入最新比分

- **GIVEN** 偏好為開啟，開啟懸浮框前已設定比分條內容甲
- **WHEN** 開啟懸浮框；開始錄影；再設定比分條內容乙
- **THEN** 合成器以相機串流建立並收到內容甲；輸出串流為合成器的串流；錄影器以合成器的串流建立，且合成器被要求鎖定畫布尺寸；之後合成器收到內容乙
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「影片顯示比分開啟時以合成串流預覽與錄影並帶入最新比分」

#### Scenario: 以合成串流錄影時相機影像軌結束仍會中斷錄影

- **GIVEN** 影片顯示比分開啟且正在以合成器的串流錄影
- **WHEN** 相機的影像軌發出 `ended`
- **THEN** 錄影停止，成果的停止原因為 `interrupted`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「以合成串流錄影時相機影像軌結束仍會中斷錄影」

#### Scenario: 停止錄影、關閉相機或切換畫質時釋放合成器

- **GIVEN** 影片顯示比分開啟
- **WHEN** 分別進行：錄影後停止；預覽中關閉相機；預覽中切換畫質
- **THEN** 停止時合成器在錄影器的 `stop` 事件之後才釋放；關閉相機時合成器被釋放；切換畫質時舊合成器被釋放並以新的相機串流建立新的合成器
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「停止錄影、關閉相機或切換畫質時釋放合成器」

#### Scenario: 影片顯示比分開啟時計分狀態改變會更新比分條

- **GIVEN** 影片顯示比分開啟且相機已開啟（預覽中），比分我方 0 對方 0
- **WHEN** 計分狀態變為我方 1 對方 0
- **THEN** 合成器先後收到我方分數 0 與 1 的內容，隊名為「我方」「對方」
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.test.tsx`，it 名稱「影片顯示比分開啟時計分狀態改變會更新比分條」

#### Scenario: 影片顯示比分關閉時不產生比分條內容

- **GIVEN** 影片顯示比分關閉且相機已開啟
- **WHEN** 計分狀態改變
- **THEN** 工作階段未收到任何比分條內容
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.test.tsx`，it 名稱「影片顯示比分關閉時不產生比分條內容」

#### Scenario: 預覽影像接上輸出串流

- **GIVEN** 預覽中，快照的輸出串流與相機串流為不同物件
- **WHEN** 渲染懸浮框
- **THEN** 預覽 `<video>` 的 `srcObject` 為輸出串流
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「預覽影像接上輸出串流」

#### Scenario: 開啟影片顯示比分後預覽出現置中的比分條

- **GIVEN** 視窗 1280×720，已開啟錄影懸浮框
- **WHEN** 開啟「影片顯示比分」
- **THEN** 預覽影像仍有畫面（`videoWidth` 大於 0）；取預覽影像的畫格，比分條範圍內水平正中央的像素明顯比比分條下方同一水平位置的像素暗；關閉開關後兩處像素不再有此差異
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「開啟影片顯示比分後預覽出現置中的比分條」

#### Scenario: 開啟影片顯示比分錄影後下載的影片含比分條且字幕照常產生

- **GIVEN** 已開啟「影片顯示比分」
- **WHEN** 開始錄影、按一次「我方贏這一球」、停止錄影，下載影片與字幕
- **THEN** 影片檔大小大於 0 且可由瀏覽器解碼；解碼出的畫格在比分條範圍內水平正中央的像素明顯比比分條下方的像素暗；字幕檔名與影片相同（副檔名除外）且含比分內容
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「開啟影片顯示比分錄影後下載的影片含比分條且字幕照常產生」

### Requirement: 合成畫格的尺寸與重畫節奏

合成器的尺寸與節奏判斷 SHALL 由純函式提供（`nextjs-pickball/lib/scoreboard/recording/overlay-frame.ts`）：

- `resolveCanvasSize`：未鎖定時畫布尺寸 MUST 跟隨鏡頭影像的實際尺寸；錄影中（鎖定）MUST 維持開始錄影時的尺寸，避免錄影途中解析度改變使錄影器失效；鏡頭影像尚無尺寸時維持現有尺寸。畫布尚未採用過影像實際尺寸時，鎖定 MUST 等到採用後才生效；在那之前 SHALL NOT 重畫
- `fitContain`：鏡頭影像與畫布比例不同時 MUST 等比例縮放並置中（不變形、不裁切）；影像尚無尺寸時回傳 `null`
- `isOverlayFrameDue`：重畫 MUST 以每秒 30 格為上限，高更新率螢幕不得每個顯示畫格都重畫

#### Scenario: 預覽時畫布跟隨鏡頭影像尺寸，錄影中維持鎖定的尺寸

- **WHEN** 以（未鎖定、畫布 1280×720、影像 720×1280）、（鎖定、畫布 1280×720、影像 720×1280）、（未鎖定、畫布 1280×720、影像 0×0）、（鎖定、尚未採用過尺寸、影像 720×1280）、（鎖定、尚未採用過尺寸、影像 0×0）五組判定
- **THEN** 依序回傳 720×1280、1280×720、1280×720、720×1280、`null`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/overlay-frame.test.ts`，it 名稱「預覽時畫布跟隨鏡頭影像尺寸，錄影中維持鎖定的尺寸」

#### Scenario: 鏡頭影像與畫布比例不同時等比例縮放置中

- **WHEN** 以影像 1280×720 放入畫布 1280×720；影像 720×1280 放入畫布 1280×720；影像 0×0
- **THEN** 依序為 x 0、y 0、寬 1280、高 720；x 438、y 0、寬 405、高 720；`null`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/overlay-frame.test.ts`，it 名稱「鏡頭影像與畫布比例不同時等比例縮放置中」

#### Scenario: 重畫以每秒 30 格為上限

- **WHEN** 上次重畫時間為 `null`；上次為 1000 而現在為 1008.3、1016.7、1025、1033.3
- **THEN** 依序為要重畫；不重畫、不重畫、不重畫、要重畫
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/overlay-frame.test.ts`，it 名稱「重畫以每秒 30 格為上限」

### Requirement: 無法合成時退回原始畫面

瀏覽器沒有 `HTMLCanvasElement.prototype.captureStream`，或建立合成器時發生例外時，工作階段 MUST 把快照的 `overlayAvailable` 設為 `false`、以相機串流作為輸出串流，錄影 SHALL 照常可用，SHALL NOT 進入相機錯誤畫面。

此時懸浮框的「影片顯示比分」開關 MUST 停用並顯示為關閉，且 MUST 顯示「此瀏覽器無法在影片顯示比分，將錄製原始畫面」，並以 `aria-describedby` 關聯到開關，讓螢幕閱讀器讀得到停用原因。使用者已存的偏好 SHALL NOT 因此被改寫。

#### Scenario: 不支援合成或建立合成器失敗時以相機串流錄影

- **GIVEN** 偏好為開啟；一次為瀏覽器不支援合成，另一次為建立合成器時丟出例外
- **WHEN** 開啟懸浮框並開始錄影
- **THEN** 兩次的階段皆先為預覽、後為錄影中；`overlayAvailable` 為 `false`；輸出串流為相機串流且錄影器以相機串流建立；偏好未被寫入
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「不支援合成或建立合成器失敗時以相機串流錄影」

#### Scenario: 無法合成時開關停用並說明將錄製原始畫面

- **GIVEN** 預覽中，快照的 `overlayEnabled` 為 `true`、`overlayAvailable` 為 `false`
- **WHEN** 渲染懸浮框
- **THEN** 開關為停用且 `aria-checked` 為 `false`；畫面有「此瀏覽器無法在影片顯示比分，將錄製原始畫面」，且為開關的無障礙說明
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「無法合成時開關停用並說明將錄製原始畫面」

### Requirement: 影片顯示比分的英文語系呈現

英文語系下，開關的可見文字 MUST 為「Score」、`aria-label` 為「Show score in video」，無法合成的說明為「This browser can't show the score in the video. The camera view will be recorded as is.」。比分條的隊名為「Us」「Them」，勝字為「WIN」，兩位球員姓名以「 / 」相連，查無此人的佔位值顯示為計分板既有的英文文字。

比分條文字 MUST 以**開始錄影當下**的語系產生，錄影途中語系改變 SHALL NOT 影響該段影片。新增文案 MUST 放在 `recording.overlay`，兩個翻譯檔的 key 與 ICU 參數一致；隊名與佔位值沿用 `scoreboard.teams`、`scoreboard.missingPlayer`。

#### Scenario: 英文語系的比分條以 Us 與 Them 為隊名

- **GIVEN** 英文語系、影片顯示比分開啟且相機已開啟、獨立計分板
- **WHEN** 計分狀態為比賽結束、我方獲勝
- **THEN** 合成器收到的內容隊名為「Us」「Them」，勝字為「WIN」
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.en.test.tsx`，it 名稱「英文語系的比分條以 Us 與 Them 為隊名」

#### Scenario: 錄影途中切換語系時比分條維持開始錄影時的語系

- **GIVEN** 中文語系、影片顯示比分開啟，已開始錄影
- **WHEN** 語系改為英文後計分狀態改變
- **THEN** 合成器收到的新內容隊名仍為「我方」「對方」
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.en.test.tsx`，it 名稱「錄影途中切換語系時比分條維持開始錄影時的語系」

#### Scenario: 英文懸浮框的影片顯示比分開關與說明

- **GIVEN** 英文語系，一次為預覽中可合成，另一次為無法合成
- **WHEN** 渲染懸浮框
- **THEN** 有名稱為「Show score in video」、可見文字為「Score」的開關；無法合成時顯示上述英文說明；懸浮框內沒有中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.en.test.tsx`，it 名稱「英文懸浮框的影片顯示比分開關與說明」

#### Scenario: 英文語系開啟影片顯示比分後懸浮框不溢出

- **GIVEN** 英文語系，視窗分別為 1280×720、390×844，以及專注模式下的 360×660
- **WHEN** 開啟錄影懸浮框並開啟名稱為「Show score in video」的開關
- **THEN** 開關為開啟狀態；開關與畫質群組在同一列；懸浮框完整位於視窗內、內部文字不水平溢出，且不與兩顆贏球按鈕相交
- **驗收**：`nextjs-pickball/tests/e2e/recording/i18n-scoreboard-recording.spec.ts`，test 名稱「英文語系開啟影片顯示比分後懸浮框不溢出」

## MODIFIED Requirements

### Requirement: 相機預覽懸浮框

錄影懸浮框（`nextjs-pickball/components/scoreboard/recording/RecordingPanel.tsx`）SHALL 是疊在計分板之上的非強制回應區塊（`aria-label` 為「錄影」），計分板版面與計分操作 MUST 維持原樣，SHALL NOT 因懸浮框開啟而改變鎖高版面的高度分配。

**開啟相機**：MUST 以 `getUserMedia` 要求影像與聲音：影像為 `facingMode: { ideal: "environment" }`（SHALL NOT 用 `exact`，沒有後鏡頭的裝置會直接失敗）、寬高為所選畫質的 `ideal` 值，`audio: true`。預覽 `<video>` MUST 帶 `autoPlay`、`playsInline`、`muted`（防止 iPhone Safari 自動全螢幕播放，且避免麥克風回授），以 `srcObject` 接上工作階段的**輸出串流**：未開啟「影片顯示比分」時即取得的相機串流，開啟時為含比分條的合成串流（見「影片顯示比分的合成與錄製」）。

**權限與錯誤**：取得失敗時 SHALL NOT 進入錄影，懸浮框 MUST 顯示原因與「重試」按鈕：
- 權限被拒（`NotAllowedError`）：「無法使用相機或麥克風：請在瀏覽器的網站設定允許相機與麥克風後重試」
- 找不到裝置（`NotFoundError`）：「找不到可用的相機」
- 其他：「無法開啟相機，請重試」

**拖曳**：以 Pointer Events 實作，`pointerdown` 時 MUST 呼叫 `setPointerCapture`，懸浮框 MUST 設 `touch-action: none` 避免拖曳時頁面捲動或下拉重新整理。按在按鈕、選項等互動元素上 SHALL NOT 開始拖曳。位置 MUST 限制在視窗內（懸浮框完整可見），視窗尺寸或方向改變時 MUST 重新限制。

**預設位置**：開啟時的預設位置 SHALL NOT 與兩顆「贏這球 +」按鈕重疊，於 1280×720（橫向）與 390×844（直向）兩種視窗皆須成立。

**收合**：懸浮框 MUST 可收合為膠囊列（只保留錄影狀態、經過時間與停止錄影），並可再展開。停止錄影後 MUST 自動展開以顯示存檔畫面。

**疊放順序**：懸浮框的 `z-index` MUST 低於 50，使重置確認、比賽結束對話框與離開確認框（皆為 portal 至 `body` 的 z-50）顯示在懸浮框之上。

**關閉相機**：「關閉相機」MUST 停止串流的所有軌道並關閉懸浮框；錄影中 SHALL NOT 提供「關閉相機」，須先停止錄影。

#### Scenario: 開啟相機時以後鏡頭與所選畫質要求影像並同時要求聲音

- **GIVEN** 畫質為 720p
- **WHEN** 錄影工作階段開啟相機
- **THEN** `getUserMedia` 恰被呼叫一次，參數的 `video.facingMode` 為 `{ ideal: "environment" }`、`video.width` 為 `{ ideal: 1280 }`、`video.height` 為 `{ ideal: 720 }`，`audio` 為 `true`；成功後狀態為預覽中
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「開啟相機時以後鏡頭與所選畫質要求影像並同時要求聲音」

#### Scenario: 相機權限被拒時回報 permission-denied 且不建立錄影

- **GIVEN** `getUserMedia` 以名稱為 `NotAllowedError` 的錯誤拒絕
- **WHEN** 錄影工作階段開啟相機
- **THEN** 狀態為錯誤、錯誤種類為 `permission-denied`，`MediaRecorder` 未被建立
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「相機權限被拒時回報 permission-denied 且不建立錄影」

#### Scenario: 關閉相機時停止所有媒體軌道

- **GIVEN** 相機已開啟（預覽中），串流含一條影像軌與一條聲音軌
- **WHEN** 關閉相機
- **THEN** 兩條軌道的 `stop()` 皆被呼叫，狀態回到未開啟
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「關閉相機時停止所有媒體軌道」

#### Scenario: 拖曳位置限制在視窗內

- **GIVEN** 視窗 390×844、懸浮框 200×120
- **WHEN** 以 (-50, 900)、(300, 10)、(100, 400) 三個目標位置計算
- **THEN** 結果依序為 (0, 724)、(190, 10)、(100, 400)
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/drag-bounds.test.ts`，it 名稱「拖曳位置限制在視窗內」

#### Scenario: 按住空白處拖曳會移動懸浮框，按在按鈕上不會開始拖曳

- **GIVEN** 使用拖曳 hook 的懸浮框，其中含一顆按鈕
- **WHEN** 在懸浮框空白處 `pointerdown` 後 `pointermove` 位移 (40, 30)；另在按鈕上 `pointerdown` 後同樣位移
- **THEN** 第一次位置位移 (40, 30) 且 `setPointerCapture` 被呼叫；第二次位置不變
- **驗收**：`nextjs-pickball/hooks/useDraggablePosition.test.tsx`，it 名稱「按住空白處拖曳會移動懸浮框，按在按鈕上不會開始拖曳」

#### Scenario: 視窗尺寸改變時重新限制位置

- **GIVEN** 懸浮框位於視窗右下角附近
- **WHEN** 視窗縮小並 dispatch `resize`
- **THEN** 位置被重新限制，懸浮框仍完整位於視窗內
- **驗收**：`nextjs-pickball/hooks/useDraggablePosition.test.tsx`，it 名稱「視窗尺寸改變時重新限制位置」

#### Scenario: 開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕

- **GIVEN** 視窗分別為 1280×720 與 390×844
- **WHEN** 開啟 `/scoreboard` 並按下「開啟錄影」
- **THEN** 懸浮框的 bounding box 與「我方贏這一球」「對方贏這一球」兩顆按鈕的 bounding box 皆不相交，且懸浮框完整位於視窗內；懸浮框的計算後 `z-index` 小於 50
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕」

#### Scenario: 懸浮框可拖曳、收合，且不會被拖出畫面

- **GIVEN** 懸浮框已開啟
- **WHEN** 以滑鼠拖曳懸浮框到視窗外；再按「收合錄影視窗」與「展開錄影視窗」
- **THEN** 拖曳後懸浮框仍完整位於視窗內；收合後預覽影像不可見，展開後恢復可見
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「懸浮框可拖曳、收合，且不會被拖出畫面」
