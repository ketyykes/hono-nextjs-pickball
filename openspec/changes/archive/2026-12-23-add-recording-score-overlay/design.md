# Design: add-recording-score-overlay

## Context

計分板錄影（capability `scoreboard-recording`）目前把 `getUserMedia` 的相機串流直接交給 `MediaRecorder`，比分另以 SRT 輸出。當時的 design 把「比分燒進影片（canvas 合成）」列為 Non-Goal，理由是 iPhone Safari 相容性不明與耗電。

使用者的朋友（Android）希望影片本身帶比分。2026-12-09 的 spike（`/tmp/pickball-burnin-spike/`，不在 repo）結果：

| 瀏覽器 | 來源 | `<video>`／canvas 掛在 DOM | 結果 |
|---|---|---|---|
| Chromium 148（headless） | 假攝影機 | 是／否 | mp4（H.264＋AAC）1280×720，約 30fps，比分隨操作更新 |
| Playwright WebKit 26.4 | 模擬攝影機 | 是／否 | 同上 |

**未驗證**：iPhone Safari 真機、長時間錄影的發熱與記憶體、錄影中旋轉手機。使用者 2026-12-09 裁定不等 iPhone 真機，直接實作（朋友用 Android）。

現況（propose 時為 `main@8cbb4228`；2026-12-17 對齊至 `main@9a152761`，表列檔案零差異；apply 1.2 以分支起點重新核對）：

| 位置 | 現況 |
|---|---|
| `nextjs-pickball/lib/scoreboard/recording/session-store.ts` | `openCamera` 取得串流後 `commit({ phase: "preview", stream, actual, tier, limitMs })`；`beginRecording` 以 `snapshot.stream` 建立錄影器，並在該串流的所有軌道上監聽 `ended`；`finalizeRecording` 組好成果後 `releaseStream()` |
| 同檔 `RecordingSessionDeps` | 12 個欄位，瀏覽器 API 全由此注入 |
| `nextjs-pickball/lib/scoreboard/recording/browser-deps.ts` | 例外層：把真實 API 包成 deps；`getRecordingSession()` 延遲建立單一實例 |
| `nextjs-pickball/hooks/useRecordingSession.ts` | 錄影中依 `state` 變化呼叫 `session.recordCaption`；`start()` 時把最新的翻譯函式存進 ref（鎖定語系）；`cameraOn = snapshot.stream !== null` |
| `nextjs-pickball/components/scoreboard/recording/RecordingPanel.tsx` | 預覽 `<video>` 以 `srcObject = snapshot.stream`；畫質為 radiogroup；直向為兩欄精簡版面（影片在左、控制在右），高度受「不得遮住贏球鈕」限制 |
| `nextjs-pickball/lib/scoreboard/recording/quality-storage.ts` | 偏好讀寫的既有範式（無效值回預設、寫入失敗靜默） |
| `nextjs-pickball/lib/scoreboard/recording/captions.ts` | 字幕以 `MessageDescriptor` 回傳 key，由 hook 翻譯 |
| `nextjs-pickball/lib/matchmaker/export-scene.ts`＋`scene-canvas.ts` | 既有範式：所有版面決策在純函式產生的 scene 內，canvas 繪製檔零分支、列為 TDD 例外層 |
| `nextjs-pickball/components/scoreboard/TeamPanel.tsx` | 隊名取 `scoreboard.teams.{us,them}`；`teamPlayers` 的佔位值以 `isMissingPlayerName` 判斷後顯示 `scoreboard.missingPlayer` |

2026-12-17 對齊時的相關變動：`scoreboard-wake-lock`（P2）在 `Scoreboard.tsx` 加入計分進行中的螢幕常亮 effect，與錄影自身的螢幕常亮並存、互不呼叫，不影響本 change 的設計；它新增的 `Scoreboard.wake-lock.test.tsx` 含 `RecordingSnapshot` 替身，已補入「既有測試檔變動清單」。

限制：不新增 npm 相依；瀏覽器 API 只能在函式內呼叫（OpenNext prerender 在 workerd 執行）；`lib/**`、`hooks/**` 的純函式不得匯入 next-intl；happy-dom 沒有 `MediaRecorder`、`captureStream`、canvas 2D context；**實作期間不執行 E2E**（使用者規則），E2E 由 coordinator 在合併前一次跑。

## Goals

- 使用者可選擇讓錄下的影片直接帶比分條，預覽所見即所錄
- 開關關閉時（預設）行為與現況逐一相同，既有測試不需改斷言
- 所有版面與內容決策可在 happy-dom 以純函式做 TDD；真正碰 canvas 的只剩一層薄轉接
- 瀏覽器不支援或合成失敗時，錄影仍可用

## Non-Goals

- 全螢幕相機版面、把計分按鈕疊在相機畫面上（使用者選擇維持現有版面）
- 比分條的位置、大小、顏色、內容讓使用者自訂
- 比分以外的資訊（目標分數、報分列、場地、時間、發球位置）
- 取消或改動 SRT 字幕、時間上限、碼率、存檔與離開保護
- 以 WebCodecs、`MediaStreamTrackProcessor`、`requestVideoFrameCallback` 或 WebGL 合成
- 修改核心套件、後端、`ScoreboardState` schema
- 以 Playwright WebKit 或模擬器取代 iPhone 真機驗證

## Decisions

### D1：合成路線為「隱藏 video → canvas → captureStream＋相機音軌」

**Choice**：合成器建立一個不掛進 DOM 的 `<video>`（`muted`、`playsInline`，`srcObject` 為相機串流）與一個不掛進 DOM 的 canvas；以 `requestAnimationFrame` 把影像與比分條畫進 canvas；輸出串流為 `new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...cameraStream.getAudioTracks()])`。

**Rationale**：這是 spike 實際驗證過的組合；兩個元素不掛進 DOM，才能跟模組層級的工作階段一起存活，懸浮框收合、被同步提示取代或卸載時錄影不會中斷。

**Alternatives considered**：
- 把 canvas 放在 `RecordingPanel` 內：面板卸載即失去來源，與「離開畫面錄影照常」的既有行為衝突
- `MediaStreamTrackProcessor`＋`VideoFrame`：Safari 與 Firefox 支援不足
- 錄完後再合成（重新編碼）：瀏覽器內沒有可靠的離線轉碼，耗時且易因記憶體失敗
- `requestVideoFrameCallback` 驅動重畫：較省電，但脫離 DOM 的 video 在各瀏覽器的回呼行為未驗證；spike 驗證的是 rAF

### D2：快照新增 `outputStream`，預覽與錄影共用

**Choice**：`RecordingSnapshot` 新增 `overlayEnabled: boolean`、`overlayAvailable: boolean`、`outputStream: MediaStream | null`。`stream` 維持為相機串流；`outputStream` 在未啟用合成時與 `stream` 為**同一物件**，啟用時為合成器的串流。`RecordingPanel` 的預覽 `<video>` 改接 `outputStream`；`beginRecording` 以 `outputStream` 建立錄影器。

**Rationale**：預覽直接播放合成串流就是所見即所錄，面板內不需要 canvas，也不需要把 DOM 節點搬進 React 樹。`stream` 語意不變，`useRecordingSession` 的 `cameraOn`、既有 E2E 對預覽 `<video>` 的斷言都不受影響。

**Alternatives considered**：
- 直接把 `stream` 換成合成串流：`readActualSize`、軌道 `ended` 監聽、`releaseStream` 都要改找相機串流，容易漏停相機
- 面板以 ref 容器 `appendChild` 合成器的 canvas：React 樹外的節點進出受控容器，卸載時序難以測試

### D3：合成器經 deps 注入，為新的 TDD 例外層

**Choice**：`RecordingSessionDeps` 新增：

```ts
readOverlayEnabled(): boolean;
writeOverlayEnabled(enabled: boolean): void;
canComposite(): boolean;
createCompositor(cameraStream: MediaStream): CompositorLike;

export interface CompositorLike {
	readonly stream: MediaStream;
	setContent(content: ScoreOverlayContent | null): void;
	setSizeLocked(locked: boolean): void;
	dispose(): void;
}
```

真實實作 `createOverlayCompositor(cameraStream)` 放在新檔 `nextjs-pickball/lib/scoreboard/recording/overlay-compositor.ts`，`browser-deps.ts` 轉接。`canComposite` 為 `typeof HTMLCanvasElement !== "undefined" && typeof HTMLCanvasElement.prototype.captureStream === "function"`。

`overlay-compositor.ts` 列為**例外層**（比照 `scene-canvas.ts`、`browser-deps.ts`）：happy-dom 沒有 2D context 與 `captureStream`，硬測只會驗證「我呼叫了我寫的呼叫」。它 SHALL NOT 含版面或內容判斷——尺寸、縮放、節流、版面全部呼叫 D5、D6 的純函式；檔內只允許「純函式回傳 `null`／`false` 就略過」這種轉接分支。以 `recording` project 的 E2E 驗收（像素取樣，見 D10）。

合成器行為（定稿）：
- 建立時：建 video 並 `play()`（`play()` 的 rejection 以 `.catch(() => {})` 吞掉，畫格未就緒時 `resolveCanvasSize` 回 `null` 即整格不畫）；建 canvas，2D context 以 `{ alpha: false }` 取得（每格都整張塗黑，不需要透明；宣告不透明可免去擷取時的 alpha 處理），初始尺寸取相機影像軌 `getSettings()` 的寬高，讀不到用 1280×720；啟動 rAF 迴圈
- 每個 rAF：`isOverlayFrameDue` 為否即略過；否則以 `resolveCanvasSize` 決定尺寸（`current` 為上次採用的影像尺寸，還沒採用過為 `null`；回傳 `null` 即略過這一格；有變才寫入 canvas）、整張塗黑、以 `fitContain` 的結果 `drawImage`、內容不為 `null` 時畫 `buildOverlayScene` 的清單
- scene 以「內容物件參考＋畫布寬高」為快取鍵，內容與尺寸沒變就不重算（`measureText` 不必每格呼叫）
- 文字字型固定為 `` `${weight} ${sizePx}px sans-serif` ``，`textBaseline = "middle"`
- `dispose()`：`cancelAnimationFrame`、停止 canvas 影像軌、`video.srcObject = null`。**不停相機的音軌**（屬於相機串流，由 store 的 `releaseStream` 負責）

**Rationale**：store 的所有分支（何時建立、何時釋放、失敗退回）都能以假合成器做 TDD；真正碰硬體的一層不含決策。

**Alternatives considered**：
- 合成器不經 deps、由 store 直接 `document.createElement`：store 失去在 happy-dom 的可測性，且違反「本檔頂層與邏輯不碰瀏覽器全域」
- 把合成器寫進 `browser-deps.ts`：該檔會從「逐一轉接」變成含繪圖迴圈的大檔，例外層的範圍說不清

### D4：合成器的生命週期由 store 管理

**Choice**（`session-store.ts`）：

- `openPanel`：`commit({ support, quality: deps.readQuality(), overlayEnabled: deps.readOverlayEnabled(), overlayAvailable: deps.canComposite() })` 後開相機
- `openCamera` 成功、進入 `preview` 前呼叫內部 `attachOutput(stream)`：
  - `overlayEnabled && overlayAvailable` → `try { compositor = deps.createCompositor(stream); compositor.setContent(overlayContent) } catch { overlayAvailable = false }`
  - 回傳輸出串流（合成器的串流或相機串流），與 `phase: "preview"` 合成一次 `commit`
- `setOverlayEnabled(enabled)`：`recording`／`stopping` 時直接 return；值相同 return；否則 `deps.writeOverlayEnabled(enabled)`、`commit({ overlayEnabled })`；若目前為 `preview`（相機已開），就地建立或釋放合成器並 `commit({ outputStream })`，**不呼叫 `getUserMedia`**
- `setOverlayContent(content)`：存成 store 內的 `overlayContent`，有合成器就 `setContent`。不 `commit`（內容不屬於快照，避免每次得分都通知訂閱者）
- `beginRecording`：錄影器以 `snapshot.outputStream` 建立；有合成器則 `setSizeLocked(true)`。軌道 `ended` 監聽**仍掛在相機串流（`snapshot.stream`）的軌道**上
- 釋放：`releaseStream()` 內先 `compositor?.dispose()` 再停相機軌道，並清掉 `compositor`；所有既有的 `commit({ stream: null, … })` 同步帶 `outputStream: null`。`finalizeRecording` 的順序不變（組好成果後才 `releaseStream()`），所以合成器必在錄影器 `stop` 事件之後才釋放
- `overlayAvailable` 為 `false` 時，偏好（`overlayEnabled` 與 localStorage）不改寫；「比分是否真的會進影片」一律以 `session-store.ts` 的 `isOverlayOn(snapshot)`（`overlayEnabled && overlayAvailable`）判斷，store、hook 與面板共用

**Rationale**：`dispose()` 集中在 `releaseCompositor()`：相機與合成器一起釋放的路徑都經 `releaseStream()`；另有兩處相機不能停，直接呼叫 `releaseCompositor()`——`attachOutput` 建立失敗、預覽中切換開關。預覽中切換不重開相機，避免 iPhone 重複詢問權限。內容不進快照，計分頻繁時不造成多餘的 React render。

**Alternatives considered**：
- 只在開始錄影時才建立合成器：預覽看不到比分條，違反所見即所錄
- 切換開關時重開相機（沿用 `setQuality` 的路徑）：多一次權限詢問與畫面閃爍
- 合成失敗時把偏好寫回關閉：使用者換瀏覽器後還得再開一次，且失敗可能只是暫時

### D5：比分條內容與版面是兩個純函式

**Choice**（新檔 `nextjs-pickball/lib/scoreboard/recording/score-overlay.ts`）：

```ts
export type OverlayMarker = "none" | "serve1" | "serve2" | "winner";

export interface OverlaySideContent {
	label: string;
	score: number;
	marker: OverlayMarker;
	highlighted: boolean;
}

export interface ScoreOverlayContent {
	us: OverlaySideContent;
	them: OverlaySideContent;
	winnerText: string;
}

/** 呼叫端（hook）以當下語系組好的文字；本模組不碰 next-intl */
export interface OverlayTexts {
	teamUs: string;
	teamThem: string;
	missingPlayer: string;
	winner: string;
	pair(first: string, second: string): string;
}

export function buildScoreOverlayContent(state: ScoreboardState, texts: OverlayTexts): ScoreOverlayContent;

export type MeasureText = (text: string, sizePx: number, weight: number) => number;

export interface OverlayScene {
	rects: Array<{ x: number; y: number; width: number; height: number; color: string }>;
	circles: Array<{ cx: number; cy: number; radius: number; color: string }>;
	texts: Array<{
		text: string;
		x: number;
		y: number;
		align: "left" | "right" | "center";
		sizePx: number;
		weight: number;
		color: string;
	}>;
}

/** 比分條的位置與高度只由畫面尺寸決定，與文字無關；E2E 也用它決定取樣點 */
export function overlayBarBox(size: { width: number; height: number }): { top: number; height: number; centerX: number };

export function buildOverlayScene(
	content: ScoreOverlayContent,
	size: { width: number; height: number },
	measure: MeasureText,
): OverlayScene;
```

內容規則：
- 隊名：`teamPlayers === null` → `texts.teamUs`／`texts.teamThem`；否則該隊每個 `name` 經 `isMissingPlayerName` 換成 `texts.missingPlayer`，一人直接用、兩人 `texts.pair(a, b)`
- 標記：`status === "finished"` → 獲勝方 `winner`（`state.winner ?? (us > them ? "us" : "them")`，與 `captions.ts` 同一規則），另一方 `none`；否則發球方為 `mode === "doubles" && scoringMode === "sideOut" && serverNumber === 2 ? "serve2" : "serve1"`，另一方 `none`
- `highlighted`：`marker !== "none"`

版面規則（`u`＝`Math.round(Math.min(width, height) * 0.07)`）：
- `overlayBarBox`：`top = Math.round(u * 0.4)`、`height = u`、`centerX = width / 2`
- 字級：隊名與勝字 `Math.round(u * 0.46)`、粗細 700；分數與冒號 `Math.round(u * 0.6)`、粗細 800
- 文字基線 y 一律為 `top + u / 2`
- 由中央往外，兩側鏡射：冒號（`align: "center"`，x＝`centerX`）→ 間距 `gap = Math.round(u * 0.22)` → 分數槽（寬＝`measure("00", 分數字級, 800)`；我方 `align: "right"` 貼近冒號側、對方 `align: "left"`）→ `gap` → 標記槽（寬＝`max(兩顆點所需寬度, measure(winnerText, …))`）→ `gap` → 隊名（我方 `align: "right"`、對方 `align: "left"`）→ 內距 `pad = Math.round(u * 0.3)`
- 發球點：半徑 `Math.round(u * 0.09)`，畫在標記槽內靠分數的一側，兩顆點的圓心相距半徑的 2.6 倍
- 勝字：畫在標記槽內靠分數的一側（我方 `align: "right"`、對方 `align: "left"`）
- 隊名可用寬度＝`(畫面寬 × 上限比例 − 中央區塊寬) / 2 − pad`；上限比例橫向（`width >= height`）0.7、直向 0.9。超出時自尾端逐字（以 `Array.from` 切，避免切壞代理對）移除並加「…」，直到 `measure` 不超過可用寬度
- 底色矩形：以 `max(我方隊名寬, 對方隊名寬)` 對稱計算，水平中心為 `centerX`
- 底線：高 `Math.max(2, Math.round(u * 0.06))`，貼齊底色矩形下緣；我方自矩形左緣內距到冒號左側 `gap`，對方鏡射
- 顏色：見 spec「比分條的版面」

`rects` 的順序固定為：底色、我方底線、對方底線。`texts` 的順序固定為：我方隊名、我方分數、冒號、對方分數、對方隊名，勝字（若有）排最後。

**Rationale**：比照 `export-scene.ts`：版面全部在可測的純函式內，繪製端只做迴圈。兩側鏡射加上固定寬度的槽，自然滿足「冒號置中」「不跳動」。`overlayBarBox` 與文字無關，E2E 可以直接匯入它決定取樣點，不必在測試裡重抄版面常數。

**Alternatives considered**：
- 內容回傳 `MessageDescriptor` 再由 hook 翻譯（`captions.ts` 的作法）：比分條的字串要再交給版面函式量寬度，多一層轉換沒有好處；以 `OverlayTexts` 傳入已翻譯的短字串即可，兩人姓名的相連屬清單式格式而非語法拼句
- 版面寫在合成器內：happy-dom 測不到，截斷與對稱只能靠 E2E 像素比對

### D6：畫格尺寸、縮放與節流為純函式

**Choice**（新檔 `nextjs-pickball/lib/scoreboard/recording/overlay-frame.ts`）：

```ts
export const OVERLAY_FRAME_RATE = 30;
export const OVERLAY_FRAME_INTERVAL_MS = 1000 / OVERLAY_FRAME_RATE;
/** 60Hz 螢幕每兩格畫一次，rAF 時間戳有抖動，留容差才不會掉成每三格一次 */
export const OVERLAY_FRAME_TOLERANCE_MS = 4;

export interface FrameSize { width: number; height: number }

export function resolveCanvasSize(locked: boolean, current: FrameSize | null, source: FrameSize): FrameSize | null;
export function fitContain(source: FrameSize, target: FrameSize): { x: number; y: number; width: number; height: number } | null;
export function isOverlayFrameDue(now: number, lastDrawnAt: number | null): boolean;
```

- `resolveCanvasSize`：`source` 任一邊為 0 → `current`；`locked` 且 `current` 不為 `null` → `current`；否則 `source`。`current` 為 `null` 表示還沒採用過影像的實際尺寸
- `fitContain`：`source` 任一邊為 0 → `null`；否則以 `Math.min(target.width / source.width, target.height / source.height)` 等比例縮放，寬高與位移皆 `Math.round`
- `isOverlayFrameDue`：`lastDrawnAt === null` → `true`；否則 `now - lastDrawnAt >= OVERLAY_FRAME_INTERVAL_MS - OVERLAY_FRAME_TOLERANCE_MS`

`captureStream` 的參數使用 `OVERLAY_FRAME_RATE`。

**Rationale**：
- 鎖定尺寸：錄影途中旋轉手機會讓影像軌寬高對調，canvas 若跟著改，`MediaRecorder` 的輸入解析度中途改變，mp4 容器很可能失效。鎖定後畫面以黑邊呈現，影片仍可用
- 預覽時不鎖定：使用者在開始錄影前轉向，畫布要跟著變，否則一開始就錄出黑邊
- 還沒採用過實際尺寸時鎖定不生效（B 組 Stage 2 審查補入）：Android 直拿時，Chromium 在第一個畫格送達前的 `getSettings()` 是感光元件的橫向尺寸；使用者若在那之前按下開始，直接鎖定會讓整段影片變成直向畫面夾在橫向黑底中
- 節流：120Hz 的手機若每個顯示畫格都重畫 1080p，耗電是必要量的四倍；擷取端本來就只取 30fps

**Alternatives considered**：
- 一律以 `drawImage(video, 0, 0, w, h)` 拉伸：零判斷，但旋轉後畫面變形
- 不節流：實作最簡單，但目標裝置（Android）多為高更新率螢幕
- 錄影中偵測到尺寸改變就停止錄影：使用者會無預警失去後半段

### D7：hook 負責把計分狀態轉成比分條內容並鎖定語系

**Choice**（`nextjs-pickball/hooks/useRecordingSession.ts`，不新增 hook 檔）：

- 取 `useTranslations("scoreboard")` 與 `useTranslations("recording.overlay")`，組成 `OverlayTexts`：`teamUs = tScoreboard("teams.us")`、`teamThem = tScoreboard("teams.them")`、`missingPlayer = tScoreboard("missingPlayer")`、`winner = tOverlay("winner")`、`pair = (first, second) => tOverlay("pair", { first, second })`
- 比照既有的 `translatorRef`／`latestTranslatorRef`：`latestOverlayTextsRef` 每次 render 後更新；`start()` 時把它存進 `lockedOverlayTextsRef`，並在呼叫 `session.start` **之前**以鎖定的文字 `session.setOverlayContent(...)`，讓第一格就是鎖定語系
- effect（依賴 `state`、`phase`、`overlayActive`、`session`）：`overlayActive`（`snapshot.overlayEnabled && snapshot.overlayAvailable && snapshot.stream !== null`）為真時呼叫 `session.setOverlayContent(buildScoreOverlayContent(state, texts))`；`texts` 在 `recording`／`stopping` 用鎖定的，其餘用最新的。`overlayActive` 為假時不呼叫
- 隊名與佔位值沿用 `scoreboard` namespace 的既有 key，不在 `recording` 重複一份

`CLIENT_NAMESPACES.scoreboard` 已含 `scoreboard` 與 `recording`，不需修改。`pickleball-guide-page` 的 hook 歸屬清單不變（沒有新增 hook）。

**Rationale**：與 SRT 字幕同一套鎖定方式，同一段影片的字幕與比分條語系一致。內容在 hook 組好再交給 store，store 與合成器都不必認得計分狀態或翻譯。

**Alternatives considered**：
- 另開 `useScoreOverlay` hook：要同步主 spec 的 hook 歸屬清單，且與 `useRecordingSession` 共用鎖定時機，拆開反而要互傳 ref
- store 直接收 `ScoreboardState`：store 得依賴翻譯，違反 lib 不碰 next-intl

### D8：開關為與畫質同列的精簡 switch

**Choice**（`RecordingPanel.tsx`）：

- 把既有的畫質 `radiogroup` 與新開關包進同一個容器：`<div className="flex flex-wrap items-center gap-1 portrait:col-start-2">`（原本掛在 radiogroup 上的 `self-start`、`portrait:col-start-2` 移到這個容器）。畫質鈕與開關都用 `className="px-2 portrait:h-7"`，縮小左右內距才放得進同一列（見 Rationale）
- 開關：`<Button type="button" role="switch" aria-checked={overlayOn} aria-label={t("overlay.toggleLabel")} disabled={isLive || !snapshot.overlayAvailable} variant={overlayOn ? "default" : "outline"} size="sm" className="px-2 portrait:h-7" onClick={() => actions.setOverlayEnabled(!overlayOn)}>{t("overlay.toggle")}</Button>`，其中 `overlayOn = snapshot.overlayEnabled && snapshot.overlayAvailable`
- `!snapshot.overlayAvailable` 時在提示區加一行 `<p id={overlayHintId} className={PORTRAIT_HINT_CLASS}>{t("overlay.unavailable")}</p>`（`useId()`），開關同時以 `aria-describedby` 指向它（比照 `NewSessionDialog.tsx`）
- 開關與說明都在既有的 `!collapsed` 區塊內，顯示時機與畫質群組相同（`preview`、`opening`、錄影中）
- 預覽 `<video>` 的 effect 改為 `video.srcObject = snapshot.outputStream`，依賴陣列的 `stream` 同步改為 `outputStream`；`showsVideo` 仍以 `stream !== null` 判斷
- `RecordingPanelActions` 的 `Pick` 加入 `"setOverlayEnabled"`

**Rationale**：直向精簡版面的高度已經貼近上限（前一個 change 為此改過版面並由使用者裁定），新增一整列的風險高。與畫質同列不增加高度，但必須真的放得下：C 組 Stage 2 以 headless Chromium 量測，`size="sm"` 預設的 `px-3` 會讓橫向（可用寬 190px，需要中文 193.5px／英文 202.9px）與 360 寬直向（右欄 178px）換行，懸浮框多 32～36px，在 360 寬蓋到贏球鈕、在 844×390 把收合與關閉鈕推出畫面。改為 `px-2` 後，13 種尺寸 × 中英文 × 各狀態共 416 組全部不換行。容器保留 `flex-wrap` 只作為字型異常放大時的退路。開關每次都渲染，因此既有的「不遮住贏球鈕」「英文不溢出」E2E 會直接涵蓋新版面。開啟後預覽立刻出現比分條，可見文字用短詞「比分」即可理解，完整語意放 `aria-label`（包含可見文字，符合 label-in-name）。

**Alternatives considered**：
- 獨立一列「影片顯示比分」＋開關：直向多約 32px，可能重現前一個 change 遮住贏球鈕的問題
- 安裝 shadcn `switch` 元件：多一個 Radix 相依，違反不新增相依
- 放進畫質 radiogroup 成為第三個選項：語意錯誤（不是畫質）

### D9：偏好儲存

**Choice**：`nextjs-pickball/lib/scoreboard/storage-keys.ts` 新增 `RECORDING_OVERLAY_KEY = "scoreboard:recording-overlay:v1"`（同步更新檔頭註解的 key 數量）；新檔 `overlay-storage.ts` 匯出 `readOverlayEnabled(): boolean`（值為 `"on"` 才是 `true`）與 `writeOverlayEnabled(enabled: boolean): void`（寫 `"on"`／`"off"`），錯誤處理比照 `quality-storage.ts`。

**Rationale**：與畫質偏好同一範式；用字串而非 `"true"`／`"false"`，日後要加第三種狀態（例如比分條位置）不必改 key。

**Alternatives considered**：與畫質合併成一個 JSON key（要處理舊值遷移）；存進雲端（介面偏好不值得擴充 API）。

### D10：測試分層

**Choice**：

| 對象 | 方式 |
|---|---|
| `score-overlay.ts`、`overlay-frame.ts`、`overlay-storage.ts` | 純函式 TDD。`buildOverlayScene` 的測試以假量測 `(text, sizePx) => Array.from(text).length * sizePx * 0.6` 進行 |
| `session-store.ts` | 既有的假 deps 加上假合成器（`stream` 為另一個 `FakeStream`、`setContent`／`setSizeLocked`／`dispose` 為 `vi.fn()`）做 TDD |
| `useRecordingSession.ts` | 比照既有測試：真實 store＋假 deps，斷言假合成器 `setContent` 收到的內容 |
| `RecordingPanel.tsx` | props 驅動的元件測試 |
| `overlay-compositor.ts`、`browser-deps.ts` | 例外層，E2E 驗收 |
| E2E（`recording` project，Chromium 假攝影機） | 在頁面內把預覽 `<video>`（或下載後重新載入的影片）畫到暫時的 canvas，取 `overlayBarBox` 範圍內 `(centerX, top + 3)` 與比分條下方 `(centerX, top + height * 2)` 兩點比較亮度 |

**每個 RED commit 都必須 tsc exit 0**（主 repo 的 Stop hook 會擋）：
- 新模組的 RED：先放只有型別與簽章的骨架（函式回傳固定的空值，不含任何分支），測試因行為不存在而失敗
- `session-store.ts` 的 RED：先加上 deps 與快照的型別欄位、兩個空的 action（`setOverlayEnabled`、`setOverlayContent` 不做事），快照的 `overlayEnabled` 固定 `false`、`overlayAvailable` 固定 `true`、`outputStream` 固定 `null`；`browser-deps.ts` 同步補上四個 deps（此時 `overlay-compositor.ts` 已由前一個 task 完成）
- 元件與 hook 的 RED：翻譯 key（純資料）隨 RED commit 一起加入，否則測試會因缺 key 而不是因行為不存在而失敗

**像素取樣的依據**：Chromium 假攝影機畫面上方中央是純綠背景（時間碼在左上角），比分條底色為近黑的半透明色，兩點的綠色通道差距遠大於編碼雜訊；取樣點在比分條最上緣 3px 內，高於文字的字頂，不會取到白色文字。

**Rationale**：所有有分支的邏輯都能在 happy-dom 紅燈；真正碰 canvas 的檔案沒有決策，交給 E2E 證明「真的畫得出來、真的錄得進去」。

**Alternatives considered**：安裝 `canvas`／`jest-canvas-mock`（違反不新增相依，且證明不了真瀏覽器行為）；E2E 以 ffprobe 檢查下載檔（測試環境不保證有 ffmpeg，且看不到畫面內容）。

## 介面文案（實作以此為準）

`recording.overlay`（兩個翻譯檔 key 與 ICU 參數一致）：

| key | zh-TW | en |
|---|---|---|
| `toggle` | 比分 | Score |
| `toggleLabel` | 影片顯示比分 | Show score in video |
| `unavailable` | 此瀏覽器無法在影片顯示比分，將錄製原始畫面 | This browser can't show the score in the video. The camera view will be recorded as is. |
| `winner` | 勝 | WIN |
| `pair` | {first}／{second} | {first} / {second} |

沿用既有 key：`scoreboard.teams.us`、`scoreboard.teams.them`、`scoreboard.missingPlayer`。

英文值內的撇號（`can't`）不緊接在 `{`、`}`、`<` 之前，符合 ICU 跳脫限制。

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」的「計分板與錄影」：

| 中文 | 英文 | 備註 |
|---|---|---|
| 影片顯示比分 | Show score in video | 錄影懸浮框的開關；可見文字為「比分」／Score |
| 勝（比分條） | WIN | 燒進影片的比分條專用，全大寫；一般文案的獲勝仍用 We win／They win |

## 模組配置

```
nextjs-pickball/
  lib/scoreboard/storage-keys.ts          + RECORDING_OVERLAY_KEY
  lib/scoreboard/recording/
    score-overlay.ts        （新）buildScoreOverlayContent / overlayBarBox / buildOverlayScene
    overlay-frame.ts        （新）resolveCanvasSize / fitContain / isOverlayFrameDue
    overlay-storage.ts      （新）readOverlayEnabled / writeOverlayEnabled
    overlay-compositor.ts   （新，例外層）createOverlayCompositor
    session-store.ts        + overlayEnabled / overlayAvailable / outputStream、setOverlayEnabled / setOverlayContent
    browser-deps.ts         + 四個 deps 的轉接
  hooks/useRecordingSession.ts            + 比分條內容與語系鎖定
  components/scoreboard/recording/RecordingPanel.tsx   + 開關、說明、預覽改接 outputStream
  messages/{zh-TW,en}.json                + recording.overlay
```

## 既有測試檔變動清單

以下既有測試檔會被修改；**既有 it／test 的名稱與斷言一律不改**，只允許下列變動：

| 檔案 | 變動 | 理由 |
|---|---|---|
| `nextjs-pickball/lib/scoreboard/recording/session-store.test.ts` | 假 deps 工廠補 `readOverlayEnabled`（預設回 `false`）、`writeOverlayEnabled`、`canComposite`（預設回 `true`）、`createCompositor`；新增 7 個 it | `RecordingSessionDeps` 多四個必填欄位，不補則 tsc 失敗 |
| `nextjs-pickball/hooks/useRecordingSession.test.tsx` | 假 deps 補同上四個欄位；新增 2 個 it | 同上 |
| `nextjs-pickball/hooks/useRecordingSession.en.test.tsx` | 假 deps 補同上四個欄位；新增 2 個 it | 同上 |
| `nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx` | 快照工廠補 `overlayEnabled: false`、`overlayAvailable: true`、`outputStream`（與 `stream` 同值）；假 actions 補 `setOverlayEnabled`；新增 4 個 it | `RecordingSnapshot` 與 `RecordingPanelActions` 多了欄位 |
| `nextjs-pickball/components/scoreboard/recording/RecordingPanel.en.test.tsx` | 同上的工廠補欄位；新增 1 個 it | 同上 |
| `nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts` | 新增 4 個 test 與取樣輔助函式 | 新行為的 E2E 驗收 |
| `nextjs-pickball/tests/e2e/recording/i18n-scoreboard-recording.spec.ts` | 新增 1 個 test | 英文版面的 E2E 驗收 |

其他以整份 `RecordingSnapshot` 或 `RecordingSessionDeps` 建立替身的既有測試檔（例如 `components/scoreboard/Scoreboard*.test.tsx`、`GameOverDialog*.test.tsx`），若因新增必填欄位而 tsc 失敗，只允許在其替身補上述欄位的預設值；apply 1.2 以 `git grep` 列出實際清單並補記於本節，清單之外需要改動時停下回報。

2026-12-17 對齊時以 `git grep` 查得清單外另有四檔引用 `RecordingSnapshot`，適用上一段的規則：`nextjs-pickball/components/scoreboard/` 下的 `Scoreboard.test.tsx`、`Scoreboard.en.test.tsx`、`Scoreboard.locale-switch.test.tsx`、`Scoreboard.wake-lock.test.tsx`。

## 沿用的 spec 警告

`openspec validate add-recording-score-overlay --strict` 有 1 個 WARNING（exit 1）：MODIFIED「相機預覽懸浮框」本文超過 500 字。這是主 spec 同名 Requirement 既有的警告（已計入 `--specs --strict` 的 150 個），本 change 在該區塊只改一句，封存後警告數不增加。

**決定：沿用，不拆分。** 拆分要搬動權限、拖曳、收合、疊放等與本 change 無關的規則與 8 個 Scenario；只精簡 delta 則會在封存時默默刪掉既有規範。驗收標準為 0 ERROR 且 WARNING 恰為此 1 個；七條 ADDED 仍須 ≤ 500 字。

## Verify 處置紀錄

- **第 1 輪（2026-12-18，`c8f7f25e`）**：CRITICAL 4（tasks 7.7～7.10 未完成，依計畫排在 verify 之後，非缺陷）、WARNING 0、SUGGESTION 0。8 個 Requirement 皆有實作；ADDED 的 35 個 Scenario「驗收」名稱都存在於對應測試檔；overview、proposal、execution-plan、environment 與最終程式碼一致；`validate --strict` 0 ERROR。無需修改，進行 7.7 E2E gate。
- **第 2 輪（2026-12-23，`97134304`，E2E 與 preview 之後）**：CRITICAL 1（task 7.10 合併封存，本輪之後執行，非缺陷）、WARNING 0、SUGGESTION 0。第 1 輪之後只改 `design.md` 與 `tasks.md`，程式碼零變動；8 個 Requirement、43 個 Scenario 的「驗收」名稱全部存在；`validate --strict` 0 ERROR、恰 1 個既有 WARNING。無需修改。

## Risks / Trade-offs

- [Risk] iPhone Safari 的 canvas 錄影失敗、畫面凍結或脫離 DOM 的 video 停格 → Mitigation：開關預設關閉；`canComposite` 與建立失敗都退回原始錄法；真機清單列入。若只有「脫離 DOM 停格」，後續 change 可改為把 video 以透明、1px 大小掛到 `document.body`（合成器內部改動，不影響其他模組）
- [Risk] 合成畫面比原始錄法耗電、發熱，長時間錄影可能掉格 → Mitigation：重畫上限 30fps；scene 快取；1080p 的既有提示已說明較易中斷；真機清單列入 20 分鐘錄影
- [Risk] 錄影中旋轉手機 → Mitigation：錄影中鎖定畫布尺寸、等比例縮放置中，影片出現黑邊但不損壞；真機清單列入
- [Risk] 第一個畫格到達前就開始錄影，錄影器若先收到 `captureStream` 初始畫布的一格、再收到新尺寸，mp4 可能損壞（編碼參數只在檔頭寫一次）→ Mitigation：首格前不重畫，且鎖定等採用實際尺寸後才生效（D6）。依 Chromium main 原始碼判斷不會發生（擷取要等 canvas 有繪製才送出），Safari 與舊版 Chromium 未查證，真機清單列入。**首格前不可改回先畫黑底**
- [Risk] 開關讓懸浮框在某些寬度換行變高而遮住贏球鈕 → Mitigation：D8 與畫質同列並縮小內距；新增 360 寬的 E2E「窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕」；既有 E2E「開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕」「英文錄影懸浮框在直向與橫向皆完整可見…」會直接檢查到新開關，另新增英文開啟狀態的 test；合併前 gate 失敗時以版面修正處理，不得放寬驗收
- [Risk] 320 寬的手機開關仍會換行（多 32px，量測 144 組中有 14 組多遮住贏球鈕）；不支援合成的瀏覽器多一行說明，在 360×660 英文專注模式也可能碰到贏球鈕 → Mitigation：無程式緩解，懸浮框可拖曳或收合；列為已知限制
- [Risk] 實作期間不跑 E2E，例外層（合成器）的錯誤要到合併前 gate 才會發現 → Mitigation：合成器不含決策、每個步驟對應 spike 已驗證的呼叫；coordinator 在 gate 前先單獨跑 `--project=recording`；spike 頁保留在 `/tmp/pickball-burnin-spike/` 可對照
- [Risk] 頁面切到背景時 rAF 停止，合成畫面凍結 → Mitigation：既有行為在 `visibilitychange`（hidden）即停止錄影並保留成果，不會錄到凍結畫面
- [Risk] 假攝影機畫面日後改版，像素取樣的前提（上方中央為亮色背景）不成立 → Mitigation：斷言為「比分條內比下方暗」的相對比較，並以「關閉開關後差異消失」對照，不寫死顏色值
- [Risk] `MediaRecorder` 對 canvas 影像軌的實際幀率低於 30（低階裝置）→ Mitigation：無程式緩解；碼率不變，影片仍可用；真機清單觀察
- [Risk] 比分條遮住畫面上方的內容 → Mitigation：高度僅短邊的 7%，位置在畫面最上緣（架設腳架時多為天空或圍網）；需要乾淨畫面者維持開關關閉

## Migration Plan

無資料 migration。新的 localStorage key 只在使用者切換開關時寫入，預設關閉，既有使用者行為不變。回滾：revert merge commit；殘留的 `scoreboard:recording-overlay:v1` 不會被任何程式讀取。

部署後建議的人工確認（不阻擋）：以 Android Chrome 開啟正式站計分板，開啟「比分」錄 1 分鐘並存檔播放。

## Open Questions

- iPhone Safari 真機是否可用（含脫離 DOM 的 video、存進「照片」後能否播放與拖動）：待使用者實測；不可用時是否在 iOS 上隱藏開關，另開 change 決定
- 20 分鐘合成錄影在中階 Android 的發熱與掉格情形：待實測後決定是否需要再降重畫頻率或限制 1080p
- 比分條位置是否需要可調（例如改放下方）：目前不做，視使用回饋

### apply 1.2 現況查證（2026-12-17，分支起點 `deef4c0a`）

- ① Context 現況表逐列核對相符：`openCamera`、`beginRecording`、`finalizeRecording`、預覽 effect 的依賴（`[stream, showsVideo]`）、`translatorRef`／`latestTranslatorRef` 皆如表列，`RecordingSessionDeps` 12 個欄位。
- ② 以整份快照、deps 或 actions 建立替身者與「既有測試檔變動清單」相符；四個 `Scoreboard*.test.tsx` 以 `as unknown as RecordingSnapshot` 轉型，新增欄位不會造成 tsc 失敗，預期不需修改。
- ③ MODIFIED「相機預覽懸浮框」與主 spec 同為 76 行、恰 1 行不同。
- ④ 既有守門不受影響：`recording.overlay.*` 深度 3、camelCase、兩語系參數一致、無 rich text 標籤；新模組不含網路 API。
- ⑤ 三個沿用的翻譯 key 存在；`CLIENT_NAMESPACES.scoreboard` 含 `scoreboard` 與 `recording`。
- ⑥ 沒有列舉全部 storage key 的清單或測試需要同步。
- ⑦ 0 ERROR、WARNING 恰為「沿用的 spec 警告」所列的 1 個；ADDED 標題無重複、本文皆 ≤ 500。
- proposal Impact 的新增檔案清單原漏列 `overlay-frame.ts` 與 `overlay-frame.test.ts`（design D6 與 tasks 2.7 有列），已補上。
