# Proposal: add-scoreboard-recording

## Why

在場邊只用一支手機時，現在必須在相機 App 和計分板之間來回切換才能同時拍比賽與計分，錄下來的影片也無從對照每一分發生在哪個時間點。讓計分板頁面本身就能錄影，並另外輸出比分字幕檔，剪片時匯入字幕就能看到每個時間點的比分。

## What Changes

- `/scoreboard` 的 ActionBar 新增「錄影」按鈕：一般模式與專注模式都看得到（專注模式不渲染設定列，入口若放設定列就會在專注模式消失）。按下後開啟**可拖曳、可收合成膠囊列**的相機預覽懸浮框，預設使用後鏡頭並錄現場聲音
- 錄的是**鏡頭原始畫面**，比分不燒進影片；計分板版面與計分操作維持原樣
- 畫質可選 720p 或 1080p：預設 720p、記住上次選擇（localStorage）、錄影中鎖定；相機給不到所選畫質時以實際解析度為準並顯示
- 錄影時間上限依實際畫質：720p 20 分鐘、1080p 15 分鐘；到上限前 2 分鐘提示，時間到自動停止
- 錄影期間記錄每次計分狀態變化（得分、換發、Undo、重置），停止後可下載 **SRT 比分字幕檔**，檔名與影片相同
- 停止後的存檔流程：
  - 影片優先以 Web Share 分享（iPhone 可存到「照片」），不支援或分享失敗時改為下載
  - SRT 一律下載
  - 放棄影片須二次確認
  - 成果尚未存檔或放棄前，不能開始下一段錄影
- 防止跳離後找不到影片：
  - 開始錄影前提示「錄影中請勿切換 App 或鎖定螢幕」，並以 Screen Wake Lock 保持螢幕常亮（不支援時提示改手動調整自動鎖定）
  - 錄影中與「已停止但影片未存檔」時，點站內連結會先跳確認框；重新整理或關閉分頁以 `beforeunload` 盡力攔截
  - 以站內導航離開計分板時（含手機返回手勢），錄影自動停止、成果保留在頁面記憶體中，回到 `/scoreboard` 即可存檔
  - 頁面被切到背景（切換 App、鎖定螢幕）或相機被系統中斷時停止錄影，回到頁面後告知錄影已中斷、已錄到的部分仍可存檔
- 比賽結束對話框：錄影中多顯示「錄影仍在進行中」與「停止錄影並存檔」按鈕；**比賽結束不自動停止錄影**，按「再來一局」後錄影與字幕繼續
- 瀏覽器不支援錄影（非 HTTPS、沒有相機 API 或沒有 MediaRecorder）時，「錄影」按鈕照常顯示，按下後由懸浮框說明原因與改用方式。按鈕不改成停用：ActionBar 只有一列，放不下停用時的說明文字
- E2E 新增第七個 Playwright project `recording`（Desktop Chrome，搭配假攝影機與假麥克風），錄影 spec 只在此 project 執行

### 明確不做

- 比分燒進影片（canvas 合成）、IndexedDB 分段備份、上傳到雲端、球員站位推算、兩支手機協作
- 字幕不含球員姓名（一律「我方」／「對方」，與計分板面板一致）
- 不改計分規則、reducer、`ScoreboardState` schema、後端與核心套件；不新增 npm 相依；無 migration
- iPhone 真機驗證由使用者自行執行，不列為合併前的必要條件（tasks 附手動檢查清單）

## Capabilities

### New Capabilities

- `scoreboard-recording`：計分板錄影的入口與支援偵測、相機預覽懸浮框、畫質與時間上限、比分字幕檔、存檔流程、防止跳離與中斷處理

### Modified Capabilities

- `scoreboard`：MODIFIED「比賽結束對話框的動作」——錄影中顯示「錄影仍在進行中」與「停止錄影並存檔」；比賽結束不自動停止錄影
- `pickleball-guide-page`：MODIFIED「互動行為由三支 hooks 提供且各有 smoke test」——`nextjs-pickball/hooks/` 歸屬清單加入 `useRecordingSession`、`useLeaveConfirm`、`useDraggablePosition`（歸 scoreboard-recording）
- `dev-workflow`：ADDED「錄影 E2E 以假攝影機 project 執行」——第七個 project `recording` 的設定與隔離規則

## Impact

- **前端產品程式碼**：
  - 新增 `nextjs-pickball/lib/scoreboard/recording/`：純邏輯（畫質與上限、錄影格式選擇、字幕產生、檔名、狀態轉換、站內連結攔截判定、拖曳邊界、支援偵測）、畫質偏好的 localStorage 讀寫，以及錄影工作階段 store（模組層級，不隨元件卸載而遺失）
  - 新增 hooks：`nextjs-pickball/hooks/useRecordingSession.ts`、`useLeaveConfirm.ts`、`useDraggablePosition.ts`
  - 新增元件 `nextjs-pickball/components/scoreboard/recording/`（懸浮框、離開確認框）
  - 修改 `nextjs-pickball/components/scoreboard/{ActionBar,GameOverDialog,Scoreboard}.tsx`、`nextjs-pickball/lib/scoreboard/storage-keys.ts`（新增畫質偏好 key）
- **測試**：
  - 新增上述 lib 模組與三支 hook 的單元測試；`GameOverDialog.test.tsx` 新增 it（既有 it 不改）
  - 新增 `nextjs-pickball/tests/e2e/recording/` spec；修改 `nextjs-pickball/playwright.config.ts`（新增 `recording` project，既有六個 project 不動）
  - `hooks/hooksInventory.test.ts` 不改，會因新 hook 未列入主 spec 而轉紅，作為 RED；經 tasks 明文授權，把歸屬清單那一句同步進主 spec 後轉綠（前例：commit `f46b053`）
- **文件**：`nextjs-pickball/CLAUDE.md`（架構總覽 `/scoreboard`、測試架構第七個 project、hooks 歸屬、目錄約定的 `lib/scoreboard/recording/`）
- **不改**：`hono-pickball/**`、`packages/pickball-core/**`、`ScoreboardState` 與 reducer、雲端同步、`docs/**`
- **相依**：不新增。**migration**：無。新增的 localStorage key 只存畫質偏好，不納入資料匯出入與雲端同步
- **使用者可見**：計分板 ActionBar 多一顆「錄影」；首次使用時瀏覽器會詢問相機與麥克風權限；錄影中離開頁面會被提醒
- **外部限制**：相機只能在 HTTPS（或 localhost）下使用；iPhone Safari 的實際行為（mp4 格式、存到「照片」、Wake Lock、背景中斷、長時間錄影的記憶體）只能用真機確認
