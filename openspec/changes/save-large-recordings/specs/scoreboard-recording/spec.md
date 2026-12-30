# Specification: scoreboard-recording

## ADDED Requirements

### Requirement: 存影片後說明結果

按「存影片」或「下載影片」之後，懸浮框 MUST 說明結果，SHALL NOT 毫無變化：

- 使用者取消分享：「還沒存檔。再按一次「存影片」，或改按「下載影片」。」
- 以下載存檔，且瀏覽器支援分享檔案：「已開始下載。iPhone 到「檔案」打開影片，按分享可存到「照片」。存好再按「完成」。」；不支援分享的瀏覽器維持「影片已存檔」
- 影片資料已被清掉：「讀不到這段影片，無法存檔，可能是切到其他 App 時被瀏覽器清掉了。請重新整理頁面再錄，錄完先存檔。」

影片資料已被瀏覽器清掉時，以它組成的檔案大小為 0，分享與下載空檔都會成功。這種情況 SHALL NOT 分享或下載，MUST 在點擊當下就說明；分享途中才被清掉、接著改為下載時相同。先前已下載過也 SHALL NOT 顯示已存檔。說明期間「存影片」MUST 停用，SHALL NOT 顯示停止原因；除非分享隨後完成，SHALL NOT 改為其他說明。

結果 MUST 記在該段影片的成果上：離開計分板再回來仍顯示同一個結果；分享選單很久以後才結束時，SHALL NOT 套用到之後錄的影片。已下載後再取消分享，SHALL NOT 改為還沒存檔。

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

## MODIFIED Requirements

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
