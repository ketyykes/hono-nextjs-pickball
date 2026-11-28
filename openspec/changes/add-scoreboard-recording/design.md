# Design: add-scoreboard-recording

## Context

- 計分板（`/scoreboard`）是鎖高（`h-dvh` + `overflow-hidden`）的單頁介面：設定列、兩個 TeamPanel、ActionBar，專注模式下隱藏 navbar 與設定列、ActionBar 收為浮動膠囊。狀態來自 `useScoreboardStore`（訪客 localStorage、登入走雲端），計分規則在 `@pickball/core/scoreboard/{rules,reducer}`。
- `Scoreboard.tsx` 已用「previous render state」pattern 監看 state 轉換（`deriveRallyFeedback`），錄影層可用同一類方式取得每次計分狀態變化，不必動核心。
- 使用情境是**只有一支手機**：拿著手機邊拍邊計分。iPhone Safari 是主要目標，但本 repo 的自動化測試只能用 Chromium 的假攝影機，iOS 行為由使用者真機驗證。
- 專案慣例與限制：不新增 npm 相依；瀏覽器 API 只能在函式內呼叫（OpenNext prerender 在 workerd 執行）；`localStorage` 讀寫放 `lib/`、`Blob`／`<a download>` 樣板放元件層；介面文字不得含 emoji；新增 hook 要同步 `pickleball-guide-page` 的歸屬清單（`hooksInventory.test.ts` 讀主 spec）；happy-dom 20.10.2 沒有 `MediaRecorder`、`getUserMedia`、`wakeLock`、`navigator.share`，但有 `PointerEvent` 與 `setPointerCapture`（已查證）。

## Goals

- 在計分板頁面內錄影，計分板版面與計分操作不變
- 錄影結束後能把影片存到手機，並取得與影片同名的 SRT 比分字幕檔
- 盡量避免「不小心離開而找不到影片」：能攔截的攔截，攔截不了的（返回手勢）保留成果
- 每段錄影有可調整的時間上限，降低手機記憶體不足而整段遺失的機率

## Non-Goals

- 比分燒進影片（canvas 合成）、IndexedDB／OPFS 分段備份、上傳雲端
- 球員站位推算、字幕帶球員姓名、兩支手機協作
- 修改核心套件、後端、`ScoreboardState` schema 或雲端同步
- 以 Playwright WebKit 模擬 iPhone Safari

## Decisions

### Decision: 錄鏡頭原始畫面，比分另以 SRT 輸出

**Choice**：`MediaRecorder` 直接錄 `getUserMedia` 的串流；比分不進影片，改在錄影層記錄時間軸，停止後產生 SRT。

**Rationale**：不需要每格重畫 canvas，iPhone 上相容性最好、發熱與耗電最低；剪片軟體（剪映／CapCut、Premiere、DaVinci、VLC）都能匯入 SRT。將來要燒錄比分時，只要把錄影來源換成 canvas 串流，介面與字幕都不必改。

**Alternatives considered**：
- canvas 合成（`drawImage` + 比分條 + `captureStream`）：iPhone Safari 支援度需實測，且每格重畫耗電；使用者決定第一版不做
- html2canvas 或錄 DOM：瀏覽器無法錄指定 DOM 節點；每格轉圖太慢
- VTT：剪映／CapCut 不一定能匯入，使用者選 SRT

### Decision: 入口放 ActionBar，不支援時照常可按

**Choice**：ActionBar 在 Undo、重置後加一顆「錄影」；不支援錄影時按下會開啟懸浮框說明原因。

**Rationale**：專注模式不渲染設定列，但 ActionBar 兩種模式都在。拿手機錄影時最可能開專注模式，入口必須在那時也找得到。ActionBar 只有一列，沒有空間放停用說明；改成按下後在懸浮框說明，既不隱藏功能，也不撐高鎖高版面。

**Alternatives considered**：
- 放設定列（探索階段的初稿）：專注模式下消失
- 停用按鈕並在旁邊顯示說明（`visual-export` 的做法）：在 320～390px 寬時 ActionBar 放不下說明文字，會撐高版面
- 獨立的浮動按鈕：與專注模式的退出鈕、ActionBar 膠囊搶位置

### Decision: 錄影工作階段為模組層級 store

**Choice**：`lib/scoreboard/recording/session-store.ts` 匯出 `createRecordingSession(deps)` 工廠，延遲建立的單一實例 `getRecordingSession()` 放在 `browser-deps.ts`（它需要真實 deps，放在 store 會讓純邏輯檔依賴例外層）；React 端以 `useSyncExternalStore` 訂閱（`hooks/useRecordingSession.ts`）。store 持有相機串流、`MediaRecorder`、資料片段、字幕時間軸、計時器、成果、`beforeunload` 註冊與懸浮框收合狀態；瀏覽器 API 經 `deps` 注入。

**Rationale**：
- 返回手勢與站內導航會卸載計分板，若狀態放在元件裡，影片會跟著消失；模組層級的物件在站內導航時仍存在，回到 `/scoreboard` 就能存檔
- 上限計時與 `beforeunload` 必須在懸浮框沒渲染時（同步提示取代畫面、離開計分板後）仍有效
- `deps` 注入讓狀態轉換可以在 happy-dom 以假物件做 TDD

**Alternatives considered**：
- 元件 state（`useState`／`useReducer`）：卸載即遺失，返回手勢無解
- 在 `app/layout.tsx` 掛 Context provider：跨路由存活同樣可行，但會把錄影狀態帶進全站 render 樹，且版面檔屬入口與配置例外層，不利 TDD
- 用 history trap（`pushState` 假紀錄攔 `popstate`）擋返回手勢：會干擾 App Router 自己的 history 管理，且仍擋不住關閉分頁；保留成果比阻止離開更可靠

**store 對外介面**（名稱供實作參考，測試以行為為準）：
- 快照：`phase`（`closed`、`unsupported`、`opening`、`preview`、`error`、`recording`、`stopping`、`result`）、`support`、`quality`（所選）、`actual`（`{ width, height }` 或 `null`）、`tier`（實際級距）、`errorKind`、`startedAt`、`limitMs`、`warned`、`collapsed`、`result`（`{ blob, mimeType, extension, baseName, durationMs, sizeBytes, srt, stopReason, videoSaved }` 或 `null`）、`stream`
- 動作：`openPanel()`、`closeCamera()`、`setQuality(q)`、`start(caption)`、`recordCaption(caption)`、`stop(reason)`、`leavePage()`、`markVideoSaved()`、`discard()`、`finishResult()`、`setCollapsed(b)`、`retry()`
- `stop` 先呼叫 `recorder.stop()`，等 `stop` 事件、組好成果後才停止軌道（`leavePage` 亦同）；`start` 以 `recorder.start(1000)` 每秒切片，中斷時已錄部分不會全在最後一刻才產生

### Decision: 一局一段、只放記憶體，上限依實際畫質級距

**Choice**：資料片段放記憶體，停止時組成一個 Blob。上限 720p 20 分鐘、1080p 15 分鐘，上限前 2 分鐘提示，時間到自動停止。碼率 720p 2 Mbps、1080p 4 Mbps。上限與碼率依 `getSettings()` 的實際解析度短邊決定級距，常數集中在 `quality.ts`。

**Rationale**：最大檔案約 300MB（720p）／450MB（1080p）。iPhone 能承受多大要實測，常數集中後只要改一處。用實際級距是因為相機可能給不到 1080p，若照所選畫質用 4 Mbps 錄 720p，檔案會白白變大、上限也被縮短。

**Alternatives considered**：
- IndexedDB 分段寫入：救回流程、殘留清理、截斷檔播放、測試基礎建設都要另做，且在 iPhone 上能否避免記憶體問題仍不確定（探索階段已與使用者討論，延後）
- 兩種畫質同一上限：1080p 最大約 600MB，風險最高（使用者選 15 分鐘）
- 依所選畫質決定上限：相機降級時檔案與上限不合理

### Decision: 字幕時間軸由錄影層記錄，不改核心

**Choice**：`useRecordingSession(state)` 在錄影中偵測 `state` 參考變化，以 `describeScoreCaption(state)` 產生文字後呼叫 `recordCaption`；store 以「`deps.now()` − 開始時間」記錄毫秒數。停止時以 `buildCaptionCues` 合併與裁切，再用 `serializeSrt` 序列化。

**Rationale**：`history` 只有勝方、沒有時間，Undo 也會改寫它；監看結果狀態能同時涵蓋得分、換發、Undo、重置與比賽結束。核心與雲端資料完全不動。

**Alternatives considered**：
- 在 `ScoreEvent` 加時間戳：動到前後端共用 schema、localStorage 與 D1 的向後相容
- 只記 `RALLY_WON`：漏掉 Undo 與重置，字幕會和畫面不一致

**SRT 細節**：LF 換行、UTF-8 不加 BOM。依據：現代剪輯軟體都接受；BOM 會讓部分解析器把第一個序號讀成亂碼。若使用者匯入剪映後中文亂碼，再改為加 BOM（記入 Open Questions）。

### Decision: 站內連結以 document 捕獲階段攔截

**Choice**：`useLeaveConfirm({ active, onNavigate })` 在 `active` 時於 `document` 註冊 capture 階段的 `click` listener，以純函式 `shouldConfirmLeave` 判斷；需要確認時呼叫 `preventDefault()` 與 `stopPropagation()`，開啟 AlertDialog，選「仍要離開」後呼叫 `onNavigate(url)`（同源用 `router.push`，跨源用 `location.assign`）。

**Rationale**：React 的事件 listener 掛在 root container，`document` 的捕獲階段先於它執行，能在 Next `<Link>` 的 onClick 之前攔下；一個 listener 就涵蓋 navbar、設定列與比賽結束對話框的「返回對戰」、`MatchBindingNotice` 等所有連結，不必逐一包裝。

**Alternatives considered**：
- 逐一包裝連結元件：navbar 屬 `site-navbar` capability，要改的檔案多且容易漏
- App Router 的路由事件：App Router 沒有可取消導航的 API

### Decision: 頁面切到背景時主動停止

**Choice**：錄影中收到 `visibilitychange`（hidden）或影像軌 `ended`，立即停止並保留成果（`interrupted`）。

**Rationale**：iPhone 切換 App 或鎖定螢幕時會停掉相機，繼續「錄」只會得到凍結或黑畫面，還可能讓錄影器進入不明狀態。主動停止可以確定已錄的部分能存檔，回來時也能明確告知。

**Alternatives considered**：
- `pause()`／`resume()`：回來時要重新取得相機，iOS 上串流可能已失效，行為不一致
- 不處理：結果不可預期

### Decision: 影片優先分享，字幕一律下載

**Choice**：`saveVideo(file, deps)` 先檢查 `canShare({ files })` 再分享；`AbortError` 視為使用者取消；其他失敗或無法分享時下載。SRT 一律下載。

**Rationale**：iPhone 上 `<a download>` 只會存到「檔案」App，分享選單才有「儲存影片」到「照片」。SRT 存到「照片」沒有意義，而 Android 的分享選單常沒有「存到下載」。

**Alternatives considered**：
- 一律下載：iPhone 使用者得自己從「檔案」轉存到「照片」
- 影片與字幕一起分享：iOS 混合檔案時只剩「儲存到檔案」

### Decision: 畫質偏好存 localStorage

**Choice**：key `scoreboard:recording-quality:v1` 加進 `lib/scoreboard/storage-keys.ts`（同步更新該檔頭註解的 key 數量），讀寫放 `lib/scoreboard/recording/quality-storage.ts`，無效值視為 720p。

**Rationale**：符合 localStorage 讀寫放 `lib/` 的慣例；只是介面偏好，不屬使用者資料，不進資料匯出入與雲端同步。

**Alternatives considered**：每次預設 720p（使用者要求記住上次選擇）；存進雲端（不值得為偏好擴充 API）。

### Decision: E2E 另開第七個 project

**Choice**：`recording` project（Desktop Chrome + 假攝影機旗標 + 相機／麥克風權限），spec 放 `tests/e2e/recording/`。

**Rationale**：比照 `user-data` 的隔離方式，既有 project 一行不動；假裝置旗標只有 Chromium 認得。

**Alternatives considered**：放在 `tests/e2e/specs/` 並在檔內 `test.use({ launchOptions })`、其他瀏覽器 `test.skip`：Chromium 旗標會傳給 Firefox／WebKit，且每個 project 的 `--list` 數量都會變動。

### Decision: 拖曳以 Pointer Events 實作，邊界計算為純函式

**Choice**：`hooks/useDraggablePosition.ts` 處理 `pointerdown`、`pointermove`、`pointerup` 與 `setPointerCapture`，略過 `button`、`input`、`select`、`a`、`[role="radio"]` 上的按下；`lib/scoreboard/recording/drag-bounds.ts` 的 `clampPosition` 負責邊界；`resize` 與 `orientationchange` 時重新限制。

**Rationale**：Pointer Events 同時涵蓋滑鼠與觸控；happy-dom 有 `PointerEvent` 與 `setPointerCapture`，hook 可單元測試；邊界數學獨立後可用固定數字驗證。

**Alternatives considered**：Touch Events 加 Mouse Events 兩套（重複且易漏）；第三方拖曳套件（不新增相依）。

### Decision: 測試分層與例外層

**Choice**：
- 純函式（support、quality、quality-storage、mime-type、captions、file-name、save-video、navigation-guard、drag-bounds）：TDD
- `session-store.ts`：以假的 `getUserMedia`、`MediaRecorder`、軌道、計時器與 `window` 事件目標做 TDD
- 三支 hook：以 `vi.stubGlobal` 與假 store 做 TDD
- `RecordingPanel.tsx`：以 props（快照與動作）驅動，做元件測試；預設位置、真實錄影與下載交給 E2E
- `lib/scoreboard/recording/browser-deps.ts`（把真實 `navigator.mediaDevices`、`MediaRecorder`、`window`、`performance.now`、計時器包成 `deps`）列為**新例外層**：零分支的薄轉接，單元測試只會驗證「我呼叫了我寫的呼叫」，改以 E2E 驗收；比照 `scene-canvas.ts`，在檔頭與 `nextjs-pickball/CLAUDE.md` 的 TDD 例外清單記載理由
- `components/scoreboard/recording/downloadBlob.ts`：Blob 下載樣板，比照 `components/matchmaker/downloadTextFile.ts` 放元件層，於元件測試中 mock、由 E2E 驗收

**Rationale**：所有有分支的邏輯都能在 happy-dom 紅燈；真正碰硬體的只剩一層薄轉接。

**Alternatives considered**：安裝 MediaRecorder／IndexedDB 模擬套件（違反不新增相依，且假物件證明不了真瀏覽器行為）。

## 介面文案（實作以此為準）

| 位置 | 文字 |
|---|---|
| ActionBar 按鈕 | 可見文字「錄影」，`aria-label`「開啟錄影」 |
| 懸浮框 | `aria-label`「錄影」；收合「收合錄影視窗」、展開「展開錄影視窗」、「關閉相機」 |
| 畫質 | 群組名稱「畫質」，選項「720p」「1080p」 |
| 實際畫質 | 「實際畫質 {寬}×{高}」；降級「相機不支援 1080p，已改用 {寬}×{高}」 |
| 1080p 提示 | 「1080p 檔案約為 720p 的兩倍，長時間錄影較容易因記憶體不足而中斷」 |
| 錄影前提示 | 「錄影中請勿切換 App 或鎖定螢幕，否則錄影會中斷」 |
| 螢幕常亮不可用 | 「無法保持螢幕常亮，請暫時關閉手機的自動鎖定」 |
| 開始／停止 | 「開始錄影」「停止錄影」 |
| 錄影中 | 「錄影中 {mm:ss}／{mm:ss}」；接近上限「錄影將在 2 分鐘後自動停止」 |
| 存檔畫面 | 「錄影長度 {mm:ss} · 約 {N} MB」；按鈕「存影片」「下載字幕檔（SRT）」「放棄影片」；已存「影片已存檔」＋「完成」 |
| 停止原因 | 上限「已達錄影時間上限，已自動停止」；中斷「錄影已中斷（離開了此頁面或相機被系統停止），已錄到的部分仍可存檔」；離開「離開計分板時錄影已自動停止，已錄到的部分仍可存檔」 |
| 一次一段 | 「請先存檔或放棄這段影片，才能開始下一段」 |
| 放棄確認 | 標題「確定要放棄這段影片？」、說明「影片與字幕都會刪除，無法復原。」、按鈕「取消」「放棄影片」 |
| 相機錯誤 | 「無法使用相機或麥克風：請在瀏覽器的網站設定允許相機與麥克風後重試」／「找不到可用的相機」／「無法開啟相機，請重試」；按鈕「重試」 |
| 不支援 | 「錄影需要安全連線（https），請改用正式網址開啟」／「此瀏覽器不支援錄影，請改用 Safari 或 Chrome 開啟」 |
| 離開確認 | 標題「錄影尚未存檔」；錄影中說明「離開後錄影會停止。影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。」；未存檔說明「影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。」；按鈕「留在此頁」「仍要離開」 |
| 比賽結束對話框 | 「錄影仍在進行中」、按鈕「停止錄影並存檔」 |
| 字幕 | 見 spec「比分字幕檔」 |

錄影中的紅點用 CSS 圓點或 lucide 圖示，SHALL NOT 用 emoji；「×」（U+00D7）與「·」不在 emoji 守門範圍內。約略大小以 MB（1,000,000 位元組）四捨五入為整數。

## 模組配置

```
nextjs-pickball/
  lib/scoreboard/storage-keys.ts          + RECORDING_QUALITY_KEY
  lib/scoreboard/recording/
    support.ts            detectRecordingSupport(env) / 說明文案
    quality.ts            畫質常數、buildCameraConstraints、resolveQualityTier、上限與碼率
    quality-storage.ts    readRecordingQuality / writeRecordingQuality
    mime-type.ts          pickRecordingMimeType / extensionForMimeType
    captions.ts           describeScoreCaption / buildCaptionCues / formatSrtTimestamp / serializeSrt
    file-name.ts          buildRecordingBaseName(date)
    save-video.ts         saveVideo(file, deps)
    navigation-guard.ts   shouldConfirmLeave(click, currentHref)
    drag-bounds.ts        clampPosition(position, box, viewport)
    session-store.ts      createRecordingSession(deps)
    browser-deps.ts       真實瀏覽器 deps（例外層）/ getRecordingSession()
    network-free.test.ts  守門：不發網路請求
  hooks/useRecordingSession.ts   訂閱 store、記錄字幕、visibility、Wake Lock、卸載處理
  hooks/useLeaveConfirm.ts       站內連結攔截
  hooks/useDraggablePosition.ts  拖曳與邊界
  components/scoreboard/recording/
    RecordingPanel.tsx       懸浮框（預覽、畫質、錄影、存檔、說明）
    LeaveConfirmDialog.tsx   離開確認 AlertDialog
    downloadBlob.ts          Blob 下載樣板
  components/scoreboard/ActionBar.tsx      + 錄影按鈕（新 optional props）
  components/scoreboard/GameOverDialog.tsx + 錄影中提示與按鈕（新 optional props）
  components/scoreboard/Scoreboard.tsx     組合：useRecordingSession(state)、面板、離開確認
```

`Scoreboard.tsx` 的 `useRecordingSession(state)` 與 `useLeaveConfirm` MUST 在所有早退（`missing`、`isContentBlocked`）之前呼叫，維持 hook 順序；同步提示取代畫面時懸浮框不渲染，但錄影與計時照常。

## Risks / Trade-offs

- [Risk] iPhone 分頁承受不了 300～450MB 的記憶體 → Mitigation：上限與碼率集中為常數，使用者真機實測後調整；將來改 IndexedDB 不影響介面
- [Risk] iPhone Safari 的 `beforeunload` 不一定顯示提示 → Mitigation：站內導航保留成果；重新整理或關閉分頁仍會遺失，離開確認框的說明明講
- [Risk] Safari 以 1 秒切片錄出的 mp4 在部分播放器無法拖動進度 → Mitigation：真機檢查清單含「在照片 App 播放與拖動」；必要時改為不切片
- [Risk] Playwright 的 Chromium 不一定支援 mp4 → Mitigation：E2E 接受 `mp4` 或 `webm`，只驗證檔名一致與大小大於 0
- [Risk] 以 JavaScript 導航（非 `<a>`）的動作不會被攔截 → Mitigation：計分板頁面的導航都是連結；登出等整頁導航由 `beforeunload` 處理；成果在站內導航時保留
- [Risk] 字幕時間以 `performance.now()` 計算，與影片時間軸可能差幾百毫秒 → Mitigation：可接受（對照比分用）；真機檢查清單含「匯入剪映對時」
- [Risk] ActionBar 多一顆按鈕，窄螢幕下版面吃緊 → Mitigation：重跑既有 `scoreboard.spec.ts` 的多 viewport 零捲動與不重疊 test；ActionBar 只加按鈕不改既有按鈕
- [Risk] 新 hook 讓 `hooksInventory.test.ts` 在 apply 期間轉紅 → Mitigation：tasks 明文授權把 delta 的歸屬清單句子同步進主 spec（前例 `f46b053`），只動那一句
- [Risk] 錄影中旋轉手機，iPhone 錄出的方向異常 → Mitigation：無程式緩解，真機檢查清單列入；計分板本來就建議橫向
- [Risk] 懸浮框預設位置在某些視窗仍遮住按鈕 → Mitigation：E2E 以兩種視窗驗證不重疊；實作無法同時滿足時 escalate，不得放寬驗收

## Migration Plan

無資料 migration。新增的 localStorage key 只在使用者選擇畫質時寫入。回滾：revert merge commit 即可；殘留的 `scoreboard:recording-quality:v1` 不會被任何程式讀取，無害。

## Open Questions

- SRT 是否需要 UTF-8 BOM：預設不加；使用者匯入剪映後若中文亂碼，另開 change 改為加 BOM
- 上限與碼率（20／15 分鐘、2／4 Mbps）待使用者 iPhone 實測後決定是否調整
- （tasks 1.2，2026-11-28）對齊 main：兩個 MODIFIED Requirement 與主 spec 的差異只有本 change 刻意新增處（`scoreboard` 加錄影段落、實作位置補述與四個 Scenario；`pickleball-guide-page` 歸屬清單加三支 hook），主 spec 未被其他 change 改動。happy-dom 仍為 20.10.2，`lib/` 內仍無 `MediaRecorder`、`mediaDevices`、`wakeLock`、`share(`。
- （tasks 1.2）`openspec validate --strict` 以 exit 1 失敗，原因只有 7 則「Requirement text is very long (>500 characters)」WARNING、零 ERROR；同一規則讓主 spec 22 份中 21 份 `--strict` 失敗（`openspec validate --specs --strict`），屬 openspec 1.17.0 新規則下的全專案既有狀態。本 change 不為此改寫 Requirement 內文（會偏離已定稿的 spec 與 test-plan 錨點），C10 改以非 strict 通過且 strict 只有此類 WARNING 為準；是否全專案拆短 Requirement 另開 change 決定。
- （tasks 4.5 Stage 1）spec「放棄影片後清除成果」原 GIVEN 寫「相機仍開啟」，與 design「組好成果後才停止軌道」矛盾；coordinator 裁定保留停止即釋放相機（隱私、耗電、與「離開計分板釋放相機」一致），GIVEN／THEN 改為停止時已釋放、放棄後重新開啟相機回到預覽。iPhone 是否因此重複詢問權限列入 §9。
- （tasks 6.10 Stage 2，2026-11-29 使用者裁定）直向 390×844 的懸浮框預設位置在專注模式與畫質 1080p 時會遮住我方贏球鈕，違反 spec「預設位置不與兩顆贏這球按鈕重疊」；原 E2E 只測一般模式加 720p 而未擋下。使用者選擇「直向改精簡版面」（影片壓矮、畫質與開始鈕同列、提示精簡），並授權在既有 E2E「開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕」內補測專注模式與 1080p（不新增 test 名稱、驗收不放寬）。
- （tasks 8.8 Final Code Review）同步 `load-failed` 提示文案為「無法載入雲端資料，請重新整理頁面」，若此時有未存檔的錄影，照做會遺失影片（只有 `beforeunload` 提示，iPhone 不保證顯示）。本 change 不改同步提示文案（屬既有 capability，擴大範圍）；不遺失的路徑是以站內連結離開（會出現離開確認）再回到計分板重新載入。若真機或使用回報顯示此情境常見，另開 change 評估在提示畫面也渲染懸浮框或調整文案。
