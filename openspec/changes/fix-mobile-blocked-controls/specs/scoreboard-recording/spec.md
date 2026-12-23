# Delta：scoreboard-recording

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
