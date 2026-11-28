# Test Plan: add-scoreboard-recording

> **RED-phase 承諾書**。只寫「先寫哪些測試、斷言什麼、為什麼先寫」，不寫實作邏輯。
>
> Tier：`unit`（前端 Vitest＋happy-dom）；`e2e`（Playwright；錄影 spec 只在第七個 project `recording` 執行，Desktop Chrome＋假攝影機）。
>
> **it／test 名稱 MUST 與 delta spec 的「驗收」錨點逐字一致。**
>
> **happy-dom 沒有的 API**（已查證 20.10.2）：`MediaRecorder`、`navigator.mediaDevices`、`navigator.wakeLock`、`navigator.share`。測試一律以注入的假物件（store 的 `deps`）或 `vi.stubGlobal` 提供，SHALL NOT 安裝模擬套件。`PointerEvent` 與 `setPointerCapture` 為 happy-dom 內建。
>
> **新模組的 RED**：同一個新模組的所有 it 在同一個 RED commit 寫完，模組不存在時以「無法解析 import」紅燈（真紅；以 `git show <RED>^:<模組路徑>` 不存在佐證）。
>
> **授權改寫的既有測試**：無。`GameOverDialog.test.tsx` 只新增 it，既有 it 的名稱、斷言與 setup 一律不改。
>
> **既有守衛轉紅（非偽造）**：`nextjs-pickball/hooks/hooksInventory.test.ts` 不改。新增三支 hook 後，因主 spec 歸屬清單尚未列入而真的轉紅；經 tasks 明文授權把 delta 的那一句同步進主 spec 後轉綠（前例 commit `f46b053`）。
>
> **regression guard（加入即綠，誠實標註，不偽造紅燈）**：
> - 「未錄影時不顯示錄影提示」：目前對話框本來就沒有錄影文字，寫下即綠；守的是 GREEN 不得在未錄影時顯示
> - 「錄影相關模組不發出任何網路請求」：在錄影模組都建立後才寫（空目錄掃描沒有意義）；須斷言掃描到的檔案數大於 0，防止空轉
> - 既有 `app/emojiFree.test.ts`、`scoreboard.spec.ts`（多 viewport 零捲動、按鈕不重疊、專注模式）、`scoreboard-binding.spec.ts`：不改，作為回歸
>
> **不列 Tier 的驗證**：iPhone 真機檢查清單（tasks §8）由使用者執行，不屬自動化測試、不阻擋合併。

## scoreboard-recording

### Requirement: 錄影入口與支援偵測

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `非安全連線時判定為不支援並說明需改用 HTTPS`（`support.test.ts`） | 非安全連線時判定為不支援並說明需改用 HTTPS | `isSecureContext: false`＋API 齊全 → `insecure-context`，說明文字逐字相符 | 判定順序的第一條；真紅（模組不存在） | unit |
| `缺少相機 API 或 MediaRecorder 時判定為瀏覽器不支援`（`support.test.ts`） | 缺少相機 API 或 MediaRecorder 時判定為瀏覽器不支援 | 缺 `getUserMedia` → `unsupported-browser`；缺 `MediaRecorder` → `unsupported-browser` | 邊界：LINE 等內嵌瀏覽器 | unit |
| `安全連線且相機 API 與 MediaRecorder 皆可用時判定為支援`（`support.test.ts`） | 安全連線且相機 API 與 MediaRecorder 皆可用時判定為支援 | 齊全 → `supported` | golden path | unit |
| `不支援錄影時懸浮框說明原因且不提供開始錄影`（`RecordingPanel.test.tsx`） | 不支援錄影時懸浮框說明原因且不提供開始錄影 | 快照 `phase: unsupported`、`support: unsupported-browser` → 文案可見、無「開始錄影」按鈕、`openPanel` 以外的相機動作未被呼叫 | 不支援時按鈕不停用，懸浮框是唯一說明出口；真紅（元件不存在） | unit |
| `一般模式與專注模式都能由 ActionBar 開啟錄影懸浮框`（`scoreboard-recording.spec.ts`） | 一般模式與專注模式都能由 ActionBar 開啟錄影懸浮框 | 兩種模式按「開啟錄影」→ region「錄影」可見、`video` 可見、按鈕 `aria-expanded="true"` | 入口位置的唯一 E2E 鎖定點；真紅（按鈕不存在） | e2e |

### Requirement: 相機預覽懸浮框

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `開啟相機時以後鏡頭與所選畫質要求影像並同時要求聲音`（`session-store.test.ts`） | 開啟相機時以後鏡頭與所選畫質要求影像並同時要求聲音 | 假 `getUserMedia` 收到 `facingMode: { ideal: "environment" }`、`width: { ideal: 1280 }`、`height: { ideal: 720 }`、`audio: true`；`phase` 變為 `preview` | golden path；`exact` 會讓沒有後鏡頭的裝置失敗 | unit |
| `相機權限被拒時回報 permission-denied 且不建立錄影`（`session-store.test.ts`） | 相機權限被拒時回報 permission-denied 且不建立錄影 | `getUserMedia` 以 `NotAllowedError` 拒絕 → `phase: error`、`errorKind: permission-denied`，假 `MediaRecorder` 建構次數 0 | 首次使用最常見的失敗 | unit |
| `關閉相機時停止所有媒體軌道`（`session-store.test.ts`） | 關閉相機時停止所有媒體軌道 | 影像軌與聲音軌的 `stop` 各被呼叫一次，`phase: closed` | 相機指示燈不熄是隱私問題 | unit |
| `拖曳位置限制在視窗內`（`drag-bounds.test.ts`） | 拖曳位置限制在視窗內 | 390×844、200×120：(-50,900)→(0,724)、(300,10)→(190,10)、(100,400)→(100,400) | 邊界數學的字面值鎖定 | unit |
| `按住空白處拖曳會移動懸浮框，按在按鈕上不會開始拖曳`（`useDraggablePosition.test.tsx`） | 按住空白處拖曳會移動懸浮框，按在按鈕上不會開始拖曳 | 空白處 down＋move(40,30) → 位置位移 (40,30)、`setPointerCapture` 被呼叫；按鈕上 down＋move → 位置不變 | 拖曳與按鈕互相干擾會讓計分誤觸 | unit |
| `視窗尺寸改變時重新限制位置`（`useDraggablePosition.test.tsx`） | 視窗尺寸改變時重新限制位置 | 縮小 `innerWidth`／`innerHeight` 並 dispatch `resize` → 位置落在新邊界內；視窗不變而懸浮框自身變高（假 ResizeObserver 觸發 callback）→ 位置同樣被重新限制（Final Code Review 追加） | 手機轉向後懸浮框不可跑出畫面 | unit |
| `提示畫面取代計分板時，未存檔的錄影仍會攔下站內連結並顯示離開確認`（`components/scoreboard/Scoreboard.test.tsx`） | 提示畫面取代計分板時，未存檔的錄影仍會攔下站內連結並顯示離開確認 | 場次失效（`missing`）與同步 `loading` 兩種提示畫面下點站內連結 → 出現「錄影尚未存檔」alertdialog，按「仍要離開」才導向 | 提示畫面取代計分板時連結被攔下卻無確認框可回應（Final Code Review 追加） | unit |
| `開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕`（`scoreboard-recording.spec.ts`） | 開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕 | 1280×720 與 390×844 各開一次：懸浮框 boundingBox 與兩顆「贏這一球」按鈕不相交、完整在視窗內；計算後 `z-index` < 50 | 預設位置只能在真實版面驗證；真紅 | e2e |
| `懸浮框可拖曳、收合，且不會被拖出畫面`（`scoreboard-recording.spec.ts`） | 懸浮框可拖曳、收合，且不會被拖出畫面 | `mouse` 拖到視窗外 → boundingBox 仍在視窗內；收合 → `video` 不可見；展開 → 可見 | 真實 Pointer Events 路徑；真紅 | e2e |

### Requirement: 錄影畫質選擇

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `未存過或存了無效值時畫質預設為 720p`（`quality-storage.test.ts`） | 未存過或存了無效值時畫質預設為 720p | 無 key → `720p`；值為 `"4k"` → `720p` | 預設值與損毀資料容錯 | unit |
| `寫入的畫質會在下次讀取時取回`（`quality-storage.test.ts`） | 寫入的畫質會在下次讀取時取回 | 寫 `1080p` 後讀 → `1080p`；`localStorage.getItem("scoreboard:recording-quality:v1")` 非 null | 「記住上次選擇」的唯一鎖定點；key 字面值在此鎖定 | unit |
| `依實際解析度的短邊判定畫質級距`（`quality.test.ts`） | 依實際解析度的短邊判定畫質級距 | 1920×1080→1080p、1080×1920→1080p、1280×720→720p、缺寬高（所選 1080p）→1080p | 直向手機的寬高對調是常見陷阱 | unit |
| `預覽中切換畫質會以新畫質重新開啟相機，錄影中不可切換`（`session-store.test.ts`） | 預覽中切換畫質會以新畫質重新開啟相機，錄影中不可切換 | 切 1080p → 舊軌道停止、`getUserMedia` 以 1920／1080 再呼叫；錄影中切 720p → 被忽略，總呼叫 2 次 | 錄影中換串流會讓錄影器失效 | unit |
| `所選畫質高於實際畫質時顯示已改用的實際解析度`（`RecordingPanel.test.tsx`） | 所選畫質高於實際畫質時顯示已改用的實際解析度 | 快照 `quality: 1080p`、`actual: 1280×720` → 「實際畫質 1280×720」「相機不支援 1080p，已改用 1280×720」與 1080p 提示可見 | 文案字面值鎖定 | unit |
| `錄影中畫質選項停用`（`RecordingPanel.test.tsx`） | 錄影中畫質選項停用 | `phase: recording` → 兩個 radio 皆 `disabled` | 與 store 的忽略規則互為兩層保護 | unit |

### Requirement: 錄影時間上限

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `720p 錄到 18 分鐘時發出即將停止提示，20 分鐘時自動停止並保留成果`（`session-store.test.ts`） | 720p 錄到 18 分鐘時發出即將停止提示，20 分鐘時自動停止並保留成果 | 假計時器：17:59 `warned` false；18:00 true；20:00 `result.stopReason === "limit"` | 上限是避免整段遺失的主要手段 | unit |
| `1080p 的上限為 15 分鐘`（`session-store.test.ts`） | 1080p 的上限為 15 分鐘 | 13:00 `warned` true；15:00 `stopReason === "limit"` | 第二組常數的鎖定點 | unit |
| `建立 MediaRecorder 時依實際畫質級距設定碼率`（`session-store.test.ts`） | 建立 MediaRecorder 時依實際畫質級距設定碼率 | 所選 1080p、實際 1280×720 → 建構選項 `videoBitsPerSecond: 2000000`、`limitMs` 為 20 分鐘 | 「依實際而非所選」容易寫反 | unit |
| `錄影中顯示經過時間與上限，接近上限時顯示提示`（`RecordingPanel.test.tsx`） | 錄影中顯示經過時間與上限，接近上限時顯示提示 | 展開與收合各渲染一次 → 「錄影中 18:05／20:00」「錄影將在 2 分鐘後自動停止」皆可見 | 收合時最容易漏顯示 | unit |

### Requirement: 比分字幕檔

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `雙打字幕顯示比分、發球方、發球員編號與發球位置`（`captions.test.ts`） | 雙打字幕顯示比分、發球方、發球員編號與發球位置 | 雙打 7:5、對方發、#2 → `"我方 7 : 5 對方\n對方發球 #2 · 左場"` | golden path；字幕格式的字面值鎖定 | unit |
| `單打字幕不顯示發球員編號`（`captions.test.ts`） | 單打字幕不顯示發球員編號 | 單打 4:3、我方發 → `"我方 4 : 3 對方\n我方發球 · 右場"` | 單打沒有 #1／#2 | unit |
| `比賽結束的字幕顯示勝方`（`captions.test.ts`） | 比賽結束的字幕顯示勝方 | finished 11:9、我方勝 → `"我方 11 : 9 對方\n比賽結束 · 我方獲勝"` | 結束後發球資訊無意義 | unit |
| `連續相同字幕合併、零長度字幕略去，最後一則結束於錄影長度`（`captions.test.ts`） | 連續相同字幕合併、零長度字幕略去，最後一則結束於錄影長度 | (0,A)(3000,A)(5000,B)(5000,C)(9000,D)＋12000 → A 0～5000、C 5000～9000、D 9000～12000 | 設定變更與快速連點會產生重複與零長度 | unit |
| `SRT 時間格式為時:分:秒,毫秒且序號從 1 開始`（`captions.test.ts`） | SRT 時間格式為時:分:秒,毫秒且序號從 1 開始 | 輸出逐字等於預期字串（`00:01:05,432`、`01:02:03,004`），不含 `\r`、不以 `﻿` 開頭 | 格式錯一個字元剪輯軟體就匯入失敗 | unit |
| `中途開始錄影時第一則字幕為開始當下的比分`（`useRecordingSession.test.tsx`） | 中途開始錄影時第一則字幕為開始當下的比分 | 以 3:2 狀態 rerender 後開始錄影、改為 4:2、停止 → 時間軸 [0ms 3:2, 4:2]，成果 SRT 兩段 | 計分板與時間軸的接線點 | unit |
| `未錄影時計分狀態改變不記錄字幕`（`useRecordingSession.test.tsx`） | 未錄影時計分狀態改變不記錄字幕 | 預覽中 rerender 兩次新狀態後開始 → 時間軸只有 1 則 | 防止把錄影前的變化寫進字幕 | unit |

### Requirement: 停止後存檔

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `優先選擇 mp4，不支援時依序改用 webm`（`mime-type.test.ts`） | 優先選擇 mp4，不支援時依序改用 webm | 三種 `isTypeSupported` → `video/webm;codecs=vp8,opus`、`video/mp4`、`undefined` | iPhone 只錄得出 mp4；順序即相容性決策 | unit |
| `副檔名依錄影器實際格式決定`（`mime-type.test.ts`） | 副檔名依錄影器實際格式決定 | `video/mp4;codecs=avc1`→`mp4`、`video/webm;codecs=vp9`→`webm`、`""`→`webm` | 未指定格式時要看實際值 | unit |
| `檔名以錄影開始的本地時間組成`（`file-name.test.ts`） | 檔名以錄影開始的本地時間組成 | `new Date(2026, 2, 5, 9, 7)` → `pickleball-20260305-0907` | 補零與月份 0 起算的陷阱 | unit |
| `可分享檔案時以 Web Share 分享並標記已存檔`（`save-video.test.ts`） | 可分享檔案時以 Web Share 分享並標記已存檔 | `share` 收到 `{ files: [file] }` 一次、回傳已存檔、`download` 未被呼叫 | golden path（iPhone 存到照片） | unit |
| `使用者取消分享時維持未存檔且不改為下載`（`save-video.test.ts`） | 使用者取消分享時維持未存檔且不改為下載 | `AbortError` → 未存檔、`download` 未被呼叫 | 取消後自動下載會讓使用者以為存好了 | unit |
| `無法分享或分享失敗時改為下載`（`save-video.test.ts`） | 無法分享或分享失敗時改為下載 | 無 `canShare` → `download(file, name)` 一次、已存檔；`NotAllowedError` → 同上 | 桌機與舊瀏覽器的唯一出口 | unit |
| `停止錄影後成果含影片、字幕與檔名`（`session-store.test.ts`） | 停止錄影後成果含影片、字幕與檔名 | 兩段 `dataavailable` 後停止 → `result.blob.size` 為兩段之和、`type` 為錄影器 `mimeType`、`stopReason: manual`、`videoSaved: false`、含 `srt` 與 `baseName` | 成果結構是存檔畫面的資料來源 | unit |
| `影片未存檔前不能開始下一段錄影`（`session-store.test.ts`） | 影片未存檔前不能開始下一段錄影 | 未存檔時 `start` → `MediaRecorder` 建構次數不變；`markVideoSaved` 後 `start` → 建構次數 +1、舊成果清除 | 兩段同時在記憶體會倍增當掉風險 | unit |
| `放棄影片後清除成果`（`session-store.test.ts`） | 放棄影片後清除成果 | `discard` → `result: null`、`phase: preview` | 放棄是解除保護的唯一非存檔出口 | unit |
| `存檔畫面提供存影片、下載字幕與放棄影片，未存檔時不能開始下一段`（`RecordingPanel.test.tsx`） | 存檔畫面提供存影片、下載字幕與放棄影片，未存檔時不能開始下一段 | 快照有未存檔成果（123000ms）→ 「錄影長度 02:03」、三顆按鈕、「請先存檔或放棄這段影片，才能開始下一段」可見，無可按的「開始錄影」 | 文案與按鈕字面值鎖定 | unit |
| `錄影、計分、停止後可下載影片與 SRT 字幕且字幕依序記錄比分`（`scoreboard-recording.spec.ts`） | 錄影、計分、停止後可下載影片與 SRT 字幕且字幕依序記錄比分 | `addInitScript` 刪除 `navigator.canShare`；兩次 `waitForEvent("download")` → 同一 `pickleball-` 檔名、副檔名 `mp4`／`webm` 與 `srt`；影片 > 0 bytes；SRT 依序含 0:0、1:0、2:0；「影片已存檔」可見 | 真實 MediaRecorder 與下載的唯一端到端驗證 | e2e |

### Requirement: 防止跳離與中斷處理

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `站內不同頁面的連結需要確認`（`navigation-guard.test.ts`） | 站內不同頁面的連結需要確認 | `/matchmaker`、`https://example.com/` → true | golden path | unit |
| `新分頁、下載、按住修飾鍵或只改錨點的連結不攔截`（`navigation-guard.test.ts`） | 新分頁、下載、按住修飾鍵或只改錨點的連結不攔截 | `_blank`、`download`、Meta、中鍵、`#top` → 皆 false | 過度攔截會讓使用者無法開新分頁 | unit |
| `啟用時攔截站內連結並在確認後才導航`（`useLeaveConfirm.test.tsx`） | 啟用時攔截站內連結並在確認後才導航 | 點擊事件 `defaultPrevented` true、導航函式未呼叫；「留在此頁」後仍未呼叫；「仍要離開」後以 `/quiz` 呼叫一次 | 確認流程的接線點 | unit |
| `未啟用時不攔截連結`（`useLeaveConfirm.test.tsx`） | 未啟用時不攔截連結 | `defaultPrevented` false、無待確認狀態 | 沒有錄影時不可干擾一般導航 | unit |
| `錄影中或影片未存檔時註冊 beforeunload，存檔或放棄後移除`（`session-store.test.ts`） | 錄影中或影片未存檔時註冊 beforeunload，存檔或放棄後移除 | 假事件目標 dispatch `beforeunload`：錄影中與停止後 `defaultPrevented` true；`markVideoSaved` 或 `discard` 後 false | 保護範圍的定義鎖定 | unit |
| `相機軌道被系統結束時停止錄影並標記為中斷`（`session-store.test.ts`） | 相機軌道被系統結束時停止錄影並標記為中斷 | 影像軌 dispatch `ended` → `stopReason: interrupted` | 系統收回相機時保住已錄部分 | unit |
| `頁面切到背景時停止錄影並標記為中斷`（`useRecordingSession.test.tsx`） | 頁面切到背景時停止錄影並標記為中斷 | stub `document.visibilityState` 為 hidden 並 dispatch → `stopReason: interrupted` | iPhone 切 App 會停相機 | unit |
| `元件卸載時停止錄影並保留成果`（`useRecordingSession.test.tsx`） | 元件卸載時停止錄影並保留成果 | unmount → `stopReason: left-page`、軌道已停止；重新 render hook → 取得同一份成果 | 返回手勢的唯一保護 | unit |
| `開啟相機且頁面可見時申請螢幕常亮，關閉後釋放`（`useRecordingSession.test.tsx`） | 開啟相機且頁面可見時申請螢幕常亮，關閉後釋放 | `wakeLock.request("screen")` 一次、關閉後 sentinel `release` 一次；`request` 拒絕 → 回報不可用、`phase` 仍為 `preview` | 鎖定螢幕會中斷錄影 | unit |
| `中斷或離開後的存檔畫面說明停止原因`（`RecordingPanel.test.tsx`） | 中斷或離開後的存檔畫面說明停止原因 | `interrupted`、`left-page` 各渲染一次 → 對應文案可見 | 文案字面值鎖定 | unit |
| `預覽中提示勿切換 App 或鎖定螢幕`（`RecordingPanel.test.tsx`） | 預覽中提示勿切換 App 或鎖定螢幕 | `phase: preview` → 提示文字與可按的「開始錄影」可見 | 使用者要求的錄影前提醒 | unit |
| `錄影相關模組不發出任何網路請求`（`network-free.test.ts`） | 錄影相關模組不發出任何網路請求 | 掃描錄影 lib、元件與三支 hook 的非測試原始碼 → 不含禁用字樣、不匯入 `@/lib/sync/`；掃描檔數 > 0 | regression guard（模組建立後才寫） | unit |
| `錄影中點站內連結會先確認，選擇留在此頁則繼續錄影`（`scoreboard-recording.spec.ts`） | 錄影中點站內連結會先確認，選擇留在此頁則繼續錄影 | 點 navbar「測驗」→ alertdialog「錄影尚未存檔」；選「留在此頁」→ URL 仍為 `/scoreboard`、「錄影中」可見 | 真實 Next `<Link>` 被攔下的唯一驗證 | e2e |
| `錄影中確認離開後回到計分板仍可存檔`（`scoreboard-recording.spec.ts`） | 錄影中確認離開後回到計分板仍可存檔 | 「仍要離開」→ `/quiz`；點「計分板」→ 存檔畫面與離開說明可見；「存影片」下載 > 0 bytes | 模組層級 store 跨路由存活的唯一端到端驗證 | e2e |
| `錄影中關閉分頁會觸發 beforeunload 確認`（`scoreboard-recording.spec.ts`） | 錄影中關閉分頁會觸發 beforeunload 確認 | `page.close({ runBeforeUnload: true })` → dialog type `beforeunload`；dismiss 後 `page.isClosed()` 為 false | 真實瀏覽器的 beforeunload | e2e |

## scoreboard

### Requirement: 比賽結束對話框的動作

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `錄影中顯示錄影仍在進行中並提供停止錄影並存檔`（`GameOverDialog.test.tsx`，新增） | 錄影中顯示錄影仍在進行中並提供停止錄影並存檔 | 錄影中＋`matchId` null 與 `"m1"` 各渲染 → 文字與按鈕可見；獨立仍有「再來一局」、綁定仍有「返回對戰」 | 真紅（目前沒有錄影 props） | unit |
| `按下停止錄影並存檔後呼叫停止並關閉對話框`（`GameOverDialog.test.tsx`，新增） | 按下停止錄影並存檔後呼叫停止並關閉對話框 | callback 呼叫一次、dialog 不在 DOM、`onPlayAgain` 未呼叫 | 停止後須讓懸浮框露出存檔畫面 | unit |
| `未錄影時不顯示錄影提示`（`GameOverDialog.test.tsx`，新增） | 未錄影時不顯示錄影提示 | 錄影中 false 或未傳 → 文字與按鈕皆不存在 | regression guard（加入即綠） | unit |
| `比賽結束時錄影不自動停止，可由對話框停止錄影並存檔`（`scoreboard-recording.spec.ts`） | 比賽結束時錄影不自動停止，可由對話框停止錄影並存檔 | 錄影中連贏 11 球 → 對話框有「錄影仍在進行中」、懸浮框仍「錄影中」；按鈕 → 對話框關閉、「存影片」可見 | 使用者選擇「繼續錄、手動停止」的端到端鎖定 | e2e |
| `綁定模式顯示返回對戰連結且不顯示再來一局`（`GameOverDialog.test.tsx`，既有不改） | 綁定模式的比賽結束對話框提供返回對戰且不提供再來一局 | 既有斷言維持綠 | regression（新增錄影 props 不得影響綁定模式） | unit |
| `綁定模式按關閉後對話框關閉且不呼叫 onPlayAgain`（`GameOverDialog.test.tsx`，既有不改） | 綁定模式按關閉後對話框關閉且不重置 | 既有斷言維持綠 | regression | unit |
| `獨立模式顯示再來一局且點擊即呼叫 onPlayAgain 而不經二次確認`（`GameOverDialog.test.tsx`，既有不改） | 獨立模式維持關閉與再來一局且再來一局不經二次確認 | 既有斷言維持綠 | regression | unit |
| `綁定場次比賽結束時對話框以返回對戰取代再來一局且返回後比分已回填`（`scoreboard-binding.spec.ts`，既有不改） | 綁定場次打到結束後由對話框返回對戰且比分已回填 | 未錄影時不出現離開確認，行為不變；由 6.8 與 C5 回歸 | regression | e2e |
| `專注模式下綁定場次比賽結束後可由對話框返回對戰`（`scoreboard-binding.spec.ts`，既有不改） | 專注模式下綁定場次結束後可由對話框返回對戰 | 同上 | regression | e2e |

## pickleball-guide-page

### Requirement: 互動行為由三支 hooks 提供且各有 smoke test

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `hooks 目錄下每支 hook 都能在規格的歸屬清單中找到`（`hooksInventory.test.ts`，既有不改） | hooks 目錄的每支 hook 都在歸屬清單內 | 新增三支 hook 後、主 spec 同步前 → 紅（缺 `useRecordingSession` 等）；授權同步後 → 綠 | 既有守衛轉紅（C8 記錄紅綠輸出） | unit |
| `歸屬清單提及的每個 hook 名稱都有對應檔案`（`hooksInventory.test.ts`，既有不改） | 歸屬清單提及的 hook 都有對應檔案 | 同步後清單提及的三個名稱都有檔案 | regression（同步順序須在 hook 建立之後） | unit |
| （既有 4 個 hook smoke Scenario） | useScrollShadow／useScrollSpy／useScrolledPast 兩則 | 既有測試不改、維持綠 | regression | unit |

## dev-workflow

### Requirement: 錄影 E2E 以假攝影機 project 執行

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收 C6 | 錄影 spec 只在 recording project 執行 | `playwright test --list`：`tests/e2e/recording/` 只在 `[recording]`；`[recording]` 恰 8 條；其餘六個 project 數量＝基線 | 隔離規則的機械檢查 | e2e |
| 指令驗收 C7 | 既有 project 設定不變且 recording project 不帶登入態 | `git diff main -- nextjs-pickball/playwright.config.ts` 只有新增的 `recording` 區塊，不含 `storageState` | 設定層檢查 | e2e |

---

## 指令驗收

| 編號 | 指令與期望 |
|------|-----------|
| C1 | 三段 typecheck：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、後端與核心的 `typecheck` 皆 exit 0 |
| C2 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint`（雙鎖）0 errors、warning 不多於基線 |
| C3 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（雙鎖）三組皆綠；前端檔數＝基線＋16（lib 11、hook 3、`RecordingPanel` 1、`Scoreboard` 1）、測試數＝基線＋53（support 3、quality 1、quality-storage 2、mime-type 2、captions 5、file-name 1、save-video 3、navigation-guard 2、drag-bounds 1、session-store 12、network-free 1、useRecordingSession 5、useLeaveConfirm 2、useDraggablePosition 2、RecordingPanel 7、GameOverDialog 3、Scoreboard 1）；Scoreboard 的 +1 檔＋1 測試為 Final Code Review（tasks 8.8）必修 1 追加；後端與核心＝基線 |
| C4 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`（雙鎖）exit 0；建置後 `git status --porcelain` 為空 |
| C5 | 全瀏覽器 gate（coordinator，七個 project，`NO_COLOR=1`）：chromium、firefox、webkit、mobile-chrome、mobile-safari、user-data 的數量＝基線且 0 failed；recording 8 條全 passed |
| C6 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`：`tests/e2e/recording/` 的 8 條只出現在 `[recording]`，其餘 project 數量＝基線 |
| C7 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- nextjs-pickball/playwright.config.ts` 只新增 `recording` project（`testDir`、Desktop Chrome、`permissions`、兩個假裝置旗標），不含 `storageState`，既有六個 project 逐字未變 |
| C8 | hooks 歸屬清單：記錄 `hooksInventory.test.ts` 同步前的紅燈輸出（缺三支 hook）與同步後的綠燈；`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- openspec/specs` 只有 `pickleball-guide-page/spec.md` 歸屬清單那一句（+1／−1） |
| C9 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` ⊆ proposal Impact；`hono-pickball/**`、`packages/pickball-core/**`、`openspec/schemas/**`、`docs/**` 無改動；既有測試檔只有 `GameOverDialog.test.tsx` 有新增行且無刪除行 |
| C10 | `DO_NOT_TRACK=1 openspec validate add-scoreboard-recording` 通過（exit 0、零 ERROR）；`--strict` 只允許出現「Requirement text is very long」這一類 WARNING（openspec 1.17.0 新增的規則，主 spec 22 份中 21 份同樣觸發，見 design Open Questions） |
| C11 | 不新增相依：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- '*package.json' pnpm-lock.yaml` 無輸出 |
| C12 | SSR 安全：`grep -nE "^(export )?(const|let) .*(navigator|window|document|MediaRecorder|performance)\b" nextjs-pickball/lib/scoreboard/recording/*.ts nextjs-pickball/hooks/use{RecordingSession,LeaveConfirm,DraggablePosition}.ts \| grep -v "\.test\.ts:"` 無命中（模組頂層不得在宣告時存取瀏覽器 API）；並以 C4 build 成功作為 prerender 未觸碰瀏覽器 API 的證據 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test（dev-workflow 兩個 Scenario 由 C6、C7 覆蓋）
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例：與 spec 驗收錨點逐字一致的中文 it 名稱）
