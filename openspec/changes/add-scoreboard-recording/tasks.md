# Tasks: add-scoreboard-recording

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔 vitest（免鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`
> （**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）。
> 單檔 E2E（雙鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --workers=1 --project=<p> <spec 路徑> [-g <test 名稱>]`。
>
> **重負載雙鎖**（E2E、eslint 全套、全套 vitest、build）：先 `/tmp/lock-fast.sh nextjspickball "<說明>"` →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔 vitest 免鎖。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。
> 紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新模組在 RED 前不存在；修改既有元件時產品檔在 RED 前後內容相同）。
>
> **Stop hook**：新模組的 RED 是型別錯誤（import 尚不存在的模組），主 repo 的 Stop hook 會擋。RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
>
> **標註**：`TDD`；`E2E 驗收`（真實相機、錄影、下載與版面，以 Playwright 先紅後綠）；`regression guard`；`既有守衛轉紅`；`例外層`（`browser-deps.ts`，理由見 design「測試分層與例外層」）；`設定層`（文件、Playwright 設定）；`驗收（指令）`（test-plan C1～C12）。
>
> **範圍**：見 proposal Impact。**不新增相依、無 migration、禁止任何遠端 CF 操作、不 push**。介面文案以 design.md「介面文案」為準，逐字相同；字幕格式以 spec「比分字幕檔」為準。
>
> **授權改寫的既有測試**：無（`GameOverDialog.test.tsx` 只新增 it）。**授權改動的主 spec**：僅 5.8 指定的那一句。

## 1. 對齊與基線（不寫產品程式碼）

- [x] 1.1 確認分支 `change/add-scoreboard-recording`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖下跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三個 workspace 的檔數／測試數）、三段 typecheck（test-plan C1）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint`（errors／warnings 數）、
  `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`（各 project 數量）；回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 對齊 main：以 python difflib 比對 delta spec 的兩個 MODIFIED Requirement（`scoreboard`「比賽結束對話框的動作」、`pickleball-guide-page`「互動行為由三支 hooks 提供且各有 smoke test」）與目前主 spec，除本 change 刻意新增處外應無差異（**若主 spec 已被其他 change 改動，以主 spec 為底重新套用**）；
  確認 happy-dom 版本仍為 20.10.2 且仍無 `MediaRecorder`、`mediaDevices`、`wakeLock`、`share`（`grep -rl` 於 happy-dom `lib/`）；`DO_NOT_TRACK=1 openspec validate add-scoreboard-recording --strict` 通過後 commit（`docs(openspec):`）；差異記入 design.md Open Questions

## 2. E2E 驗收先行（RED）
Depends on: §1

- [x] 2.1 設定層：`nextjs-pickball/playwright.config.ts` 新增第七個 project `recording`（`testDir: "./tests/e2e/recording"`、`use: { ...devices["Desktop Chrome"], permissions: ["camera", "microphone"], launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } }`，不設 `storageState`），既有六個 project 逐字不動；
  `playwright test --list` 確認其餘 project 數量＝基線；commit（`test:`）
- [x] 2.2 RED（E2E 驗收）：新增 `nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，八個 test 名稱逐字照 test-plan：
  「一般模式與專注模式都能由 ActionBar 開啟錄影懸浮框」「開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕」「懸浮框可拖曳、收合，且不會被拖出畫面」「錄影、計分、停止後可下載影片與 SRT 字幕且字幕依序記錄比分」
  「錄影中點站內連結會先確認，選擇留在此頁則繼續錄影」「錄影中確認離開後回到計分板仍可存檔」「錄影中關閉分頁會觸發 beforeunload 確認」「比賽結束時錄影不自動停止，可由對話框停止錄影並存檔」；
  以 role 與可及名稱定位（名稱見 design「介面文案」；贏球鈕以 `/^我方贏這一球/`、`/^對方贏這一球/`）；等待錄影累積用 `expect(...).toBeVisible()` 等待「錄影中 00:02」之類的文字，**SHALL NOT 用 `waitForTimeout`**；
  走下載路徑的 test 以 `page.addInitScript` 刪除 `navigator.canShare` 與 `navigator.share`；沿用既有 E2E 檔頭慣例（如 `trackConsoleIssues`）；
  雙鎖下跑 `--project=recording`，8 條皆紅（找不到「開啟錄影」）並貼出摘要；commit（`test:`）
  - 紅燈紀錄：`--project=recording` 8 failed，皆為 `locator.click: Test timeout of 15000ms exceeded. waiting for getByRole('button', { name: '開啟錄影' })`（ActionBar 尚無錄影按鈕）；`--list` 確認 chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 8
  - 審查：Stage 1 APPROVED；Stage 2 必修 3 項＋建議 5 項已修（見本 commit），重跑仍 8 failed（找不到開啟錄影）

## 3. 純函式模組
Depends on: §1

- [x] 3.1 RED（TDD）：新增 `nextjs-pickball/lib/scoreboard/recording/support.test.ts`，it「非安全連線時判定為不支援並說明需改用 HTTPS」「缺少相機 API 或 MediaRecorder 時判定為瀏覽器不支援」「安全連線且相機 API 與 MediaRecorder 皆可用時判定為支援」；單檔紅燈並貼出；commit（`test:`）
  - 紅燈：`Failed to resolve import "./support"`；Test Files  1 failed (1)、Tests  no tests（`git show <RED>^:nextjs-pickball/lib/scoreboard/recording/support.ts` 不存在）
- [x] 3.2 GREEN（TDD）：新增 `support.ts`（以參數接收環境，不直接讀全域；匯出判定函式與說明文案）；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 3.3 RED（TDD）：新增 `quality.test.ts`，it「依實際解析度的短邊判定畫質級距」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./quality"`；Test Files  1 failed (1)、Tests  no tests
- [x] 3.4 GREEN（TDD）：新增 `quality.ts`（兩種畫質的理想寬高、碼率、上限、提示提前量常數為唯一來源；相機約束產生與級距判定）；單檔綠、`tsc` exit 0；commit（`feat:`）
  - 審查 Stage 1：補 facingMode（RED b717619 → GREEN 見下一個 fix commit）
- [x] 3.5 RED（TDD）：新增 `quality-storage.test.ts`，it「未存過或存了無效值時畫質預設為 720p」「寫入的畫質會在下次讀取時取回」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./quality-storage"`；Test Files  1 failed (1)、Tests  no tests
- [x] 3.6 GREEN（TDD）：`lib/scoreboard/storage-keys.ts` 新增 `RECORDING_QUALITY_KEY = "scoreboard:recording-quality:v1"`（同步更新檔頭註解的 key 數量）；新增 `quality-storage.ts`（沿用 `hasLocalStorage()`，例外時回 720p）；單檔綠、既有 `lib/scoreboard/storage.test.ts`、`match-slots.test.ts` 綠、`tsc` exit 0；commit（`feat:`）
- [x] 3.7 RED（TDD）：新增 `mime-type.test.ts`，it「優先選擇 mp4，不支援時依序改用 webm」「副檔名依錄影器實際格式決定」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./mime-type"`；Test Files  1 failed (1)、Tests  no tests
- [x] 3.8 GREEN（TDD）：新增 `mime-type.ts`；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 3.9 RED（TDD）：新增 `captions.test.ts`，it「雙打字幕顯示比分、發球方、發球員編號與發球位置」「單打字幕不顯示發球員編號」「比賽結束的字幕顯示勝方」「連續相同字幕合併、零長度字幕略去，最後一則結束於錄影長度」「SRT 時間格式為時:分:秒,毫秒且序號從 1 開始」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./captions"`；Test Files  1 failed (1)、Tests  no tests
- [x] 3.10 GREEN（TDD）：新增 `captions.ts`（發球位置一律呼叫 `@pickball/core/scoreboard/rules` 的 `getServeSide`，不自行判斷奇偶）；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 3.11 RED（TDD）：新增 `file-name.test.ts`，it「檔名以錄影開始的本地時間組成」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./file-name"`；Test Files  1 failed (1)、Tests  no tests
- [x] 3.12 GREEN（TDD）：新增 `file-name.ts`；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 3.13 RED（TDD）：新增 `save-video.test.ts`，it「可分享檔案時以 Web Share 分享並標記已存檔」「使用者取消分享時維持未存檔且不改為下載」「無法分享或分享失敗時改為下載」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./save-video"`；Test Files  1 failed (1)、Tests  no tests
- [x] 3.14 GREEN（TDD）：新增 `save-video.ts`（`canShare`、`share`、`download` 皆由參數注入）；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 3.15 RED（TDD）：新增 `navigation-guard.test.ts`，it「站內不同頁面的連結需要確認」「新分頁、下載、按住修飾鍵或只改錨點的連結不攔截」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./navigation-guard"`；Test Files  1 failed (1)、Tests  no tests
- [x] 3.16 GREEN（TDD）：新增 `navigation-guard.ts`（以參數接收按鍵、修飾鍵、`href`、`target`、`download` 與目前網址）；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 3.17 RED（TDD）：新增 `drag-bounds.test.ts`，it「拖曳位置限制在視窗內」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./drag-bounds"`；Test Files  1 failed (1)、Tests  no tests
- [x] 3.18 GREEN（TDD）：新增 `drag-bounds.ts`；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 3.19 REFACTOR：九個模組檢視重複、命名與常數集中；無壞味道註記 skipped
  - skipped：九個模組檢視後無壞味道（`pad`／`pad2` 寬度與用途不同，不值得共用；常數已集中在 `quality.ts`、`mime-type.ts`）
- [x] 3.20 Stage 1（sonnet）→ Stage 2（opus）審查：依 execution-plan 的 checklist，結論與處置寫在本 task 後方；Stage 2 須獨立 mutation
  - Stage 1（sonnet）：CHANGES_REQUESTED → 補 facingMode（RED b717619／GREEN 3c25635）
  - Stage 2（opus）：CHANGES_REQUESTED → 必修：字幕毫秒取整（RED d103ff1／GREEN 3255fb5）；補強斷言 fa5ba74（regression guard，加入即綠；quality-storage 例外情況改以 vi.stubGlobal 替身，因 happy-dom 的 localStorage 不走 Storage.prototype）
  - Stage 2 獨立 mutation（審查者自述）：b 列必做 15 次全轉紅；額外 32 次轉紅 24、存活 8（其中 5 次以 fa5ba74 補斷言擋住；合併「相接」條件、小時 `% 24`、勝方 fallback 為等價或防禦分支，不補）；對照組 3 次維持綠
  - Stage 2 建議留給 D 組：iPhone 的 `share()` 須在使用者手勢內直接呼叫（File 事先建好，不先 await 其他動作），否則會丟 NotAllowedError 而改為下載

## 4. 錄影工作階段 store
Depends on: §3

- [x] 4.1 RED（TDD）：新增 `nextjs-pickball/lib/scoreboard/recording/session-store.test.ts`（以假的 `getUserMedia`、`MediaRecorder`、媒體軌道、`now`、計時器與事件目標注入 `createRecordingSession(deps)`；計時用 `vi.useFakeTimers()`），it 名稱逐字照 test-plan 共 12 則：
  「開啟相機時以後鏡頭與所選畫質要求影像並同時要求聲音」「相機權限被拒時回報 permission-denied 且不建立錄影」「關閉相機時停止所有媒體軌道」「預覽中切換畫質會以新畫質重新開啟相機，錄影中不可切換」
  「720p 錄到 18 分鐘時發出即將停止提示，20 分鐘時自動停止並保留成果」「1080p 的上限為 15 分鐘」「建立 MediaRecorder 時依實際畫質級距設定碼率」「停止錄影後成果含影片、字幕與檔名」
  「影片未存檔前不能開始下一段錄影」「放棄影片後清除成果」「錄影中或影片未存檔時註冊 beforeunload，存檔或放棄後移除」「相機軌道被系統結束時停止錄影並標記為中斷」；單檔紅燈並貼出；commit（`test:`）
  - 紅燈：`session-store` 無法解析 import，`Test Files  1 failed (1)`、`Tests  no tests`（commit 97ee528；`git show 97ee528^:nextjs-pickball/lib/scoreboard/recording/session-store.ts` 不存在）
- [x] 4.2 GREEN（TDD）：新增 `session-store.ts`（`createRecordingSession(deps)`、`subscribe`／`getSnapshot` 與 design「store 對外介面」所列動作；快照為不可變物件、內容未變時回傳同一參考；`stop` 等 `stop` 事件後才組成果並停止軌道；計時器、listener 在不再需要時清除）；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 4.3 例外層（無單元 RED；以 §2.2 的 E2E 為驗收，§6 接線後轉綠）：新增 `browser-deps.ts`（把真實 `navigator.mediaDevices.getUserMedia`、`MediaRecorder`、`window` 事件、`performance.now`、`Date`、計時器與支援判定包成 `deps`；全部在函式內存取）與 `getRecordingSession()`（第一次呼叫時才建立單一實例）；檔頭比照 `lib/matchmaker/scene-canvas.ts` 寫明例外理由；`tsc` exit 0；commit（`feat:`）
- [x] 4.4 REFACTOR：store 的狀態轉換是否集中、有無重複的軌道停止或計時器清理；無壞味道註記 skipped
  - 結果：狀態寫入集中於 `commit`（beforeunload 同步也在其中）、軌道釋放集中於 `releaseStream`；僅移除 `ActiveRecording` 內未使用的 `tier`／`limitMs` 欄位（refactor commit）；Stage 2 後再把重開相機時的 `result: null` 併入 `openCamera` 的單次 commit（維持「phase 為 result 時 result 不為 null」，f5aaa16），並把「不在 stop() 釋放串流」的註解移到 stop()
- [x] 4.5 Stage 1（sonnet）→ Stage 2（opus）審查：同 3.20；Stage 2 須特別檢查非同步順序（stop 事件前後）、資源釋放（軌道、計時器、listener）與 SSR 安全（C12）
  - Stage 2（opus）：CHANGES_REQUESTED，產品程式碼無誤，主要補測試守門 → 必做 6 項變異全紅；額外 22 項中 9 項存活，已補斷言 7 項，其餘為等價或防禦性路徑；對照組綠。處置：既有 it 內補斷言（錄影中與未存檔時 closeCamera 被忽略、晚到的 getUserMedia 成功與失敗、collapsed、timeslice、結案後 listener 清除、停止後 warned）屬 regression guard，加入即綠；「停止中再呼叫 stop」與「錄影器不送 stop 事件的逾時結案（`STOP_EVENT_TIMEOUT_MS`）」先紅（RED 801c5ca）後綠（GREEN f5aaa16）；`browser-deps.ts` 檔頭補註延遲單例判斷（f5aaa16）
  - Stage 1（sonnet）：CHANGES_REQUESTED → R1 錄影器自行停止時標記中斷（RED cebc9c8／GREEN 9f48ce8）；R2 spec 與 design 衝突由 coordinator 改 delta spec（c39e345）；建議 1 `recorder.start()` 失敗清理為防禦性修正，無對應 it（9f48ce8）；建議 2、3 為 regression guard，加入即綠（cc92588）

## 5. hooks 與歸屬清單
Depends on: §4

- [x] 5.1 RED（TDD）：新增 `nextjs-pickball/hooks/useRecordingSession.test.tsx`（以假 store 或注入假 deps 的 store、`vi.stubGlobal` 提供 `navigator.wakeLock`、stub `document.visibilityState`），it「中途開始錄影時第一則字幕為開始當下的比分」「未錄影時計分狀態改變不記錄字幕」「頁面切到背景時停止錄影並標記為中斷」「元件卸載時停止錄影並保留成果」「開啟相機且頁面可見時申請螢幕常亮，關閉後釋放」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./useRecordingSession"`，`Test Files  1 failed (1)`、`Tests  no tests`（RED commit 之前該模組不存在）
- [x] 5.2 GREEN（TDD）：新增 `useRecordingSession.ts`（`useSyncExternalStore` 訂閱，server snapshot 為穩定的初始快照；錄影中 `state` 參考變化才記錄字幕；visibility、Wake Lock、卸載處理）；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 5.3 RED（TDD）：新增 `useLeaveConfirm.test.tsx`，it「啟用時攔截站內連結並在確認後才導航」「未啟用時不攔截連結」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./useLeaveConfirm"`，`Test Files  1 failed (1)`、`Tests  no tests`（RED commit 之前該模組不存在）
- [x] 5.4 GREEN（TDD）：新增 `useLeaveConfirm.ts`（`document` capture 階段的 `click` listener，判定交給 `navigation-guard.ts`；`active` 變 false 或卸載時移除 listener；導航以參數注入）；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 5.5 RED（TDD）：新增 `useDraggablePosition.test.tsx`，it「按住空白處拖曳會移動懸浮框，按在按鈕上不會開始拖曳」「視窗尺寸改變時重新限制位置」；單檔紅燈；commit（`test:`）
  - 紅燈：`Failed to resolve import "./useDraggablePosition"`，`Test Files  1 failed (1)`、`Tests  no tests`（RED commit 之前該模組不存在）
- [x] 5.6 GREEN（TDD）：新增 `useDraggablePosition.ts`（邊界交給 `drag-bounds.ts`；監聽 `resize` 與 `orientationchange`，卸載時移除）；單檔綠、`tsc` exit 0；commit（`feat:`）
- [x] 5.7 RED（既有守衛轉紅）：跑 `nextjs-pickball/hooks/hooksInventory.test.ts`，確認因三支新 hook 未列入主 spec 而**真的轉紅**，貼出輸出（缺 `useRecordingSession`、`useLeaveConfirm`、`useDraggablePosition`）；
  - 轉紅：`hooksInventory.test.ts` 第一個 it 失敗，`missing` 為 `useDraggablePosition`、`useLeaveConfirm`、`useRecordingSession`，`Test Files  1 failed (1)`、`Tests  1 failed | 1 passed (2)`；`git show HEAD:openspec/specs/pickleball-guide-page/spec.md | grep -c useRecordingSession` 為 0
  佐證：`git show HEAD:openspec/specs/pickleball-guide-page/spec.md | grep -c useRecordingSession` 為 0
- [x] 5.8 GREEN（授權的主 spec 同步）：**本 task 明文授權**把 delta `specs/pickleball-guide-page/spec.md` 已定稿的歸屬清單句子原樣搬進主 spec 的對應句，只動這一句（前例 commit `f46b053`）；
  - 同步後 `hooksInventory.test.ts` `Tests  2 passed (2)`；`git diff` 主 spec 為 +1／−1
  commit 訊息 `docs(openspec): 主 spec 歸屬清單同步錄影三支 hook`；重跑 5.7 轉綠；archive 時此段 MODIFIED 應為 no-op
- [x] 5.9 REFACTOR：三支 hook 檢視重複與命名；無壞味道註記 skipped
  - skipped：三支 hook 無重複邏輯（listener 註冊與釋放各自的條件不同）、命名與 `useFullscreen`／`useFocusMode` 一致，無壞味道
- [x] 5.10 Stage 1（sonnet）→ Stage 2（opus）審查：同 3.20；Stage 2 須檢查 listener 與 Wake Lock 的釋放、Strict Mode 雙掛載不會誤停錄影或誤關相機
  - Stage 1（sonnet）：CHANGES_REQUESTED → 音軌停止斷言、orientationchange 斷言（regression guard）、wakeLockFailed 重置（2860382）
  - Stage 2（opus）：CHANGES_REQUESTED → 實作無誤，補測試斷言（皆 regression guard，加入即綠，非紅燈）：Wake Lock 背景釋放後回前景重新申請、晚到 sentinel 立即釋放、`onNavigate` 每次新函式、拖曳放開後與右鍵不拖曳、停用後 listener 已移除、`start` 帶當下比分、Meta 點擊不攔截（e0c37d4）。mutation：b 列必做 8 個全紅；額外 26 個中 15 個存活，已補斷言殺掉其中可由 unit 守住者，其餘為冗餘防護或交由其他層守住；對照組 3 個為綠

## 6. 元件與接線
Depends on: §2、§5

- [x] 6.1 RED（TDD）：新增 `nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx`（以快照與動作 props 驅動，`downloadBlob` 與 `save-video` 以 `vi.mock` 替換），it「不支援錄影時懸浮框說明原因且不提供開始錄影」「所選畫質高於實際畫質時顯示已改用的實際解析度」「錄影中畫質選項停用」「錄影中顯示經過時間與上限，接近上限時顯示提示」「存檔畫面提供存影片、下載字幕與放棄影片，未存檔時不能開始下一段」「中斷或離開後的存檔畫面說明停止原因」「預覽中提示勿切換 App 或鎖定螢幕」；單檔紅燈；commit（`test:`）
  - 紅燈紀錄：commit 6418b41；`Test Files  1 failed (1)`，`Tests  no tests`（無法解析 `./downloadBlob` 與 `./RecordingPanel`）；`tsc` 同為 TS2307
- [x] 6.2 GREEN（TDD）：新增 `RecordingPanel.tsx`（文案逐字照 design；畫質 radio group 沿用 `lib/scoreboard/radio-navigation.ts`；`touch-action: none`；`z-index` 低於 50；收合／展開；放棄影片的 AlertDialog）、`LeaveConfirmDialog.tsx`、`downloadBlob.ts`（元件層 Blob 下載樣板，比照 `components/matchmaker/downloadTextFile.ts`，記得 `revokeObjectURL`）；單檔綠、`tsc` exit 0；commit（`feat:`）
  - 綠燈：RecordingPanel 7 passed；`tsc` exit 0；eslint 0 errors
  - 存檔畫面補實際畫質（coordinator 授權改 `session-store.ts`）：store result 保留 actual（RED 95b61eb／GREEN 218b5dd）、面板顯示（RED ed00d60／GREEN fa2a262）；`--project=recording` 重跑 8 passed
- [x] 6.3 RED（TDD）：`GameOverDialog.test.tsx` 新增 it「錄影中顯示錄影仍在進行中並提供停止錄影並存檔」「按下停止錄影並存檔後呼叫停止並關閉對話框」（既有 it 不改）；單檔紅燈；commit（`test:`）
  - 紅燈紀錄：commit 98c808a；`Test Files  1 failed (1)`、`Tests  2 failed | 4 passed (6)`；GameOverDialog.tsx 在該 commit 前後相同，既有 it 零改動
- [x] 6.4 GREEN（TDD）：`GameOverDialog.tsx` 新增 optional props（錄影中、停止錄影）；兩種模式都顯示；按下後呼叫停止並關閉；單檔綠（含既有三個 it）、`tsc` exit 0；commit（`feat:`）
  - 綠燈：GameOverDialog 6 passed（含既有 4 個 it）；`tsc` exit 0
- [x] 6.5 regression guard：`GameOverDialog.test.tsx` 新增 it「未錄影時不顯示錄影提示」；加入即綠，誠實標註；commit（`test:`）
  - 加入即綠（regression guard，非 TDD 紅燈）：7 passed
- [x] 6.6 RED（E2E 驗收，接線前複驗）：雙鎖下重跑 `--project=recording`，確認 8 條在元件已存在、尚未接線時仍紅，貼出摘要（不 commit）
  - 元件已存在、尚未接線：`--project=recording` 8 failed，皆為 `waiting for getByRole('button', { name: '開啟錄影' })`（逾時 30000ms）
- [x] 6.7 GREEN（E2E 驗收：§2 的 8 條）：`ActionBar.tsx` 在 Undo、重置之後加「錄影」按鈕（新 optional props，既有按鈕的 role、name、`disabled` 行為不變）；`Scoreboard.tsx` 接線：
  `useRecordingSession(state)` 與 `useLeaveConfirm` 在所有早退之前呼叫；懸浮框於非早退畫面渲染；`LeaveConfirmDialog` 依錄影中與未存檔顯示對應說明；同源導航用 `useRouter().push`、跨源用 `location.assign`；比賽結束對話框收到錄影中與停止動作；
  雙鎖下跑 `--project=recording` 8 條全綠並貼出摘要；commit（`feat:`）
  - 第一次接線後 7 passed／1 failed（直向 390x844 懸浮框與贏球鈕相交）；預設版位改為直向貼右上、影片固定高度後 `8 passed (25.2s)`
- [x] 6.8 regression（E2E）：雙鎖下跑 `tests/e2e/specs/scoreboard.spec.ts`、`scoreboard-binding.spec.ts`、`scoreboard-local-mode.spec.ts` 於 `chromium`、`mobile-chrome`、`mobile-safari` 三個 project，皆 0 failed（特別是多 viewport 零捲動與按鈕不重疊）；結果寫在本 task 後方。失敗不得自行判定為雜訊，證據上報
  - `--project=chromium --project=mobile-chrome --project=mobile-safari` 三個 spec：`123 passed (2.8m)`，0 failed
- [x] 6.9 REFACTOR：元件與接線檢視重複、文案是否只有一個來源；無壞味道註記 skipped
  - skipped：文案各只有一處來源（不支援文案沿用 `RECORDING_SUPPORT_MESSAGES`，離開確認說明只在 `LeaveConfirmDialog`），無壞味道
- [x] 6.10 Stage 1（sonnet）→ Stage 2（opus）審查：同 3.20；Stage 2 須以 390×844 與 1280×720 截圖檢視懸浮框、ActionBar 與對話框疊放，並檢查 a11y（region 名稱、`aria-expanded`、radio 方向鍵、對話框焦點）
  - Stage 1 APPROVED；Stage 2 CHANGES_REQUESTED：M2（RED 4c5807e／GREEN bf79b02）、M3（refactor 1e209f2，`isProtectedPhase` 加 export）、M4（regression guard acadcc3，加入即綠；錄影中 aria-checked 與無關閉相機斷言併入 RED 4c5807e，同樣為即綠的守衛）與 S4／S5／S8／S9／S10（c9188f1）、S11（97a99d5）已修；M1（直向預設位置遮住設定列與分數）待使用者裁定，預設位置與版面未動
  - 修正後 `--project=recording` 8 passed（27.6s）；既有計分板三個 spec × 三 project 123 passed
  - M1 使用者裁定直向精簡版面：E2E 補測專注模式與 1080p（RED dbd16c1，紅燈摘要：`Error: 390x844 專注模式 720p 懸浮框不應遮住 /^我方贏這一球/`，Expected false／Received true，`1 failed`）→ 版面（GREEN 447c3c5）；recording 8 passed（27.2s）、regression 123 passed（chromium／mobile-chrome／mobile-safari × 三個 spec）；mutation：還原原版面後同一 test 轉紅，對照組直向內距 p-1.5→p-2 維持綠
  - Stage 2 複審 APPROVED（獨立 mutation：unit 4 紅 5 存活中 2 已補斷言、其餘無可觀察行為；E2E 直向整檔還原轉紅、局部回退因餘裕存活；截圖 390×844／1280×720 全狀態不遮按鈕、疊放正確）；建議 1 補兩個 regression guard（存影片前無 await、分享進行中停用按鈕），加入即綠

## 7. 守門與文件
Depends on: §6

- [x] 7.1 regression guard：新增 `nextjs-pickball/lib/scoreboard/recording/network-free.test.ts`，it「錄影相關模組不發出任何網路請求」（掃描錄影 lib、`components/scoreboard/recording/` 與三支 hook 的非測試原始碼；斷言掃描檔數 > 0）；加入即綠，誠實標註；commit（`test:`）
  - 加入即綠（regression guard，非 TDD 紅燈）；掃描 lib 與元件目錄的非測試原始碼加三支 hook，並斷言三支 hook 都在掃描清單內；健全性確認：暫時在 `useLeaveConfirm.ts` 末尾加 `// fetch(` 註解即轉紅，已還原
- [x] 7.2 設定層（文件）：`nextjs-pickball/CLAUDE.md`：架構總覽 `/scoreboard` 加入錄影（入口、模組層級 store、SRT、離開保護）；測試架構加入第七個 project `recording`；`hooks/` 歸屬加入 scoreboard-recording 三支；目錄約定加入 `lib/scoreboard/recording/` 與 `components/scoreboard/recording/`；TDD 例外清單加入 `lib/scoreboard/recording/browser-deps.ts` 與理由；commit（`docs:`）

## 8. 指令驗收與合併前流程
Depends on: §7

- [x] 8.1 驗收（指令）C1：三段 typecheck 皆 exit 0
  - 三段 typecheck：`pnpm -r exec tsc --noEmit` 0、hono `typecheck` 0、core `typecheck` 0
- [x] 8.2 驗收（指令）C2：lint（雙鎖）0 errors、warning 不多於基線
  - `✖ 3 problems (0 errors, 3 warnings)`，與基線相同
- [x] 8.3 驗收（指令）C3：全套 test（雙鎖）三組皆綠；前端檔數＝基線＋16、測試數＝基線＋53（含 8.8 追加的 Scoreboard 1 檔 1 測試）；後端與核心＝基線
  - 第一輪（8.8 修正前）：前端 `Test Files  137 passed (137)`、`Tests  1257 passed (1257)`（基線 122／1205，+15／+52）；後端 28／238、核心 10／31＝基線
  - 第二輪（8.8 修正後）：前端 `Test Files  138 passed (138)`、`Tests  1258 passed (1258)`（基線 122／1205，+16／+53）；後端 28／238、核心 10／31＝基線；lint `✖ 3 problems (0 errors, 3 warnings)`＝基線
- [x] 8.4 驗收（指令）C4：build（雙鎖）exit 0；建置後 `git status --porcelain` 為空
  - build exit 0（Done）；建置後 `git status --porcelain` 為空
- [x] 8.5 驗收（指令）C6、C7、C11、C12：`--list` 隔離、`playwright.config.ts` diff、無新相依、模組頂層不碰瀏覽器 API
  - C6 `--list`：recording 8 條只在 `[recording]`，chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49（＝基線），總計 922 tests in 29 files；C7 diff 只新增 recording project（testDir、Desktop Chrome、permissions、兩旗標，無 storageState）；C11 diff 無輸出；C12 grep 無命中
- [x] 8.6 驗收（指令）C8、C9、C10：歸屬清單紅綠紀錄與主 spec diff 只有一句；`git diff main --stat` ⊆ proposal Impact；validate 通過
  - C8：紅綠紀錄見 5.7／5.8，`git diff main --stat -- openspec/specs` 只有 pickleball-guide-page +1／−1；C9：46 檔皆在 proposal Impact 內，hono-pickball／packages／schemas／docs 無改動，既有測試檔只有 `GameOverDialog.test.tsx` +57／−0；C10：validate exit 0，`--strict` 只有 7 則「Requirement text is very long」WARNING
- [x] 8.7 驗收（指令）C5，全瀏覽器 gate（coordinator）：自備腳本依序跑七個 project（`NO_COLOR=1`）；六個既有 project 數量＝基線且 0 failed，recording 8 條全 passed；結果寫在本 task 後方
  - 8.8 修正後整輪（雙鎖、`NO_COLOR=1`、依序）：chromium 168 passed／5 failed、firefox 159 passed／13 skipped／1 failed、webkit 160 passed／13 skipped、mobile-chrome 170 passed／3 skipped、mobile-safari 160 passed／13 skipped、user-data 49 passed、recording 8 passed；各 project 總數＝基線 173／49
  - 6 條失敗全在本 change 未改動的 `guide-skills.spec.ts`、`match-stage.spec.ts`，錯誤皆為 5 秒 `toHaveURL`／可見性逾時，執行期間 15 分鐘 load average 約 26（機器另有其他專案負載）；雙鎖下單獨重跑這兩個 spec：chromium `30 passed`、firefox `30 passed` → 判定為高負載 flaky，非本 change 造成；skipped 為既有依瀏覽器條件略過的 test
- [x] 8.8 Final Code Review（opus，依 execution-plan）：結論與處置寫在本 task 後方；必修項處理並 commit 後才勾選（產品程式碼有改動時重跑 8.7）
  - Final Code Review（opus）CHANGES_REQUESTED，必修 2 項已處理：
    - 必修 1（提示畫面取代計分板時離開確認框不渲染）：RED b8995b4（新檔 `components/scoreboard/Scoreboard.test.tsx` 的 it「提示畫面取代計分板時，未存檔的錄影仍會攔下站內連結並顯示離開確認」；紅燈 `Unable to find an accessible element with the role "alertdialog" and name "錄影尚未存檔"`，`Test Files  1 failed (1)`、`Tests  1 failed (1)`）→ GREEN d21ac43（`LeaveConfirmDialog` 存成變數，三個 return 都渲染，提示畫面仍不渲染懸浮框）
    - 必修 2（懸浮框自身尺寸變化不重新限制位置）：RED 205257f（既有 it「視窗尺寸改變時重新限制位置」內加斷言；紅燈 `expected { x: '140', y: '600' } to deeply equal { x: '140', y: '500' }`，`Tests  1 failed | 1 passed (2)`）→ GREEN 83a7627（`ResizeObserver`，不支援時略過）
    - 修正後 `--project=recording` 8 passed（28.5s）；新增 1 個 it、1 個測試檔（C3：前端檔數 +1、測試數 +1）
    - 建議項（不阻擋）處置：1 下載後立即 revoke 與 2 預覽中相機軌道被系統停止 → 列入 §9 真機清單觀察，不改程式碼；3 綁定 key 切換視為離開計分板、4 跨源連結（計分板頁目前無）、6 `canClose` 判斷、7 已存檔後仍顯示「放棄影片」→ 不處理（行為正確或屬措辭偏好，避免擴大範圍）；5 綁定模式對話框疊放 E2E → 由 6.10 截圖複審涵蓋，不新增；8 CLAUDE.md「五個 browser project」為既有文字且仍正確（指瀏覽器 project），不改
    - 必修 1 的修法維持 design「同步提示取代畫面時懸浮框不渲染」；load-failed 期間成果暫時拿不到，不會遺失的路徑是以站內連結離開（現在會出現確認框）再回到計分板讓雲端資料重新載入；load-failed 文案「請重新整理頁面」與未存檔錄影有衝突（重新整理會遺失影片），記入 design Open Questions；複審另補 delta spec Scenario 與 test-plan 對應（複審 APPROVED，程式碼修正無需再改）
- [x] 8.9 `/opsx:verify`：critical／warning／suggestion 全部逐項查證並處理（修正 commit 記在本 task 後方），直到報告全清才勾選
  - 2026-11-29 verify：artifacts 8/8 done；10 條 Requirement、74 條 Scenario，72 條驗收錨點的檔案與 it 名稱皆存在（腳本逐條比對），dev-workflow 2 條依設計以 8.5 的 C6／C7 紀錄驗收；兩條 MODIFIED Requirement 未遺失主 spec 既有 Scenario（scoreboard 5→9、pickleball-guide-page 與主 spec 逐字相同）；design 11 條 Decision 抽查皆遵循 → CRITICAL 0、WARNING 0、SUGGESTION 0
- [ ] 8.10 合併（coordinator）：在 `main` 執行 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball merge --no-ff change/add-scoreboard-recording`，合併後由 coordinator 執行 archive；**不 push**（push 即觸發正式站部署，由使用者決定）

## 9. iPhone 真機檢查清單（使用者執行，非 task、不阻擋合併）

> 刻意不用 checkbox：這些項目由使用者在真機上確認，不由 apply 追蹤。相機需要 HTTPS，可在正式站或本機 `next dev --experimental-https` 測試（後者會下載 mkcert 並在 Mac 與 iPhone 安裝信任憑證）。結果與調整需求回報後另開 change。

- 首次開啟錄影時，iPhone 詢問相機與麥克風權限；拒絕後顯示說明，至設定允許後按「重試」可開啟
- 預設為後鏡頭；預覽在頁面內播放，不會自動跳成全螢幕
- 錄出的檔案為 mp4，「存影片」的分享選單有「儲存影片」，存到「照片」後可播放與拖動進度
- 下載的 SRT 匯入剪映（CapCut）後中文正常、時間與畫面中的得分對得上（差距在 1 秒內）
- 錄影中螢幕不會自動鎖定（Wake Lock）；不支援時有提示
- 錄影中切到其他 App 再回來，顯示錄影已中斷，已錄部分可存檔
- 錄影中用邊緣返回手勢離開，再回到計分板，可存檔
- 720p 錄滿 20 分鐘會自動停止，過程不當掉；1080p 錄滿 15 分鐘亦同（若當掉，記下大約在幾分鐘）
- 錄影中旋轉手機，錄出的影片方向是否正常
- 懸浮框可用手指拖曳、不會帶動頁面捲動或下拉重新整理，收合後不遮擋計分按鈕
- 存檔或放棄影片後回到預覽時（相機會重新開啟），iPhone 是否再次詢問相機權限；若每次都問，記下來另開 change 評估改為停止後保留相機
- 相機不支援 1080p 而改用較低解析度時（多出降級提示），直向專注模式的懸浮框仍不遮住我方贏球鈕；下載備援路徑（無分享選單時）影片檔完整、未被截斷
- 下載影片（分享失敗或無分享選單時的備援）與下載 SRT 字幕：檔案完整可開啟（下載後立即釋放 object URL，Safari 若非同步處理下載可能失敗）
- 預覽中（尚未開始錄影）切到別的 App 再回來：預覽是否變黑；此時按「開始錄影」是否能正常錄影或出現可重試的錯誤
