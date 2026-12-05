# Design: i18n-scoreboard

## Context

runbook L4。L1 建好 `/en` 路由與 `hardcodedHan` 守門，L2 定下 key 範式（非 React 模組回傳 key、`tests/zh-text/` 提供既有測試的中文比對值）與 `CLIENT_NAMESPACES.scoreboard = ["sync"]`，L3 定下錯誤碼。計分板頁 `app/[locale]/scoreboard/page.tsx` 已用 `pickMessages(messages, CLIENT_NAMESPACES.scoreboard)` 包巢狀 provider，本身不含漢字；登記表一改，計分板元件就拿得到新 namespace。

### 盤點：檔案 → 行數 → namespace

以 `hardcodedHan` 同一套規則（TypeScript AST 走訪字串常值、樣板字串各段、JSX 文字，註解不算）掃描，路徑相對 `nextjs-pickball/`。「漢字行」是含寫死漢字的行數。

| 檔案 | 總行數 | 漢字行 | 漢字所在行 | 去向 |
|---|---:|---:|---|---|
| `components/scoreboard/ActionBar.tsx` | 91 | 9 | 49,53,55,61,65,71,73,77,83 | `scoreboard.actions`、`scoreboard.resetDialog`、`recording.entry` |
| `components/scoreboard/GameOverDialog.tsx` | 101 | 6 | 54,71,83,87,91,94 | `scoreboard.gameOver`、`recording.gameOver` |
| `components/scoreboard/MatchBindingNotice.tsx` | 29 | 4 | 14,16,20,23 | `scoreboard.bindingNotice` |
| `components/scoreboard/OrientationHint.tsx` | 61 | 2 | 53,55 | `scoreboard.orientationHint` |
| `components/scoreboard/Scoreboard.tsx` | 294 | 6 | 48,49,54,200,236,243 | `scoreboard.feedback`、`scoreboard.focus`、`scoreboard.teams` |
| `components/scoreboard/ScoreboardSetup.tsx` | 180 | 11 | 88,99,107,108,117,122,123,129,133,159,168 | `scoreboard.setup`、`scoreboard.focus` |
| `components/scoreboard/ServeIndicator.tsx` | 28 | 1 | 17 | `scoreboard.serve` |
| `components/scoreboard/TeamPanel.tsx` | 135 | 4 | 91,95,126,129 | `scoreboard.panel`、`scoreboard.missingPlayer` |
| `components/scoreboard/recording/LeaveConfirmDialog.tsx` | 48 | 5 | 22,35,37,41,42 | `recording.leave` |
| `components/scoreboard/recording/RecordingPanel.tsx` | 401 | 32 | 73-75,79-81,195,208,219,231,242,253,289,292,296,322,326,330,338,350,359,361,364,367,371,373,378,382,387,388,391,392 | `recording.panel`、`recording.quality`、`recording.hints`、`recording.result`、`recording.discardDialog`、`recording.stopReason`、`recording.cameraError`、`recording.support` |
| `components/scoreboard/recording/downloadBlob.ts` | 14 | 0 | — | — |
| `lib/scoreboard/recording/captions.ts` | 87 | 5 | 16,21,25,28,30 | `recording.caption`（改回傳 key） |
| `lib/scoreboard/recording/support.ts` | 29 | 2 | 19,20 | `recording.support`（改回傳 key） |
| `lib/scoreboard/storage.ts` | 94 | 3 | 43,49,74 | 不翻譯：皆為 `console.warn` 開發者 log（D5） |
| `lib/scoreboard/match-slots.ts` | 115 | 5 | 35,52,57,85,102 | 不翻譯：皆為 `console.warn` 開發者 log（D5） |
| `lib/scoreboard/` 其餘 11 檔（`radio-navigation`、`storage-keys`、`recording/{browser-deps,drag-bounds,file-name,mime-type,navigation-guard,quality-storage,quality,save-video,session-store}`） | — | 0 | — | — |
| `lib/matchmaker/scoreboard-binding.ts` | 277 | 2 | 14（`MISSING_PLAYER_NAME`）、233（`TARGET_SCORE_LOCKED_REASON`） | 14：改為匯入 `lib/scoreboard/missing-player.ts` 的同名常數（D4）；233：不動，依 Wave 3 裁定該檔由 L5 列為逐檔永久項目（D6） |
| `app/[locale]/scoreboard/page.tsx` | — | 0 | — | 不改檔 |
| `hooks/useScoreboardStore`、`useRemoteScoreboardStore`、`useRemoteMatchSlotStore`、`useRecordingSession`、`useLeaveConfirm`、`useDraggablePosition`、`useFullscreen`、`useOrientation`、`useFocusMode` | — | 0 | — | 只有 `useRecordingSession.ts` 要改（D2） |

合計：元件 80 行、`lib/scoreboard/` 15 行（其中 8 行為 log）、`scoreboard-binding.ts` 2 行。

### 持久化文字盤點（R9）

| 儲存處 | 內容 | 含介面文字？ |
|---|---|---|
| LocalStorage `scoreboard:current:v1`、D1 計分板狀態 | `ScoreboardState`（分數、發球、模式、目標分數、`teamPlayers`） | 獨立計分板的 `teamPlayers` 為 `null`；「我方」「對方」只在顯示時產生，不存 |
| LocalStorage `scoreboard:matches:v1`、D1 計分板槽 | 每個 matchId 的 `ScoreboardState`，`teamPlayers` 由對戰頁 seed 寫入 | **有**：查無此人的球員 `name` 存「已離開名單」 |
| LocalStorage `scoreboard:recording-quality:v1` | `"720p"`／`"1080p"` | 否 |
| sessionStorage `scoreboard:hint-dismissed` | `"1"` | 否 |
| 錄影結果（記憶體）與下載檔 | 影片、SRT；檔名 `pickleball-YYYYMMDD-HHmm` | SRT 為介面文字，但只存在記憶體並在停止時產生（D2）；檔名不含語系文字 |

唯一被存下來的介面文字是「已離開名單」，處理見 D4。

### next-intl API 查證（Context7，`/amannn/next-intl`，2026-12-05）

- `useTranslations("auth.SignUp")` 可傳以 `.` 串接的巢狀 namespace，剩下的層級在 `t("form.placeholder")` 再用 `.` 存取：本 change 用 `useTranslations("recording.caption")` 等寫法。
- ICU `select`（`{gender, select, female {...} other {...}}`）可用於訊息內，本 change 以 `select` 表達隊伍、場邊、勝方。
- 數字參數不帶格式時原樣輸出（`{count}` → `30000`），帶 `{count, number}` 才依語系分組。本 change 依此決定哪些參數要帶 `number`（D7）。
- Context7 只有目前版本文件（專案為 4.16.3），以上皆為 4.x 穩定 API；英文單元測試實際渲染每個帶參數的 key，替身的 `onError` 會擋缺參數。

## Goals

- `/en/scoreboard` 的計分板與錄影介面全為英文，中文語系逐字不變。
- SRT 字幕以開始錄影當下的語系產生，同一檔不混語言。
- 既有 LocalStorage／D1 資料不遷移、不失效。
- 英文文案較長時，手機直向、專注模式、綁定模式與錄影直向精簡版面仍不溢出。
- 允許清單刪除兩個 `removeIn: "i18n-scoreboard"` 目錄項目。

## Non-Goals

- 不翻譯 `TARGET_SCORE_LOCKED_REASON` 與 `RoundControls`（L5）。
- `lib/matchmaker/**` 只改 `scoreboard-binding.ts` 的佔位常數來源（一行匯入）；不改後端、核心套件、D1 schema。
- 不改 `export-scene.ts` 自己的「已離開名單」常數（L6）。
- 不加語系切換鈕、不補 `Scoreboard` 跨語系 `push(href, { locale })` 的測試（runbook 指定 L9）。
- 不支援 390px 以下寬度（沿用「RWD 排版」Requirement 的支援下限）。

## Decisions

### Decision D1: namespace 規劃與 `CLIENT_NAMESPACES.scoreboard`

**Choice**: 擴充既有 `scoreboard` namespace 放計分板 capability 的文案，新增頂層 `recording` namespace 放錄影 capability 的文案；`CLIENT_NAMESPACES.scoreboard` 改為 `["sync", "scoreboard", "recording"]`。不加 `errors`：計分板頁沒有顯示核心錯誤的路徑（盤點無 `describeError`／`result.message` 使用者）。`scoreboard.metaTitle`／`metaDescription` 會一起送到前端，依 runbook L2 交接「量小，刻意接受」。

key 結構（深度 ≤ 3）：

- `scoreboard`：`metaTitle`、`metaDescription`（既有）、`teams.{us,them}`、`missingPlayer`、`panel.{targetScore,scoreLabel,winRallyLabel,winRally}`、`serve.{withServer,sideOnly}`、`feedback.{sideOut,serverSwitch}`、`actions.{undoLabel,undo,resetLabel,reset}`、`resetDialog.{title,description,cancel,confirm}`、`gameOver.{winner,close,backToMatchmaker,playAgain}`、`bindingNotice.{title,description,backToMatchmaker,useStandalone}`、`orientationHint.{message,dismiss}`、`setup.{court,modeLabel,doubles,singles,firstServerLabel,firstServerUs,firstServerThem,roundTargetScore,targetScoreLabel,backToMatchmaker}`、`focus.{enter,exit}`
- `recording`：`entry.{label,text}`、`panel.{region,timer,expand,collapse,closeCamera,limitWarning,retry,start,stop}`、`quality.{label,actual,fallback,hint1080p}`、`hints.{wakeLockUnavailable,stayInApp}`、`result.{summary,saveVideo,downloadSrt,saved,done,saveFirst,discard}`、`discardDialog.{title,description,cancel,confirm}`、`stopReason.{limit,interrupted,leftPage}`、`cameraError.{permissionDenied,notFound,unknown}`、`support.{insecureContext,unsupportedBrowser}`、`leave.{title,descriptionRecording,descriptionStopped,stay,leave}`、`gameOver.{stillRecording,stopAndSave}`、`caption.{score,servingDoubles,servingSingles,finished}`

完整中英對照見下方「翻譯 key 與英文文案」。

**Rationale**: 依 capability 分 namespace，各棒日後改錄影或計分板文案時不互相干擾；放進同一個 `scoreboard` 會讓 `scoreboard.recording.panel.timer` 超過 3 層。

**Alternatives considered**:
- 全部放進 `scoreboard`：錄影文案要壓成兩層（`scoreboard.recordingTimer` 之類），40 多個 key 擠在同一層難維護。
- 把 `metaTitle`／`metaDescription` 拆到 server 專用的 `scoreboardPage`：要改 `page-metadata.ts` 的 `PageNamespace`、`metadata.test.ts`、`metadata.spec.ts` 與 i18n 主 spec，只省兩個短字串。runbook 已裁定接受。

### Decision D2: SRT 字幕走 key 範式，語系在開始錄影時鎖定

**Choice**:
- `lib/scoreboard/recording/captions.ts` 的 `describeScoreCaption(state)` 改回傳 `readonly [MessageDescriptor<CaptionKey>, MessageDescriptor<CaptionKey>]`：第一項 `{ key: "score", params: { us, them } }`，第二項依狀態為 `servingDoubles`（`team`、`serverNumber`、`side`）、`servingSingles`（`team`、`side`）或 `finished`（`winner`）。`team`／`winner` 為 `"us" | "them"`、`side` 為 `"right" | "left"`，翻譯檔以 ICU `select` 取字。`CaptionKey` 以 `import type zhTW` 推導為 `keyof (typeof zhTW)["recording"]["caption"]`。`buildCaptionCues`、`formatSrtTimestamp`、`serializeSrt` 與 `session-store.ts` 都不改（仍收字串）。
- 新增 `i18n/message-descriptor.ts`（依 Wave 3 裁定由本棒建立，L6 沿用，形狀不得改）：
  ```ts
  /** 非 React 模組回傳的「翻譯 key＋ICU 參數」；由元件或 hook 以 t(d.key, d.params) 翻譯 */
  export interface MessageDescriptor<K extends string = string> {
  	/** 相對於呼叫端 useTranslations(namespace) 的 key，例如 recording.caption 底下的 "score" */
  	readonly key: K;
  	/** ICU 參數；只放語言中立的值（列舉字串、數字），不放已翻譯的文字。不需要參數時省略 */
  	readonly params?: Readonly<Record<string, string | number>>;
  }
  ```
  只有型別、沒有執行期程式碼，不匯入 `next-intl` 也不匯入翻譯檔；`K` 由各模組以 `import type zhTW` 推導的 key 聯集收窄（本棒為 `CaptionKey`，`Scoreboard.tsx` 的 Side Out／換發球員提示為 `scoreboard.feedback` 的 key）。
- `hooks/useRecordingSession.ts`（React hook，可用 `next-intl`）以 `useTranslations("recording.caption")` 取翻譯函式；`start()` 時把**當下的**翻譯函式存進 ref，之後每次記錄字幕都用 ref 裡那一個把兩個描述翻好、以 `"\n"` 接起來交給 session。下一次 `start()` 才換新的翻譯函式。
- `tests/zh-text/captions.ts` 匯出同名的 `describeScoreCaption(state): string`，以 zh-TW.json 的值把兩個描述組回中文字串，供既有測試只改 import。ICU `select` 須實際格式化：以 `createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "recording.caption" })` 翻兩個描述後以 `"\n"` 接起（`createTranslator` 從 `"next-intl"` 匯入即可——全域替身以 `...actual` 轉出原版；不得寫中文字面值，也不得匯入 `tests/i18n-mock.ts` 的內部狀態）。

**Rationale**: `captions.ts` 是非 React 模組，依 i18n 主 spec「非 React 模組以翻譯 key 回傳使用者文案」不得匯入 `next-intl` 或以值匯入翻譯檔。由呼叫端傳入已翻好的字串雖然也行，但每個呼叫端都得自己組字，ICU 參數名稱散在兩處；回傳描述則讓參數與 key 一起由 `captions.ts` 決定，由守門測試檢查 key 存在。鎖定在 `start()` 是因為 SRT 是一整份檔案，混語言就不能用；實際上換語系會換頁、觸發 `leavePage()` 停止錄影，鎖定主要是讓行為有明確定義且可測。

**Alternatives considered**:
- `describeScoreCaption(state, labels)` 由呼叫端傳入已翻譯的隊名、場邊等：中文「我方發球 #2 · 左場」與英文「Their serve #2 · Left court」語序不同，靠字串拼接會違反「ICU 不以字串拼接」的硬規則。
- 每則字幕用當時的翻譯函式（不鎖定）：同一個 SRT 可能前半中文後半英文。
- 把翻好的文字存進 session-store：要改 `session-store.ts` 的 API 與其測試，收益相同。

### Decision D3: 支援偵測改為 key 對照表

**Choice**: `support.ts` 的 `RECORDING_SUPPORT_MESSAGES`（中文）改為 `RECORDING_SUPPORT_MESSAGE_KEYS: Record<Exclude<RecordingSupport, "supported">, SupportMessageKey>`，值為 `insecureContext`、`unsupportedBrowser`；`RecordingPanel` 以 `useTranslations("recording.support")` 顯示。`tests/zh-text/recording-support.ts` 匯出同名的 `RECORDING_SUPPORT_MESSAGES`（值讀自 zh-TW.json）。

**Rationale**: 與 D2、`sync-status.ts` 同一範式。檔名用 `recording-support.ts` 而非 `support.ts`，避免日後其他棒的 `support` 模組撞名。

**Alternatives considered**:
- 把對照表搬進 `RecordingPanel.tsx`：`support.test.ts` 的既有斷言要搬檔或改寫，違反「既有測試只改 import」。

### Decision D4: 已離開名單的佔位值維持儲存值不變，顯示時翻譯

**Choice**: 儲存值「已離開名單」不改、不遷移。新增 `lib/scoreboard/missing-player.ts`：`export const MISSING_PLAYER_NAME = "已離開名單"` 與 `isMissingPlayerName(name: string): boolean`。`TeamPanel` 的姓名色塊在 `isMissingPlayerName(badge.name)` 為真時改顯示 `t("missingPlayer")`（`title` 同值）。`lib/matchmaker/scoreboard-binding.ts` 刪掉自己的字面量，改為從 `@/lib/scoreboard/missing-player` 匯入 `MISSING_PLAYER_NAME`（`lib/matchmaker` → `lib/scoreboard` 的方向，該檔原本就匯入 `../scoreboard/match-slots`），檔頭註解改寫為「佔位值由計分板端定義、顯示時翻譯」。`missing-player.test.ts` 以 `buildMatchSlotSeed` 實際產生 seed 檢查辨識結果。`missing-player.ts` 列為允許清單永久逐檔項目，理由「persisted sentinel value stored in LocalStorage and D1 match slots; translated at render time」。

**Rationale**: 計分板槽已存在使用者的 LocalStorage 與 D1；改儲存值就得遷移兩處資料，否則舊資料在英文介面永遠顯示中文。把它當成「佔位代碼」、顯示時翻譯，零遷移、新舊資料一致，且 `scoreboard-binding.test.ts:300` 的 `name: "已離開名單"` 斷言不用動。`lib/scoreboard/` 不得 import `lib/matchmaker/`（「綁定場次的隊伍標示」Requirement），所以佔位值放在 `lib/scoreboard/`，由測試檔跨目錄檢查。

**Alternatives considered**:
- 存空字串或 `null` 當佔位：`PlayerBadgeSchema.name` 是 `z.string()`，`null` 要改核心 schema；空字串則要改 `scoreboard-binding.ts` 與其既有測試，且已存的「已離開名單」舊資料仍需相容判斷，兩套並存。
- `scoreboard-binding.ts` 保留自己的字面量、兩邊各宣告一份：寫入端（seed）與辨識端（`TeamPanel`）的字面量會各自漂移，一邊改字另一邊就再也認不出舊資料；集中在 `missing-player.ts` 並由 `missing-player.test.ts` 以 `buildMatchSlotSeed` 實際產生的 seed 跨目錄檢查，才綁得住兩端。（本棒之後 `scoreboard-binding.ts` 仍有 `TARGET_SCORE_LOCKED_REASON` 一行漢字，見 D6；L6 不得假設該檔已無漢字。）
- 真實球員剛好取名「已離開名單」會被誤認：機率可忽略，且只影響顯示文字。

### Decision D5: `lib/scoreboard/{storage,match-slots}.ts` 的 log 維持中文，收窄為永久逐檔項目

**Choice**: 兩檔的 8 行漢字全在 `console.warn`（schema 不合法、寫入失敗等），是開發者在主控台看的訊息，不翻譯。允許清單的 `nextjs-pickball/lib/scoreboard/` 目錄項目收窄為 `nextjs-pickball/lib/scoreboard/storage.ts`、`nextjs-pickball/lib/scoreboard/match-slots.ts` 兩個永久項目，理由「developer console warnings, not shown in the UI」。

**Rationale**: 守門管的是「會出現在介面上的文字」；後端 log 也不翻譯（i18n 主 spec）。i18n 主 spec「寫死漢字的允許清單只減不增」允許負責的 change 在 design 寫明理由後把收窄項目設為永久。

**Alternatives considered**:
- 改成英文 log：可以不留允許項目，但與專案「說明一律繁體中文」的慣例不一致。Wave 3 裁定（2026-12-05）：開發者 log 維持中文、所在檔列逐檔永久項目，L5 的 `lib/matchmaker/{round-storage,storage}.ts` 同此處理。

### Decision D6: `TARGET_SCORE_LOCKED_REASON` 不動，該檔由 L5 列為逐檔永久項目

**Choice**: 本棒不動 `TARGET_SCORE_LOCKED_REASON` 與 `isTargetScoreLocked` 的回傳形狀，只把「已離開名單」佔位常數移到 `lib/scoreboard/missing-player.ts`（D4）。中文理由只由 `components/matchmaker/RoundControls.tsx:97,262` 顯示，屬 L5 的元件；L5 改為 `RoundControls` 只讀 `.locked` 並顯示自己的 `controls.targetScoreLocked`。依 Wave 3 裁定，`scoreboard-binding.ts` 由 L5 列為允許清單逐檔永久項目（主 spec round-lifecycle 要求輸出中文鎖定原因，該 Requirement 無法在 strict 下 MODIFIED）；刪除 `reason` 欄位與該常數列為後續候選，不在本批。

**Rationale**: 本棒先合併時 `RoundControls` 仍顯示 `result.reason`；此時把它換成 key 或刪掉，對戰頁會顯示 key 字串或空白，且 `scoreboard-binding.test.ts` 的 4 處中文斷言要改。`lib/matchmaker/` 目錄項目（`removeIn: "i18n-matchmaker-data"`）本棒不動；`scoreboard-binding.ts` 在本棒後仍有 1 行漢字（第 233 行），目錄項目不會過期，L6 不得假設該檔已無漢字。

**Alternatives considered**:
- 本棒改成回傳 key 並順手改 `RoundControls`：跨進 L5 範圍，與 L5 已規劃的 `controls.targetScoreLocked` 重複。

### Decision D7: 元件文案的 ICU 形狀

**Choice**:
- 隊伍、場邊、勝方一律以列舉值配 ICU `select`（`{team, select, us {...} other {...}}`），不傳已翻譯的隊名當參數。`panel.scoreLabel` 與 `panel.winRallyLabel` 也遵守此規則：`TeamPanel` 本來就有 `team` prop，兩個 key 以 `{team, select, us {…} other {…}}` 取隊名，傳 `team` 列舉值；`label` prop 只用於名稱行顯示（其唯一來源是 `Scoreboard` 的 `t("teams.us")`／`t("teams.them")`，無隊名、球員名等其他來源）。
- 分數在 `scoreLabel`／`winRallyLabel` 英文用 `plural`（`{score, plural, one {# point} other {# points}}`）；中文維持「{score} 分」。
- 數字參數（比分、發球員編號、場地編號、目標分數、解析度寬高、檔案大小 MB）一律用不帶格式的 `{x}`，輸出與現行 `${x}` 樣板相同、不分組：解析度 `1920` 若帶 `number` 會變 `1,920`；檔案大小現行為 `Math.round(...)` 直接輸出，帶 `number` 時超過 999 MB 會在中文多出千分位逗號而破壞逐字相同（720p／1080p 的碼率上限約 300／450 MB，但 iPhone 不保證遵守 `videoBitsPerSecond`）。計時 `elapsed`／`limit` 由既有 `formatClock` 產生 `mm:ss` 字串。
- `LeaveConfirmDialog` 的兩種說明各為一則完整句子（`descriptionRecording`、`descriptionStopped`），不再以 `KEEP_NOTICE` 串接。
- ActionBar 可見的「Undo」原本就是英文，仍移入 `scoreboard.actions.undo`（中英值皆為「Undo」）以免同一列混用來源。
- ICU 的單引號：英文值內 `'` 後不接 `{`，不需跳脫（`Can't`、`doesn't` 正常輸出）；若日後要在 `{` 前放撇號需寫成 `''`。

**Rationale**: 照 runbook 的硬規則（參數只放語言中立值、ICU 不以字串拼接）。本棒的數字都是計數或規格值，中英文都以不分組的阿拉伯數字呈現，「數字依語系格式化」在此無差異，而中文逐字不變優先。

**Alternatives considered**:
- `Side Out · 換{team}發球` 傳隊名參數：英文語序是「Their serve」，無法用同一模板。

### Decision D8: 允許清單的收窄順序

**Choice**: §2 先把兩個目錄項目收窄為逐檔項目：12 個待翻譯檔（10 個元件、`captions.ts`、`support.ts`）`removeIn: "i18n-scoreboard"`，`storage.ts`、`match-slots.ts` 為 `null`。之後每個翻譯任務的 RED 刪掉該檔的項目（守門轉紅並列出該檔）並寫英文測試（轉紅），GREEN 搬字串後兩者轉綠。§3 新增 `missing-player.ts` 時同時加入其永久項目。最後以 `i18n/hardcoded-han-scoreboard.test.ts` 固定結果。

**Rationale**: 逐檔收窄讓每個任務都有守門的真紅燈，且任何時刻全套測試都是綠的（只在單一任務的 RED commit 內紅）。

**Alternatives considered**:
- 一次刪兩個目錄項目：守門從第一個任務一路紅到最後，中間每個 commit 全套測試都失敗，審查者無法判斷新的紅燈。

### Decision D9: E2E 的放置

**Choice**: 英文計分板介面、版面與 namespace 序列化放 `tests/e2e/i18n/scoreboard.spec.ts`（`i18n` project）；英文錄影版面與字幕放 `tests/e2e/recording/i18n-scoreboard-recording.spec.ts`（`recording` project）；既有 `tests/e2e/recording/i18n-leave.spec.ts` 改用英文選取器。綁定模式以 `addInitScript` 直接寫 `scoreboard:matches:v1`（沿用 `scoreboard-binding.spec.ts` 慣例），不經對戰頁，避免依賴 L5 的英文文案。全部只寫、只做 `playwright test --list`，執行集中在合併前 gate。

**Rationale**: 錄影需要假攝影機旗標與相機權限，這些只設在 `recording` project（`playwright.config.ts` 註明不能帶進其他瀏覽器）；L1 的 `i18n-leave.spec.ts` 已是先例。

**Alternatives considered**:
- 在 `i18n` project 加假攝影機旗標：改動 Playwright 設定，影響其他 spec。

### Decision D10: `useLeaveConfirm` 與 navigation-guard 不改

**Choice**: 不改。`hooks/useLeaveConfirm.ts` 與 `lib/scoreboard/recording/navigation-guard.ts` 無漢字；離開後的導向由 `Scoreboard.tsx` 以 `splitLocalePrefix` 拆出語系再 `router.push(href, { locale })`（L1 已處理，`i18n-leave.spec.ts` 驗收）。`beforeunload` 的提示文字由瀏覽器決定，無法自訂。

**Rationale**: 盤點確認沒有缺口。

**Alternatives considered**:
- 無。

### Decision D11: 英文版面溢出的備案

**Choice**: 先用短英文文案（見下表，例如設定列先發選項用「Serve: Us」「Serve: Them」以放進 `w-36` 的下拉框；錄影直向提示用短句）。若合併前 gate 仍溢出，依序：① 縮短英文文案（需改術語表時記入 runbook）② 只對英文縮小該元素字級（以 `[lang=en]` 選擇器，不得用寬度斷點指定分數字級，`TeamPanel.contract.test.ts` 會擋）③ 回報 coordinator。

**Rationale**: L2 navbar 的處理方式；溢出只有 E2E 抓得到，單元測試無法量版面。

**Alternatives considered**:
- 先改版面結構：超出本棒範圍，且「RWD 排版」已說明 390px 以下需另案重設計。

### Decision D12: 中文值逐字不變的保證

**Choice**: 中文值直接剪貼自現行字面量，並以三層保證：
1. **機械核對（tasks 2.2 驗收）**：以不 commit 的 python 指令走訪 `zh-TW.json` 的 `scoreboard`（`metaTitle`、`metaDescription` 除外）與 `recording` 每個值，以 ICU 參數 `{x}` 與 `select` 分支邊界切成片段，每個含漢字的片段（含其中的標點與空白）MUST 逐字出現在 `git show main:<盤點表的來源檔>` 的串接內容中；任一片段找不到即停下核對。這一層涵蓋全部 key。
2. **既有中文測試**：`captions.test.ts`、`useRecordingSession.test.tsx`、`support.test.ts` 經 `tests/zh-text/` 以翻譯檔的值比對原字面量；`GameOverDialog`、`OrientationHint`、`RecordingPanel` 的既有測試已斷言大部分中文文字。
3. **新增中文 regression guard**（字面量逐字照 test-plan）：補上第 2 層沒覆蓋到的文字——`ActionBar`、`TeamPanel`、`ServeIndicator`、`ScoreboardSetup`、`MatchBindingNotice`、`LeaveConfirmDialog` 全部；`Scoreboard` 的「Side Out · 換對方發球」「換發球員 #2」與「退出專注模式」；`GameOverDialog` 的「對方獲勝」；`OrientationHint` 的「關閉提示」；`RecordingPanel` 的停止原因 `limit`、三種相機錯誤、「重試」、螢幕常亮提示、「展開錄影視窗」「收合錄影視窗」與「影片已存檔」。（以 2026-12-05 `main` 的 grep 盤點：上列文字在既有單元測試中沒有任何斷言。）

既有 zh E2E 不改。

**Rationale**: 搬字串最常見的錯誤是中文值少一個標點；元件測試的字面量斷言能在搬移當下抓到。

**Alternatives considered**:
- 只靠 E2E：E2E 只在合併前跑，太晚。

## 翻譯 key 與英文文案

中文欄與現行字面量逐字相同。`{x}` 為 ICU 參數。

| key | zh-TW | en |
|---|---|---|
| `scoreboard.teams.us` | 我方 | Us |
| `scoreboard.teams.them` | 對方 | Them |
| `scoreboard.missingPlayer` | 已離開名單 | Left the roster |
| `scoreboard.panel.targetScore` | {targetScore} 分制 | Play to {targetScore} |
| `scoreboard.panel.scoreLabel` | {team, select, us {我方} other {對方}}目前 {score} 分 | {team, select, us {Us} other {Them}}: {score, plural, one {# point} other {# points}} |
| `scoreboard.panel.winRallyLabel` | {team, select, us {我方} other {對方}}贏這一球，當前 {score} 分 | Rally to {team, select, us {Us} other {Them}}, {score, plural, one {# point} other {# points}} |
| `scoreboard.panel.winRally` | 贏這球 + | Won rally + |
| `scoreboard.serve.withServer` | Server #{serverNumber} · {side, select, right {右場} other {左場}} | Server #{serverNumber} · {side, select, right {Right court} other {Left court}} |
| `scoreboard.serve.sideOnly` | {side, select, right {右場} other {左場}} | {side, select, right {Right court} other {Left court}} |
| `scoreboard.feedback.sideOut` | Side Out · {team, select, us {換我方發球} other {換對方發球}} | Side Out · {team, select, us {Our serve} other {Their serve}} |
| `scoreboard.feedback.serverSwitch` | 換發球員 #{serverNumber} | Switch to server #{serverNumber} |
| `scoreboard.actions.undoLabel` | 撤銷上一分 | Undo last point |
| `scoreboard.actions.undo` | Undo | Undo |
| `scoreboard.actions.resetLabel` | 重置比賽 | Reset match |
| `scoreboard.actions.reset` | 重置 | Reset |
| `scoreboard.resetDialog.title` | 確定要重置比賽？ | Reset the match? |
| `scoreboard.resetDialog.description` | 目前的分數與發球紀錄將會清空，比賽回到 0-0 起手。 | The current score and serve history will be cleared, and the match will restart from 0-0. |
| `scoreboard.resetDialog.cancel` | 取消 | Cancel |
| `scoreboard.resetDialog.confirm` | 確定重置 | Reset |
| `scoreboard.gameOver.winner` | {winner, select, us {我方獲勝} other {對方獲勝}} | {winner, select, us {We win} other {They win}} |
| `scoreboard.gameOver.close` | 關閉 | Close |
| `scoreboard.gameOver.backToMatchmaker` | 返回對戰 | Back to matches |
| `scoreboard.gameOver.playAgain` | 再來一局 | Play again |
| `scoreboard.bindingNotice.title` | 這場比賽目前無法計分 | This match can't be scored right now |
| `scoreboard.bindingNotice.description` | 可能是本輪已重新配對，或該場次已被刪除。請回到對戰頁確認，或改用不綁定場次的獨立計分板繼續計分。 | The round may have been reshuffled, or this match was deleted. Go back to the Matches page to check, or keep scoring on a standalone scoreboard that isn't linked to a match. |
| `scoreboard.bindingNotice.backToMatchmaker` | 回到對戰頁 | Back to matches |
| `scoreboard.bindingNotice.useStandalone` | 改用獨立計分板 | Use standalone scoreboard |
| `scoreboard.orientationHint.message` | 建議橫向使用，體驗更好 | Turn your device sideways for the best view |
| `scoreboard.orientationHint.dismiss` | 關閉提示 | Dismiss hint |
| `scoreboard.setup.court` | 場地 {courtNumber} | Court {courtNumber} |
| `scoreboard.setup.modeLabel` | 比賽形式 | Match format |
| `scoreboard.setup.doubles` | 雙打 | Doubles |
| `scoreboard.setup.singles` | 單打 | Singles |
| `scoreboard.setup.firstServerLabel` | 先發球方 | Serving first |
| `scoreboard.setup.firstServerUs` | 先發：我方 | Serve: Us |
| `scoreboard.setup.firstServerThem` | 先發：對方 | Serve: Them |
| `scoreboard.setup.roundTargetScore` | 本輪 {targetScore} 分制 | Round: play to {targetScore} |
| `scoreboard.setup.targetScoreLabel` | 目標分數 | Target score |
| `scoreboard.setup.backToMatchmaker` | 返回對戰 | Back to matches |
| `scoreboard.focus.enter` | 進入專注模式 | Enter focus mode |
| `scoreboard.focus.exit` | 退出專注模式 | Exit focus mode |
| `recording.entry.label` | 開啟錄影 | Open recording |
| `recording.entry.text` | 錄影 | Record |
| `recording.panel.region` | 錄影 | Recording |
| `recording.panel.timer` | 錄影中 {elapsed}／{limit} | Recording {elapsed} / {limit} |
| `recording.panel.expand` | 展開錄影視窗 | Expand recording window |
| `recording.panel.collapse` | 收合錄影視窗 | Collapse recording window |
| `recording.panel.closeCamera` | 關閉相機 | Close camera |
| `recording.panel.limitWarning` | 錄影將在 2 分鐘後自動停止 | Recording stops automatically in 2 minutes |
| `recording.panel.retry` | 重試 | Retry |
| `recording.panel.start` | 開始錄影 | Start recording |
| `recording.panel.stop` | 停止錄影 | Stop recording |
| `recording.quality.label` | 畫質 | Quality |
| `recording.quality.actual` | 實際畫質 {width}×{height} | Actual quality {width}×{height} |
| `recording.quality.fallback` | 相機不支援 1080p，已改用 {width}×{height} | Camera doesn't support 1080p; using {width}×{height} |
| `recording.quality.hint1080p` | 1080p 檔案約為 720p 的兩倍，長時間錄影較容易因記憶體不足而中斷 | 1080p files are about twice the size of 720p; long recordings may stop if memory runs low |
| `recording.hints.wakeLockUnavailable` | 無法保持螢幕常亮，請暫時關閉手機的自動鎖定 | Can't keep the screen on; turn off auto-lock for now |
| `recording.hints.stayInApp` | 錄影中請勿切換 App 或鎖定螢幕，否則錄影會中斷 | Don't switch apps or lock the screen while recording, or it will stop |
| `recording.result.summary` | 錄影長度 {duration} · 約 {sizeMb} MB | Length {duration} · about {sizeMb} MB |
| `recording.result.saveVideo` | 存影片 | Save video |
| `recording.result.downloadSrt` | 下載字幕檔（SRT） | Download captions (SRT) |
| `recording.result.saved` | 影片已存檔 | Video saved |
| `recording.result.done` | 完成 | Done |
| `recording.result.saveFirst` | 請先存檔或放棄這段影片，才能開始下一段 | Save or discard this video before recording another |
| `recording.result.discard` | 放棄影片 | Discard video |
| `recording.discardDialog.title` | 確定要放棄這段影片？ | Discard this video? |
| `recording.discardDialog.description` | 影片與字幕都會刪除，無法復原。 | The video and captions will be deleted. This can't be undone. |
| `recording.discardDialog.cancel` | 取消 | Cancel |
| `recording.discardDialog.confirm` | 放棄影片 | Discard video |
| `recording.stopReason.limit` | 已達錄影時間上限，已自動停止 | Recording stopped automatically at the time limit. |
| `recording.stopReason.interrupted` | 錄影已中斷（離開了此頁面或相機被系統停止），已錄到的部分仍可存檔 | Recording was interrupted (you left this page or the system stopped the camera). You can still save what was recorded. |
| `recording.stopReason.leftPage` | 離開計分板時錄影已自動停止，已錄到的部分仍可存檔 | Recording stopped when you left the scoreboard. You can still save what was recorded. |
| `recording.cameraError.permissionDenied` | 無法使用相機或麥克風：請在瀏覽器的網站設定允許相機與麥克風後重試 | Can't use the camera or microphone. Allow both in your browser's site settings, then retry. |
| `recording.cameraError.notFound` | 找不到可用的相機 | No camera found |
| `recording.cameraError.unknown` | 無法開啟相機，請重試 | Couldn't open the camera. Please retry. |
| `recording.support.insecureContext` | 錄影需要安全連線（https），請改用正式網址開啟 | Recording needs a secure (https) connection. Open the site from its https address instead. |
| `recording.support.unsupportedBrowser` | 此瀏覽器不支援錄影，請改用 Safari 或 Chrome 開啟 | This browser doesn't support recording. Open the site in Safari or Chrome instead. |
| `recording.leave.title` | 錄影尚未存檔 | Recording not saved |
| `recording.leave.descriptionRecording` | 離開後錄影會停止。影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。 | Leaving stops the recording. The video is kept for now, so you can save it when you return to the scoreboard; refreshing or closing the tab will lose it. |
| `recording.leave.descriptionStopped` | 影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。 | The video is kept for now, so you can save it when you return to the scoreboard; refreshing or closing the tab will lose it. |
| `recording.leave.stay` | 留在此頁 | Stay on this page |
| `recording.leave.leave` | 仍要離開 | Leave anyway |
| `recording.gameOver.stillRecording` | 錄影仍在進行中 | Recording is still in progress |
| `recording.gameOver.stopAndSave` | 停止錄影並存檔 | Stop recording and save |
| `recording.caption.score` | 我方 {us} : {them} 對方 | Us {us} : {them} Them |
| `recording.caption.servingDoubles` | {team, select, us {我方} other {對方}}發球 #{serverNumber} · {side, select, right {右場} other {左場}} | {team, select, us {Our serve} other {Their serve}} #{serverNumber} · {side, select, right {Right court} other {Left court}} |
| `recording.caption.servingSingles` | {team, select, us {我方} other {對方}}發球 · {side, select, right {右場} other {左場}} | {team, select, us {Our serve} other {Their serve}} · {side, select, right {Right court} other {Left court}} |
| `recording.caption.finished` | 比賽結束 · {winner, select, us {我方獲勝} other {對方獲勝}} | Game over · {winner, select, us {We win} other {They win}} |

實作時以現行原始碼重新逐字核對中文欄（本表依盤點時的原始碼抄錄）；若中文欄與原始碼不同，以原始碼為準並回報。

## 新增術語（術語表沒有的詞）

已於 2026-12-05 術語整合收錄進 runbook 術語表「Wave 3 追加」的「計分板與錄影」；本表與其逐條一致，兩者衝突時以 runbook 為準。

| 中文 | 英文 | 備註 |
|---|---|---|
| 我方／對方 | Us／Them | 計分板隊伍標籤、字幕；直接當名詞用，不加冠詞 |
| 我方獲勝／對方獲勝 | We win／They win | |
| 我方發球／對方發球 | Our serve／Their serve | |
| 右場／左場 | Right court／Left court | 發球位置 |
| 發球員 #N | Server #N | 雙打發球員編號；計分板原本就用 Server # |
| 換發球員 | Switch to server | |
| N 分制 | Play to N | 沿用術語表「目標分數」的例句 |
| 贏這球 | Won rally | 按鈕文字；accessible name 用「Rally to <隊伍>」 |
| 比賽形式 | Match format | |
| 先發球方 | Serving first | 不用 First server（規則專有詞，指雙打第一位發球員；術語整合裁定） |
| 先發：我方 | Serve: Us | 下拉框寬度限制，用短形式 |
| 專注模式 | focus mode | |
| 獨立計分板 | standalone scoreboard | 不綁定場次的計分板 |
| 返回對戰／回到對戰頁 | Back to matches | 按鈕；連到對戰分頁（分頁名 Matches）。內文指該頁時寫 the Matches page（`bindingNotice.description`；術語整合裁定） |
| 已離開名單 | Left the roster | 球員已從名單移除的佔位名稱；計分板與匯出圖（L6）共用 |
| 重置比賽 | Reset match | |
| 撤銷上一分 | Undo last point | |
| 錄影（入口按鈕） | Record | 動作列按鈕文字 |
| 錄影（懸浮框名稱） | Recording | |
| 錄影中 | Recording | 計時前綴 |
| 畫質 | quality | |
| 存影片 | Save video | |
| 放棄影片 | Discard video | |
| 字幕檔（SRT） | captions (SRT) | |
| 錄影尚未存檔 | Recording not saved | |
| 留在此頁／仍要離開 | Stay on this page／Leave anyway | |
| 比賽結束 | Game over | 字幕 |

## 既有測試檔變動清單

原則：it／test 名稱與斷言意義不變，只改 import 或選取器的取值來源。

| # | 檔案 | 變動 | 原因 |
|---|---|---|---|
| 1 | `nextjs-pickball/lib/scoreboard/recording/captions.test.ts` | `describeScoreCaption` 改從 `@/tests/zh-text/captions` 匯入；`buildCaptionCues`、`formatSrtTimestamp`、`serializeSrt` 仍從 `./captions` | D2：`describeScoreCaption` 改回傳描述，中文字串改由 zh-text 組回 |
| 2 | `nextjs-pickball/hooks/useRecordingSession.test.tsx` | 第 5 行 `describeScoreCaption` 改從 `@/tests/zh-text/captions` 匯入 | 同上；hook 傳給 session 的仍是中文字串（預設語系 zh-TW），斷言不變 |
| 3 | `nextjs-pickball/lib/scoreboard/recording/support.test.ts` | `RECORDING_SUPPORT_MESSAGES` 改從 `@/tests/zh-text/recording-support` 匯入；`detectRecordingSupport` 仍從 `./support` | D3 |
| 4 | `nextjs-pickball/tests/e2e/recording/i18n-leave.spec.ts` | 「開啟錄影」「錄影」（region）「開始錄影」「錄影尚未存檔」「仍要離開」改用 `en.json` 對應值；`RECORDING_TIMER` 改為 `/Recording \d{2}:\d{2} \/ \d{2}:\d{2}/`；test 名稱與導向斷言不變 | L1 寫它時 `/en/scoreboard` 的錄影介面仍是中文，翻譯後中文選取器必找不到 |

逐一確認**不受影響**的既有測試（理由）：

- `components/scoreboard/{GameOverDialog,OrientationHint,Scoreboard}.test.tsx`、`components/scoreboard/recording/RecordingPanel.test.tsx`：預設語系 zh-TW，中文查詢與斷言輸出不變；不匯入被移走的常數；`RecordingPanel.test.tsx` 的 SRT 字面量是測試資料，不經 `captions.ts`。
- `components/scoreboard/TeamPanel.contract.test.ts`：讀原始碼確認沒有 `sm|md|lg|xl:text-`；本 change 不得加入這類 class（D11）。
- `lib/scoreboard/recording/network-free.test.ts`：禁止 `fetch(` 等字樣與 `@/lib/sync/`；`next-intl` 與 `@/i18n/message-descriptor` 不在禁止清單，但註解也不可寫出 `fetch(`。
- `lib/matchmaker/scoreboard-binding.test.ts`：儲存值不變（D4），第 300 行 `name: "已離開名單"` 照舊；`result.reason` 的 8 處斷言（其中 4 處為中文）本棒不動（D6）。
- `lib/scoreboard/{match-slots,storage}.test.ts`：只檢查 `console.warn` 被呼叫（`toHaveBeenCalledOnce`／`not.toHaveBeenCalled`），不比對內容；log 不改。`reducer.test.ts`、`rules.test.ts` 測的是核心套件的計分邏輯，與文案無關。
- `i18n/client-namespaces.test.ts` 既有 it「matchmaker 範圍恰為 sync 與 errors，其他範圍不含 errors」：`scoreboard` 仍不含 `errors`。本棒新增的 it 放在新檔 `i18n/client-namespaces-scoreboard.test.ts`（比照 L7、L8 的 `client-namespaces-<棒>.test.ts`），既有檔零修改；該檔 it 的改名屬 L5。
- `messages/messages.test.ts`、`i18n/pick-messages.test.ts`、`i18n/page-metadata.test.ts`、`app/[locale]/metadata.test.ts`：沒有對頂層 namespace 集合或 `scoreboard` namespace 內容做完整比對；`pageMetadata` 只取 `metaTitle`／`metaDescription`。
- 全 repo `setTestLocale("en")` 的既有測試（`page.errors.test.tsx`、`not-found.en.test.tsx`、`LoginForm.*`、`SiteNavbar.en`、`LocalFallbackBanner.en`、`AccountEntry.en`、`SyncStatusNotice.en`、`tests/i18n-*`）：都不渲染計分板元件。
- `toEqual`／`toStrictEqual`／`Object.keys(...).sort()` 掃描：計分板與錄影的測試沒有對 `describeScoreCaption` 回傳值、`RECORDING_SUPPORT_MESSAGES` 鍵集合或計分板 state 形狀做會因本 change 而變的完整比對；本 change 不新增 state／slot 欄位。
- `hooks/hooksInventory.test.ts`：不新增 hook。
- E2E：`tests/e2e/specs/{scoreboard,scoreboard-binding,scoreboard-local-mode}.spec.ts`、`tests/e2e/recording/scoreboard-recording.spec.ts` 都走中文網址，中文不變；`tests/e2e/i18n/{sync,metadata,routing,navbar}.spec.ts` 對 `/en/scoreboard` 只看同步提示、標題、`noindex` 與 navbar（以 href 定位），不受計分板文案影響。

## Risks / Trade-offs

- [Risk] 英文名稱行「Us · [色塊][色塊] · Play to 11」在雙打綁定模式較長，390px 直向可能折行壓縮面板 → Mitigation：E2E 量零捲動與 390x664 邊界餘量；溢出依 D11 處理。
- [Risk] 錄影直向精簡版面的英文提示變長，懸浮框變高而蓋到贏球鈕 → Mitigation：英文提示採短句；E2E 量 1080p＋專注模式的組合（最高的懸浮框）。
- [Risk] `Server #{serverNumber}` 的 `#` 若日後被包進 `plural` 會被當成數字佔位符 → Mitigation：`ServeIndicator.en.test.tsx` 斷言實際輸出「Server #2 · Left court」。
- [Risk] 巢狀 provider 漏登記 `recording`，單元測試（全域替身讀完整翻譯檔）抓不到 → Mitigation：新檔 `client-namespaces-scoreboard.test.ts` 鎖定登記表；E2E「計分板與錄影的翻譯只序列化進計分板頁」看 SSR HTML。
- [Risk] 與 L5～L8 同時改 `messages/*.json`、`client-namespaces.ts`、`hardcoded-han-allowlist.ts`、`nextjs-pickball/CLAUDE.md` 與 i18n 主 spec 同一條 Requirement → Mitigation：依 runbook 順序合併（L4 最先）；本棒把該 Requirement 本文改為只寫原則、範圍清單移到 Scenario「登記的範圍」，後合併者以前一棒封存後的主 spec 原文為底，只在該 Scenario 追加自己的範圍並新增自己的 Scenario（Open Questions 3）。
- [Risk] 字幕鎖定翻譯函式後，hook 在錄影中重新渲染時仍用舊翻譯 → 這正是預期行為；`start()` 每次重鎖，下一段錄影用新語系。
- [Risk] 真實球員名稱恰為「已離開名單」會被顯示成佔位文字 → 接受：只影響顯示，機率可忽略（D4）。

## Migration Plan

無資料遷移。LocalStorage 與 D1 的形狀與值都不變；舊的「已離開名單」佔位值在兩種語系都能正確顯示。部署沿用既有流程（先 hono-pickball 後 nextjs-pickball；本 change 不動後端）。回退：revert 合併 commit 即可，資料不受影響。

## Open Questions

以下原為 propose 時給 coordinator 的待決項，已依 runbook「Wave 3 交叉檢查與裁定」（2026-12-05）定案，記錄結論：

1. **開發者 log 的語言（D5）**：已裁定維持中文，`lib/scoreboard/{storage,match-slots}.ts` 列逐檔永久項目；L5 的 `lib/matchmaker/{round-storage,storage}.ts` 同此處理。
2. **`scoreboard-binding.ts` 的收尾（D4、D6）**：本棒只把「已離開名單」佔位常數移到 `lib/scoreboard/missing-player.ts`；`TARGET_SCORE_LOCKED_REASON` 不動。依 Wave 3 裁定，該檔由 L5 列為逐檔永久項目（`RoundControls` 改顯示自己的 `controls.targetScoreLocked`），刪除 `reason` 欄位列為後續候選；L6 不得假設該檔已無漢字。
3. **共同修改點的合併順序**：合併順序固定 L4 → L5 → L6 → L7 → L8 → L9。i18n「client 元件只收到所需的 namespace」全波採同一結構：L4（本棒，第一個合併）把本文改為只寫原則、範圍清單移到 Scenario「登記的範圍」；之後各棒只在該 Scenario 追加自己的範圍並新增自己的 Scenario。`client-namespaces.test.ts` 的 it 名稱不寫數量，matchmaker 那條由 L5 改名；本棒的新 it 放在新檔 `client-namespaces-scoreboard.test.ts`，不動既有檔。
4. **`i18n/message-descriptor.ts`**：由本棒建立，形狀見 D2，L6 沿用不改。
5. **`lib/scoreboard/missing-player.ts`**：L6 的 `export-scene.ts` 也有「已離開名單」常數，可改用此檔（不違反單向相依）；本棒不動 `export-scene.ts`。英文譯名「Left the roster」已收錄術語表（計分板與匯出圖共用）。
6. **譯名**：術語整合已定案——「先發球方」為 Serving first（不用 First server）；按鈕「返回對戰／回到對戰頁」為 Back to matches，`bindingNotice.description` 內文指該頁寫 the Matches page；Reset match 與字幕 Game over 並存。「新增術語」表已收錄進 runbook 術語表「Wave 3 追加」。
7. **§1.2 對齊結果（leader，2026-12-05，分支起點 `5e231c5`；L1～L3 已合併封存，Wave 3 其他棒尚未合併）**：
   - ① 以 python 比對 delta 與主 spec `openspec/specs/i18n/spec.md`「client 元件只收到所需的 namespace」：主 spec 原有 6 個 Scenario（pickMessages、登記表、頁面 HTML、首頁、errors 登記、errors 翻譯）在 delta 中**逐字相同、無遺失**；delta 依 Wave 3 裁定在最前面加「登記的範圍」（四個範圍，`scoreboard` 為 `sync`、`scoreboard`、`recording`；驗收文字為中性寫法，不含 task 編號），最後加本棒兩個 Scenario。本文 **415 字**（主 spec 現為 498 字），≤ 500。主 spec 未被他棒改成同一結構，delta 不需改。
   - ② `i18n/client-namespaces.ts` 的 `scoreboard` 為 `["sync"]`；兩份翻譯檔頂層為 `site`、`notFound`、`health`、`login`、`scoreboard`、`tour`、`quiz`、`navbar`、`account`、`sync`、`localFallback`、`errors`，`scoreboard` 只有 `metaTitle`、`metaDescription`，無 `recording`；允許清單 `components/scoreboard/`、`lib/scoreboard/` 兩個目錄項目皆 `removeIn: "i18n-scoreboard"`；`i18n/message-descriptor.ts`、`i18n/client-namespaces-scoreboard.test.ts` 不存在；`tests/zh-text/` 只有 `sync-status.ts`。全部與預期相符。
   - ③ 以 `hardcodedHan` 同一套 AST 規則（node＋專案的 typescript）重算盤點表：10 個元件檔、`lib/scoreboard/**` 15 檔、`scoreboard-binding.ts` 的總行數、漢字行數與行號**與表格完全相同**，無漂移。
   - `DO_NOT_TRACK=1 openspec validate i18n-scoreboard --strict` exit 0。
8. **§1.3 查證結果（leader，2026-12-05；Context7 `/amannn/next-intl` 現行文件〔無 4.16.3 專屬索引〕＋暫存檔實測，暫存檔與暫時加入的翻譯 key 皆已刪除、未 commit）**：與 design 全部一致，不需回報 coordinator。
   - ① 型別：暫時在兩份翻譯檔加入 `recording.caption` 四個 key 後，暫存檔以 `useTranslations("recording.caption")` 取翻譯函式、`type CaptionKey = keyof (typeof zhTW)["recording"]["caption"]`、`d: MessageDescriptor<CaptionKey>`（`params?: Readonly<Record<string, string | number>>`）呼叫 `t(d.key, d.params)`，`tsc --noEmit -p nextjs-pickball` exit 0；翻譯函式型別可寫成 `ReturnType<typeof useTranslations<"recording.caption">>`（供 hook 的 ref 使用）；對照組 `t("nope")` 以 `@ts-expect-error` 標記仍 exit 0，證明 key 受型別檢查。
   - ② ICU：`createTranslator` 實測 `select` 分支內的 `#` 為字面字元——`zh-TW` `servingDoubles`（`team: "them", serverNumber: 2, side: "left"`）→「對方發球 #2 · 左場」（與現行 `describeScoreCaption` 樣板相同）、`en` →「Their serve #2 · Left court」；`finished`（`winner: "us"`）→「比賽結束 · 我方獲勝」／「Game over · We win」。`en` 的 `{team}: {score, plural, one {# point} other {# points}}` 對 1、3 輸出「Us: 1 point」「Us: 3 points」；`zh-TW`「{team}目前 {score} 分」輸出「Us目前 3 分」（參數原樣插入）。Context7 文件：`plural` 的 `#` 依語系格式化數字（3580 →「3,580」），本棒分數不會到四位數，不影響。後經第 1 輪 verify 改為 select（`6aa0714`）。
   - ③ 不帶格式的數字參數：`{width}×{height}` 以 1920、1080 輸出「1920×1080」，`{sizeMb}` 以 1234 輸出「1234」，皆不分組（Context7 文件同述：`{count}` 原樣輸出、`{count, number}` 才分組），與 D7 一致。

9. **apply 期 spec 修正（leader，2026-12-05，E 組）**：scoreboard delta Scenario「英文計分板頁不含中日韓字元」與 test-plan 對應列原寫「`main` 的可見文字」，但計分板頁（`Scoreboard.tsx` 根節點為 `div`、`app/[locale]/scoreboard/page.tsx` 與 `app/site-document.tsx` 皆無 `<main>`）沒有 `main` landmark，照寫的 E2E 在 gate 必失敗（`locator("main")` 找不到元素）。改為「`body` 內 `header` 以外的可見文字」，同時符合 runbook Wave 3「審查後追加裁定 ③」（英文 E2E 的中日韓檢查先排除 `header`）；檢查範圍只有擴大、驗收意圖不變。不在本棒為計分板加 `main`（會動版面結構與既有 E2E）。

## Verify 處置紀錄

### 第 1 輪（0／0／3）

- **S1（suggestion，實作）** D7 例外「面板只知道 label」不成立：`TeamPanel` 本來就有 `team` prop，`label` 只來自 `Scoreboard` 的 `t("teams.us")`／`t("teams.them")`。處置：修正，`scoreLabel`／`winRallyLabel` 改 `{team, select, us {…} other {…}}`，D7 與英文文案表同步（`6aa0714`、`4697d5d`）。
- **S2（suggestion，en.json）** 兩句英文缺句尾句點，`limit`、`insecureContext` 措辭不順。處置：修正（`0e4a99d`），不動 `zh-TW.json`。
- **S3（suggestion，test-plan）** 缺「分數為 1 分時使用單數」一列。處置：修正，標為 TDD 紅燈（`4697d5d`）。

### 第 2 輪（0／1／2）

- **W1（warning，測試）** S1 的 refactor 後 `Scoreboard.en` 抓不到 `teams.us`／`teams.them` 對調。處置：修正，改以所屬面板同時斷言名稱行與 aria-label（含 Them 分支）；mutation 實跑轉紅後還原，標為 regression guard（`8867bf2`；紀錄 `2bee498`）。
- **S1（suggestion，文件）** execution-plan 與 design §8 ② 仍提 D7 的 `label` 例外。處置：修正（`2bee498`）。
- **S2（suggestion，註解）** `TeamPanel.tsx` 註解指向舊的 `MISSING_PLAYER_NAME` 位置。處置：改指 `lib/scoreboard/missing-player.ts`（`aa9d4bb`）。

### 第 3 輪（0／0／2）

- **S1（suggestion，測試）** 中文隊伍面板測試只覆蓋 `us` 分支。處置：修正，追加 `team="them"` 的逐字斷言；mutation（`other {對方}` 改 `{對手}`）轉紅後還原，標為 regression guard（`f748502`）。
- **S2（suggestion，文件）** 本節仍為預設文字。處置：補三輪紀錄（本次 docs commit）。

### 第 4 輪（0／0／1）

- S1（suggestion，test-plan）：兩列既有 regression guard 的 Test name 欄寫成主 spec 的 Scenario 名稱而非實際 it 名稱 → 改為 `TeamPanel.contract.test.ts`「剝除註解後的原始碼不存在任何寬度斷點字級 class（…）」與 `scoreboard-binding.test.ts`「名單中找不到該球員時球員顯示資訊以替代文字呈現且不拋錯」（coordinator 直接修正，只改文件）。

### 不改的項目

- 英文短提示（如「No camera found」）不加句點，狀態說明（兩句以上）加句點：刻意的風格分法，與既有英文文案一致。
- 範圍外交接：L6 四檔寫死「已離開名單」、`ServeIndicator.tsx` 未標 `"use client"`，由 coordinator 記入 runbook。

verify 各輪：0／0／3 → 0／1／2 → 0／0／2。
