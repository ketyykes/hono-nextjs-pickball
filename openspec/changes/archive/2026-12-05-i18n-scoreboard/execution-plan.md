<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-scoreboard

## Mode

`subagent-driven`

本 change 分五組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN）、`refactor:`（2.3））：

| 組 | tasks | 內容 | 主要檔案 |
|---|---|---|---|
| A | §2 | `CLIENT_NAMESPACES.scoreboard`、兩份翻譯檔的 `scoreboard`／`recording` key、允許清單收窄為逐檔項目 | `i18n/client-namespaces.ts`、`i18n/client-namespaces-scoreboard.test.ts`（新）、`messages/*.json`、`i18n/hardcoded-han-allowlist.ts` |
| B | §3 | 字幕描述 key 化與語系鎖定、支援偵測 key 化、已離開名單佔位值 | `i18n/message-descriptor.ts`、`lib/scoreboard/recording/{captions,support}.ts`、`hooks/useRecordingSession.ts`、`lib/scoreboard/missing-player.ts`、`tests/zh-text/` |
| C | §4 | 計分板 8 個元件 | `components/scoreboard/*.tsx` |
| D | §5 | 錄影懸浮框與離開確認 | `components/scoreboard/recording/*.tsx` |
| E | §6 | 允許清單固定測試、三份 E2E spec（只寫不跑） | `i18n/hardcoded-han-scoreboard.test.ts`、`tests/e2e/**` |

每組完成後跑 Stage 1 → Stage 2；五組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§7、§8.1～8.5 由 leader 自己執行；8.6（preview curl 矩陣）與 8.7（全瀏覽器 gate）由 coordinator 在合併前執行。
**前提**：L3（`core-error-codes`）已合併封存；§1.2 完成對齊後才派 A 組。
**不用 git worktree**：在主 repo 的 `change/i18n-scoreboard` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序 A → B → C → D → E（C、D 都只依賴 A、B，但共用工作樹，仍序列）。
新測試檔匯入尚不存在的符號時 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0（Stop hook 會擋主 worktree）。
**實作期間不執行 E2E**：E 組的 6.2～6.4 只寫 spec、跑 tsc 與 `playwright test --list`，不得執行 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、實作期間不執行 E2E、雙鎖、`.next` 清除、Stop hook、允許清單與真紅燈、英文測試寫法、標註、範圍、授權改動）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明：
   - A：`i18n` 整節（8 列；第 1 列為新檔 `client-namespaces-scoreboard.test.ts`，其餘為既有 regression guard 或 E2E）
   - B：`scoreboard-recording`「錄影介面英文語系呈現」前三列、「英文字幕檔」整節；`scoreboard`「已離開名單的球員依語系顯示」第 1、3 列
   - C：`scoreboard`「計分板英文語系呈現」整節、「計分板英文介面的版面」最後一列（`TeamPanel.contract.test.ts`）、「已離開名單的球員依語系顯示」第 2 列；`scoreboard-recording`「英文比賽結束對話框的錄影提示」那一列
   - D：`scoreboard-recording`「錄影介面英文語系呈現」中 `RecordingPanel.en`、`LeaveConfirmDialog.en` 與既有 regression guard 各列
   - E：`scoreboard`「計分板的允許項目只剩 3 個逐檔永久項目…」列、全部 `e2e` 列
   - 全組：「指令驗收」表
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - A：`i18n` 全文
   - B：`scoreboard-recording`「錄影介面英文語系呈現」「英文字幕檔」、`scoreboard`「已離開名單的球員依語系顯示」
   - C：`scoreboard` 全文、`scoreboard-recording`「錄影介面英文語系呈現」
   - D：`scoreboard-recording` 全文
   - E：三份 delta 全文
   另附主 spec 原文：C、E 附 `openspec/specs/scoreboard/spec.md` 的「RWD 排版」「綁定場次的隊伍標示」；D、E 附 `openspec/specs/scoreboard-recording/spec.md` 的「相機預覽懸浮框」「比分字幕檔」
4. **相關 design 片段**：
   - 全組：Context（含盤點表、持久化文字盤點、next-intl API 查證）、Goals、Non-Goals、「翻譯 key 與英文文案」表全文、「新增術語」表、「既有測試檔變動清單」、Risks 全文
   - A：D1、D5、D8
   - B：D2、D3、D4、D7
   - C：D4、D7、D11、D12
   - D：D7、D10、D11、D12
   - E：D8、D9、D11
5. **既有介面與範本**（全文貼上）：
   - A：`nextjs-pickball/i18n/client-namespaces.ts`、`i18n/client-namespaces.test.ts`（唯讀，新檔的範本）、`messages/{zh-TW,en}.json`、`messages/messages.test.ts`、`i18n/hardcoded-han-allowlist.ts`、`i18n/hardcodedHan.test.ts`
   - B：`lib/scoreboard/recording/{captions,captions.test,support,support.test,session-store}.ts`、`hooks/useRecordingSession.ts`、`hooks/useRecordingSession.test.tsx`、`lib/sync/sync-status.ts`、`lib/sync/sync-status.keys.test.ts`、`tests/zh-text/sync-status.ts`、`tests/setup.ts`、`tests/i18n-mock.ts`、`lib/matchmaker/scoreboard-binding.ts`（只改佔位常數的來源）、`lib/matchmaker/scoreboard-binding.test.ts`（唯讀，範本）、`components/scoreboard/recording/RecordingPanel.tsx`
   - C：`components/scoreboard/*.tsx` 與其既有測試、`components/sync/SyncStatusNotice.en.test.tsx`（英文測試範本）、`tests/cjk.ts`、`tests/i18n-mock.ts`、B 組完成後的 `i18n/message-descriptor.ts` 與 `lib/scoreboard/missing-player.ts`
   - D：`components/scoreboard/recording/{RecordingPanel,LeaveConfirmDialog}.tsx` 與 `RecordingPanel.test.tsx`、`components/sync/SyncStatusNotice.en.test.tsx`、`tests/cjk.ts`
   - E：`i18n/hardcoded-han-core.test.ts`（範本）、`tests/e2e/i18n/{namespaces,sync,navbar}.spec.ts`、`tests/e2e/specs/{scoreboard,scoreboard-binding}.spec.ts`、`tests/e2e/recording/{scoreboard-recording,i18n-leave}.spec.ts`、`playwright.config.ts`
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、其他 `openspec/changes/i18n-*` 目錄、`i18n-runbook-l1-l9.md`（leader 依需要摘錄術語表與硬規則）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-scoreboard`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔測試照 tasks.md 檔頭（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：`scoreboard` 範圍拿掉 `recording`；`shell` 加入 `scoreboard`；`en` 某個 `recording` key 少一個；`en` 的 ICU 參數改名（`targetScore` → `score`）；`zh-TW` 某值少一個全形句號後確認 2.2 的中文來源核對抓得到（以 `git show main:<原檔>` 比對的指令）。對照組：調整 JSON 內 key 順序，須維持綠。
   - B：`describeScoreCaption` 的 `side` 對調；`finished` 在 `winner` 為 `null` 時改用 `"us"`；`servingSingles` 帶入 `serverNumber`；hook 不鎖定翻譯函式（每次用當下的 `t`，3.1「錄影途中切換語系…」應轉紅）；`RECORDING_SUPPORT_MESSAGE_KEYS` 兩值對調；`isMissingPlayerName` 改為 `name.length === 0`；`captions.ts` 改為以值匯入 zh-TW.json（AST it 應轉紅）。對照組：`captions.ts` 內抽出區域變數，須維持綠。
   - C：`serve.withServer` 的 `#` 移除；`TeamPanel` 佔位判斷拿掉（英文應顯示中文而轉紅）；`feedback.sideOut` 的 select 用 `prev.servingTeam`；`ScoreboardSetup` 綁定模式改顯示 `panel.targetScore`；`GameOverDialog` 勝方 select 對調；`ActionBar` 可見「Undo」改回寫死字串（守門應仍綠——確認此情況不被誤判為漢字）；中文某值多一個空白（對應中文 regression guard 應轉紅）。對照組：JSX 內抽出區域變數，須維持綠。
   - D：`stopReason` 的 `interrupted` 與 `leftPage` 對調；`LeaveConfirmDialog` 兩種說明對調；解析度改為 `{width, number}`（英文 1080p 降級說明應轉紅）；計時改用 `／`。對照組：抽出區域變數，須維持綠。
   - E：允許清單加回 `components/scoreboard/` 目錄項目；`missing-player.ts` 的 `removeIn` 改為 `"i18n-scoreboard"`；多列一個沒有漢字的 `lib/scoreboard/` 檔（既有過期檢查應轉紅）。E2E 不跑，以 `--list` 與 tsc 為準。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。
d. Stage 2 Reviewer MUST 獨立再做 mutation，逐分支逐欄位機械盤點，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同；RED commit 對允許清單只刪除該 task 列出的逐檔項目）；查核不過改標 regression guard。**嚴禁改斷言偽造紅燈**。
f. **重負載雙鎖**：全套 eslint、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"`（每秒輪詢 mkdir 鎖 `/tmp/heavy-compute.lock`）→ 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
g. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；E2E spec 只做 tsc 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`。清殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，**禁止 `pkill -f`**。E2E spec SHALL NOT 使用 `waitForTimeout`。
h. **`.next` 清除**：每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。
j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
k. **SHALL NOT 新增或升級任何相依**；SHALL NOT 改動 `openspec/specs/**`、`openspec/schemas/**`、其他 `openspec/changes/i18n-*`、`docs/**`、`i18n-runbook-l1-l9.md`、`nextjs-pickball/lib/matchmaker/**`（唯一例外：B 組 3.6 的 `scoreboard-binding.ts` 佔位常數匯入與註解）、`nextjs-pickball/app/**`、`hooks/useLeaveConfirm.ts`、`lib/scoreboard/recording/{navigation-guard,session-store}.ts`、`lib/scoreboard/{storage,match-slots}.ts`、`playwright.config.ts`、後端、核心套件。需要時回報 `BLOCKED`。
l. **既有 it／test 的名稱一律不得修改**；既有測試檔只允許 design「既有測試檔變動清單」的 4 項。中文值逐字不變（以 `git show main:<原檔>` 比對）；英文以 design「翻譯 key 與英文文案」表逐字為準。介面文字不得含 emoji。
m. next-intl 只能在 React 元件、React hook 與 `i18n/` 基礎建設內使用；`lib/**` 的非 React 模組與 `@pickball/core` 不得匯入 next-intl 或以值匯入翻譯檔。`tests/i18n-mock.ts` 不得匯入 `"next-intl"`。`lib/scoreboard/**` 產品碼不得匯入 `lib/matchmaker/**`（測試檔例外）。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。錄影相關檔的註解不得出現 `fetch(` 字樣（`network-free.test.ts` 以字串比對）。
o. **本批（雙語系）硬規則與術語表**：runbook「本批（雙語系）硬規則——原樣寫進每一張派工單」十條與「術語表」整段，由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）；design「新增術語」表的詞以該表為準；兩表都沒有的新術語回報 leader 補表，不得自行定譯名。
p. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每組都有明確範本（L2 的 key 範式與 `*.en.test.tsx`、既有元件測試替身、既有 E2E 量測寫法），文案逐字照 design 表，sonnet 足以勝任。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - B 組 1.3 定案的 `MessageDescriptor` 與巢狀 namespace 型別在實作時無法讓 `t(descriptor.key, descriptor.params)` 通過 tsc 且原因不明
  - B 組字幕鎖定後既有 `useRecordingSession.test.tsx` 轉紅且原因不明
  - C 組 `Scoreboard.en.test.tsx` 的可變 store 替身造成循環 mock 或既有 `Scoreboard.test.tsx` 轉紅且原因不明
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] 中文值與 `main` 原始碼逐字相同
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] `pnpm -r exec tsc --noEmit` exit 0；改動的前端檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界、逐條核對譯文與中文字面量，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事：改 `lib/matchmaker/**`（3.6 的匯入除外）、動 `TARGET_SCORE_LOCKED_REASON`、翻譯 `console.warn`、改 `session-store` API、改計分板頁或 provider、加 `errors` 到計分板範圍、遷移儲存資料
  - [ ] 「不改」清單中的檔案未改動；既有測試檔變動 ⊆ 授權的 4 項，且前三項只改 import
  - [ ] 英文譯文與 design 表、術語表一致；`en` 與 `zh-TW` 的 key 集合與 ICU 參數一致；中文與 `git show main:<原檔>` 逐字相同
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：字幕語系鎖定的 ref 時序、ICU `select`／`plural` 與 `#` 的語意、佔位值的跨 capability 一致性、版面風險與 mutation 守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 隊伍、場邊、勝方只以列舉值配 ICU `select` 傳遞，沒有把已翻譯的字串當參數拼句（`scoreLabel`／`winRallyLabel` 亦以 `team` select）
  - [ ] 翻譯函式鎖定只發生在 `start()`，沒有第二個字幕語系來源；`session-store` 未改
  - [ ] 「已離開名單」字面量在產品碼只剩 `lib/scoreboard/missing-player.ts` 一處（`export-scene.ts` 屬 L6 不計），`scoreboard-binding.ts` 改為匯入
  - [ ] 沒有為英文加寬度斷點字級；`TeamPanel.contract.test.ts` 仍有效
  - [ ] 失敗訊息足以定位（英文測試列出含中日韓字元的實際文字）
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：五組都動到同一組翻譯檔與允許清單，需要一次看完整個 diff，確認 L5～L8 會沿用的 `MessageDescriptor` 與 namespace 慣例一致。
- **when**：§1～§7 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 8.5 紀錄）：
  - [ ] `MessageDescriptor` 用法在 `captions.ts`、`Scoreboard.tsx` 一致；`scoreboard`／`recording` 的 key 分組沒有重複（例如兩處各有一個「返回對戰」是刻意分屬不同元件，需確認合理）
  - [ ] 沒有跨組重複的翻譯邏輯或第二份中英對照表
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、lockfile 無改動；`lib/matchmaker/**` 只有 `scoreboard-binding.ts` 的匯入
  - [ ] 前端測試檔數＝基線＋15；既有測試檔只動 4 項
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- 本 change 特有：
  - 發現有既有測試必須改動、但不在「既有測試檔變動清單」→ 停下回報 coordinator 核可，不得自行修改（L2、L3 都曾因此 BLOCKED）。
  - 原始碼中文與 design 表不一致 → 以原始碼為準、回報 leader 更新 design，不得改中文。
  - 合併前 gate 出現英文溢出 → 依 design D11 順序處理；需要改術語表的英文時回報 coordinator。
