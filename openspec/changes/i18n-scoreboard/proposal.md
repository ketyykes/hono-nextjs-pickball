# Proposal: i18n-scoreboard

## Why

L1～L3 已建好 `/en` 路由、翻譯檔、測試替身與 key 範式，但計分板（`/en/scoreboard`）的面板、設定列、對話框、錄影懸浮框與 SRT 字幕仍全是寫死的中文；允許清單裡兩個 `removeIn: "i18n-scoreboard"` 的目錄項目也還在。runbook L4 輪到本棒把計分板與錄影整段雙語化。

## What Changes

- `messages/{zh-TW,en}.json`：擴充既有 `scoreboard` namespace（面板、設定列、Toast、重置／結束對話框、綁定失效說明、轉向提示、已離開名單的顯示名稱），新增頂層 `recording` namespace（錄影懸浮框、支援偵測、相機錯誤、停止原因、離開確認、比賽結束對話框的錄影提示、SRT 字幕）。中文值與現行字面量逐字相同。
- `i18n/client-namespaces.ts`：`CLIENT_NAMESPACES.scoreboard` 由 `["sync"]` 改為 `["sync", "scoreboard", "recording"]`；不加 `errors`（計分板不顯示核心錯誤）。
- 元件改用 `useTranslations`：`components/scoreboard/` 下 10 個檔（`ActionBar`、`GameOverDialog`、`MatchBindingNotice`、`OrientationHint`、`Scoreboard`、`ScoreboardSetup`、`ServeIndicator`、`TeamPanel`、`recording/LeaveConfirmDialog`、`recording/RecordingPanel`）。
- 非 React 模組改回傳翻譯 key：`lib/scoreboard/recording/captions.ts` 的 `describeScoreCaption` 改回傳兩個 `MessageDescriptor`（比分行、發球／結束行）；`lib/scoreboard/recording/support.ts` 的中文對照表改成 key 對照表。新增 `i18n/message-descriptor.ts`（`MessageDescriptor<K>`＝`{ key, params? }`，依 Wave 3 裁定由本棒建立、L6 沿用；`Scoreboard.tsx` 的 Side Out／換發球員提示也用它）。
- 字幕語系在**開始錄影當下**決定：`hooks/useRecordingSession.ts` 於 `start()` 時鎖定翻譯函式，錄影途中切換語系也不會讓同一個 SRT 混兩種語言。
- 已離開名單的球員：儲存值維持「已離開名單」不動（LocalStorage 與 D1 的計分板槽都已有此值），新增 `lib/scoreboard/missing-player.ts` 定義並辨識這個佔位值，`lib/matchmaker/scoreboard-binding.ts` 改為匯入它；面板顯示時換成當前語系的文字。
- 允許清單：刪除 `components/scoreboard/` 與 `lib/scoreboard/` 兩個目錄項目，改列 3 個逐檔永久項目（`lib/scoreboard/storage.ts`、`lib/scoreboard/match-slots.ts` 的開發者 `console.warn`；`lib/scoreboard/missing-player.ts` 的儲存佔位值）。
- 既有 E2E `tests/e2e/recording/i18n-leave.spec.ts` 的中文選取器改為 en.json 的值（L1 寫它時錄影 UI 尚未翻譯）。
- 新增英文介面 E2E（`i18n` project）與英文錄影 E2E（`recording` project，需要假攝影機），含手機直向、專注模式、綁定模式的零捲動與錄影直向精簡版面不溢出；只寫不跑，標「E2E 驗收（合併前 gate）」。
- 不在本棒：`lib/matchmaker/scoreboard-binding.ts` 的 `TARGET_SCORE_LOCKED_REASON`（唯一使用者是對戰頁 `RoundControls`，L5 改為顯示自己的翻譯；依 Wave 3 裁定該檔由 L5 列為允許清單逐檔永久項目），詳見 design D6。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`：MODIFIED「client 元件只收到所需的 namespace」——依 Wave 3 裁定（L4 第一個合併）本文改為只寫原則、各範圍清單移到新 Scenario「登記的範圍」，其中 `scoreboard` 範圍改為 `sync`、`scoreboard`、`recording`；另加兩個 Scenario（計分板範圍的成員、翻譯只序列化進計分板頁）；主 spec 原有 Scenario 逐字保留。其餘 i18n Requirement 不動（允許清單收窄與 key 範式沿用既有條文）。
- `scoreboard`：ADDED「計分板英文語系呈現」「計分板英文介面的版面」「已離開名單的球員依語系顯示」三條 Requirement；既有中文行為與驗收不變。
- `scoreboard-recording`：ADDED「錄影介面英文語系呈現」「英文字幕檔」「錄影懸浮框英文版面不溢出」三條 Requirement；既有中文字幕格式、支援偵測文案與驗收不變。

## Impact

- 程式碼（`nextjs-pickball/`）：`components/scoreboard/**`、`hooks/useRecordingSession.ts`、`lib/scoreboard/recording/{captions,support}.ts`、新增 `lib/scoreboard/missing-player.ts`、`lib/matchmaker/scoreboard-binding.ts`（佔位常數改為匯入）、`i18n/message-descriptor.ts`、`i18n/client-namespaces.ts`、`i18n/hardcoded-han-allowlist.ts`、`messages/*.json`、`tests/zh-text/`（新增 `captions.ts`、`recording-support.ts`）、`nextjs-pickball/CLAUDE.md` 多語系段。
- 不動：`app/[locale]/scoreboard/page.tsx`（已用 `CLIENT_NAMESPACES.scoreboard`，登記表一改就生效）、`hooks/useLeaveConfirm.ts`、`lib/scoreboard/recording/navigation-guard.ts`（L1 已處理 `/en`）、`lib/matchmaker/**` 的其他檔、後端、核心套件、D1 schema。
- 資料：LocalStorage `scoreboard:matches:v1`、`scoreboard:state:v1` 與 D1 計分板槽的形狀與值皆不變，零遷移。
- 依賴：無新套件。
- 與其他棒的重疊：`messages/*.json`、`i18n/client-namespaces.ts`、`i18n/hardcoded-han-allowlist.ts`、`i18n/message-descriptor.ts`、`nextjs-pickball/CLAUDE.md` 為各棒共同修改點，依 runbook 的合併順序（L4 最先）處理；i18n「client 元件只收到所需的 namespace」由本棒改為本文只寫原則、範圍清單移到 Scenario，細節見 design 的 Open Questions。
