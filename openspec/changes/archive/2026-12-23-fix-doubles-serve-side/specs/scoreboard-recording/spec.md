# Specification: scoreboard-recording

## MODIFIED Requirements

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
