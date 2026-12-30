# Proposal: save-large-recordings

## Why

使用者的朋友用 iPhone 錄了 7 分鐘（194 MB）與 13 分鐘的影片，按「存影片」都沒有反應，影片存不下來。Safari 與 Chrome 都一樣。

2026-12-30 以同一套引擎（macOS 27.3 內建的 WebKit）在正式站重現：檔案超過 100 MiB 時，新版 Safari 讀不到完整的檔案，分享會以 `AbortError` 失敗；程式把 `AbortError` 一律當成使用者按了取消，所以畫面沒有任何變化，也沒有其他存檔方式。依這支手機的碼率，錄超過約 3 分 50 秒就會遇到，等於每一局都存不了。

## What Changes

- 瀏覽器讀不到影片而分享失敗時，自動改為下載。
- 影片超過 300 MB 時不嘗試分享，直接下載。
- 取消分享後說明還沒存檔，並多一顆「下載影片」按鈕；分享選單沒有出現時也能用。
- 在手機以下載存檔後，說明影片在哪裡、怎麼放進「照片」。
- 下載的影片標成一般檔案，避免 iPhone 直接在目前分頁打開而把計分板換掉。
- 影片資料已被瀏覽器清掉時據實說明，不再存下空檔案。
- 存檔結果隨影片記在工作階段：離開計分板再回來仍看得到，也不會套用到下一段影片。
- 存檔畫面的按鈕改為並排，手機橫放時不會被導覽列蓋住。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：改變錄影的碼率、時間上限或存放方式；讓超過 100 MiB 的影片在新版 Safari 也能直接分享（見 design 的 D5）。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `scoreboard-recording`：ADDED「存影片後說明結果」「存影片後提供下載影片」；MODIFIED「停止後存檔」「防止跳離與中斷處理」（後者只補上資料遺失的例外）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`lib/scoreboard/recording/save-video.ts`、`lib/scoreboard/recording/session-store.ts`、`components/scoreboard/recording/RecordingPanel.tsx`、`components/scoreboard/recording/build-save-video-deps.ts`、`messages/zh-TW.json`、`messages/en.json`
- **測試**：新增 `components/scoreboard/recording/build-save-video-deps.test.ts`；更新 `lib/scoreboard/recording/save-video.test.ts`、`lib/scoreboard/recording/session-store.test.ts`、`components/scoreboard/Scoreboard.test.tsx`、`components/scoreboard/Scoreboard.locale-switch.test.tsx`、`components/scoreboard/recording/RecordingPanel.test.tsx`、`components/scoreboard/recording/RecordingPanel.en.test.tsx`、`tests/e2e/recording/scoreboard-recording.spec.ts`
- **連帶**：今日戰報與個人戰績的圖片也用 `saveVideo`，圖片很小，行為不變
- **文件**：`CLAUDE.md` 的錄影段落
- **不動**：後端、核心套件、錄影與字幕的流程
