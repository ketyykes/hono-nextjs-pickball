<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: add-recording-score-overlay

## Mode

`subagent-driven`

四組實作**依序**派工（後一組依賴前一組的型別與函式），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 偏好讀寫、比分條內容與版面、畫格判斷三個純函式模組 | `nextjs-pickball/lib/scoreboard/storage-keys.ts`、`nextjs-pickball/lib/scoreboard/recording/{overlay-storage,score-overlay,overlay-frame}.ts` 與同名 `.test.ts`（皆新檔） |
| B | §3 | store 的合成器生命週期與輸出串流；例外層合成器 | `nextjs-pickball/lib/scoreboard/recording/session-store.ts`、`session-store.test.ts`、`overlay-compositor.ts`（新）、`browser-deps.ts`；design「既有測試檔變動清單」中需補替身欄位的測試檔 |
| C | §4、§5 | 翻譯 key；hook 產生比分條內容並鎖定語系；懸浮框開關、說明與預覽串流 | `nextjs-pickball/messages/{zh-TW,en}.json`、`nextjs-pickball/hooks/useRecordingSession.ts`、`useRecordingSession.test.tsx`、`useRecordingSession.en.test.tsx`、`nextjs-pickball/components/scoreboard/recording/RecordingPanel.tsx`、`RecordingPanel.test.tsx`、`RecordingPanel.en.test.tsx` |
| D | §6 | 撰寫 E2E（不執行） | `nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`、`i18n-scoreboard-recording.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；四組都過後由 Final Code Review 一次看完整個 diff。
§1、7.1～7.6 由 leader 自己執行；7.7～7.10 由 coordinator 執行；§8 為使用者的真機清單。
**不用 git worktree**：在主 repo 的 `change/add-recording-score-overlay` 分支上進行。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明。
2. **test-plan.md** 該組對應段落全文（含檔頭說明）：
   - A → 「影片顯示比分開關與偏好」前兩列（`overlay-storage.test.ts`）、「比分條的內容」「比分條的版面」「合成畫格的尺寸與重畫節奏」全部列。
   - B → `session-store.test.ts` 的 7 列（分布在「影片顯示比分開關與偏好」「影片顯示比分的合成與錄製」「無法合成時退回原始畫面」）。
   - C → `useRecordingSession.test.tsx` 2 列、`useRecordingSession.en.test.tsx` 2 列、`RecordingPanel.test.tsx` 4 列、`RecordingPanel.en.test.tsx` 1 列。
   - D → 全部 e2e 列與「指令驗收」的 E2E 載入列。
3. **相關 spec 片段**（delta `specs/scoreboard-recording/spec.md`）：
   - A → ADDED「影片顯示比分開關與偏好」的本文與前兩個 Scenario、「比分條的內容」「比分條的版面」「合成畫格的尺寸與重畫節奏」全文。
   - B → ADDED「影片顯示比分的合成與錄製」「無法合成時退回原始畫面」全文、「影片顯示比分開關與偏好」的本文與兩個 store Scenario。
   - C → ADDED「影片顯示比分開關與偏好」「影片顯示比分的合成與錄製」「無法合成時退回原始畫面」「影片顯示比分的英文語系呈現」全文；MODIFIED「相機預覽懸浮框」的「開啟相機」一段。
   - D → 四個 E2E Scenario 全文與其所屬 Requirement 的本文；主 spec「相機預覽懸浮框」的「預設位置」一段。
4. **相關 design 片段**：
   - 共同：Context（含 spike 結果與現況表）、Goals、Non-Goals、D10、「既有測試檔變動清單」、Risks 全文。
   - A：D5、D6、D9。
   - B：D1、D2、D3、D4、D6（函式簽章）、D5（型別定義）。
   - C：D2、D4（對外介面）、D5（`OverlayTexts`、`buildScoreOverlayContent` 簽章）、D7、D8、「介面文案」。
   - D：D5（`overlayBarBox`）、D8、D10（像素取樣的依據）、「介面文案」。
5. **既有介面**（指定以 Read 讀完的絕對路徑，前綴 `/Users/m2_24gb/Desktop/project/nextjs-pickball/`）：
   - A：`nextjs-pickball/lib/scoreboard/recording/quality-storage.ts` 與其測試（偏好讀寫範式）、`captions.ts`（獲勝方與發球員編號的既有判斷）、`nextjs-pickball/lib/scoreboard/missing-player.ts`、`nextjs-pickball/lib/scoreboard/storage-keys.ts`、`packages/pickball-core/src/scoreboard/types.ts`、`nextjs-pickball/lib/matchmaker/export-scene.ts`（scene 範式，只看結構）。
   - B：A 組完成後的三個新模組；`nextjs-pickball/lib/scoreboard/recording/session-store.ts`、`session-store.test.ts`（假串流、假錄影器與假 deps 的寫法）、`browser-deps.ts`、`nextjs-pickball/lib/matchmaker/scene-canvas.ts`（例外層檔頭與零分支繪製的寫法）、`nextjs-pickball/CLAUDE.md` 的 TDD 節。
   - C：A、B 組完成後的 `score-overlay.ts`、`session-store.ts`；`nextjs-pickball/hooks/useRecordingSession.ts` 與兩個測試檔（`translatorRef` 的鎖定寫法、`setTestLocale`）、`nextjs-pickball/components/scoreboard/recording/RecordingPanel.tsx` 與兩個測試檔、`nextjs-pickball/components/scoreboard/TeamPanel.tsx`（隊名與佔位值的翻譯取用）、`nextjs-pickball/messages/zh-TW.json` 與 `en.json` 的 `recording`、`scoreboard.teams`、`scoreboard.missingPlayer`、`nextjs-pickball/CLAUDE.md` 的「多語系（i18n）」節。
   - D：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`（`openRecording`、`startRecording`、`readDownload`、`intersects`、`removeWebShare` 與「錄影、計分、停止後可下載影片與 SRT 字幕…」的寫法）、`i18n-scoreboard-recording.spec.ts`（英文版面檢查的寫法）、C 組完成後的 `RecordingPanel.tsx`、A 組的 `score-overlay.ts`（`overlayBarBox`）、`nextjs-pickball/playwright.config.ts` 的 `recording` project（只讀）。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability 的主 spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`/tmp/pickball-burnin-spike/`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-recording-score-overlay`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。不啟動 dev server。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **真紅燈要真的**：標「真紅燈」的 it 寫完後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗的 it 名稱與 failed／passed 數（預期見 tasks）；失敗原因必須是行為不存在或行為差異，不是語法或 tsc 型別錯誤。regression guard 照實寫「加入即綠」。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
d. **每個 commit 都必須 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0**（主 repo 的 Stop hook 會擋）；RED 的骨架只含型別、簽章與固定回傳值，不含任何分支；GREEN 之後不得殘留骨架或多餘的轉型。
e. 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 的定稿（型別與函式名稱、翻譯 key、class 名稱）。既有 it／test 的名稱與斷言一律不改；既有測試檔只允許 design「既有測試檔變動清單」所列的變動。**不得新增 `nextjs-pickball/hooks/` 下的檔案**。
f. commit 訊息用 Conventional Commits、繁體中文（`test:`、`feat:`、`refactor:`、`chore:`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
g. 編輯器診斷不可信，一律以 tsc 的 exit code 為準。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。編輯前端檔後 hook 會自動 lint 該檔，被擋時先讀 lint 輸出。
h. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
i. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
j. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `hono-pickball/**`、`packages/pickball-core/**`、`openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`nextjs-pickball/playwright.config.ts`、`nextjs-pickball/i18n/**`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED`。
k. 使用者可見文字只來自 `messages/*.json` 的 key（design「介面文案」），元件與 lib 內不得出現寫死的中文或英文文案，不得新增 `i18n/hardcoded-han-allowlist.ts` 的項目；介面文字不得含 emoji。`lib/**`、`hooks/**` 的純函式模組不得匯入 next-intl（`useRecordingSession.ts` 本身是 hook，可用 `useTranslations`）。E2E 的文案取自 `messages/*.json`。
l. 瀏覽器 API（`document`、`window`、`navigator`、`MediaRecorder`、`requestAnimationFrame`、`HTMLCanvasElement`）只能在函式內呼叫，模組頂層不得觸碰（OpenNext prerender 在 workerd 執行）。錄影相關模組不得發出任何網路請求（`network-free.test.ts` 會掃描）。
m. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`（A、C、D 組）；**B 組為 `opus`**
- **rationale**：A、C、D 的函式簽章、版面規則、翻譯 key 與元件寫法都已在 design 定稿。B 組含沒有單元測試保護的例外層（canvas、`captureStream`、rAF）與 store 的資源釋放時序，寫錯要到合併前 gate 才會發現，直接用最強模型。使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet 或更高）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 真紅燈的失敗數或失敗原因與 tasks 預期不同
  - GREEN 後既有測試轉紅（特別是 `session-store.test.ts` 的停止與釋放順序、`useRecordingSession.test.tsx` 的卸載與螢幕常亮、`RecordingPanel.test.tsx` 的畫質群組）
  - A 組：版面在某組輸入下無法同時滿足「冒號置中」「不跳動」「不超過寬度上限」
  - C 組：React 的 ref／effect 規則（render 期間讀 ref、effect 依賴）與 design D7 的寫法衝突
  - D 組：像素取樣在既有輔助函式下無法取得預覽畫格
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 的檔案 ⊆ 該組範圍；`hooks/` 下沒有新增檔案
  - [ ] 每個真紅燈都有 shell 紅燈紀錄；每個 commit tsc exit 0；GREEN 後沒有殘留的骨架
  - [ ] 既有 it 數量不減、斷言未改
  - [ ] A：三個模組不匯入 next-intl、不碰瀏覽器全域；版面常數為具名常數
  - [ ] B：合成器只在 `releaseStream` 釋放；`stream` 為 `null` 的每個 `commit` 都帶 `outputStream: null`；`overlay-compositor.ts` 內沒有版面、尺寸或節流的自行判斷
  - [ ] C：兩個翻譯檔的 `recording.overlay` key 集合與 ICU 參數一致；開關與畫質在同一個容器；預覽 effect 的依賴陣列已改為 `outputStream`
  - [ ] D：只跑 `--list`，總數為 1.1 的值 ＋4；新 test 沒有固定等待與寫死的文案

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、test-plan 與 design 的定稿檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試，it／test 名稱與 delta「驗收」逐字相同
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實；regression guard 沒有被寫成真紅燈；骨架確實不含分支
  - [ ] 沒有做 spec 沒要求的事（例如比分條位置或顏色的設定、目標分數或報分列、發球位置、在 iOS 隱藏開關、合成失敗時改寫偏好、切換開關時重開相機、新增 hook 檔、改動 SRT 或時間上限）
  - [ ] 開關關閉時的行為與現況相同（輸出串流即相機串流、不建立合成器、不產生比分條內容）
  - [ ] GREEN 只滿足 RED，沒有碰無關 Requirement
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷資源釋放在所有路徑都成立（停止、中斷、離開頁面、切換畫質、建立失敗）、rAF 迴圈與媒體元素沒有洩漏，最強模型最能抓到遺漏。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：純函式、不修改輸入；截斷以 `Array.from` 處理、不會無窮迴圈（可用寬度為 0 或負值時仍會結束）；四捨五入的位置與 spec 的數字一致
  - [ ] B：`finalizeRecording` 的釋放仍在成果組好之後；`cameraGeneration` 過期的相機結果不會留下未釋放的合成器；`dispose` 後 rAF 不再排程、canvas 影像軌已停止、不停相機音軌；`play()` 的 rejection 有處理；scene 快取鍵正確
  - [ ] C：effect 沒有在 render 期間讀寫 ref；鎖定語系的文字在 `session.start` 之前送出；開關的 `disabled` 與 `aria-checked` 與 design D8 一致；沒有因新開關改動既有按鈕的 class
  - [ ] D：E2E 不寫死文案與顏色值、不用固定等待；取樣點來自 `overlayBarBox`；下載影片的解碼等待以事件為準；對照組（關閉開關後差異消失）存在
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號）
- **SHALL NOT**：重新爭論規格或 design 已定的取捨（例如 rAF 而非 `requestVideoFrameCallback`、預設關閉、開關與畫質同列、內容不進快照）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2～§6 勾完、7.1～7.5 完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋design「既有測試檔變動清單」＋本 change 的 openspec 目錄；`hono-pickball`、`packages`、主 spec、schemas、`docs/`、lockfile、`playwright.config.ts`、`nextjs-pickball/i18n` 無改動
  - [ ] 版面與內容的判斷只在 `score-overlay.ts`、尺寸與節流只在 `overlay-frame.ts`；合成器、store、hook、元件之間沒有重複的判斷
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` ＋4
  - [ ] delta spec 與實作一致；`nextjs-pickball/CLAUDE.md` 的三處更新與實作一致；tasks 對真紅燈與 regression guard 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派（已是 `opus` 則升級給人類）。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現實際介面與 design Context 表不同，或有列舉全部 storage key 的清單需要同步 → 停止回報 coordinator
  - 真紅燈沒有紅（或失敗數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - design「既有測試檔變動清單」之外的既有測試需要修改，或既有 it 的斷言需要改 → 停止回報（範圍變更）
  - 需要新增 hook 檔、新增相依、改動 `playwright.config.ts`、`i18n/**`、後端或核心套件才能完成 → 停止回報
  - 版面規則無法同時滿足 spec 的對稱、不跳動與寬度上限 → 停止回報，不得自行放寬
  - `/tmp/lock-fast.sh` 或 `/tmp/heavy-lock.sh` 不存在 → 停止回報，不得略過雙鎖

## Model selection principle

用能勝任該角色的最弱模型；A、C、D 組 Implementer 與 Spec Reviewer 用 `sonnet`，B 組 Implementer、Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
