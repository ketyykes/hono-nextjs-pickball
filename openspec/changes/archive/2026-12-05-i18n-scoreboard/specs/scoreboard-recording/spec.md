# Specification: scoreboard-recording

## ADDED Requirements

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
