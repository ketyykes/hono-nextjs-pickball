# Tasks: add-recording-score-overlay

> **TDD 分層**（design D10）：標「真紅燈」的 it 寫完後先在 shell 執行並看到失敗（失敗原因須為行為不存在或行為差異，不是語法或 tsc 型別錯誤），記下失敗的 it 名稱與 failed／passed 數再 commit。標「regression guard」的 it 加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
>
> **每個 commit 都必須 tsc exit 0**（主 repo 的 Stop hook 會擋）。RED 以「只有型別與簽章、不含分支的骨架」讓測試可編譯；RED 與其 GREEN 須在同一次派工內連續完成。
>
> **實作期間不執行 E2E**（使用者指示）：只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。E2E 由 coordinator 在合併前 gate 一次跑（7.7）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
>
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：proposal Impact 與 design「既有測試檔變動清單」。只改前端；不新增 `nextjs-pickball/hooks/` 下的檔案；不新增或升級任何相依、無 migration；不改 `hono-pickball/**`、`packages/pickball-core/**`、`nextjs-pickball/playwright.config.ts`、`nextjs-pickball/i18n/**`、`openspec/specs/**`；禁止任何遠端 CF 操作、**不 push**。既有 it／test 的名稱與斷言一律不改。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/add-recording-score-overlay`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；確認 `/tmp/lock-fast.sh`、`/tmp/heavy-lock.sh` 存在（不存在則停下回報）；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、根目錄 tsc、核心與後端 `typecheck`、雙鎖前端 lint（errors／warnings）、`playwright test --list`（總數與 `recording` project 數量）、`DO_NOT_TRACK=1 openspec validate --specs --strict`（ERROR／WARNING 數）；
  回填 environment.md Verification（含完整起點 SHA）並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**現況查證**——
  ① 逐列核對 design「Context」現況表（特別是 `openCamera` 的 `commit` 內容、`beginRecording` 取 `snapshot.stream` 並在其軌道監聽 `ended`、`finalizeRecording` 組好成果後才 `releaseStream()`、`RecordingPanel` 預覽 effect 的依賴陣列、`useRecordingSession` 的 `translatorRef`／`latestTranslatorRef`）；
  ② `git grep -n "RecordingSnapshot\|RecordingSessionDeps\|RecordingPanelActions" -- nextjs-pickball ':!*.md'` 列出所有以整份快照、deps 或 actions 建立替身的測試檔，與 design「既有測試檔變動清單」比對，清單外的檔案補記於該節；
  ③ 以腳本比對 delta 的 MODIFIED「相機預覽懸浮框」與主 spec 同名 Requirement（預期行數相同、恰 1 行不同）；不符時以最新主 spec 重新產生該區塊並只套用那一句修改，記錄後繼續；
  ④ 讀過 `nextjs-pickball/lib/scoreboard/recording/network-free.test.ts`、`message-keys.test.ts`、`nextjs-pickball/messages/messages.test.ts`、`messages/rich-tags.test.ts`，確認新模組與 `recording.overlay` 的五個 key（含值為「{first} / {second}」的 `pair`）不違反既有守門；
  ⑤ 確認 `nextjs-pickball/messages/zh-TW.json` 有 `scoreboard.teams.us`、`scoreboard.teams.them`、`scoreboard.missingPlayer`，`nextjs-pickball/i18n/client-namespaces.ts` 的 `scoreboard` 範圍含 `scoreboard` 與 `recording`；
  ⑥ `git grep -n "scoreboard:recording-quality:v1\|RECORDING_QUALITY_KEY" -- nextjs-pickball` 的命中處，確認沒有列舉全部 storage key 的清單或測試需要同步新 key；有則列出；
  ⑦ `DO_NOT_TRACK=1 openspec validate add-recording-score-overlay --strict` 0 ERROR，WARNING 恰為 design「沿用的 spec 警告」所列的 1 個；ADDED 標題與主 spec 既有標題無逐字重複；七條 ADDED 本文 ≤ 500。
  任一項不符（③ 除外）：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）

## 2. 純函式：偏好、比分條內容與版面、畫格判斷（A 組）

Depends on: §1

- [x] 2.1 RED：`nextjs-pickball/lib/scoreboard/storage-keys.ts` 新增 `RECORDING_OVERLAY_KEY`（同步檔頭註解的 key 數量）；新增 `nextjs-pickball/lib/scoreboard/recording/overlay-storage.ts` **骨架**（`readOverlayEnabled` 恆回 `false`、`writeOverlayEnabled` 不做事）與 `overlay-storage.test.ts`，寫入 it「未存過或存了無效值時影片顯示比分預設為關閉」（regression guard，骨架下即綠）、「寫入的影片顯示比分選擇會在下次讀取時取回」（真紅燈）。
  執行該檔：**預期 1 failed／1 passed**。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`d330c85d`。1 failed／1 passed；真紅燈「寫入的影片顯示比分選擇會在下次讀取時取回」（骨架不寫入）；另一個 it 加入即綠（regression guard）。
- [x] 2.2 GREEN：依 design D9 實作 `overlay-storage.ts`（錯誤處理比照 `quality-storage.ts`）。
  驗收：該檔全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`2f3e1d27`。2 passed。
- [x] 2.3 RED（真紅燈）：新增 `nextjs-pickball/lib/scoreboard/recording/score-overlay.ts` **骨架**（design D5 的全部型別與三個函式簽章；`buildScoreOverlayContent` 回傳兩側皆為空字串、0 分、`"none"`、不醒目的固定內容；`overlayBarBox` 回傳全 0；`buildOverlayScene` 回傳三個空陣列；不含任何分支）與 `score-overlay.test.ts`，先寫內容的 4 個 it：「獨立計分板的比分條以我方與對方為隊名並帶入兩隊分數」「只有雙打發球得分制以兩顆點表示第二發」「比賽結束時只標記獲勝方」「綁定場次的比分條顯示球員姓名」。
  執行該檔：**預期 4 failed**。tsc exit 0；骨架 ESLint 0 errors。記錄後 commit（`test:`）
  - 紀錄：`b76ee117`。4 failed（骨架回傳空內容），it 名稱如上。
- [x] 2.4 GREEN：依 design D5「內容規則」實作 `buildScoreOverlayContent`。
  驗收：該檔 4 passed；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`3b99d3ff`。4 passed。
- [x] 2.5 RED（真紅燈）：`score-overlay.test.ts` 新增版面的 5 個 it：「比分的冒號在畫面正中央且兩隊左右對稱」「換發球、分數進位或比賽結束時比分條不跳動」「隊名過長時截斷且比分條不超過寬度上限」「比分條大小依畫面短邊縮放」「比賽結束時在獲勝方的標記位置顯示勝字且不畫發球點」；假量測依 test-plan 檔頭。
  執行該檔：**預期 5 failed／4 passed**。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`a52aee6c`。5 failed／4 passed（骨架回傳空清單）。
- [x] 2.6 GREEN：依 design D5「版面規則」實作 `overlayBarBox` 與 `buildOverlayScene`（`rects`、`texts` 的順序依 design 定稿）。
  驗收：該檔 9 passed；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`fce484ed`。9 passed。
- [x] 2.7 RED（真紅燈）：新增 `nextjs-pickball/lib/scoreboard/recording/overlay-frame.ts` **骨架**（design D6 的常數、型別與三個函式簽章；`resolveCanvasSize` 回傳 `{ width: 0, height: 0 }`、`fitContain` 回傳 `null`、`isOverlayFrameDue` 回傳 `false`）與 `overlay-frame.test.ts`，寫入 it「預覽時畫布跟隨鏡頭影像尺寸，錄影中維持鎖定的尺寸」「鏡頭影像與畫布比例不同時等比例縮放置中」「重畫以每秒 30 格為上限」。
  執行該檔：**預期 3 failed**。tsc exit 0；骨架 ESLint 0 errors。記錄後 commit（`test:`）
  - 紀錄：`bfbd420e`。3 failed（骨架回傳 0×0／`null`／`false`）。
- [x] 2.8 GREEN：依 design D6 實作三個函式。
  驗收：該檔 3 passed；`lib/scoreboard/recording/` 全綠（含 `network-free.test.ts`）；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`68019e36`。3 passed；`lib/scoreboard/recording/` 15 檔／51 測試全綠。
- [x] 2.9 REFACTOR：檢查三個新模組的註解說明「為什麼」（兩側預留寬度以避免跳動、`Array.from` 截斷、鎖定尺寸的原因、節流容差的由來）；版面常數集中為具名常數、無魔術數字散落；無壞味道註記 skipped
  - 紀錄：Stage 1 PASS（0 問題）。Stage 2 PASS（0 MUST-FIX、3 SHOULD、5 NIT），全數處理：`300d2f81` 在既有 it 內補斷言（regression guard，不增加 it）、`cc6977e5` 重構（`centerY` 命名、`OverlayScene` 順序與垂直中心的約定、位移算式去重複）；複核 PASS。

## 3. 工作階段 store 與合成器（B 組）

Depends on: §2

- [x] 3.1 RED：`nextjs-pickball/lib/scoreboard/recording/session-store.ts` 加上**骨架**——`CompositorLike` 型別、`RecordingSessionDeps` 的四個新欄位、`RecordingSnapshot` 的三個新欄位（初始與之後皆為 `overlayEnabled: false`、`overlayAvailable: true`、`outputStream: null`）、`RecordingSession` 的 `setOverlayEnabled`／`setOverlayContent`（空函式）；新增 `nextjs-pickball/lib/scoreboard/recording/overlay-compositor.ts` **骨架**（匯出 `createOverlayCompositor`，內容只有 `throw new Error("not implemented")`）；`browser-deps.ts` 補上四個 deps 的轉接；依 design「既有測試檔變動清單」為既有測試的替身補欄位（只補預設值）。
  `session-store.test.ts` 新增 7 個 it：「影片顯示比分關閉時預覽與錄影都使用相機串流」「影片顯示比分開啟時以合成串流預覽與錄影並帶入最新比分」「以合成串流錄影時相機影像軌結束仍會中斷錄影」「停止錄影、關閉相機或切換畫質時釋放合成器」「預覽中切換影片顯示比分會寫入偏好且不重新開啟相機」「不支援合成或建立合成器失敗時以相機串流錄影」（以上真紅燈）、「錄影中不接受影片顯示比分切換」（regression guard，骨架下即綠）。
  執行該檔：**預期 6 failed**，其餘（既有 it 與 1 個 regression guard）綠。`hooks/`、`components/scoreboard/` 全綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`b3883fea`。6 failed／13 passed，失敗皆為行為不存在（`createCompositor` 0 次、`outputStream` 為 `null`、`overlayAvailable` 為 `true`、`writeOverlayEnabled` 0 次）；「錄影中不接受影片顯示比分切換」加入即綠（regression guard）。
- [x] 3.2 GREEN：依 design D2、D4 實作 store 的合成器生命週期、`outputStream`、`setOverlayEnabled`、`setOverlayContent` 與失敗退回。
  驗收：該檔全綠、既有 it 數量不減；`lib/scoreboard/recording/`、`hooks/`、`components/scoreboard/` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`351e38d8`。19 passed（既有 12 個不變）；`lib/scoreboard/recording/`＋`hooks/`＋`components/scoreboard/` 410 passed。
- [x] 3.3 REFACTOR：檢查合成器的釋放點只有 `releaseStream` 一處、所有把 `stream` 設為 `null` 的 `commit` 都同步帶 `outputStream: null`；註解說明「內容為何不進快照」「軌道監聽為何掛在相機串流」「失敗為何不改寫偏好」；無壞味道註記 skipped
  - 紀錄：skipped（三則註解已隨 3.2 寫入，五處 `stream: null` 皆同步 `outputStream: null`）。與字面不同：`dispose()` 集中在 `releaseCompositor()`，除 `releaseStream` 外另有兩個呼叫點（`attachOutput` 的 catch、預覽中切換開關），這兩處相機不能停；Stage 1 判定可接受。
- [x] 3.4 RED（例外層，E2E 驗收（合併前 gate））：`overlay-compositor.ts` 依 design D3 不寫單元測試；其驗收為 6.1 的 test「開啟影片顯示比分後預覽出現置中的比分條」「開啟影片顯示比分錄影後下載的影片含比分條且字幕照常產生」。本項不產生程式碼：確認骨架丟例外時 store 的退回已由 3.1 的「不支援合成或建立合成器失敗時以相機串流錄影」覆蓋，註記後進 3.5
  - 紀錄：已由 3.1 的該 it 覆蓋，無程式碼。
- [x] 3.5 GREEN：依 design D1、D3 實作 `createOverlayCompositor`（檔頭寫明例外層理由與驗收位置；所有瀏覽器 API 只在函式內呼叫；尺寸、縮放、節流、版面一律呼叫 §2 的純函式，檔內不得自行判斷）。
  驗收：`lib/scoreboard/recording/` 全綠（含 `network-free.test.ts`）；tsc exit 0；改動檔 ESLint 0 errors；`git grep -n "window\.\|document\.\|navigator\." -- nextjs-pickball/lib/scoreboard/recording/overlay-compositor.ts` 的命中皆在函式內。commit（`feat:`）
  - 紀錄：`e6dd637a`。`lib/scoreboard/recording/` 58 passed；`document.` 命中 2 處皆在函式內。Stage 1 PASS（0 問題）；Stage 2 PASS（0 MUST-FIX、3 SHOULD、2 NIT），S1～S3 與 N1 由 3.6、3.7 處理，N2（CLAUDE.md 例外清單）由 §7 處理。
- [x] 3.6 RED（真紅燈，Stage 2 審查 S1）：`overlay-frame.ts` 的 `resolveCanvasSize` 簽章改為 design D6 的 `FrameSize | null`（判斷不變），`overlay-compositor.ts` 配合型別；在 it「預覽時畫布跟隨鏡頭影像尺寸，錄影中維持鎖定的尺寸」內新增（鎖定、`null`、720×1280）→ 720×1280 與（鎖定、`null`、0×0）→ `null` 兩個斷言，既有三個斷言不改。
  執行該檔：**預期 1 failed／2 passed**。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`48a93d88`。1 failed／2 passed；`expected null to deeply equal { width: 720, height: 1280 }`。
- [x] 3.7 GREEN：依 design D6 修正 `resolveCanvasSize`，`overlay-compositor.ts` 依 D3 改為以上次採用的尺寸判斷、首格前不畫、context 以 `{ alpha: false }` 取得；另在既有 it「停止錄影、關閉相機或切換畫質時釋放合成器」內補錯誤路徑的釋放斷言（regression guard，S3）。
  驗收：`lib/scoreboard/recording/` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`／`test:` 分開）
  - 紀錄：`01914e14`（S1、S2、N1）、`e03d7db4`（S3，加入即綠）。`lib/scoreboard/recording/` 15 檔／58 測試全綠；Stage 2 複核 PASS（0 問題）。

## 4. hook：比分條內容與語系鎖定（C 組）

Depends on: §3

- [x] 4.1 RED：`nextjs-pickball/messages/zh-TW.json`、`en.json` 新增 `recording.overlay` 的五個 key（design「介面文案」，純資料）；`nextjs-pickball/hooks/useRecordingSession.test.tsx` 新增 it「影片顯示比分開啟時計分狀態改變會更新比分條」（真紅燈）、「影片顯示比分關閉時不產生比分條內容」（regression guard）；`useRecordingSession.en.test.tsx` 新增 it「英文語系的比分條以 Us 與 Them 為隊名」「錄影途中切換語系時比分條維持開始錄影時的語系」（真紅燈）。既有 it 與替身不改。
  執行兩檔：**預期 3 failed**（合成器 `setContent` 未收到內容），其餘綠；`messages/` 與 `i18n/` 的守門測試全綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`8d8e7dc0`。3 failed／8 passed（`setContent` 只收到 `null`）；「影片顯示比分關閉時不產生比分條內容」加入即綠（regression guard）。
- [x] 4.2 GREEN：依 design D7 在 `useRecordingSession.ts` 組 `OverlayTexts`、鎖定語系並呼叫 `session.setOverlayContent`。
  驗收：兩檔全綠、既有 it 數量不減；`hooks/` 全綠（含 `hooksInventory.test.ts`）；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`215b5a5c`。兩檔 11 passed；`hooks/` 30 檔／296 測試全綠。
- [x] 4.3 REFACTOR：檢查 effect 依賴與 design D7 一致、鎖定與最新文字的選用沒有在 render 期間讀 ref；註解說明「為何在 `session.start` 之前先送一次內容」；無壞味道註記 skipped
  - 紀錄：skipped。effect 依賴以 `isCaptureLive` 取代 `phase`，Stage 1 判定等價可接受。

## 5. 懸浮框：開關、說明與預覽串流（C 組）

Depends on: §4

- [x] 5.1 RED（真紅燈）：`nextjs-pickball/components/scoreboard/recording/RecordingPanel.test.tsx` 新增 it「預覽時可切換影片顯示比分」「錄影中影片顯示比分開關停用」「預覽影像接上輸出串流」「無法合成時開關停用並說明將錄製原始畫面」；`RecordingPanel.en.test.tsx` 新增 it「英文懸浮框的影片顯示比分開關與說明」。既有 it 不改。
  執行兩檔：**預期 5 failed**，其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`2f89b176`。5 failed／10 passed（找不到 switch；`srcObject` 仍為相機串流）。
- [x] 5.2 GREEN：依 design D8 修改 `RecordingPanel.tsx`（開關與畫質同列、說明、預覽改接 `outputStream`、`RecordingPanelActions` 加入 `setOverlayEnabled`）。
  驗收：兩檔全綠、既有 it 數量不減；`components/scoreboard/` 全綠；`i18n/hardcodedHan.test.ts`、`app/emojiFree.test.ts` 綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`a9661525`。兩檔 15 passed；`components/scoreboard/` 與 i18n 守門全綠。
- [x] 5.3 REFACTOR：檢查開關的 class 與既有按鈕一致、`DEFAULT_PLACEMENT` 上方的版面註解補上「開關與畫質同列的原因」；無壞味道註記 skipped
  - 紀錄：skipped。Stage 1 PASS（0 問題）；Stage 2 **FAIL**（1 MUST-FIX、4 SHOULD、2 NIT）：開關在橫向與 360 寬直向會換行而遮住贏球鈕，design D8 的寬度估算不成立。已更新 spec、design D8、test-plan，由 5.4～5.6 與 6.1 處理。
- [x] 5.4 RED（真紅燈，Stage 2 審查）：在既有 it「無法合成時開關停用並說明將錄製原始畫面」內新增斷言：開關的 accessible description 為 `recording.overlay.unavailable` 的文字。
  執行該檔：**預期 1 failed**，其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`c16b578d`。1 failed／14 passed（`expected null to be truthy`，開關沒有 `aria-describedby`）。
- [x] 5.5 GREEN：依更新後的 design D8 加上 `aria-describedby`；畫質鈕與開關改為 `px-2 portrait:h-7`（版面為 E2E 驗收）；修正 `DEFAULT_PLACEMENT` 上方與 `useRecordingSession.ts` 預送內容兩處與事實不符的註解。
  驗收：`components/scoreboard/`、`hooks/` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`fix:`）
  - 紀錄：`319f6bb1`。`components/scoreboard/`＋`hooks/` 49 檔／361 測試全綠。Stage 2 重新量測（含 navbar、螢幕常亮失敗與降級提示）：320 寬以外 14 種尺寸 2016 組皆不換行，與移除開關時的框高相同。
- [x] 5.6 補強（regression guard）：依 test-plan 在既有 it 內補斷言——語系鎖定與預送、切換輸出串流後預覽更新、球員姓名與佔位值的對應；合併兩個 hook 測試檔內重複的測試工廠。不新增 it、不改既有斷言。commit（`test:`）
  - 紀錄：`97d459aa`（加入即綠）。Stage 2 複核 PASS：先前列出的改壞方式全部會讓測試失敗。複核另提 1 個 E2E 尺寸修正（已更新 spec、test-plan）與 2 個 NIT（`useId` 位置、可合成時不帶 `aria-describedby` 的斷言），由 leader 修正。

## 6. E2E 撰寫（D 組，不執行）

Depends on: §5

- [x] 6.1 RED（E2E 驗收，合併前 gate）：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts` 新增 test「開啟影片顯示比分後預覽出現置中的比分條」「開啟影片顯示比分錄影後下載的影片含比分條且字幕照常產生」「影片顯示比分的選擇在重新整理後沿用」「窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕」與像素取樣輔助函式（取樣點由匯入的 `overlayBarBox` 計算，design D10）；`i18n-scoreboard-recording.spec.ts` 新增 test「英文語系開啟影片顯示比分後懸浮框不溢出」。新 test 的文案取自 `messages/*.json`；開啟懸浮框、開始錄影、下載與版面檢查沿用同檔既有輔助函式；不使用固定等待。
  **不執行**，只跑 `playwright test --list`：總數為 1.1 的值 ＋5（皆在 `recording` project）、檔數不變。tsc exit 0；改動檔 ESLint 0 errors。commit（`test:`）
  - 紀錄：`bc57acfe`（未執行 E2E）。`--list` 1214 tests／64 files、`recording` 17。Stage 1 PASS（0 問題）；Stage 2 **FAIL**（1 MUST-FIX：兩次 `getImageData` 觸發 console 警告使兩個 test 必定失敗；1 SHOULD：空白畫格會誤判為沒有比分條；3 NIT）→ `f41f1df7`、`1d87f995` 修正，複核 PASS。審查者以獨立腳本在 headless Chromium 跑過真實合成器：預覽、mp4、webm 皆含比分條。未採納 2 項：斷言螢幕常亮失敗提示（會把測試綁在執行環境）、移除 `videoWidth` 等待（spec 明列）。
- [x] 6.2 GREEN：不需實作（行為已由 §2～§5 提供）；註記 skipped
  - 紀錄：skipped。

## 7. 驗收

Depends on: §6

- [x] 7.1 驗收（指令）：根目錄 tsc、核心與後端 `typecheck` 皆 exit 0；雙鎖前端 lint 的 errors／warnings 與 1.1 相同
  - 紀錄（`690b9120`）：root tsc、核心與後端 typecheck 皆 exit 0；lint 0 errors／2 warnings，與基線相同。
- [x] 7.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端為 1.1 的 ＋3 檔／＋30 個 it、後端與核心與 1.1 完全相同
  - 紀錄（`690b9120`）：前端 298 檔／1773、後端 34／271、核心 17／53，全綠，與預期相同。
- [x] 7.3 驗收（指令）：`git diff main --stat -- nextjs-pickball hono-pickball packages` ⊆ proposal Impact＋design「既有測試檔變動清單」；test-plan「指令驗收」的守門、範圍、MODIFIED 比對、ADDED 長度與重複、E2E 載入五項通過
  - 紀錄：改動 22 個前端檔案，皆在範圍內；`hono-pickball`、`packages`、主 spec、schemas、lockfile、`playwright.config.ts`、`i18n/` 無改動；MODIFIED 區塊 76 行恰 1 行不同；ADDED 本文 286～449 字；無重複標題；「驗收」的測試名稱全部存在；`--list` 1214／64。
- [x] 7.4 驗收（指令）：先停 dev server、清 `.next`，雙鎖前端 build 成功且路由表的 ●／ƒ 與 `main` 相同（`main` 以 APFS 複本 `cp -cR` 至 `/tmp/pickball-main` 對照，主資料夾不切分支）。build 後清 `.next`、刪除複本
  - 紀錄：分支 build exit 0（`431b7646`，之後只改 E2E 與等價重構），路由表 14 條與 `main`（`deef4c0a`）相同。`main` 複本第一次 build 因下載 Google 字型失敗，重跑即成功。`.next` 與複本已清除。
- [x] 7.5 文件（leader）：更新 `nextjs-pickball/CLAUDE.md`——「架構總覽」的錄影條目補上影片顯示比分（開關、合成串流、偏好 key）、「目錄約定」的 `lib/scoreboard/recording/` 補上三個純函式模組與例外層 `overlay-compositor.ts`、「TDD」例外清單加入 `overlay-compositor.ts` 與理由。只改這三處。commit（`docs:`）
  - 紀錄：`431b7646`，三處。
- [x] 7.6 驗收（指令）：`DO_NOT_TRACK=1 openspec validate add-recording-score-overlay --strict` 0 ERROR，WARNING 恰為 design「沿用的 spec 警告」所列的 1 個；Stage 1、Stage 2 各組結論與 Final 結論記於本 task；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：0 ERROR、恰 1 個既有 WARNING。各組結論：A Stage 1 PASS／Stage 2 PASS；B PASS／PASS（另修 S1～S3）；C PASS／FAIL→修正後 PASS；D PASS／FAIL→修正後 PASS。Final PASS（0 MUST-FIX、0 SHOULD、2 NIT）：重複條件收成 `isOverlayOn`（`690b9120`）、design D4 過時敘述已改。
- [x] 7.7 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清殘留 process、清 `.next`、雙鎖、預熱後，**先單獨跑 `--project=recording`**（17 個 test 全綠，特別是 6.1 的五個與既有的「開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕」「英文錄影懸浮框在直向與橫向皆完整可見、不遮住贏球鈕且文字不溢出」），再執行全瀏覽器 gate。失敗不得自行判定為雜訊：隔離重跑 → 看負載 → 以 APFS 複本對照 `main`。數字記入本 task
  - 紀錄（2026-12-18，`d44c9709`）：
    ① `--project=recording` 17 passed（50.5s）。
    ② 全瀏覽器 gate 600 passed／572 failed／42 skipped（2.2h）。分類：`page.goto` 或 `beforeEach` 逾時 487、其他逾時 58、非逾時 27（多為換頁後 `toHaveURL` 未及時成立）；失敗自第 100 個起隨 `next-server` 記憶體增至約 5 GB、swap 約 7 GB、load 最高 210 而遽增。`recording` 的 4 個皆為開頁或 `beforeEach` 逾時，無斷言失敗。
    ③ 隔離重跑（新 dev server、清 `.next`）：404 類 4 個以 `--workers=1` 為 3 passed／1 failed（i18n `routing.spec.ts:165`「直接開啟或站內導覽進入 404 頁時正常渲染且不出現 Slot 錯誤」，`ERR_CONTENT_LENGTH_MISMATCH`，待單獨重跑）；其餘 568 個以 `--workers=2` 跑到 254／568、0 failed 時因關機中止。
    ④ 續跑（2026-12-23，`57951573`，與 `d44c9709` 只差本檔）：分批執行、每批重啟 dev server 並清 `.next`、`--workers=2`，結果以 JSON 報告計數：chromium 21、recording 4、user-data 7、i18n 11、webkit 162、mobile-chrome 54、mobile-safari 165，加上單獨重跑的 i18n `routing.spec.ts:165` 1 個，共 425 passed／0 failed。load 最高 14.3、`next-server` 最高 3.7 GB、swap 未增加。
    ⑤ 結論：572 個失敗全數隔離重跑通過（④ 425 個；③ 的 firefox 144 個與 404 類 3 個），判定為 dev server 記憶體膨脹造成的逾時，無須對照 `main`。③ 於 254／568 中止時，chromium 21 與 firefox 144 皆已跑完且 0 failed。
    ⑥ 環境發現（與本 change 無關）：macOS 27.3 上 Playwright 1.60.0 的 Firefox 無法啟動，因此 firefox 採用升級前的結果；Google Fonts 偶爾回傳含 `&` 的 `/l/font?kit=` 網址，Turbopack 無法解析而首頁 500，重啟即恢復
- [x] 7.8 preview（coordinator）：最終 HEAD 清 `.next` 後以 workerd preview 檢查 `/scoreboard`、`/en/scoreboard` 為 200；以 Chromium 假攝影機走查：開啟錄影 → 開啟「比分」→ 預覽出現比分條 → 錄影並得分數次 → 停止、下載影片，以 ffprobe 確認為含影像與聲音的可播放檔，並抽一格目視比分條的版面（冒號置中、黃點、底線）。結果記入本 task
  - 紀錄：2026-12-23，`97134304`（程式碼同 `690b9120`）：OpenNext build exit 0；workerd preview 的 `/`、`/en`、`/scoreboard`、`/en/scoreboard`、`/api/health` 皆 200。Chromium 假攝影機以中英文各走查一次（開啟比分 → 錄影 → 計 5 球 → 停止 → 下載影片與字幕），console 無 error／warning。ffprobe：1280×720 h264＋aac，約 6.3 秒、29～30 fps，完整解碼 0 錯誤、時間戳無倒退。目視畫格：冒號置中、發球方分數與圓點為黃色、兩側底線顏色正確，比分與字幕、計分板一致。
- [x] 7.9 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  - 紀錄：第 1 輪（2026-12-18）與第 2 輪（2026-12-23）皆為 WARNING 0、SUGGESTION 0；CRITICAL 只有當時尚未執行的驗收 task，非缺陷。
- [x] 7.10 合併封存（coordinator）：合併後複驗 tsc 與單元測試；archive；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 不多於封存前；`scoreboard-recording` 以 root `CLAUDE.md` 的 python 計數法確認無重複標題；把 design「新增翻譯用語」追加到 `docs/i18n-runbook-l1-l9.md` 的術語表；proposal「已知限制」與下方真機清單告知使用者
  - 紀錄（2026-12-23）：`merge --no-ff` 進本機 `main`（`c0124d71`，未 push）；合併後 tsc、核心與後端 typecheck exit 0，單元測試前端 298／1773、後端 34／271、核心 17／53 全綠。封存後主 spec Requirement 10 → 17、既有條目未變、無重複標題；`validate --specs --strict` 0 ERROR／150 WARNING，與封存前相同。術語表已追加 2 列。

## 8. 真機清單（使用者，不阻擋合併）

以下不是 checkbox，不計入進度；結果由使用者回報後另行處理。

Android Chrome（朋友的手機，主要目標）：
1. 開啟「比分」後預覽出現比分條，位置在畫面上方正中央
2. 錄 1 分鐘並得分數次，存檔後在相簿播放：比分隨得分更新、有聲音、可拖動進度
3. 錄 20 分鐘（720p）：是否發熱、掉格或中斷；存檔大小是否合理
4. 1080p 錄 5 分鐘：畫面是否流暢
5. 錄影中旋轉手機：影片是否仍可播放（預期出現黑邊）
6. 從對戰分配進入計分板錄影：比分條顯示球員姓名，過長時截斷
7. 直拿手機，相機一開啟就立刻按「開始」：成品應為直向滿版，不是直向畫面夾在橫向黑底中

iPhone Safari（尚未驗證，開關預設關閉即為退路）：
1. 開啟「比分」後預覽是否正常（不停格、不黑畫面）
2. 錄 1 分鐘存到「照片」後能否播放與拖動
3. 收合懸浮框後繼續錄影，成品是否完整
4. 預覽中切到其他 App 再回來後開始錄影：畫面是否仍在動（不是凍結畫面）
5. 不可用時回報現象，另開 change 決定是否在 iOS 隱藏開關
