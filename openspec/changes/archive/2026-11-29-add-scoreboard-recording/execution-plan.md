<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: add-scoreboard-recording

## Mode

`subagent-driven`

本 change 分五組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN）、`docs:`）：

| 組 | tasks | 內容 |
|---|---|---|
| E | §2 | `recording` project 設定與 8 條 E2E（先紅） |
| A | §3 | 九個純函式模組與測試 |
| B | §4 | 錄影工作階段 store、`browser-deps` 例外層 |
| C | §5 | 三支 hook、歸屬清單紅綠與授權的主 spec 同步 |
| D | §6 | 懸浮框、離開確認、ActionBar、GameOverDialog、Scoreboard 接線（E2E 轉綠） |

每組完成後跑 Stage 1 → Stage 2；五組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§7、§8 由 leader 自己執行。
**不用 git worktree**：在主 repo 的 `change/add-scoreboard-recording` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序為 E → A → B → C → D。
新模組的 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時 `tsc` 必須 exit 0（Stop hook 會擋主 worktree）。E 組的 E2E RED 不是型別錯誤（spec 只用 Playwright API），組結束時 `tsc` 亦須 exit 0。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、雙鎖寫法、Stop hook、標註、範圍、授權改動）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明（happy-dom 缺的 API、新模組 RED、既有守衛轉紅、regression guard）＋相關指令驗收：
   - E：「錄影入口與支援偵測」「相機預覽懸浮框」「停止後存檔」「防止跳離與中斷處理」的 e2e 列、`scoreboard` 的 e2e 列、C6、C7
   - A：九個純函式模組的 unit 列
   - B：`session-store.test.ts` 的 12 列、C12
   - C：三支 hook 的 unit 列、`pickleball-guide-page` 全部列、C8
   - D：`RecordingPanel.test.tsx` 7 列、`GameOverDialog.test.tsx` 3 列與既有 Scenario 列、全部 e2e 列
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - E：`scoreboard-recording` 全文、`scoreboard` 全文、`dev-workflow` 全文
   - A：`scoreboard-recording` 的「錄影入口與支援偵測」「相機預覽懸浮框」「錄影畫質選擇」「比分字幕檔」「停止後存檔」「防止跳離與中斷處理」（只用到純函式相關段落，但整段給）
   - B：`scoreboard-recording` 全文
   - C：`scoreboard-recording` 全文、`pickleball-guide-page` 全文
   - D：`scoreboard-recording` 全文、`scoreboard` 全文
4. **相關 design 片段**：
   - 全組：Context、「介面文案」全表、「模組配置」
   - E：Decision「E2E 另開第七個 project」「影片優先分享，字幕一律下載」、Risks 第四條（mp4／webm）
   - A：Decision「字幕時間軸由錄影層記錄，不改核心」（含 SRT 細節）「影片優先分享，字幕一律下載」「畫質偏好存 localStorage」「一局一段、只放記憶體…」「拖曳以 Pointer Events 實作…」
   - B：Decision「錄影工作階段為模組層級 store」（含 store 對外介面）「一局一段、只放記憶體…」「頁面切到背景時主動停止」「測試分層與例外層」
   - C：Decision「錄影工作階段為模組層級 store」「字幕時間軸由錄影層記錄…」「站內連結以 document 捕獲階段攔截」「頁面切到背景時主動停止」「拖曳以 Pointer Events 實作…」、Risks 第八條（hooksInventory）
   - D：Decision「入口放 ActionBar…」「站內連結以 document 捕獲階段攔截」「影片優先分享…」「測試分層與例外層」、Risks 第七、第十條（版面、預設位置）
5. **既有介面與範本**（全文貼上）：
   - E：`nextjs-pickball/playwright.config.ts`、`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`（定位器與檔頭慣例）、`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`（下載的寫法）、`components/scoreboard/TeamPanel.tsx`（贏球鈕可及名稱）、`components/layout/SiteNavbar.tsx`（navbar 連結名稱）
   - A：`lib/scoreboard/storage-keys.ts`、`lib/scoreboard/storage.ts`、`packages/pickball-core/src/scoreboard/{types,rules}.ts`、`lib/scoreboard/radio-navigation.ts`
   - B：A 組產出的 `quality.ts`、`mime-type.ts`、`captions.ts`、`file-name.ts`、`support.ts`；`lib/matchmaker/scene-canvas.ts` 檔頭（例外層寫法）；`hooks/useRemoteScoreboardStore.ts` 前 60 行（本專案 store／reducer 註解風格）
   - C：B 組的 `session-store.ts`、`browser-deps.ts`；`hooks/useFullscreen.ts`、`hooks/useFocusMode.ts`（`useSyncExternalStore` 與全域副作用清理範本）、`hooks/hooksInventory.test.ts`、主 spec `openspec/specs/pickleball-guide-page/spec.md` 的歸屬清單 Requirement
   - D：`components/scoreboard/{Scoreboard,ActionBar,GameOverDialog,GameOverDialog.test,ScoreboardSetup,TeamPanel}.tsx`、`components/matchmaker/downloadTextFile.ts`、`components/ui/alert-dialog.tsx`、C 組的三支 hook、A 組的 `save-video.ts`、E 組的 E2E spec
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-scoreboard-recording`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔 vitest：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - E：在 GREEN 前不適用（全紅）；改為確認每條 test 的紅燈原因是「找不到開啟錄影」而非語法或設定錯誤。
   - A：support 判定順序對調；720p 與 1080p 的上限或碼率對調；級距改用長邊；quality-storage 無效值改回傳原值；mime 候選順序把 webm 放前；副檔名對空字串回 `mp4`；字幕發球位置改為自行判斷奇偶並反轉；合併改為不合併；SRT 毫秒改為兩位數、換行改 CRLF；檔名月份不補零；save-video 的 AbortError 改為下載；navigation-guard 對 `_blank` 改為攔截；clamp 少減懸浮框寬度。對照組：調整註解或常數命名，須維持綠。
   - B：上限計時改用所選畫質；`stop` 時先停軌道再停錄影器；`discard` 不移除 `beforeunload`；未存檔時允許 `start`；`ended` 事件未綁定；`setQuality` 在錄影中仍生效。對照組：快照多一個不影響行為的欄位，須維持綠。
   - C：錄影外也記錄字幕；`visibilitychange` 只在 visible 時處理；卸載時不呼叫 `leavePage`；Wake Lock 失敗時改為關閉相機；`useLeaveConfirm` 改為 bubble 階段或 `active` 為 false 仍攔截；拖曳不略過按鈕；`resize` 不重新限制。對照組：listener 改用具名函式，須維持綠。
   - D：懸浮框 `z-index` 改為 60；預設位置改到畫面中央；收合時不顯示經過時間；未存檔時「開始錄影」可按；GameOverDialog 未錄影也顯示提示；ActionBar 錄影按鈕只在非專注模式渲染。對照組：調整懸浮框內距，須維持綠。（E2E 變異只跑 `--project=recording` 單條，雙鎖。）
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔 vitest 輸出須含 `Test Files`。
d. Stage 2 Reviewer MUST 獨立再做 mutation，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新模組在 RED 前不存在；GameOverDialog 在 RED 前後內容相同）；查核不過改標 regression guard。
f. **重負載雙鎖**：E2E、eslint 全套、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"`（每秒輪詢 mkdir 鎖 `/tmp/heavy-compute.lock`）→ `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；
   不得在 heavy.py 內再包 heavy.py；單檔 vitest 免鎖。
g. 單檔 E2E：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --workers=1 --project=<p> <spec 路徑> [-g <test 名稱>]`（雙鎖）。
   跑 E2E 前後用 `lsof -i :3005 -i :8787` ＋ `ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep` 清殘留，**只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`**。**E2E 失敗不得自行判定為雜訊**，證據上報。擷取摘要時加 `NO_COLOR=1`。
h. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。**E2E SHALL NOT 使用 `waitForTimeout`**。
i. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
j. **SHALL NOT 新增任何 npm 相依**（含 MediaRecorder／IndexedDB 模擬套件）；SHALL NOT 改動 `hono-pickball/**`、`packages/pickball-core/**`、`openspec/schemas/**`、`docs/**`；`openspec/specs/**` 只允許 5.8 授權的那一句；SHALL NOT 改動 `components/layout/**`（navbar 屬 `site-navbar` capability）與 `components/ui/**`。需要時回報 `BLOCKED`。
k. **既有 it／test 的名稱與斷言一律不得修改**；`GameOverDialog.test.tsx` 只能新增。
l. 介面文字不得含 emoji 或 ✓、✕、★（`app/emojiFree.test.ts` 會擋）；錄影紅點用 CSS 圓點或 lucide 圖示。文案以 design「介面文案」逐字為準，用全形標點。
m. 瀏覽器 API（`navigator`、`window`、`document`、`MediaRecorder`、`performance`）只能在函式內存取，模組頂層零觸碰（OpenNext prerender 在 workerd 執行）。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，不寫 change 名稱、task 編號或審查流程。
o. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：純函式、hook 與元件都有現成範本（`useFullscreen`、`scene-canvas` 例外層、`downloadTextFile`、`radio-navigation`）；sonnet 足以勝任。B 組的非同步狀態轉換最複雜，若出現下列情況即升級。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 2 次
  - B 組的 store 測試在 GREEN 後仍有間歇性失敗（計時器或事件順序）
  - D 組懸浮框的預設位置在 1280×720 或 390×844 無法同時滿足不遮按鈕，且無法以單一位置或尺寸調整解決
  - E2E 在 GREEN 後仍紅且原因不明（假攝影機、MediaRecorder、下載或 beforeunload 時序）
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 與既有守衛轉紅已誠實標註
  - [ ] 文案與 design「介面文案」逐字相同；字幕格式與 spec 逐字相同
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；改動檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事：canvas 合成、IndexedDB、上傳、字幕帶球員姓名、比賽結束自動停止、不支援時停用按鈕、新增相依
  - [ ] 「不改」清單中的檔案未改動；主 spec 只有 5.8 那一句
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：非同步資源管理（軌道、計時器、listener、object URL、Wake Lock）、SSR 安全、a11y 與 mutation 守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 每個取得的資源都有對應釋放；卸載、關閉、放棄、存檔後沒有殘留 listener 或計時器
  - [ ] 模組頂層不碰瀏覽器 API（C12）；`useSyncExternalStore` 的 server snapshot 穩定
  - [ ] 魔法數字與字串集中：上限、碼率、提前量、key、文案各只有一個來源
  - [ ] D 組：以 390×844 與 1280×720 截圖檢視；a11y（region 名稱、`aria-expanded`、radio 方向鍵、對話框焦點與疊放）；新元件樣式與既有計分板一致（Tailwind palette 或 shadcn token，不寫死色碼）
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：五組分別由不同 Implementer 完成，需要一次看完整個 diff 檢查跨組一致性。
- **when**：§1～§7 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 8.8 紀錄）：
  - [ ] store 動作名稱、快照欄位在 store、hook、元件三層一致；沒有重複的判定邏輯（例如元件自行判斷級距或保護範圍）
  - [ ] 文案在元件與 E2E 之間一致，只有一個來源
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` ⊆ proposal Impact；主 spec 只有一句、schemas 與 `docs/` 無改動
  - [ ] C1～C12 的結果與 test-plan 一致；前端測試數與檔數＝基線＋53／＋16（Final Code Review 追加 Scoreboard 1 檔 1 測試）
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - Playwright 的 Chromium 假攝影機無法讓 MediaRecorder 產生資料，或 `beforeunload` 無法以 `page.close({ runBeforeUnload: true })` 觸發 → 證據上報，不得改成 skip 或放寬斷言
  - 懸浮框預設位置無法同時滿足兩種視窗不遮按鈕 → 升級給人類，不得放寬驗收
  - 既有 E2E 出現新失敗（特別是 `scoreboard.spec.ts` 的多 viewport 零捲動與按鈕不重疊）→ 證據上報 coordinator 裁定，不得自行改既有 spec
  - 實作上發現必須改 navbar、`components/ui/**`、核心套件、雲端同步或新增相依才能達成 → 停止並升級（屬範圍變更）

## 合併前流程（coordinator）

1. 全瀏覽器 gate：自備腳本依序跑七個 project（`NO_COLOR=1`），結果寫進 tasks 8.7。
2. Final Code Review（opus）。
3. `/opsx:verify`：critical／warning／suggestion 全部處理完（逐項查證、修正並 commit）才進下一步。
4. `git merge --no-ff change/add-scoreboard-recording`（在 `main`）→ archive。**不 push**（push 即觸發正式站部署，由使用者決定）。
5. 提醒使用者執行 tasks §9 的 iPhone 真機檢查清單（不阻擋合併）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
