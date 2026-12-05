<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-matchmaker-data

## Mode

`subagent-driven`

本 change 分七組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN）、`refactor:`）：

| 組 | tasks | 內容 | 主要檔案 |
|---|---|---|---|
| A | §2 | 翻譯檔四個新 namespace 與 `matchmakerLabels` 兩個 key、`CLIENT_NAMESPACES` 追加（`MessageDescriptor` 沿用 L4，不改） | `messages/*.json`、`i18n/client-namespaces.ts` |
| B | §3 | CSV 詞彙模組、歷史 CSV 必帶語系、歷史 CSV 匯出區塊 | `lib/matchmaker/{csv-vocabulary*,history-csv}.ts`、`tests/zh-text/{csv-vocabulary,history-csv}.ts`、兩個既有 E2E 的 import |
| C | §4 | 名單 CSV 兩套標題與 descriptor 原因、名單匯入區塊、備份與寫入失敗帶 `errorCode`、核心 refactor | `lib/matchmaker/{roster-csv,backup,transfer-storage}.ts`、`packages/pickball-core/src/matchmaker/transfer-types.ts`、`tests/zh-text/roster-csv.ts` |
| D | §5 | 資料頁：雲端與本機匯入訊息 descriptor、五個區段元件、參賽者頁提示、資料頁標題 | `lib/matchmaker/remote-transfer.ts`、`components/matchmaker/{local-import-view,*Section,ClearLocalData*,LocalImport*}.ts(x)`、`app/[locale]/matchmaker/data/page.tsx` |
| E | §6 | 歷史頁與統計頁 | `components/matchmaker/{History*,EmptyHistory,PlayerStatsTable,*StatsContent}.tsx`、`app/[locale]/matchmaker/history/page.tsx` |
| F | §7 | 匯出圖文字注入、畫布、列印版、匯出入口 | `lib/matchmaker/{export-scene,scene-canvas,print-guard}.ts`、`components/matchmaker/{export-scene-text,ExportActions,PrintSheet}.ts(x)`、`app/[locale]/matchmaker/page.tsx`（約 3 行） |
| G | §8 | 允許清單收窄、i18n E2E spec（只寫不跑） | `i18n/{hardcoded-han-allowlist,hardcoded-han-matchmaker-data.test}.ts`、`tests/e2e/i18n/matchmaker-data.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；七組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§9、§10.1～10.5 由 leader 自己執行；10.6（全瀏覽器 gate）由 coordinator 在合併前執行。
**前提**：L4（`i18n-scoreboard`）與 L5（`i18n-matchmaker-play`）已合併封存（本棒依賴 L4 的 `i18n/message-descriptor.ts`、L5 的 `matchmakerLabels` 與目錄收窄；`scoreboard-binding.ts` 為 L5 的永久逐檔項目、仍含漢字）；§1.2 完成對齊與掃描後才派 A 組。
**不用 git worktree**：在主 repo 的 `change/i18n-matchmaker-data` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序 A → B → C → D → E → F → G（C 依賴 B 的詞彙；D 依賴 B、C；E、F 只依賴 A，但共用工作樹，仍序列）。
新測試檔匯入尚不存在的符號時 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時兩段型別檢查 MUST exit 0（Stop hook 會擋主 worktree）。
**實作期間不執行 E2E**：G 組只寫 spec、跑 tsc 與 `playwright test --list`，B 組改 import 的兩個既有 E2E 亦同；不得執行 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、實作期間不執行 E2E、雙鎖、`.next` 清除、Stop hook、標註、範圍、授權改動的既有測試）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明：
   - A：`i18n`「client 元件只收到所需的 namespace（MODIFIED）」整節、「指令驗收」的「翻譯一致」列
   - B：`data-transfer`「歷史 CSV 依匯出當下的語系輸出」前三列、`i18n`「對戰分配區段的允許項目只剩永久逐檔項目」第 4 列（CSV 詞彙）
   - C：`data-transfer`「名單 CSV 匯入同時接受中英標題」全部 6 列、「匯入匯出結果以翻譯 key 回傳」後兩列
   - D：`data-transfer`「英文語系的資料工具頁」前六列、「匯入匯出結果以翻譯 key 回傳」前兩列
   - E：`match-history` 前四列與「伺服器輸出不含依時區格式化的對戰時間」列、`player-stats` 前三列
   - F：`visual-export` 前六列
   - G：`i18n`「對戰分配區段的允許項目只剩永久逐檔項目」前三列、全部 Tier 為 e2e 的列（只寫不跑）
   - 全組：「指令驗收」表
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - A：`i18n` 全文
   - B：`data-transfer`「歷史 CSV 依匯出當下的語系輸出」、`i18n`「對戰分配區段的允許項目只剩永久逐檔項目」
   - C：`data-transfer`「名單 CSV 匯入同時接受中英標題」「匯入匯出結果以翻譯 key 回傳」
   - D：`data-transfer` 全文
   - E：`match-history`、`player-stats` 全文
   - F：`visual-export` 全文
   - G：`i18n` 全文，以及 data-transfer、match-history、player-stats、visual-export 中驗收為 E2E 的 Scenario
4. **相關 design 片段**：
   - 全組：Context、Goals、Non-Goals、「既有測試檔變動清單」、「與 L4／L5 重疊的檔案」、Risks 全文、「英文文案」與「術語表對照」、Open Questions 1～8 的裁定結果
   - A：「盤點表」全文、Decision 1、Decision 5（`MessageDescriptor` 形狀）
   - B：Decision 2、Decision 6（`csv-vocabulary`、`history-csv` 兩列）、Decision 9
   - C：Decision 2、Decision 3、Decision 4、Decision 6（`roster-csv` 列）
   - D：Decision 4、Decision 5、Decision 6（`remote-transfer`、`local-import-view` 兩列）、Decision 11
   - E：Decision 8（含「只在 client hydration 後執行」的查證與守門）、Decision 11
   - F：Decision 5（`print-guard`）、Decision 6（`export-scene`、`print-guard` 兩列）、Decision 7
   - G：Decision 9、Decision 11、Decision 12
   - 全組：tasks 1.3 的 Context7 查證結論
5. **既有介面與範本**（全文貼上）：
   - A：`nextjs-pickball/messages/{zh-TW,en}.json`、`messages/messages.test.ts`、`i18n/client-namespaces.{ts,test.ts}`、`i18n/message-descriptor.ts`（L4 版本，沿用）、`app/[locale]/matchmaker/layout.tsx`、`lib/sync/sync-status.ts`（key 型別範式）、`nextjs-pickball/CLAUDE.md` 多語系段；並列出盤點表每個本棒檔案的含漢字行（leader 以掃描產出）
   - B：`lib/matchmaker/{history-csv,csv}.ts`、`history-csv.test.ts`、`lib/matchmaker/remote-transfer.ts`（`buildRemoteHistoryCsv` 段）、`components/matchmaker/HistoryCsvSection.{tsx,test.tsx}`、`tests/i18n-mock.ts`、`packages/pickball-core/src/matchmaker/labels.ts`、`i18n/routing.ts`、`tests/zh-text/sync-status.ts`（範本）、`tests/e2e/specs/matchmaker-data-transfer.spec.ts` 與 `tests/e2e/user-data/roster-sync.spec.ts` 的 import 段
   - C：`lib/matchmaker/{roster-csv,backup,transfer-storage}.ts` 與三者的測試檔、`components/matchmaker/RosterCsvImportSection.{tsx,test.tsx}`、`i18n/describe-error.ts`、`packages/pickball-core/src/matchmaker/transfer-types.ts`、`packages/pickball-core/test/matchmaker/transfer-error-codes.test.ts`、`i18n/core-error-messages.test.ts`、B 組的 `csv-vocabulary*.ts`
   - D：`lib/matchmaker/remote-transfer.{ts,test.ts}`、`components/matchmaker/` 的 `local-import-view.{ts,test.ts}`、`LocalImportResultMessage.tsx`、`JsonBackupSection.{tsx,test.tsx}`、`RosterCsvImportSection.{tsx,test.tsx}`、`HistoryCsvSection.{tsx,test.tsx}`、`LocalDataImportSection.{tsx,test.tsx}`、`LocalImportNotice.tsx`、`ClearLocalData{Section,Dialog}.tsx`、`app/[locale]/matchmaker/data/page.tsx`、`i18n/describe-error.ts`、`tests/i18n-mock.ts`、`tests/setup.ts`、`tests/cjk.ts`、`app/[locale]/not-found.en.test.tsx`（英文測試範本）
   - E：`components/matchmaker/{HistoryRecordCard,HistoryRangeFilter,EmptyHistory,HistoryView,RemoteHistoryView,PlayerStatsTable,LocalStatsContent,RemoteStatsContent}.tsx` 與既有測試、`app/[locale]/matchmaker/history/page.tsx`、`tests/i18n-mock.ts`
   - F：`lib/matchmaker/{export-scene,scene-canvas,print-guard}.ts` 與既有測試、`components/matchmaker/{ExportActions,PrintSheet}.{tsx,test.tsx}`、`app/[locale]/matchmaker/page.tsx` 的 `buildExportScene` 段落（L5 合併後版本）
   - G：`i18n/hardcoded-han-allowlist.ts`、`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts`、`i18n/hardcoded-han-matchmaker.test.ts`（L5，範本）、`tests/e2e/i18n/{sync,core-errors}.spec.ts`（範本）、`tests/e2e/specs/{visual-export,matchmaker-history}.spec.ts`（本機資料寫入與下載的寫法）、`playwright.config.ts`
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`i18n-runbook-l1-l9.md`（leader 依需要摘錄術語表與硬規則）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-matchmaker-data`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔測試照 tasks.md 檔頭（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：`CLIENT_NAMESPACES.matchmaker` 少一個新 namespace、拿掉 `sync` 或 `errors`、把新 namespace 加到 `shell`；`en.json` 某值留一個中文字；某 `zh-TW` 值少一個全形標點（應由 E 組以後的既有測試抓到，A 組記錄「此時仍綠」並說明由誰守門）。對照組：JSON key 順序調整，須維持綠。
   - B：`en` 標題少一欄、順序對調；多值分隔符改回「、」；`en` 比分分隔符改回全形「：」或改成半形 `:`（`csv-vocabulary.test.ts` 與 `history-csv.locale.test.ts` 應轉紅）；`historyToCsv` 忽略 `locale` 一律用 `zh-TW`；`en` 的平手標籤與 `en.json` 不一致；`zh-text/history-csv` 改綁 `en`（既有測試應轉紅）。對照組：詞彙物件屬性順序調整。
   - C：標題比對不轉小寫；只接受 `zh-TW` 標題；`column` 改回詞彙欄名而非檔案文字；`missingFields` 改放中文欄名；`errorCode` 少填 `writeRosterPlayers` 的一條路徑；`TRANSFER_MESSAGES.missingRosterCsvHeaders` refactor 時改用「,」連接（核心既有測試應轉紅）。對照組：抽出區域變數。
   - D：`describeError` 改回顯示 `result.message`；`headers` 參數改用 `missingFields` 原值；`describeAppendOutcome` 的略過說明只回一種 key；`HistoryCsvSection` 傳固定 `"zh-TW"`；某元件漏翻一個屬性（`aria-label`、`label`）；`zh-text/remote-transfer` 包裝漏掉不可列舉的 `unauthorized`（既有測試應轉紅）。對照組：元件內抽出 `t` 呼叫的區域變數。
   - E：日期改回手寫格式（英文測試應轉紅）；`HistoryView` 改為在 render 期間（非 effect）讀紀錄（「伺服器輸出不含依時區格式化的對戰時間」應轉紅）；`Intl` 選項拿掉 `hourCycle`（中文 regression guard 應轉紅於 `00` 時段，若仍綠記錄並補強該測試的時間）；區間標籤順序對調；損毀提示 `plural` 寫成字串相加；`PlayerStatsTable` 改回匯入 `labels.ts`（英文測試應轉紅）。對照組：JSX 換行調整。
   - F：`label` 沿用中文；`status` 的 winner `select` 對調 teamA／teamB；`missingPlayerName` 未使用；`scene-canvas` 仍畫 `場地 ${courtNumber}`（無單元測試，記錄「由 E2E 守門」）；`zh-text/export-scene` 改用英文翻譯（既有測試應轉紅）。對照組：文字物件屬性順序調整。
   - G：允許清單多留一個 `removeIn: "i18n-matchmaker-data"` 的逐檔項目；加回一個目錄項目；永久項目 `removeIn` 改為 `"i18n-matchmaker-data"`；永久項目路徑寫成目錄（以 `/` 結尾）；多列一個沒有漢字的檔案（既有過期檢查應轉紅）。對照組：`reason` 改寫措辭。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。reviewer 若被權限分類器拒絕，改在 `/tmp` 的 `git archive` 副本做（`node_modules` 以 `cp -RP` 複製，確認 `@pickball/core` 的 realpath 落在副本內，否則會解析回原 repo 得假綠）。
d. Stage 2 Reviewer MUST 獨立再做 mutation，逐分支逐欄位機械盤點，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同；改動既有測試的 RED commit 只含「既有測試檔變動清單」列出的那幾行）；查核不過改標 regression guard。**嚴禁改斷言偽造紅燈**。
f. **重負載雙鎖**：全套 eslint、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
g. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；E2E spec 只做 tsc 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`。清殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，**禁止 `pkill -f`**。E2E spec SHALL NOT 使用 `waitForTimeout`。
h. **`.next` 清除**：每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準；核心 `test/` 型別另以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` 確認。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。
j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
k. **SHALL NOT 新增或升級任何相依**；SHALL NOT 改動 `openspec/specs/**`、`openspec/schemas/**`、`openspec/changes/` 下其他 change、`docs/**`、`i18n-runbook-l1-l9.md`、`packages/pickball-core/src/matchmaker/labels.ts`、`packages/pickball-core/src/api/errors.ts`（不新增錯誤碼）、`hono-pickball/**`、`hooks/**`、`app/[locale]/matchmaker/layout.tsx`（不另建 provider）、L4／L5 負責的元件與 lib 檔（`app/[locale]/matchmaker/page.tsx` 只准改 `buildExportScene` 呼叫處）。需要時回報 `BLOCKED`。
l. **既有 it／test 的名稱一律不得修改**（無例外；`client-namespaces.test.ts` 的名稱已由 L5 改為不寫數量，本棒只追加期望值）；既有測試檔只允許 design「既有測試檔變動清單」列出的項目與行。`zh-TW.json` 的新值 MUST 與搬移前的原始碼字面量逐字相同（以 `git show main:<原檔>` 比對）；英文以 design「英文文案」表與術語表為準。介面文字不得含 emoji。
m. next-intl 只能在 React 元件、`i18n/` 基礎建設與 `tests/zh-text/`（`csv-vocabulary.ts` 除外）內使用；`lib/**`、`hooks/**`、`@pickball/core`、`components/matchmaker/local-import-view.ts` 不得匯入 next-intl。`tests/i18n-mock.ts` 不得匯入 `"next-intl"`。E2E 會匯入的模組（`tests/zh-text/csv-vocabulary.ts`、`lib/matchmaker/csv-vocabulary*.ts`）不得匯入 next-intl 或 React。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
o. **本批（雙語系）硬規則與術語表**：runbook「本批（雙語系）硬規則——原樣寫進每一張派工單」十條與「術語表」整段，由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）；表內沒有的新術語回報 leader 補表，不得自行定譯名。
p. **逐組掃描**：組結束時以 `grep -nP '\p{Han}' <本組產品檔> | grep -vP '^\S+:\d+:\s*(//|\*|/\*|\{/\*)'` 列出殘留，逐行確認只剩註解（區塊註解的續行須人工確認），結果貼進交件報告（取代逐組允許清單紅燈，理由見 design Decision 11 ③）。
q. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每組都有明確範本（L2 的 `sync-status` key 範式與 `tests/zh-text`、L3 的 `describeError`、既有元件測試的替身寫法），翻譯以術語表與 design 文案表為準，sonnet 足以勝任。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 以 `import type zhTW` 推導 `MessageDescriptor` 的巢狀 key 型別（C、D、F 組）造成 tsc 錯誤且原因不明
  - C、D 組的 `tests/zh-text` 包裝無法讓既有測試在只改 import 的前提下全綠（例如 `applyRosterImport` 的型別無法對齊、不可列舉屬性遺失）
  - F 組改完後 build 路由表出現非預期的 ƒ，或 `page.test.tsx`／`page.errors.test.tsx` 轉紅且原因不明
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] `zh-TW.json` 新值與 `git show main:<原檔>` 的字面量逐字相同
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] 兩段型別檢查 exit 0；改動的前端檔 ESLint 0 errors；逐組掃描結果已貼出

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查越界、逐條核對譯文與中文字面量，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事：翻譯 L4／L5 的檔案、新增錯誤碼、改 `labels.ts`、另建 provider、補頁面 metadata、改 JSON 備份格式或 CSV 日期時間格式、設定 next-intl `timeZone`、把日期格式化移到 SSR 會執行的路徑、自行建立 `i18n/message-descriptor.ts`、改 `scoreboard-binding.ts`
  - [ ] 既有測試檔變動 ⊆ design 清單（逐檔逐行比對 `git diff main -- <檔>`）
  - [ ] 英文譯文與術語表、design「英文文案」一致；`en` 與 `zh-TW` 的 key 集合與 ICU 參數一致；`zh-TW` 值與搬移前逐字相同；CSV 英文標題與 delta 字面量逐字相同
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：descriptor 型別推導、`tests/zh-text` 包裝的忠實度（不可讓既有測試假綠）、CSV 解析邊界、server／client 翻譯邊界與 mutation 守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組；特別針對 `tests/zh-text` 包裝做「翻譯值多一個字 → 既有測試轉紅」的反向驗證
  - [ ] 英文儲存格標籤只有兩個來源且由 `csv-vocabulary.test.ts` 鎖住一致；中文標籤只有 `labels.ts` 一個來源
  - [ ] `lib/**`、`hooks/**`、核心、`local-import-view.ts` 未匯入 next-intl；E2E 匯入鏈不含 next-intl
  - [ ] `describeError` 是資料頁顯示 `transfer.*` 錯誤的唯一入口；沒有自寫 `t(result.errorCode)`
  - [ ] 失敗訊息足以定位（表格測試列出輸入；翻譯一致性測試列出 key 路徑）
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：七組橫跨翻譯檔、lib、元件、核心與測試基礎建設，需要一次看完整個 diff，確認 descriptor 與 zh-text 範式在各組一致。
- **when**：§1～§9 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 10.5 紀錄）：
  - [ ] `MessageDescriptor` 的形狀、命名（`*_DESCRIPTORS`）、元件翻譯寫法在各組一致；沒有第二份 descriptor 型別
  - [ ] 沒有跨組重複的翻譯邏輯（例如兩個元件各自組欄名分隔字串、兩處各自格式化日期）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、lockfile、`hono-pickball/` 無改動
  - [ ] 既有測試檔變動恰為 design 清單（含 coordinator 裁定後的增刪）
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 L4 或 L5 尚未合併封存，或掃描發現 `components/matchmaker/`、`lib/matchmaker/` 內 L4／L5 的檔案仍有寫死漢字 → 停止並回報 coordinator，不得代為翻譯
  - 1.2 發現 L5 已建立與本棒衝突的 namespace、`MessageDescriptor` 形狀或 `client-namespaces.test.ts` 寫法 → 依 design「與 L4／L5 重疊的檔案」處理；無法對齊時停止回報
  - 1.3 查證結果與 design 不同（`createTranslator` 的簡單參數加了千分位、`useLocale` 在 server page 不可用等）→ 停止並回報 coordinator
  - 需要修改「既有測試檔變動清單」以外的既有測試才能綠 → 停止回報，屬範圍變更
  - 發現必須改 `labels.ts`、hooks、後端、L4／L5 的檔案或新增相依才能達成 → 停止並升級

## 合併前流程（coordinator）

1. 獨立驗證（runbook「標準流程」4；不含 E2E），含 tasks 10.4 的 preview curl 矩陣在**最終 HEAD** 重跑（runbook 教訓 13）。
2. Final Code Review（opus）。
3. `/opsx:verify`：critical／warning／suggestion 全部處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`）。
4. 全瀏覽器 gate（tasks 10.6；整棒唯一一次 E2E）。
5. `git merge --no-ff change/i18n-matchmaker-data`（在 `main`）→ archive。**不 push**（D3）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
