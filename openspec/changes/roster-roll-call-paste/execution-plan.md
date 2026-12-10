<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: roster-roll-call-paste

## Mode

`subagent-driven`

五組實作**依序**派工（後一組依賴前一組的模組、型別、元件或翻譯 key），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍（只可新增或修改這些檔，皆在 `nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2 | 接龍解析器（一個真紅燈＋GREEN＋REFACTOR） | 新增 `lib/matchmaker/roll-call.ts`、`lib/matchmaker/roll-call.test.ts`；修改 `messages/zh-TW.json`、`messages/en.json`（只在 `players.rollCall` 下新增 `reasonUnnumbered`、`reasonNotName`、`tooManyNames` 三個 key） |
| B | §3 | 比對與寫入變更（一個真紅燈＋GREEN＋REFACTOR） | 新增 `lib/matchmaker/roll-call.preview.test.ts`；修改 `lib/matchmaker/roll-call.ts` |
| C | §4 | 點名對話框與其餘文案（一個真紅燈＋GREEN＋REFACTOR） | 新增 `components/matchmaker/RollCallDialog.tsx`、`components/matchmaker/RollCallDialog.test.tsx`、`components/matchmaker/RollCallDialog.en.test.tsx`；修改 `messages/zh-TW.json`、`messages/en.json`（只在 `players.rollCall` 下新增其餘 27 個 key） |
| D | §5 | 參賽者頁接線（一個真紅燈，其中一個 it 為整合守門＋GREEN＋REFACTOR） | 新增 `app/[locale]/matchmaker/players/page.roll-call.test.tsx`；修改 `app/[locale]/matchmaker/players/page.tsx` |
| E | §6 | E2E spec 撰寫（不執行） | 新增 `tests/e2e/specs/roll-call.spec.ts`、`tests/e2e/user-data/roll-call-sync.spec.ts`、`tests/e2e/i18n/roll-call.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；五組都過後由 Final Code Review 一次看完整個 diff。
§1（對齊與查證）、§7（驗收）由 leader 自己執行；§8（E2E gate、preview、verify、合併封存、術語表）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/roster-roll-call-paste` 分支上進行（environment.md）。
**本 change 有四個真紅燈 task**（design D11）：2.1、3.1、4.1、5.1 必須在 shell 實際看到紅燈並記下失敗內容；5.1 檔內的 409 it 照實標「整合守門」；E2E 照實標註。**不得偽造紅燈**。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、型別錯誤的 RED 須與 GREEN 同派工、實作期間不執行 E2E、重負載規則、標註、範圍、既有測試不改）。
2. **test-plan.md** 檔頭（含「測試替身與資料約定」）與該組對應段落全文：
   - A → 「接龍文字的解析」全表
   - B → 「接龍姓名與名單的比對」「點名寫入的變更與休息次數基準」兩表
   - C → 「參賽者頁的接龍點名入口與預覽」表中 `RollCallDialog.test.tsx` 的五列；「接龍點名依語系呈現」表中 `RollCallDialog.en.test.tsx` 的一列
   - D → 「參賽者頁的接龍點名入口與預覽」表中 `page.roll-call.test.tsx` 的兩列；「雲端模式的接龍點名」表中 `page.roll-call.test.tsx` 的兩列
   - E → 三個 `e2e` 列；「指令驗收」表的「E2E 載入」「E2E 不含寫死字面量」兩列
3. **相關 spec 片段**（`openspec/changes/roster-roll-call-paste/specs/player-roster/spec.md`）：
   - A → 「接龍文字的解析」全文
   - B → 「接龍姓名與名單的比對」「點名寫入的變更與休息次數基準」全文
   - C → 「參賽者頁的接龍點名入口與預覽」本文與前五個 Scenario；「接龍點名依語系呈現」本文與第一個 Scenario
   - D → 「參賽者頁的接龍點名入口與預覽」本文與「本機模式點名後名單與 LocalStorage 更新」「空名單時點名建立名單」兩個 Scenario；「雲端模式的接龍點名」本文與前兩個 Scenario
   - E → 三個 E2E Scenario（「E2E 預覽後確認才更新名單」「E2E 登入時點名寫入雲端」「E2E 英文語系點名」）
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、Decision D11、「既有測試檔變動清單」、Risks 全文。
   - A：Decision D2（規則表全文）、D3（樣本表全文）、D10。
   - B：Decision D4（含比對夾具）、D5、D6。
   - C：Decision D5、D6 的「預設值」段、D8、D10、「使用者可見文案」表全文。
   - D：Decision D1、D7、D9。
   - E：Decision D1、D7、D8；「使用者可見文案」表。
5. **既有介面**（指定以 Read 讀完的絕對路徑，前綴皆為 `C:/Users/user/Desktop/project/hono-nextjs-pickball/`）：
   - A：`nextjs-pickball/i18n/message-descriptor.ts`、`nextjs-pickball/lib/matchmaker/section-nav.ts` 與 `section-nav.keys.test.ts`（以 `import type zhTW` 推導 key 型別、key 存在性守門的寫法）、`nextjs-pickball/lib/matchmaker/roster-csv.ts`（第 1～60 行，`MessageDescriptor` 回傳寫法）、`packages/pickball-core/src/api/players.ts`（`MAX_PLAYERS_PER_IMPORT`）、`nextjs-pickball/i18n/hardcodedHan.test.ts`（掃描規則）、`messages/zh-TW.json` 與 `messages/en.json` 的 `players` namespace。
   - B：§2 完成後的 `nextjs-pickball/lib/matchmaker/roll-call.ts`、`nextjs-pickball/lib/matchmaker/roster.ts`（`addPlayer`、`updatePlayer`、`AddPlayerInput`、`UpdatePlayerPatch`）、`packages/pickball-core/src/matchmaker/rest-baseline.ts` 與其測試（P5 新增）、`packages/pickball-core/src/matchmaker/types.ts`（`Player`）。
   - C：§3 完成後的 `nextjs-pickball/lib/matchmaker/roll-call.ts`、`nextjs-pickball/components/matchmaker/ResetRosterDialog.tsx`（觸發鈕＋對話框寫法）、`nextjs-pickball/components/matchmaker/RosterCsvImportSection.tsx`（預覽／確認兩段式、清單式 `{reason}` 參數）、`nextjs-pickball/components/ui/dialog.tsx`、`textarea.tsx`、`label.tsx`、`badge.tsx`、`nextjs-pickball/components/matchmaker/PlayerList.en.test.tsx`（英文測試寫法）、`nextjs-pickball/tests/i18n-mock.ts`、`nextjs-pickball/tests/cjk.ts`、兩個翻譯檔的 `players` namespace。
   - D：`nextjs-pickball/app/[locale]/matchmaker/players/page.tsx`、`nextjs-pickball/app/[locale]/matchmaker/page.test.tsx`（頁面測試的 `useSession`、`next/navigation` mock 與 fetch 替身）、`nextjs-pickball/hooks/useRosterStore.ts`、`nextjs-pickball/hooks/useRemoteRosterStore.ts`、`nextjs-pickball/hooks/useRosterStore.test.tsx`（第 1～30 行、第 180～290 行，雲端 PUT 斷言寫法）、§4 完成後的 `RollCallDialog.tsx`。
   - E：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`（全檔，`setupConsoleMonitor`、預置 LocalStorage）、`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`（第 1～60 行、第 132～200 行，登入狀態、清空帳號資料、等 `synced`）、`nextjs-pickball/tests/e2e/i18n/dialog-close.spec.ts`、`nextjs-pickball/tests/e2e/i18n/no-cjk.spec.ts`（第 1～50 行，`createTranslator` 與中日韓字元檢查）、§4 完成後的 `RollCallDialog.tsx`。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`session-ops-runbook-p1-p7.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `C:/Users/user/Desktop/project/hono-nextjs-pickball`，分支 `change/roster-roll-call-paste`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **本機為 Windows（Git Bash 與 PowerShell）**。subagent 的 shell cwd 每次呼叫都會重設，**每一個指令都以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …` 開頭**，在同一個呼叫內執行；**不得在 repo 外的 cwd 執行 pnpm**（corepack 會換成 pnpm 12.9.1 並以 `ERR_PNPM_BAD_PM_VERSION` 失敗）。單檔測試：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run <相對 nextjs-pickball 的路徑>`——**`--run` 前不可加 `--`**，否則 vitest 收不到路徑會跑完整套；路徑含 `[locale]` 時加引號。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只允許 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list`（E 組完成後須為 1.1 實測值 **+7 tests、+3 files**）。以 E2E 驗收的項目一律標「E2E 驗收（合併前 gate）」。
c. **真紅燈要真的**：2.1、3.1、4.1、5.1 寫完測試後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗訊息摘要與 failed／passed 數（預期見 tasks）。失敗原因必須是 tasks 該項寫明的原因（模組解析失敗、函式不存在、找不到入口按鈕），不是語法錯誤或 mock 設定錯誤。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**；5.1 的 409 it 照實標「整合守門」。
d. **TDD 三步、逐 task 一個 commit**：RED 用 `test:`、GREEN 用 `feat:`、REFACTOR 用 `refactor:`（無壞味道則註記 skipped、不 commit）、紀錄用 `chore:`；`test:` 與 `feat:` 不得合併成一個 commit。commit 訊息用 Conventional Commits、繁體中文；**不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
e. **範圍**：改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 定稿（D1～D11）與 delta spec。it／test 名稱 MUST 與 delta spec「驗收」逐字一致，不得自行增刪 it。**不得修改任何既有測試檔**；既有測試若因本組改動轉紅，停下回報 `BLOCKED`，不得改測試遷就。
f. **RED 含型別錯誤時，RED 與 GREEN 必須在同一次派工內連續完成**：2.1→2.2、3.1→3.2、4.1→4.2（主 repo 的 Stop hook 會因 tsc 失敗擋下）。這三個 RED commit 允許 `pnpm -r exec tsc --noEmit` 只出現 tasks 寫明的那幾類錯誤；其餘每個 commit 都必須 tsc exit 0。
g. **文案**：新文案只能是 design「使用者可見文案」表的 30 個 key，**同時**加進 `messages/zh-TW.json` 與 `messages/en.json` 的 `players.rollCall` 下、值逐字照表（A 組 3 個、C 組 27 個）；不改其他 key；JSON 維持 UTF-8 無 BOM、LF、兩格縮排。SHALL NOT 改 `i18n/**`（含 `client-namespaces.ts`、寫死漢字允許清單）。`lib/matchmaker/roll-call.ts` 與 `RollCallDialog.tsx` 的字串字面量、樣板字串、JSX 文字與 regex **不得含任何漢字**（漢字判定只用 `\p{Script=Han}` 屬性跳脫；全形標點與圈號以字面或 `\u` 跳脫皆可），也不得以「寫在 regex 常值」的方式繞過守門比對中文關鍵字。單元測試的期望文案取自 `@/messages/*.json`（英文用 `setTestLocale("en")`）；E2E 文案一律由 `messages/*.json` 取得（帶參數者以 `createTranslator` 渲染），**不寫死任何介面文案字面量**（test 名稱、註解與接龍樣本內的人名除外）。
h. **lib 邊界**：`roll-call.ts` 不匯入 next-intl、不以值匯入翻譯檔（只能 `import type zhTW`）、不匯入 React；只從 `@pickball/core/matchmaker/rest-baseline`、`@pickball/core/api/players`、`@pickball/core/matchmaker/types`、`./roster`（型別）與 `@/i18n/message-descriptor` 匯入。
i. 型別以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。改動的前端檔 ESLint：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec eslint <檔案…>`，0 errors（編輯時 hook 也會逐檔 lint，被擋時先讀 lint 輸出）。
j. **重負載指令（全套單元測試、全套 lint、build、dev server）一次只跑一個、前景執行**，不得背景並行；單檔或單目錄 vitest 不算重負載，但也一次只跑一個（這台機器單檔約 1 分鐘）。清殘留 process 只 kill 路徑含 `hono-nextjs-pickball` 的 PID（以 `netstat -ano | findstr ":3005 :8787"` 與 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認），禁止依名稱整批 kill。
k. **git**：repo 已設定 `core.autocrlf=false`、檔案一律 LF，**不得改 git 設定、不得把檔案存成 CRLF**（S8 的 `\r\n` 以跳脫序列寫）。禁止 `git worktree add`、切換分支、`git merge`、`git push`、`git commit --amend`、`--no-verify`。
l. **不新增相依**；SHALL NOT 改 `package.json`、`pnpm-lock.yaml`、`playwright.config.ts`、`components/ui/**`、`hooks/**`、`lib/matchmaker/roster.ts`、`hono-pickball/**`、`packages/**`；禁止任何遠端 CF 操作（deploy、d1 create、`--remote`、secret put）。
m. SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`session-ops-runbook-p1-p7.md`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED` 或 `NEEDS_CONTEXT`。
n. **每次呼叫 Agent tool MUST 帶 `model` 與 `effort: "high"`**（使用者 2026-12-10 指示）；Implementer、Spec Reviewer 用 `sonnet`，Code-Quality、Final 用 `opus`；**不得使用 `fable`、`haiku`**。
o. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。**不得停在任何 RED 與其 GREEN 之間**（見 f）。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model` 與 `effort: "high"`。

### Implementer

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：解析規則表、樣本預期、比對分類、休息次數基準、檔案位置、it 名稱與預期紅燈都已在 design／test-plan 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku、不得用 fable（schema 範本預設的 `haiku` 因此不採用）。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 任一真紅燈的 failed 數或失敗原因與 tasks 預期不同
  - GREEN 後出現 design 未列的 tsc 錯誤或既有測試轉紅
  - A 組的 regex 在 S1～S11 之間互相牽制（修一則壞另一則）超過兩輪
  - D 組的頁面測試在 happy-dom 下無法穩定觀察雲端 PUT 或 409 重新載入（需判斷是否為測試寫法問題）
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git diff main --stat` 的檔案 ⊆ 該組範圍（外加前組已合法改動的檔案）
  - [ ] A：2.1 有 shell 紅燈紀錄（模組解析失敗）；2.2 後 12 個 it 全綠、`messages/` 全綠、寫死漢字三檔全綠、tsc exit 0；`roll-call.ts` 以 `grep -P "\p{Han}"` 無輸出
  - [ ] B：3.1 有 shell 紅燈紀錄（13 failed）；3.2 後 13 個 it 全綠、`roll-call.test.ts` 仍全綠
  - [ ] C：4.1 有紅燈紀錄（兩個 suite 模組解析失敗）；4.2 後兩檔 6 個 it 全綠、`components/matchmaker/` 與 `messages/` 全綠；`RollCallDialog.tsx` 無漢字字面量
  - [ ] D：5.1 有紅燈紀錄（4 failed）；5.2 後 4 個 it 全綠；`app/[locale]/matchmaker/` 既有測試全綠
  - [ ] E：`--list` 為 1.1 實測值 +7／+3；三個新 spec 的字串字面量不含介面文案
  - [ ] tsc exit 0；改動的前端檔 ESLint 0 errors；`git diff main --stat -- nextjs-pickball/i18n nextjs-pickball/hooks nextjs-pickball/components/ui nextjs-pickball/lib/matchmaker/roster.ts hono-pickball packages` 無輸出

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：對照 delta Scenario、test-plan 與範圍檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試，it／test 名稱與 delta「驗收」逐字相同，斷言內容符合 Scenario 的 GIVEN／WHEN／THEN
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實且原因符合 tasks，沒有 mutation 偽造；5.1 的 409 it 標整合守門
  - [ ] A：樣本 S1～S11 與 design D3 逐字相同（不得為了通過而改樣本）；規則 P1～U2 每條都有實作；沒有比對任何中文關鍵字
  - [ ] B：比對為 trim 後 `===`；寬鬆鍵只用於 `similar` 提示；`updates` 依名單順序、`additions` 依接龍順序；恢復出場的基準為「點名前後皆出場者」
  - [ ] C：30 個 key 的中英值與 design 文案表逐字相同；預設值說明以常數為參數；取消、關閉、返回修改皆不呼叫 `onApply`；確認使用預覽當下的結果
  - [ ] D：頁面只呼叫既有 `updatePlayer`、`addPlayer`，先 `updates` 後 `additions`；沒有新增 store 方法、沒有呼叫 `/players/import`
  - [ ] 沒有做 spec 沒要求的事（例如自動建立 +1 參賽者、模糊比對自動合併、逐人勾選暫停、回合進行中的警告、保存接龍文字、改 store 或 `roster.ts`、改 `i18n/**`、改既有測試）
  - [ ] E 組：E2E 未被執行（只有 `--list`）；文案全取自翻譯檔
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`（`effort: high`）
- **rationale**：解析器的 regex（全形、keycap、emoji 組合序列、括號未閉合）與休息次數基準的順序無關性最容易藏邊界錯誤，雲端逐筆寫入的接線也需要判斷是否與既有 store 行為一致，最強模型最能抓到。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：regex 帶 `u` flag 並以 Unicode 屬性跳脫判定漢字與表情符號；以 code point 計長度；規則按 D2 的順序套用並在註解說明「為什麼」（例如為何 `1:` 不是編號、為何不比對關鍵字）；回傳物件不可變
  - [ ] B：`previewRollCall`、`rollCallChanges` 不改動傳入的名單；`stable` 的計算與 `pauseAbsent` 一致；`similarTo`、寬鬆鍵的計算沒有 O(n²) 以上的不必要成本（500 × 名單規模可接受即可）
  - [ ] C：對話框狀態在取消、關閉、確認後重設；`useId` 產生 `aria-labelledby`；checkbox 有關聯的 `Label`；長名字 `break-words`；對話框內容可捲動、手機寬度不溢出；不在元件內重複 lib 的規則
  - [ ] D：`onApply` 在同一個同步 handler 內完成所有呼叫；入口在空名單時仍顯示；`isContentBlocked` 時不渲染
  - [ ] E：以 `expect.poll` 取代固定等待；登入案例清空測試帳號資料；LocalStorage 比對逐字；找不到元素時錯誤訊息清楚
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號；`import type` 用於純型別）
- **SHALL NOT**：重新爭論 design 已定的取捨（例如不比對中文關鍵字、逐行模式的已知限制、N7 截斷、預設值、雲端不新增端點、相近者預設不勾選）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`（`effort: high`）
- **when**：§2～§6 勾完、7.1～7.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、`i18n/**`、`hooks/**`、`components/ui/**`、`lib/matchmaker/roster.ts`、後端與核心無改動；既有測試檔零修改
  - [ ] 五組命名一致（`parseRollCall`、`previewRollCall`、`rollCallChanges`、`RollCallDialog`、`ROLL_CALL_DEFAULT_GENDER`、`ROLL_CALL_DEFAULT_RATING`、`MAX_ROLL_CALL_NAME_LENGTH`、`players.rollCall.*`）
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` 為 1.1 實測值 +7／+3
  - [ ] delta spec 與實作一致；六條 ADDED 本文皆 ≤ 500 字；tasks 對真紅燈、整合守門、E2E 驗收的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus`（仍帶 `effort: high`）重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 P5 的 `restCountOnJoin` 簽名、`addPlayer` 的起算方式、名單 store 的方法或參賽者頁結構與 design Context 不符 → 停止回報 coordinator，不得自行改寫 design 或 delta
  - coordinator 對 design Open Questions Q1（雲端原子性）或 Q2（預設值）的裁決與 design 不同 → 停止，由 coordinator 先修改 artifact 再派工
  - 任一真紅燈沒有紅（或紅燈數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 某則樣本在規則表下無法得到 design D3 的預期（規則互相矛盾）→ 停止回報，不得自行改樣本或預期
  - 既有測試因改動轉紅 → 停止回報（範圍變更）
  - 需要動到範圍外檔案、`i18n/**`、名單 store 或新增翻譯 key 以外的文案 → 停止回報（範圍變更）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model` 與 `effort: "high"`。
