# Specification: scoreboard-recording

## ADDED Requirements

### Requirement: 存影片後說明結果

按「存影片」或「下載影片」之後，懸浮框 MUST 說明結果，SHALL NOT 毫無變化：

- 使用者取消分享：「還沒存檔。再按一次「存影片」，或改按「下載影片」。」
- 以下載存檔，且瀏覽器支援分享檔案：「已開始下載。iPhone 到「檔案」打開影片，按分享可存到「照片」。存好再按「完成」。」；不支援分享的瀏覽器維持「影片已存檔」
- 影片資料已被清掉：「瀏覽器已清掉這段影片，無法存檔。下次停止錄影後請先存檔，再切換 App。」

影片資料已被瀏覽器清掉時，以它組成的檔案大小為 0，分享與下載空檔都會成功。這種情況 SHALL NOT 分享或下載，也 SHALL NOT 視為已存檔；說明 MUST 在點擊當下就顯示，SHALL NOT 等待非同步結果。

#### Scenario: 影片資料被清掉後組成的檔案視為已遺失

- **WHEN** 判斷大小為 0 與大小大於 0 的影片檔是否已遺失
- **THEN** 依序為已遺失、未遺失
- **驗收**：`nextjs-pickball/lib/scoreboard/recording/save-video.test.ts`，it 名稱「影片資料被清掉後組成的檔案視為已遺失」

#### Scenario: 以下載存檔後說明影片位置

- **GIVEN** 影片以下載存檔；一次瀏覽器支援分享檔案，另一次不支援
- **WHEN** 渲染已存檔的懸浮框
- **THEN** 支援分享時顯示「已開始下載。iPhone 到「檔案」打開影片，按分享可存到「照片」。存好再按「完成」。」、「下載影片」與「完成」；不支援時顯示「影片已存檔」與「完成」，沒有「下載影片」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「以下載存檔後說明影片位置」

#### Scenario: 影片資料已遺失時說明無法存檔

- **GIVEN** 瀏覽器支援分享檔案；使用者取消分享後，影片資料被瀏覽器清掉
- **WHEN** 按「下載影片」，再按「存影片」
- **THEN** 兩次都在點擊當下顯示「瀏覽器已清掉這段影片，無法存檔。下次停止錄影後請先存檔，再切換 App。」；未分享、未下載、未標記已存檔，沒有「完成」與「下載影片」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「影片資料已遺失時說明無法存檔」

#### Scenario: 分享讀不到影片時自動下載並說明影片位置

- **GIVEN** 以 Desktop Chrome 與假攝影機開啟 `/scoreboard`，`navigator.share` 以「Abort due to error while reading files.」拒絕
- **WHEN** 錄影、停止後按「存影片」，再按「下載影片」
- **THEN** 兩次都下載到大小大於 0 的影片，檔名以 `pickleball-` 開頭；畫面出現「已開始下載」的說明與「完成」
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「分享讀不到影片時自動下載並說明影片位置」

### Requirement: 存影片後提供下載影片

瀏覽器支援分享檔案時，按過「存影片」而未以分享存檔者（影片資料已被清掉的除外），懸浮框 MUST 另外提供「下載影片」按鈕，直接以 `<a download>` 下載、不經分享。

- 分享選單開著或一直沒有回應時，「存影片」停用，「下載影片」MUST 仍可按
- 已經以下載存檔後，分享才以取消結束者，SHALL NOT 改回未存檔
- 手機橫放（視窗高度 320px 以上）時，存檔畫面的按鈕 MUST 完整在視窗內，且 SHALL NOT 被固定在頂端的導覽列蓋住

#### Scenario: 取消分享後說明還沒存檔並提供下載影片

- **GIVEN** 工作階段有一段未存檔的成果，瀏覽器支援分享檔案
- **WHEN** 按「存影片」後取消分享，再按「下載影片」
- **THEN** 按「存影片」前沒有「下載影片」；取消後顯示「還沒存檔。再按一次「存影片」，或改按「下載影片」。」且未標記已存檔；按「下載影片」後以同一個影片檔下載，並標記已存檔一次
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「取消分享後說明還沒存檔並提供下載影片」

#### Scenario: 分享選單沒有回應時仍可下載影片

- **GIVEN** 工作階段有一段未存檔的成果，瀏覽器支援分享檔案，分享一直沒有結束
- **WHEN** 按「存影片」，再按「下載影片」，之後分享才以取消結束
- **THEN** 分享期間「存影片」停用、「下載影片」可按；下載後標記已存檔一次；分享取消後不會出現「還沒存檔」
- **驗收**：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`，it 名稱「分享選單沒有回應時仍可下載影片」

#### Scenario: 手機橫放時存檔後的按鈕都不會被導覽列蓋住

- **GIVEN** 視窗為 740×330 與 667×320，語系為中文與英文，`navigator.share` 以「Abort due to error while reading files.」拒絕
- **WHEN** 錄影、停止後按「存影片」
- **THEN** 「存影片」「下載影片」「下載字幕檔（SRT）」「完成」「放棄影片」都完整在視窗內，且上緣不高於導覽列下緣
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「手機橫放時存檔後的按鈕都不會被導覽列蓋住」

## MODIFIED Requirements

### Requirement: 停止後存檔

停止錄影（手動、達上限、中斷或離開計分板）後，懸浮框 SHALL 顯示存檔畫面：錄影長度與約略檔案大小（「錄影長度 {mm:ss} · 約 {N} MB」）、實際畫質，以及「存影片」「下載字幕檔（SRT）」「放棄影片」三顆按鈕；停止原因不是手動時 MUST 另顯示對應說明（達上限見「錄影時間上限」；中斷與離開見「防止跳離與中斷處理」）。

**錄影格式**：MUST 依序以 `MediaRecorder.isTypeSupported` 嘗試 `video/mp4;codecs=avc1,mp4a.40.2`、`video/mp4`、`video/webm;codecs=vp9,opus`、`video/webm;codecs=vp8,opus`、`video/webm`，採用第一個支援的；全不支援時不指定 `mimeType`。副檔名 MUST 依錄影器實際的 `mimeType` 決定：含 `mp4` 為 `mp4`，其餘為 `webm`。

**檔名**：`pickleball-{YYYYMMDD}-{HHmm}`，取錄影開始時的本地時間；影片與字幕共用此檔名。

**存影片**（`nextjs-pickball/lib/scoreboard/recording/save-video.ts`）：
- 影片不超過 300 MB（300,000,000 bytes）且 `navigator.canShare?.({ files: [影片檔] })` 為 true 時 MUST 以 `navigator.share({ files: [影片檔] })` 分享（iPhone 可由分享選單存到「照片」）；分享完成即視為已存檔
- 使用者取消分享（`AbortError`）MUST 維持未存檔，SHALL NOT 自動改為下載
- 瀏覽器讀不到影片檔時同樣以 `AbortError` 拒絕，訊息含「reading files」（Safari 27 讀取超過 100 MiB 的檔案即如此）。這種情況 SHALL NOT 當成使用者取消，MUST 改為下載
- 影片超過 300 MB、無法分享，或分享以其他錯誤失敗時，MUST 改以 `<a download>` 下載並視為已存檔
- 已存檔後顯示「影片已存檔」，並提供「完成」以結束這段成果

**下載字幕檔**：MUST 一律以 `<a download>` 下載 `.srt`，不經分享；字幕未下載不影響「已存檔」判定。

**放棄影片**：MUST 先以 AlertDialog 確認（標題「確定要放棄這段影片？」、說明「影片與字幕都會刪除，無法復原。」、按鈕「取消」與「放棄影片」）；確認後清除成果。

**一次一段**：影片尚未存檔且未放棄時，SHALL NOT 開始下一段錄影，懸浮框 MUST 顯示「請先存檔或放棄這段影片，才能開始下一段」。影片已存檔後開始下一段錄影 MUST 清除前一段成果。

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
