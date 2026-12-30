# scoreboard-recording Specification

## Purpose
定義計分板（`/scoreboard`）的比賽錄影功能：錄影入口與瀏覽器支援偵測、可拖曳的相機預覽懸浮框、畫質選擇、錄影時間上限、與比分同步的字幕檔、停止後的存檔流程，以及錄影中防止跳離與中斷的處理（含螢幕常亮）。本 capability 也涵蓋錄影介面與字幕檔的英文語系呈現。

## Requirements

### Requirement: 錄影入口與支援偵測

`/scoreboard` 的 ActionBar（`nextjs-pickball/components/scoreboard/ActionBar.tsx`）SHALL 在 Undo、重置之後提供可見文字為「錄影」、`aria-label` 為「開啟錄影」的按鈕，一般模式與專注模式（ActionBar 收為浮動縮小版時）MUST 都渲染。入口 SHALL NOT 放在設定列：專注模式不渲染設定列（見 `scoreboard` capability「專注模式」），入口會在最需要的時候消失。按鈕 MUST 以 `aria-expanded` 反映錄影懸浮框是否開啟；按下時若懸浮框未開啟則開啟，若已開啟但收合則展開。

是否支援錄影 MUST 由純函式依下列順序判定（`nextjs-pickball/lib/scoreboard/recording/support.ts`）：

1. 非安全連線（`isSecureContext === false`）→ `insecure-context`
2. 缺少 `navigator.mediaDevices.getUserMedia` 或 `MediaRecorder` → `unsupported-browser`
3. 其餘 → `supported`

不支援時，「錄影」按鈕 MUST 照常可按（SHALL NOT 改為停用：ActionBar 只有一列，放不下停用說明）；按下後懸浮框 MUST 顯示原因與下一步，且 SHALL NOT 要求相機權限、SHALL NOT 提供「開始錄影」。文案：
- `insecure-context`：「錄影需要安全連線（https），請改用正式網址開啟」
- `unsupported-browser`：「此瀏覽器不支援錄影，請改用 Safari 或 Chrome 開啟」

判定只能在瀏覽器端進行；伺服器端與 hydration 前 MUST 視為「尚未判定」，此時 SHALL NOT 顯示不支援的說明，避免支援的瀏覽器在 hydration 時閃現錯誤說明。

#### Scenario: 非安全連線時判定為不支援並說明需改用 HTTPS

- **GIVEN** 環境的 `isSecureContext` 為 `false`，即使相機 API 與 MediaRecorder 都存在
- **WHEN** 判定是否支援錄影
- **THEN** 結果為 `insecure-context`，對應說明文字為「錄影需要安全連線（https），請改用正式網址開啟」
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/support.test.ts`，it 名稱「非安全連線時判定為不支援並說明需改用 HTTPS」

#### Scenario: 缺少相機 API 或 MediaRecorder 時判定為瀏覽器不支援

- **GIVEN** 安全連線，但缺少 `navigator.mediaDevices.getUserMedia`，或缺少 `MediaRecorder`（兩種情況各判定一次）
- **WHEN** 判定是否支援錄影
- **THEN** 兩次結果皆為 `unsupported-browser`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/support.test.ts`，it 名稱「缺少相機 API 或 MediaRecorder 時判定為瀏覽器不支援」

#### Scenario: 安全連線且相機 API 與 MediaRecorder 皆可用時判定為支援

- **WHEN** 以安全連線、具備 `getUserMedia` 與 `MediaRecorder` 的環境判定
- **THEN** 結果為 `supported`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/support.test.ts`，it 名稱「安全連線且相機 API 與 MediaRecorder 皆可用時判定為支援」

#### Scenario: 不支援錄影時懸浮框說明原因且不提供開始錄影

- **GIVEN** 支援判定為 `unsupported-browser`
- **WHEN** 渲染錄影懸浮框
- **THEN** 畫面出現「此瀏覽器不支援錄影，請改用 Safari 或 Chrome 開啟」，不存在名稱為「開始錄影」的按鈕，也沒有發出相機權限請求
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「不支援錄影時懸浮框說明原因且不提供開始錄影」

#### Scenario: 一般模式與專注模式都能由 ActionBar 開啟錄影懸浮框

- **GIVEN** 以支援錄影的瀏覽器開啟 `/scoreboard`
- **WHEN** 在一般模式按下「開啟錄影」；關閉相機後進入專注模式，再按一次「開啟錄影」
- **THEN** 兩次都出現名稱為「錄影」的懸浮框區塊並顯示相機預覽，按鈕的 `aria-expanded` 為 `true`
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「一般模式與專注模式都能由 ActionBar 開啟錄影懸浮框」

---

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

**疊放順序**：懸浮框的 `z-index` MUST 低於 50，使重置確認、比賽結束對話框與離開確認框（皆為 portal 至 `body`、層級 130，見 `site-navbar`「對話框與下拉選單疊在導覽列之上」）顯示在懸浮框之上。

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

### Requirement: 錄影畫質選擇

懸浮框 SHALL 提供「畫質」單選群組，選項為「720p」與「1080p」（WAI-ARIA radio group，方向鍵導覽沿用 `nextjs-pickball/lib/scoreboard/radio-navigation.ts`）。

- 預設 MUST 為 720p；選擇 MUST 寫入 localStorage key `scoreboard:recording-quality:v1`，下次開啟時沿用。讀到不存在或無效的值時 MUST 視為 720p。此 key 只存畫質偏好，SHALL NOT 納入資料匯出入與雲端同步
- 預覽中切換畫質 MUST 停止目前串流並以新畫質重新開啟相機；錄影中畫質群組 MUST 停用，工作階段 SHALL NOT 接受畫質變更
- 相機實際給出的解析度 MUST 以影像軌的 `getSettings()` 讀取並顯示為「實際畫質 {寬}×{高}」。**畫質級距以實際解析度的短邊判定**：短邊 ≥ 1080 為 1080p，其餘為 720p；讀不到寬高時沿用所選畫質。所選畫質為 1080p 但實際級距為 720p 時，MUST 顯示「相機不支援 1080p，已改用 {寬}×{高}」
- 選擇 1080p 時 MUST 顯示「1080p 檔案約為 720p 的兩倍，長時間錄影較容易因記憶體不足而中斷」

錄影的碼率與時間上限 MUST 依**實際級距**而非所選畫質決定（見「錄影時間上限」）。

#### Scenario: 未存過或存了無效值時畫質預設為 720p

- **GIVEN** localStorage 沒有 `scoreboard:recording-quality:v1`；另一次該 key 的值為 `"4k"`
- **WHEN** 讀取畫質偏好
- **THEN** 兩次皆回傳 `720p`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/quality-storage.test.ts`，it 名稱「未存過或存了無效值時畫質預設為 720p」

#### Scenario: 寫入的畫質會在下次讀取時取回

- **WHEN** 寫入 `1080p` 後再讀取
- **THEN** 回傳 `1080p`，且 localStorage 的 `scoreboard:recording-quality:v1` 有值
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/quality-storage.test.ts`，it 名稱「寫入的畫質會在下次讀取時取回」

#### Scenario: 依實際解析度的短邊判定畫質級距

- **WHEN** 以 1920×1080、1080×1920（直向）、1280×720、寬高皆缺（所選為 1080p）四組判定
- **THEN** 依序為 `1080p`、`1080p`、`720p`、`1080p`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/quality.test.ts`，it 名稱「依實際解析度的短邊判定畫質級距」

#### Scenario: 預覽中切換畫質會以新畫質重新開啟相機，錄影中不可切換

- **GIVEN** 以 720p 開啟相機（預覽中）
- **WHEN** 切換為 1080p；之後開始錄影並再嘗試切回 720p
- **THEN** 切換後舊串流的軌道皆被停止，`getUserMedia` 以 `width: { ideal: 1920 }`、`height: { ideal: 1080 }` 再呼叫一次；錄影中的切換被忽略，所選畫質仍為 1080p 且 `getUserMedia` 總共只被呼叫兩次
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「預覽中切換畫質會以新畫質重新開啟相機，錄影中不可切換」

#### Scenario: 所選畫質高於實際畫質時顯示已改用的實際解析度

- **GIVEN** 所選畫質為 1080p，實際解析度為 1280×720
- **WHEN** 渲染預覽中的懸浮框
- **THEN** 畫面出現「實際畫質 1280×720」與「相機不支援 1080p，已改用 1280×720」，並出現 1080p 的檔案大小提示
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「所選畫質高於實際畫質時顯示已改用的實際解析度」

#### Scenario: 錄影中畫質選項停用

- **GIVEN** 工作階段為錄影中
- **WHEN** 渲染懸浮框（展開狀態）
- **THEN** 「720p」「1080p」兩個 radio 皆為 disabled
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「錄影中畫質選項停用」

---

### Requirement: 錄影時間上限

每段錄影 MUST 依實際畫質級距套用時間上限與碼率（`nextjs-pickball/lib/scoreboard/recording/quality.ts` 的常數為唯一來源，iPhone 實測後可調整）：

| 級距 | `videoBitsPerSecond` | 時間上限 | 提示時間點 |
|---|---|---|---|
| 720p | 2,000,000 | 20 分鐘 | 第 18 分鐘 |
| 1080p | 4,000,000 | 15 分鐘 | 第 13 分鐘 |

- 錄影中懸浮框（展開與收合皆同）MUST 顯示「錄影中 {經過}／{上限}」，格式為 `mm:ss`
- 到上限前 2 分鐘 MUST 顯示「錄影將在 2 分鐘後自動停止」，直到停止
- 到上限時 MUST 自動停止，進入與手動停止相同的存檔畫面，並顯示「已達錄影時間上限，已自動停止」
- 上限計時 MUST 由錄影工作階段持有，SHALL NOT 依賴懸浮框是否渲染（懸浮框被同步提示取代或收合時仍須準時停止）

#### Scenario: 720p 錄到 18 分鐘時發出即將停止提示，20 分鐘時自動停止並保留成果

- **GIVEN** 實際級距為 720p 且開始錄影（假計時器）
- **WHEN** 時間推進到 17 分 59 秒、18 分鐘、20 分鐘
- **THEN** 17 分 59 秒時尚未提示；18 分鐘時提示旗標為 true；20 分鐘時錄影已停止，成果存在且停止原因為 `limit`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「720p 錄到 18 分鐘時發出即將停止提示，20 分鐘時自動停止並保留成果」

#### Scenario: 1080p 的上限為 15 分鐘

- **GIVEN** 實際級距為 1080p 且開始錄影（假計時器）
- **WHEN** 時間推進到 13 分鐘與 15 分鐘
- **THEN** 13 分鐘時提示旗標為 true；15 分鐘時錄影已停止且停止原因為 `limit`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「1080p 的上限為 15 分鐘」

#### Scenario: 建立 MediaRecorder 時依實際畫質級距設定碼率

- **GIVEN** 所選畫質為 1080p，但影像軌實際為 1280×720
- **WHEN** 開始錄影
- **THEN** `MediaRecorder` 的選項 `videoBitsPerSecond` 為 2000000，錄影上限為 20 分鐘
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「建立 MediaRecorder 時依實際畫質級距設定碼率」

#### Scenario: 錄影中顯示經過時間與上限，接近上限時顯示提示

- **GIVEN** 工作階段為錄影中、經過 18 分 5 秒、上限 20 分鐘、提示旗標為 true
- **WHEN** 分別以展開與收合狀態渲染懸浮框
- **THEN** 兩種狀態都出現「錄影中 18:05／20:00」與「錄影將在 2 分鐘後自動停止」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「錄影中顯示經過時間與上限，接近上限時顯示提示」

---

### Requirement: 比分字幕檔

錄影期間 SHALL 記錄計分狀態的字幕時間軸，停止後產生 SRT 字幕檔（`nextjs-pickball/lib/scoreboard/recording/captions.ts`）。計分規則、reducer 與 `ScoreboardState` SHALL NOT 為此修改；時間軸由錄影層監看計分板傳入的狀態，自行記錄「錄影開始後的毫秒數」與字幕文字，SHALL NOT 在 `ScoreEvent` 加時間戳。

**記錄時機**：開始錄影時 MUST 以當下的計分狀態記錄第一則（位於 0 毫秒，中途開始錄影亦同）；錄影中每次計分狀態改變（得分、換發、Undo、重置、比賽結束）MUST 再記錄一則；未錄影時 SHALL NOT 記錄。

**字幕文字**（兩行，以「我方」「對方」稱呼，SHALL NOT 帶球員姓名）：
- 第一行：「我方 {我方分數} : {對方分數} 對方」
- 第二行：
  - 比賽未結束、雙打且為發球得分制：「{我方|對方}發球 #{發球員編號} · {右場|左場}」
  - 比賽未結束且為單打，或為落地得分制（`scoringMode === "rally"`，單雙打皆同，落地得分制沒有發球員編號）：「{我方|對方}發球 · {右場|左場}」
  - 比賽結束：「比賽結束 · {我方|對方}獲勝」
- 發球位置由核心 `resolveServeSide` 判定，與計分板發球指示相同

**字幕段落**：每則從記錄時間開始，到下一則的記錄時間結束；最後一則結束於錄影長度。相鄰且文字相同的記錄 MUST 合併（保留較早的開始時間）；開始與結束時間相同的段落 MUST 略去。

**SRT 格式**：序號從 1 起算；時間為 `HH:MM:SS,mmm --> HH:MM:SS,mmm`；段落間空一行；換行為 LF；以 UTF-8 編碼、不加 BOM。檔名與影片相同、副檔名為 `.srt`。

#### Scenario: 雙打字幕顯示比分、發球方、發球員編號與發球位置

- **GIVEN** 雙打、發球得分制、我方 7 分、對方 5 分、對方發球、發球員 #2、比賽進行中，`history` 為空（發球位置退回分數奇偶）
- **WHEN** 產生字幕文字
- **THEN** 結果為「我方 7 : 5 對方」換行「對方發球 #2 · 左場」
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/captions.test.ts`，it 名稱「雙打字幕顯示比分、發球方、發球員編號與發球位置」

#### Scenario: 雙打字幕的發球位置依得分歷史判定

- **GIVEN** 雙打、發球得分制、我方先發，我方連得 3 分後失去發球權，再以 3：0 拿回發球權
- **WHEN** 產生字幕文字
- **THEN** 結果為「我方 3 : 0 對方」換行「我方發球 #1 · 右場」
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/captions.test.ts`，it 名稱「雙打字幕的發球位置依得分歷史判定」

#### Scenario: 單打字幕不顯示發球員編號

- **GIVEN** 單打、我方 4 分、對方 3 分、我方發球、比賽進行中
- **WHEN** 產生字幕文字
- **THEN** 結果為「我方 4 : 3 對方」換行「我方發球 · 右場」
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/captions.test.ts`，it 名稱「單打字幕不顯示發球員編號」

#### Scenario: 比賽結束的字幕顯示勝方

- **GIVEN** 比賽結束、我方 11 分、對方 9 分、勝方為我方
- **WHEN** 產生字幕文字
- **THEN** 結果為「我方 11 : 9 對方」換行「比賽結束 · 我方獲勝」
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/captions.test.ts`，it 名稱「比賽結束的字幕顯示勝方」

#### Scenario: 連續相同字幕合併、零長度字幕略去，最後一則結束於錄影長度

- **GIVEN** 記錄為 (0, A)、(3000, A)、(5000, B)、(5000, C)、(9000, D)，錄影長度 12000 毫秒
- **WHEN** 產生字幕段落
- **THEN** 段落依序為 A：0～5000、C：5000～9000、D：9000～12000
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/captions.test.ts`，it 名稱「連續相同字幕合併、零長度字幕略去，最後一則結束於錄影長度」

#### Scenario: SRT 時間格式為時:分:秒,毫秒且序號從 1 開始

- **GIVEN** 兩段字幕：0～65,432 毫秒與 65,432～3,723,004 毫秒
- **WHEN** 序列化為 SRT
- **THEN** 內容為「1」、「00:00:00,000 --> 00:01:05,432」、第一段文字、空行、「2」、「00:01:05,432 --> 01:02:03,004」、第二段文字，換行皆為 LF 且不含 CR，開頭不含 BOM
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/captions.test.ts`，it 名稱「SRT 時間格式為時:分:秒,毫秒且序號從 1 開始」

#### Scenario: 中途開始錄影時第一則字幕為開始當下的比分

- **GIVEN** 計分板已是我方 3 : 2 對方
- **WHEN** 開始錄影後，我方再得一分，接著停止錄影
- **THEN** 時間軸第一則位於 0 毫秒且為 3 : 2 的字幕，第二則為 4 : 2 的字幕；成果的 SRT 含兩段
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.test.tsx`，it 名稱「中途開始錄影時第一則字幕為開始當下的比分」

#### Scenario: 未錄影時計分狀態改變不記錄字幕

- **GIVEN** 相機已開啟但尚未開始錄影
- **WHEN** 計分狀態改變兩次後才開始錄影
- **THEN** 時間軸只有開始錄影當下的一則
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.test.tsx`，it 名稱「未錄影時計分狀態改變不記錄字幕」

#### Scenario: 落地得分制雙打字幕不顯示發球員編號

- **GIVEN** 雙打、落地得分制、我方 7 分、對方 5 分、對方發球、比賽進行中
- **WHEN** 產生字幕文字
- **THEN** 結果為「我方 7 : 5 對方」換行「對方發球 · 左場」；`describeScoreCaption` 的第二項為 `{ key: "servingSingles", params: { team: "them", side: "left" } }`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/captions.test.ts`，it 名稱「落地得分制雙打字幕不顯示發球員編號」

### Requirement: 停止後存檔

停止錄影（手動、達上限、中斷或離開計分板）後，懸浮框 SHALL 顯示存檔畫面：錄影長度與約略檔案大小（「錄影長度 {mm:ss} · 約 {N} MB」）、實際畫質，以及「存影片」「下載字幕檔（SRT）」「放棄影片」三顆按鈕；停止原因不是手動時 MUST 另顯示對應說明（達上限見「錄影時間上限」；中斷與離開見「防止跳離與中斷處理」），影片資料已遺失時不顯示（見「存影片後說明結果」）。

**錄影格式**：MUST 依序以 `MediaRecorder.isTypeSupported` 嘗試 `video/mp4;codecs=avc1,mp4a.40.2`、`video/mp4`、`video/webm;codecs=vp9,opus`、`video/webm;codecs=vp8,opus`、`video/webm`，採用第一個支援的；全不支援時不指定 `mimeType`。副檔名 MUST 依錄影器實際的 `mimeType` 決定：含 `mp4` 為 `mp4`，其餘為 `webm`。

**檔名**：`pickleball-{YYYYMMDD}-{HHmm}`，取錄影開始時的本地時間；影片與字幕共用此檔名。

**存影片**（`nextjs-pickball/lib/scoreboard/recording/save-video.ts`）：
- 影片不超過 300 MB（300,000,000 bytes）且 `navigator.canShare?.({ files: [影片檔] })` 為 true 時 MUST 以 `navigator.share({ files: [影片檔] })` 分享（iPhone 可由分享選單存到「照片」）；分享完成即視為已存檔
- 使用者取消分享（`AbortError`）MUST 維持未存檔，SHALL NOT 自動改為下載
- 瀏覽器讀不到影片檔時同樣以 `AbortError` 拒絕，訊息含「reading files」（Safari 27 讀取超過 100 MiB 的檔案即如此）。這種情況 SHALL NOT 當成使用者取消，MUST 改為下載
- 影片超過 300 MB、無法分享，或分享以其他錯誤失敗時，MUST 改以 `<a download>` 下載並視為已存檔
- 已存檔後顯示「影片已存檔」（以下載存檔而瀏覽器支援分享檔案者，說明見「存影片後說明結果」），並提供「完成」以結束這段成果

**下載字幕檔**：MUST 一律以 `<a download>` 下載 `.srt`，不經分享；字幕未下載不影響「已存檔」判定。

**放棄影片**：MUST 先以 AlertDialog 確認（標題「確定要放棄這段影片？」、說明「影片與字幕都會刪除，無法復原。」、按鈕「取消」與「放棄影片」）；確認後清除成果。

**一次一段**：影片尚未存檔且未放棄時，SHALL NOT 開始下一段錄影，還沒按過存檔時懸浮框 MUST 顯示「請先存檔或放棄這段影片，才能開始下一段」。影片已存檔後開始下一段錄影 MUST 清除前一段成果。

#### Scenario: 優先選擇 mp4，不支援時依序改用 webm

- **WHEN** 以「只支援 `video/webm;codecs=vp8,opus` 與 `video/webm`」、「支援 `video/mp4`」、「全部不支援」三種 `isTypeSupported` 選擇格式
- **THEN** 依序為 `video/webm;codecs=vp8,opus`、`video/mp4`、未指定
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/mime-type.test.ts`，it 名稱「優先選擇 mp4，不支援時依序改用 webm」

#### Scenario: 副檔名依錄影器實際格式決定

- **WHEN** 以 `video/mp4;codecs=avc1`、`video/webm;codecs=vp9`、空字串三種實際格式決定副檔名
- **THEN** 依序為 `mp4`、`webm`、`webm`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/mime-type.test.ts`，it 名稱「副檔名依錄影器實際格式決定」

#### Scenario: 檔名以錄影開始的本地時間組成

- **GIVEN** 錄影開始於本地時間 2026 年 3 月 5 日 09:07
- **WHEN** 產生檔名
- **THEN** 結果為 `pickleball-20260305-0907`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/file-name.test.ts`，it 名稱「檔名以錄影開始的本地時間組成」

#### Scenario: 可分享檔案時以 Web Share 分享並標記已存檔

- **GIVEN** `canShare` 回傳 true、`share` 成功
- **WHEN** 存影片
- **THEN** `share` 以只含該影片檔的 `files` 被呼叫一次，結果為已分享，未觸發下載
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/save-video.test.ts`，it 名稱「可分享檔案時以 Web Share 分享並標記已存檔」

#### Scenario: 使用者取消分享時維持未存檔且不改為下載

- **GIVEN** `canShare` 回傳 true、`share` 以 `AbortError` 拒絕
- **WHEN** 存影片
- **THEN** 結果為已取消，未觸發下載
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/save-video.test.ts`，it 名稱「使用者取消分享時維持未存檔且不改為下載」

#### Scenario: 無法分享或分享失敗時改為下載

- **GIVEN** 一次為 `canShare` 不存在；另一次 `share` 以 `NotAllowedError` 拒絕
- **WHEN** 存影片
- **THEN** 兩次都以影片檔名觸發一次下載，結果皆為已下載
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/save-video.test.ts`，it 名稱「無法分享或分享失敗時改為下載」

#### Scenario: 瀏覽器讀不到影片而分享失敗時改為下載

- **GIVEN** `canShare` 回傳 true、`share` 以名稱 `AbortError`、訊息「Abort due to error while reading files.」拒絕
- **WHEN** 存影片
- **THEN** 以影片檔名觸發一次下載，結果為已下載
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/save-video.test.ts`，it 名稱「瀏覽器讀不到影片而分享失敗時改為下載」

#### Scenario: 影片超過 300 MB 時不分享直接下載

- **GIVEN** `canShare` 回傳 true、`share` 成功；影片一次為 300,000,001 bytes，另一次為 300,000,000 bytes
- **WHEN** 存影片
- **THEN** 第一次未呼叫 `share`、觸發一次下載，結果為已下載；第二次呼叫 `share`，結果為已分享
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/save-video.test.ts`，it 名稱「影片超過 300 MB 時不分享直接下載」

#### Scenario: 停止錄影後成果含影片、字幕與檔名

- **GIVEN** 錄影中，錄影器已送出兩段資料
- **WHEN** 手動停止錄影
- **THEN** 成果的影片 Blob 由兩段資料組成、型別為錄影器的 `mimeType`，停止原因為 `manual`，影片標記為未存檔，並含 SRT 文字與檔名
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「停止錄影後成果含影片、字幕與檔名」

#### Scenario: 影片未存檔前不能開始下一段錄影

- **GIVEN** 已停止錄影、影片未存檔
- **WHEN** 要求開始錄影
- **THEN** 不建立新的 `MediaRecorder`，成果維持不變；標記影片已存檔後再要求開始，則建立新的錄影並清除前一段成果
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「影片未存檔前不能開始下一段錄影」

#### Scenario: 放棄影片後清除成果

- **GIVEN** 已停止錄影、影片未存檔（停止時已依「停止錄影」釋放相機）
- **WHEN** 放棄影片
- **THEN** 成果被清除，相機以所選畫質重新開啟，狀態回到預覽中
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「放棄影片後清除成果」

#### Scenario: 存檔畫面提供存影片、下載字幕與放棄影片，未存檔時不能開始下一段

- **GIVEN** 工作階段有一段未存檔的成果（長度 2 分 3 秒）
- **WHEN** 渲染懸浮框
- **THEN** 出現「錄影長度 02:03」、「存影片」「下載字幕檔（SRT）」「放棄影片」三顆按鈕，以及「請先存檔或放棄這段影片，才能開始下一段」；不存在可按的「開始錄影」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「存檔畫面提供存影片、下載字幕與放棄影片，未存檔時不能開始下一段」

#### Scenario: 錄影、計分、停止後可下載影片與 SRT 字幕且字幕依序記錄比分

- **GIVEN** 以 Desktop Chrome 與假攝影機開啟 `/scoreboard`，`navigator.canShare` 被移除（走下載）
- **WHEN** 開啟錄影、按「開始錄影」，按「我方贏這一球」兩次，按「停止錄影」，再按「存影片」與「下載字幕檔（SRT）」
- **THEN** 兩次下載的檔名同為 `pickleball-` 開頭的同一個檔名，副檔名分別為 `mp4` 或 `webm` 與 `srt`；影片檔大小大於 0；SRT 內容依序含「我方 0 : 0 對方」「我方 1 : 0 對方」「我方 2 : 0 對方」；畫面出現「影片已存檔」
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「錄影、計分、停止後可下載影片與 SRT 字幕且字幕依序記錄比分」

### Requirement: 防止跳離與中斷處理

錄影工作階段（`nextjs-pickball/lib/scoreboard/recording/session-store.ts`）SHALL 為模組層級的單一實例，SHALL NOT 隨計分板元件卸載而遺失；計分板以 `useSyncExternalStore` 訂閱（`nextjs-pickball/hooks/useRecordingSession.ts`）。所有瀏覽器 API 的呼叫 MUST 只在函式內觸發，模組層級零觸碰（SSR 與 OpenNext prerender 在 workerd 內執行）。

**「需要保護」的定義**：錄影中，或已停止但影片未存檔也未放棄；按下存檔後得知影片資料已被瀏覽器清掉者不在此列，但仍要放棄後才能錄下一段。

**錄影前提示**：預覽中（尚未開始錄影）MUST 顯示「錄影中請勿切換 App 或鎖定螢幕，否則錄影會中斷」。

**螢幕常亮**：相機開啟且頁面可見時 MUST 以 `navigator.wakeLock.request("screen")` 申請；頁面回到可見時若相機仍開啟 MUST 重新申請；關閉相機或離開計分板時 MUST 釋放。不支援或申請失敗時 MUST 顯示「無法保持螢幕常亮，請暫時關閉手機的自動鎖定」，SHALL NOT 阻擋錄影。

**站內連結確認**：需要保護時，計分板頁面上的站內連結點擊 MUST 先被攔截並開啟確認框（AlertDialog，`nextjs-pickball/hooks/useLeaveConfirm.ts`）：
- 攔截條件：主要按鍵、未按 Ctrl／Meta／Shift／Alt、連結未設 `target="_blank"` 與 `download`、目的地與目前網址不同（忽略 hash）
- 標題「錄影尚未存檔」；說明在錄影中為「離開後錄影會停止。影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。」，在已停止未存檔時為「影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。」
- 按鈕「留在此頁」（不導航，錄影照常進行）與「仍要離開」（導航到原連結）

**重新整理與關閉分頁**：需要保護期間 MUST 註冊 `beforeunload` 並呼叫 `preventDefault()`；不再需要保護時 MUST 移除。此註冊由工作階段持有，離開計分板頁面後仍有效。iPhone Safari 不保證顯示提示，屬已知限制。

**站內導航離開計分板**（含返回手勢等無法攔截的情況）：計分板卸載時若正在錄影，MUST 停止錄影並保留成果（停止原因 `left-page`），並釋放相機；回到 `/scoreboard` 時懸浮框 MUST 自動開啟並顯示存檔畫面與「離開計分板時錄影已自動停止，已錄到的部分仍可存檔」（影片資料已遺失時不顯示這句）。

**中斷**：錄影中頁面變為不可見（`visibilitychange` 且 `document.visibilityState === "hidden"`），或影像軌觸發 `ended`，MUST 停止錄影並保留成果（停止原因 `interrupted`）；存檔畫面 MUST 顯示「錄影已中斷（離開了此頁面或相機被系統停止），已錄到的部分仍可存檔」（影片資料已遺失時不顯示這句）。

**不外傳**：影片與字幕 SHALL 只存在使用者裝置；錄影相關模組 SHALL NOT 發出任何網路請求。錄影 SHALL NOT 改變計分狀態、儲存模式或雲端同步行為，訪客與登入、獨立與綁定場次皆可使用。

#### Scenario: 站內不同頁面的連結需要確認

- **GIVEN** 目前網址為 `http://localhost:3005/scoreboard?match=m1`
- **WHEN** 以主要按鍵、無修飾鍵點擊 `href` 為 `/matchmaker` 的連結，以及 `href` 為 `https://example.com/` 的連結
- **THEN** 兩者皆判定需要確認
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/navigation-guard.test.ts`，it 名稱「站內不同頁面的連結需要確認」

#### Scenario: 新分頁、下載、按住修飾鍵或只改錨點的連結不攔截

- **GIVEN** 目前網址為 `http://localhost:3005/scoreboard`
- **WHEN** 分別判定 `target="_blank"` 的連結、帶 `download` 的連結、按住 Meta 點擊、按中鍵點擊、`href` 為 `#top` 的連結
- **THEN** 皆判定不需要確認
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/navigation-guard.test.ts`，it 名稱「新分頁、下載、按住修飾鍵或只改錨點的連結不攔截」

#### Scenario: 啟用時攔截站內連結並在確認後才導航

- **GIVEN** 以啟用狀態掛載確認 hook，頁面上有 `href` 為 `/quiz` 的連結
- **WHEN** 點擊該連結；先選「留在此頁」，再點一次並選「仍要離開」
- **THEN** 第一次點擊的預設行為被阻止且未導航；選「仍要離開」後以 `/quiz` 呼叫導航函式恰一次
- **驗收**：`nextjs-pickball/hooks/useLeaveConfirm.test.tsx`，it 名稱「啟用時攔截站內連結並在確認後才導航」

#### Scenario: 未啟用時不攔截連結

- **GIVEN** 以未啟用狀態掛載確認 hook
- **WHEN** 點擊 `href` 為 `/quiz` 的連結
- **THEN** 點擊事件未被 `preventDefault`，也沒有開啟確認
- **驗收**：`nextjs-pickball/hooks/useLeaveConfirm.test.tsx`，it 名稱「未啟用時不攔截連結」

#### Scenario: 提示畫面取代計分板時，未存檔的錄影仍會攔下站內連結並顯示離開確認

- **GIVEN** 有一段影片未存檔的錄影成果，計分板被場次失效提示或同步提示（如 `loading`）取代
- **WHEN** 點擊 `href` 為 `/quiz` 的站內連結，再選「仍要離開」
- **THEN** 點擊後出現「錄影尚未存檔」確認框且尚未導航；選「仍要離開」後才導向 `/quiz`
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.test.tsx`，it 名稱「提示畫面取代計分板時，未存檔的錄影仍會攔下站內連結並顯示離開確認」

#### Scenario: 錄影中或影片未存檔時註冊 beforeunload，存檔或放棄後移除

- **GIVEN** 相機已開啟
- **WHEN** 開始錄影；停止錄影；標記影片已存檔。另一輪則在停止後放棄影片
- **THEN** 開始錄影後 dispatch `beforeunload` 會被 `preventDefault`；停止後仍會；標記已存檔或放棄後不再被 `preventDefault`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「錄影中或影片未存檔時註冊 beforeunload，存檔或放棄後移除」

#### Scenario: 相機軌道被系統結束時停止錄影並標記為中斷

- **GIVEN** 錄影中
- **WHEN** 影像軌觸發 `ended`
- **THEN** 錄影已停止，成果存在且停止原因為 `interrupted`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「相機軌道被系統結束時停止錄影並標記為中斷」

#### Scenario: 頁面切到背景時停止錄影並標記為中斷

- **GIVEN** 掛載 `useRecordingSession` 且錄影中
- **WHEN** `document.visibilityState` 變為 `hidden` 並 dispatch `visibilitychange`
- **THEN** 錄影已停止，停止原因為 `interrupted`
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.test.tsx`，it 名稱「頁面切到背景時停止錄影並標記為中斷」

#### Scenario: 元件卸載時停止錄影並保留成果

- **GIVEN** 掛載 `useRecordingSession` 且錄影中
- **WHEN** 卸載元件後再重新掛載
- **THEN** 卸載後錄影已停止、停止原因為 `left-page`、所有媒體軌道已停止；重新掛載後取得的成果與卸載前相同
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.test.tsx`，it 名稱「元件卸載時停止錄影並保留成果」

#### Scenario: 開啟相機且頁面可見時申請螢幕常亮，關閉後釋放

- **GIVEN** `navigator.wakeLock.request` 可用
- **WHEN** 開啟相機；關閉相機。另一輪 `request` 以錯誤拒絕
- **THEN** 開啟後以 `"screen"` 申請一次，關閉後釋放該 sentinel；申請失敗時回報螢幕常亮不可用，且相機仍為預覽中
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.test.tsx`，it 名稱「開啟相機且頁面可見時申請螢幕常亮，關閉後釋放」

#### Scenario: 中斷或離開後的存檔畫面說明停止原因

- **GIVEN** 成果的停止原因分別為 `interrupted` 與 `left-page`
- **WHEN** 渲染懸浮框
- **THEN** 依序出現「錄影已中斷（離開了此頁面或相機被系統停止），已錄到的部分仍可存檔」與「離開計分板時錄影已自動停止，已錄到的部分仍可存檔」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「中斷或離開後的存檔畫面說明停止原因」

#### Scenario: 預覽中提示勿切換 App 或鎖定螢幕

- **GIVEN** 工作階段為預覽中、尚未開始錄影
- **WHEN** 渲染懸浮框
- **THEN** 出現「錄影中請勿切換 App 或鎖定螢幕，否則錄影會中斷」與可按的「開始錄影」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「預覽中提示勿切換 App 或鎖定螢幕」

#### Scenario: 錄影相關模組不發出任何網路請求

- **WHEN** 掃描 `nextjs-pickball/lib/scoreboard/recording/`、`nextjs-pickball/components/scoreboard/recording/` 與三支錄影 hook 的非測試原始碼
- **THEN** 不含 `fetch(`、`XMLHttpRequest`、`sendBeacon`、`WebSocket`、`EventSource`，也不匯入 `@/lib/sync/`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/network-free.test.ts`，it 名稱「錄影相關模組不發出任何網路請求」

#### Scenario: 錄影中點站內連結會先確認，選擇留在此頁則繼續錄影

- **GIVEN** 以 Desktop Chrome 與假攝影機在 `/scoreboard` 開始錄影
- **WHEN** 點 navbar 的「測驗」連結，在確認框選「留在此頁」
- **THEN** 出現標題為「錄影尚未存檔」的 alertdialog；選擇後網址仍為 `/scoreboard`，懸浮框仍顯示「錄影中」
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「錄影中點站內連結會先確認，選擇留在此頁則繼續錄影」

#### Scenario: 錄影中確認離開後回到計分板仍可存檔

- **GIVEN** 同上，錄影中，`navigator.canShare` 被移除
- **WHEN** 點 navbar 的「測驗」連結並選「仍要離開」，抵達 `/quiz` 後點 navbar 的「計分板」連結
- **THEN** 回到 `/scoreboard` 時懸浮框自動顯示存檔畫面與「離開計分板時錄影已自動停止，已錄到的部分仍可存檔」；按「存影片」會下載大小大於 0 的影片
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「錄影中確認離開後回到計分板仍可存檔」

#### Scenario: 錄影中關閉分頁會觸發 beforeunload 確認

- **GIVEN** 同上，錄影中
- **WHEN** 以 `page.close({ runBeforeUnload: true })` 關閉分頁
- **THEN** 觸發型別為 `beforeunload` 的 dialog；dismiss 後分頁未關閉
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「錄影中關閉分頁會觸發 beforeunload 確認」

#### Scenario: 影片資料已遺失時不再攔截離開，放棄後才能錄下一段

- **GIVEN** 已停止錄影、影片未存檔，存檔時得知影片資料已遺失
- **WHEN** 判斷是否需要保護；要求開始錄影；再放棄影片
- **THEN** 不需要保護，`beforeunload` 已移除；未建立新的 `MediaRecorder`；放棄後回到預覽中
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「影片資料已遺失時不再攔截離開，放棄後才能錄下一段」

### Requirement: 錄影介面英文語系呈現

`/en/scoreboard` 的錄影介面 SHALL 以 `messages/en.json` 的 `recording` namespace 呈現可見文字與 accessible name：錄影入口、懸浮框（支援偵測、相機錯誤、計時、提示、畫質、存檔畫面、停止原因、放棄確認）、離開確認框、比賽結束對話框的錄影提示。中文語系 MUST 與變更前逐字相同。`lib/scoreboard/recording/support.ts` SHALL 以翻譯 key 對照不支援原因，不匯出中文文案。離開確認的兩種說明 MUST 各為一則完整句子，SHALL NOT 以字串串接組成。

#### Scenario: 不支援原因對應翻譯 key

- **WHEN** 讀取 `support.ts` 對兩種不支援原因的 key 對照
- **THEN** `insecure-context` 與 `unsupported-browser` 各對應 `recording.support` 下一個 key，且兩個翻譯檔都有該 key；`support.ts` 只以型別匯入翻譯檔且不匯入 `next-intl`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/message-keys.test.ts`，it 名稱「每種不支援錄影的原因都對應 recording namespace 的 key」與「錄影的字幕與支援偵測模組只以型別匯入翻譯檔且不匯入 next-intl」

#### Scenario: 英文懸浮框的支援說明與相機錯誤

- **GIVEN** 測試語系為 `en`
- **WHEN** 分別以「非安全連線」與「相機權限被拒」渲染懸浮框
- **THEN** 依序顯示 `recording.support.insecureContext` 與 `recording.cameraError.permissionDenied` 的英文值，後者附「Retry」按鈕；懸浮框 accessible name 為「Recording」；不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.en.test.tsx`，it 名稱「英文語系的不支援說明與相機錯誤為英文」

#### Scenario: 英文錄影中與存檔畫面

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染錄影中（已接近上限）與停止原因為 `interrupted` 的存檔畫面
- **THEN** 錄影中顯示符合 `/^Recording \d{2}:\d{2} \/ \d{2}:\d{2}$/` 的計時、上限提示與「Stop recording」；存檔畫面顯示長度與大小、停止原因、「Save video」「Download captions (SRT)」「Discard video」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.en.test.tsx`，it 名稱「英文語系的錄影中計時、提示與存檔畫面為英文」

#### Scenario: 英文離開確認框

- **GIVEN** 測試語系為 `en`
- **WHEN** 以「錄影中」與「已停止」分別渲染離開確認框
- **THEN** 標題為「Recording not saved」，兩種狀態的說明分別等於 `recording.leave.descriptionRecording` 與 `recording.leave.descriptionStopped` 的英文值，按鈕為「Stay on this page」「Leave anyway」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/LeaveConfirmDialog.en.test.tsx`，it 名稱「英文語系錄影中與已停止的離開確認各為完整英文句子」

#### Scenario: 英文比賽結束對話框的錄影提示

- **GIVEN** 測試語系為 `en`，錄影中
- **WHEN** 渲染比賽結束對話框
- **THEN** 顯示 `recording.gameOver.stillRecording` 的英文值與「Stop recording and save」按鈕
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.en.test.tsx`，it 名稱「英文語系錄影中的比賽結束對話框顯示英文錄影提示」

#### Scenario: 中文錄影介面維持原文

- **GIVEN** 測試語系為預設的 `zh-TW`
- **WHEN** 渲染離開確認框的兩種狀態，以及懸浮框的停止原因與相機錯誤
- **THEN** 說明分別為「離開後錄影會停止。影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。」與「影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。」；停止原因與相機錯誤與變更前逐字相同（例：「已達錄影時間上限，已自動停止」「找不到可用的相機」）；既有中文單元測試與 E2E 不改斷言仍通過
- **驗收**：`nextjs-pickball/components/scoreboard/recording/LeaveConfirmDialog.en.test.tsx`，it 名稱「中文語系的離開確認說明與變更前逐字相同」；`nextjs-pickball/components/scoreboard/recording/RecordingPanel.en.test.tsx`，it 名稱「中文語系的停止原因、相機錯誤與懸浮框提示與變更前逐字相同」；既有 `RecordingPanel.test.tsx`、`GameOverDialog.test.tsx`、`tests/e2e/recording/scoreboard-recording.spec.ts`

#### Scenario: 英文錄影離開確認導向帶語系前綴的頁面

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器以假攝影機錄影中
- **WHEN** 在 `/en/scoreboard` 點 navbar 的對戰分配連結，於英文離開確認框選「Leave anyway」
- **THEN** 導向 `/en/matchmaker`
- **驗收**：`nextjs-pickball/tests/e2e/recording/i18n-leave.spec.ts`，test 名稱「英文語系下錄影中確認離開後導向帶 /en 前綴的頁面」（既有 test，選取器改為英文；E2E 驗收，合併前 gate）

### Requirement: 英文字幕檔

`lib/scoreboard/recording/captions.ts` 的 `describeScoreCaption` SHALL 回傳兩個翻譯 key 描述（比分行、發球或結束行），參數只含語言中立的值（隊伍、場邊、發球員編號、分數），由 `hooks/useRecordingSession.ts` 以 `recording.caption` 翻譯並以換行接成一則字幕。字幕語系 MUST 在開始錄影當下決定：同一段錄影的所有字幕使用開始時的翻譯，錄影途中語系改變 SHALL NOT 使同一個 SRT 混用兩種語言。中文字幕格式 MUST 與變更前逐字相同。

#### Scenario: 字幕描述為翻譯 key 與參數

- **GIVEN** 雙打、對方發球、我方 7 分對方 5 分、發球員 #2；另一筆為我方 11 比 9 獲勝
- **WHEN** 呼叫 `describeScoreCaption`
- **THEN** 前者回傳 `[{ key: "score", params: { us: 7, them: 5 } }, { key: "servingDoubles", params: { team: "them", serverNumber: 2, side: "left" } }]`；後者第二項為 `{ key: "finished", params: { winner: "us" } }`；每個 key 都存在於兩個翻譯檔的 `recording.caption`
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/message-keys.test.ts`，it 名稱「字幕描述回傳 recording.caption 的 key 與語言中立的參數」

#### Scenario: 英文語系開始錄影時字幕為英文

- **GIVEN** 測試語系為 `en`，比分我方 3 對方 2、單打、我方發球
- **WHEN** 開始錄影、記一分後停止
- **THEN** SRT 第一則字幕為「Us 3 : 2 Them」換行「Our serve · Left court」，全檔不含中日韓字元
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.en.test.tsx`，it 名稱「英文語系開始錄影時字幕為英文」

#### Scenario: 錄影途中切換語系字幕維持開始時的語系

- **GIVEN** 測試語系為 `en` 時開始錄影
- **WHEN** 測試語系改為 `zh-TW` 後比分改變，再停止錄影
- **THEN** SRT 的每一則字幕都是英文，不含中日韓字元
- **驗收**：`nextjs-pickball/hooks/useRecordingSession.en.test.tsx`，it 名稱「錄影途中切換語系時字幕維持開始錄影時的語系」

#### Scenario: 英文錄影下載的字幕檔為英文

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器以假攝影機開啟 `/en/scoreboard`
- **WHEN** 開始錄影、計一分、停止並下載字幕檔
- **THEN** 字幕檔含「Us 1 : 0 Them」且不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/recording/i18n-scoreboard-recording.spec.ts`，test 名稱「英文錄影停止後下載的字幕檔為英文」（E2E 驗收，合併前 gate）

### Requirement: 錄影懸浮框英文版面不溢出

英文文案較長，`/en/scoreboard` 的錄影懸浮框 MUST 維持「相機預覽懸浮框」的預設位置要求：於 1280×720 與 390×844、一般與專注模式、720p 與 1080p 下，懸浮框完整位於視窗內且不遮住兩顆贏球鈕；直向精簡版面的提示與按鈕文字 SHALL NOT 水平溢出其容器。

#### Scenario: 英文懸浮框在直向與橫向皆不溢出

- **GIVEN** 視窗為 1280×720 與 390×844，各以一般／專注模式與 720p／1080p 組合
- **WHEN** 開啟 `/en/scoreboard` 並按「Open recording」
- **THEN** 懸浮框完整在視窗內、與「Rally to Us」「Rally to Them」兩顆按鈕皆不相交；懸浮框內每個文字元素與按鈕的 `scrollWidth <= clientWidth + 1`
- **驗收**：`nextjs-pickball/tests/e2e/recording/i18n-scoreboard-recording.spec.ts`，test 名稱「英文錄影懸浮框在直向與橫向皆完整可見、不遮住贏球鈕且文字不溢出」（E2E 驗收，合併前 gate）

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

### Requirement: 存影片後說明結果

按「存影片」或「下載影片」之後，懸浮框 MUST 說明結果，SHALL NOT 毫無變化：

- 使用者取消分享：「還沒存檔。再按一次「存影片」，或改按「下載影片」。」
- 以下載存檔，且瀏覽器支援分享檔案：「已開始下載。iPhone 到「檔案」打開影片，按分享可存到「照片」。存好再按「完成」。」；不支援分享的瀏覽器維持「影片已存檔」
- 影片資料已被清掉：「讀不到這段影片，無法存檔，可能是切到其他 App 時被瀏覽器清掉了。請重新整理頁面再錄，錄完先存檔。」

影片資料已被清掉（組成的檔案大小為 0）時 SHALL NOT 分享或下載，MUST 在點擊當下就說明；分享途中才被清掉、接著改為下載時相同。先前已下載過也 SHALL NOT 顯示已存檔。說明期間「存影片」MUST 停用，SHALL NOT 顯示停止原因；除非分享隨後完成，SHALL NOT 改為其他說明。

結果 MUST 記在該段影片的成果上：離開計分板再回來仍顯示同一個結果；晚到的分享結果 SHALL NOT 套用到之後錄的影片。已下載後再取消分享，SHALL NOT 改為還沒存檔。

#### Scenario: 影片資料被清掉後組成的檔案視為已遺失

- **WHEN** 判斷大小為 0 與大小大於 0 的影片檔是否已遺失
- **THEN** 依序為已遺失、未遺失
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/save-video.test.ts`，it 名稱「影片資料被清掉後組成的檔案視為已遺失」

#### Scenario: 以下載存檔後說明影片位置

- **GIVEN** 影片以下載存檔；一次瀏覽器支援分享檔案，另一次不支援
- **WHEN** 支援分享時，先按「存影片」後取消，再按「存影片」並分享完成；不支援時按「存影片」
- **THEN** 支援分享時顯示「已開始下載。iPhone 到「檔案」打開影片，按分享可存到「照片」。存好再按「完成」。」、「下載影片」與「完成」，沒有「關閉相機」；取消後不變；分享完成後顯示「影片已存檔」，沒有「下載影片」。不支援時顯示「影片已存檔」與「完成」，沒有「下載影片」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「以下載存檔後說明影片位置」

#### Scenario: 影片資料已遺失時說明無法存檔

- **GIVEN** 瀏覽器支援分享檔案，影片資料已被清掉；一次為中斷後未存檔，另一次為已經下載過
- **WHEN** 分別按「存影片」與「下載影片」
- **THEN** 兩次都在點擊當下顯示「讀不到這段影片，無法存檔，可能是切到其他 App 時被瀏覽器清掉了。請重新整理頁面再錄，錄完先存檔。」；未分享、未下載，沒有「影片已存檔」與「仍可存檔」的說明；「存影片」停用、沒有「下載影片」；只有已經下載過的那次有「完成」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「影片資料已遺失時說明無法存檔」

#### Scenario: 分享途中影片資料才遺失時不下載空檔案

- **GIVEN** 瀏覽器支援分享檔案；按下「存影片」時影片仍在，分享讀到一半才被清掉
- **WHEN** 分享失敗而改為下載
- **THEN** 未觸發下載，仍為未存檔，並顯示影片資料已被清掉的說明
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「分享途中影片資料才遺失時不下載空檔案」

#### Scenario: 得知影片遺失後只有分享完成能改變結果

- **GIVEN** 分享期間得知影片資料已遺失
- **WHEN** 分享以取消結束；回報已下載；分享完成
- **THEN** 前兩次仍為遺失且未存檔；分享完成後為以分享存檔
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「得知影片遺失後只有分享完成能改變結果」

#### Scenario: 晚到的存檔結果不影響下一段影片

- **GIVEN** 第一段影片的分享沒有回應，改以下載存檔並結束；第二段影片已停止錄影、未存檔
- **WHEN** 第一段的分享此時才完成
- **THEN** 第二段的成果不變，仍為未存檔，且仍受離開保護
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「晚到的存檔結果不影響下一段影片」

#### Scenario: 以下載存檔後取消分享仍算已存檔

- **GIVEN** 影片已以下載存檔
- **WHEN** 再次分享後取消；之後分享完成，再下載一次
- **THEN** 取消後仍為以下載存檔，不需要保護；分享完成後為以分享存檔，再下載也不改回
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`，it 名稱「以下載存檔後取消分享仍算已存檔」

#### Scenario: 分享讀不到影片時自動下載並說明影片位置

- **GIVEN** 以 Desktop Chrome 與假攝影機開啟 `/scoreboard`，`navigator.share` 以「Abort due to error while reading files.」拒絕
- **WHEN** 錄影、停止後按「存影片」，再按「下載影片」；之後以站內連結離開計分板再回來
- **THEN** 兩次都下載到大小大於 0 的影片，檔名以 `pickleball-` 開頭；畫面出現「已開始下載」的說明與「完成」；離開時不需確認，回來後說明與「下載影片」仍在
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「分享讀不到影片時自動下載並說明影片位置」

### Requirement: 存影片後提供下載影片

瀏覽器支援分享檔案時，按過「存影片」而未以分享存檔者（影片資料已被清掉的除外），懸浮框 MUST 另外提供「下載影片」按鈕，直接以 `<a download>` 下載、不經分享。

- 分享選單開著或一直沒有回應時，「存影片」停用，「下載影片」MUST 仍可按；按過「下載影片」後「存影片」恢復可按
- 下載影片（包含分享不成而改為下載）MUST 以 `application/octet-stream` 型別下載：iPhone 的 Safari 遇到看得懂的型別可能在目前分頁直接打開，計分板與影片會一起消失
- 以下載存檔、還不確定檔案已寫完時，SHALL NOT 提供「關閉相機」，因為關閉會清除影片
- 手機橫放（視窗高度 320px 以上）時，「存影片」「下載影片」「下載字幕檔（SRT）」「完成」「放棄影片」MUST 完整在視窗內，且 SHALL NOT 被固定在頂端的導覽列蓋住

#### Scenario: 取消分享後說明還沒存檔並提供下載影片

- **GIVEN** 工作階段有一段未存檔的成果，瀏覽器支援分享檔案
- **WHEN** 按「存影片」後取消分享，再按「下載影片」
- **THEN** 按「存影片」前沒有「下載影片」；取消後顯示「還沒存檔。再按一次「存影片」，或改按「下載影片」。」且仍為未存檔，分享以意料之外的錯誤結束時相同；按「下載影片」後下載同一支影片，並記為以下載存檔
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「取消分享後說明還沒存檔並提供下載影片」

#### Scenario: 分享選單沒有回應時仍可下載影片

- **GIVEN** 工作階段有一段未存檔的成果，瀏覽器支援分享檔案，分享一直沒有結束
- **WHEN** 按「存影片」，再按「下載影片」
- **THEN** 分享期間「存影片」停用、「下載影片」可按；按下後下載一次，並記為以下載存檔
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「分享選單沒有回應時仍可下載影片」

#### Scenario: 下載影片時使用一般檔案的型別，內容與檔名不變

- **GIVEN** 型別為 `video/mp4` 的影片檔
- **WHEN** 下載影片
- **THEN** 下載的型別為 `application/octet-stream`，內容與檔名不變
- **驗收**：`nextjs-pickball/components/scoreboard/recording/build-save-video-deps.test.ts`，it 名稱「下載影片時使用一般檔案的型別，內容與檔名不變」

#### Scenario: 瀏覽器有分享功能且接受這種檔案才算能分享

- **GIVEN** 瀏覽器依序為：沒有分享功能、只有 `canShare`、兩者都有但只接受 `video/mp4`
- **WHEN** 判斷能否分享 mp4；最後再判斷 webm
- **THEN** 只有兩者都有時的 mp4 為能分享
- **驗收**：`nextjs-pickball/components/scoreboard/recording/build-save-video-deps.test.ts`，it 名稱「瀏覽器有分享功能且接受這種檔案才算能分享」

#### Scenario: 手機橫放時存檔後的按鈕都不會被導覽列蓋住

- **GIVEN** 視窗為 740×330 與 667×320，語系為中文與英文，`navigator.share` 以「Abort due to error while reading files.」拒絕
- **WHEN** 錄影、停止後按「存影片」
- **THEN** 「存影片」「下載影片」「下載字幕檔（SRT）」「完成」「放棄影片」都完整在視窗內，且上緣不高於導覽列下緣
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「手機橫放時存檔後的按鈕都不會被導覽列蓋住」
