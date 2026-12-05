<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: core-error-codes

## Mode

`subagent-driven`

本 change 分五組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN））：

| 組 | tasks | 內容 | workspace |
|---|---|---|---|
| A | §2 | 錯誤碼目錄、`round.ts` 與 `transfer-types.ts` 的錯誤碼 | 核心 |
| B | §3 | 送出比分的錯誤回應帶 `code`（含既有測試變動清單第 1 項） | 後端 |
| C | §4 | `errors` 翻譯、`describeError` | 前端 |
| D | §5 | `CLIENT_NAMESPACES.matchmaker` 追加 `errors`（provider 由 L2 建立，不改）、對戰頁接線、E2E spec（只寫不跑） | 前端 |
| E | §6 | 允許清單收窄 | 前端 |

每組完成後跑 Stage 1 → Stage 2；五組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§7、§8.1～8.5 由 leader 自己執行；8.6（全瀏覽器 gate）由 coordinator 在合併前執行。
**前提**：L2（`i18n-site-shell`）已合併封存（coordinator 2026-12-05 裁定 L2 先、本棒後）；§1.2 完成對齊後才派 A 組。
**不用 git worktree**：在主 repo 的 `change/core-error-codes` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序 A → B → C → D → E（B、C、E 都只依賴 A，但共用工作樹，仍序列）。
新測試檔匯入尚不存在的符號時 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時三段型別檢查 MUST exit 0（Stop hook 會擋主 worktree）。
**實作期間不執行 E2E**：D 組的 5.5 只寫 spec、跑 tsc 與 `playwright test --list`，不得執行 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、實作期間不執行 E2E、雙鎖、`.next` 清除、Stop hook、標註、範圍、授權改動）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明：
   - A：`pickball-core` 整節（5 列）
   - B：`user-data-sync` 整節（3 列）
   - C：`i18n`「錯誤訊息依錯誤碼取當前語系文案」「核心錯誤碼與 errors 翻譯一致」兩節（7 列）
   - D：`i18n`「client 元件只收到所需的 namespace（MODIFIED…）」整節（6 列；前四列為既有 regression guard）、`round-lifecycle` 整節（5 列）
   - E：`i18n`「寫死漢字的允許清單只減不增（MODIFIED）」整節（4 列）
   - 全組：「指令驗收」表中與該 workspace 相關的列
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - A：`pickball-core` 全文
   - B：`user-data-sync` 全文、`pickball-core` 全文
   - C：`i18n`「錯誤訊息依錯誤碼取當前語系文案」「核心錯誤碼與 errors 翻譯一致」、`pickball-core` 全文
   - D：`i18n`「錯誤訊息依錯誤碼取當前語系文案」「client 元件只收到所需的 namespace」（MODIFIED，§1.2 重寫後的版本）、`round-lifecycle` 全文
   - E：`i18n`「寫死漢字的允許清單只減不增」
4. **相關 design 片段**：
   - 全組：Context、Goals、Non-Goals、「既有測試檔變動清單」、Risks 全文
   - A：「盤點表」全部三節、「錯誤碼命名為點分隔的 `<領域>.<原因>`」「新增 `errorCode`／`errorParams` 欄位，既有 `code` 不動」「錯誤碼目錄放在 `api/errors.ts`，不新增模組」「參數只放語言中立的值」「只給開發者看的訊息不配碼」「測試位置與 TDD 紅燈來源」
   - B：「後端回應的 `code`」「錯誤碼目錄放在 `api/errors.ts`…」
   - C：「盤點表」使用者可見一節、「參數只放語言中立的值」（含兩段 ICU 原文）「單一入口為純函式 `describeError(t, error)`」「英文文案」表全文（含術語表新增建議）、tasks 1.3 的查證結論
   - D：「單一入口為純函式…」「前端接線只做對戰頁，匯入匯出留給 L6」「`errors` 追加進 L2 建立的 `matchmaker` 範圍」「測試位置與 TDD 紅燈來源」（`page.errors.test.tsx` 的替身方式）、「與 L2 重疊的檔案」、tasks 1.3 的查證結論
   - E：「`hardcodedHan` 允許清單收窄為 9 個逐檔永久項目」（含表格）「`labels.ts` 的處置」
5. **既有介面與範本**（全文貼上）：
   - A：`packages/pickball-core/src/api/errors.ts`、`src/matchmaker/round.ts`、`src/matchmaker/transfer-types.ts`、`test/api/errors.test.ts`、`test/matchmaker/history-range-bounds.test.ts`（核心測試寫法範本）、`packages/pickball-core/CLAUDE.md`
   - B：`hono-pickball/src/matchmaker/score-repository.ts`、`src/routes/matchmaker.ts`、`test/matchmaker-score.test.ts`、`test/helpers/` 目錄清單、A 組完成後的 `packages/pickball-core/src/api/errors.ts`、`hono-pickball/CLAUDE.md`
   - C：`nextjs-pickball/messages/{zh-TW,en}.json`、`messages/messages.test.ts`、`i18n/icu-arguments.ts`、`tests/cjk.ts`、`tests/setup.ts`、`global.d.ts`（或宣告 `AppConfig` 的檔案）、A 組完成後的 `api/errors.ts`、`round.ts` 失敗介面段落、`transfer-types.ts`
   - D：`nextjs-pickball/i18n/client-namespaces.ts`、`i18n/pick-messages.ts`、`app/site-document.tsx`、`app/[locale]/matchmaker/{layout,page}.tsx`（`layout.tsx` 為 L2 合併後版本，只讀不改）、`app/[locale]/matchmaker/page.test.tsx`、`tests/i18n-mock.ts`、`tests/e2e/i18n/routing.spec.ts`、`tests/e2e/specs/match-stage.spec.ts`、`playwright.config.ts`、C 組的 `i18n/describe-error.ts`
   - E：`nextjs-pickball/i18n/hardcoded-han-allowlist.ts`、`i18n/hardcodedHan.test.ts`
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/i18n-site-shell/`、`i18n-runbook-l1-l9.md`（leader 依需要摘錄術語表與硬規則）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/core-error-codes`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔測試照 tasks.md 檔頭三行（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：`CORE_ERROR_CODES` 刪一個、重複一個、某值改為 kebab-case；`round.ts` 某條路徑的 `errorCode` 換成同領域另一個、拿掉 `round.insufficientPlayers` 的 `errorParams` 或把 `format` 改成 `FORMAT_LABEL[format]`；`resetIncompleteMatches` 的 court-count 路徑不填 `errorCode`；`TRANSFER_ERROR_CODE` 少一鍵；參數函式改用「,」連接；任一則核心 `message` 多一個全形空白（2.3 應轉紅）。對照組：調整失敗物件的屬性順序，須維持綠。
   - B：outcome 不帶 `code`；版本不符也帶 `code`；`invalid` 與 `conflict` 的 `code` 對調；zod 400 帶 `code: undefined` 而非省略鍵（「不帶 code」應轉紅，若仍綠誠實記錄 `toEqual` 對 `undefined` 的行為並改用 `"code" in body` 斷言）。對照組：route 內抽出區域變數，須維持綠。
   - C：`describeError` 改為不檢查 `t.has`（「查不到」it 應轉紅或拋錯）；有 `errorCode` 時仍回 `message`；`zh-TW` 某值少一個全形句號；`en` 某值留一個中文字；`en` 的 ICU 參數改名；`zh-TW` 的 select 少 `other`；`errors` 多一個不屬於 `CORE_ERROR_CODES` 的 key。對照組：調整 JSON 內 key 順序，須維持綠。
   - D：`matchmaker` 範圍不含 `errors`；`shell` 加入 `errors`；`scoreboard` 加入 `errors`；`matchmaker` 拿掉 `sync`（5.1 應轉紅）；page 某個 handler 改回 `result.message`；`describeError` 呼叫時傳錯物件（例如傳 `result.code`）。對照組：handler 內抽出區域變數，須維持綠。
   - E：加回任一目錄項目；某逐檔項目 `removeIn` 改為 `"i18n-matchmaker-play"`；少列 `labels.ts`；多列一個沒有漢字的核心檔（既有過期檢查應轉紅）。對照組：`reason` 改寫措辭，須維持綠。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。
d. Stage 2 Reviewer MUST 獨立再做 mutation，逐分支逐欄位機械盤點，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同；B 組 3.1 的既有檔修改須確認 RED commit 只改了一個 `toEqual` 期望值）；查核不過改標 regression guard。**嚴禁改斷言偽造紅燈**。
f. **重負載雙鎖**：全套 eslint、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"`（每秒輪詢 mkdir 鎖 `/tmp/heavy-compute.lock`）→ 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
g. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；E2E spec 只做 tsc 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`。清殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，**禁止 `pkill -f`**。E2E spec SHALL NOT 使用 `waitForTimeout`。
h. **`.next` 清除**：每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準；核心與後端的 `test/` 型別另以各自的 `typecheck` 確認。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。
j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
k. **SHALL NOT 新增或升級任何相依**；SHALL NOT 改動 `openspec/specs/**`、`openspec/schemas/**`、`openspec/changes/i18n-site-shell/**`、`docs/**`、`i18n-runbook-l1-l9.md`、`packages/pickball-core/src/matchmaker/labels.ts`、`packages/pickball-core/test/module-boundary.test.ts`、`hooks/**`、`lib/**`、`components/**`、`app/[locale]/matchmaker/layout.tsx`（provider 由 L2 建立；D 組只改 `page.tsx`，元件一律不改）。需要時回報 `BLOCKED`。
l. **既有 it／test 的名稱一律不得修改**；既有測試檔只允許 design「既有測試檔變動清單」的 2 項（B 組 3.1 的 `matchmaker-score.test.ts`；A 組 2.4 已完成的 `round.test.ts` 第 1791 行，coordinator 2026-12-05 apply 期核可）。核心 `message`、`TRANSFER_MESSAGES` 逐字不變；`zh-TW.json` 的 `errors.*` 渲染後與核心訊息逐字相同；英文以 design「英文文案」表逐字為準。介面文字不得含 emoji。
m. next-intl 只能在 React 元件與 `i18n/` 基礎建設內使用；`lib/**`、`hooks/**`、`@pickball/core` 不得匯入 next-intl。`tests/i18n-mock.ts` 不得匯入 `"next-intl"`。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
o. **本批（雙語系）硬規則與術語表**：runbook「本批（雙語系）硬規則——原樣寫進每一張派工單」十條與「術語表」整段，由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）；表內沒有的新術語回報 leader 補表，不得自行定譯名（design「英文文案」的術語表新增建議若未經 coordinator 收錄，以 coordinator 裁決為準）。
p. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每組都有明確範本（核心失敗結果的既有結構、L1 的翻譯檔與 `CLIENT_NAMESPACES`、既有後端測試），sonnet 足以勝任。B 組的後端測試可派 project subagent `hono-test-writer`（`model: "sonnet"`），GREEN 由同一組的 Implementer 接續完成。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - C 組 1.3 定案的 `ErrorsTranslator` 型別在實作時無法同時接受 `useTranslations("errors")` 與 `createTranslator`，或 typed `t(errorCode)` 造成 tsc 錯誤且原因不明
  - D 組追加 `errors` 後 build 路由表出現非預期的 ƒ，或 `page.errors.test.tsx` 的替身造成循環 mock、既有 `page.test.tsx` 轉紅且原因不明
  - B 組 workerd 測試在 GREEN 後仍紅且原因不明
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] 核心 `message` 與 `TRANSFER_MESSAGES` 與 `main` 逐字相同（`git diff main -- <檔>` 只有新增行）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] 三段型別檢查 exit 0；改動的前端檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界、逐條核對譯文與中文字面量，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事：翻譯 hooks 自組的訊息、改 `labels.ts`、接線匯入匯出錯誤、改元件、改 `matchmaker/layout.tsx` 或另建 provider、抽 `SHELL` 常數、前端讀後端 `code`、給開發者訊息配碼、在非核心錯誤帶 `code`
  - [ ] 「不改」清單中的檔案未改動；既有測試檔變動 ⊆ 授權的 2 項
  - [ ] 英文譯文與 design「英文文案」表、術語表一致；`en` 與 `zh-TW` 的 key 集合與 ICU 參數一致；`zh-TW` 渲染後與核心訊息逐字相同（以 `git show main:<原檔>` 比對）
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：錯誤碼與既有 `code` 並存的型別設計、next-intl 型別化翻譯函式、巢狀 provider 的 server／client 邊界、workerd 測試與 mutation 守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 錯誤碼只有 `CORE_ERROR_CODES` 一個來源；翻譯 key 與錯誤碼沒有第二份對照表；`errors` namespace 只有 `CLIENT_NAMESPACES.matchmaker` 一個登記處，且沒有第二個 matchmaker provider
  - [ ] `api/errors.ts` 沒有反向匯入 `matchmaker/**`；`lib/**`、`hooks/**`、核心未匯入 next-intl
  - [ ] `describeError` 對 `errorCode` 為可選、`t.has` 為假、`errorParams` 為 `undefined` 三種情況皆有測試覆蓋
  - [ ] 失敗訊息足以定位（核心表格測試列出路徑名稱；翻譯一致性測試列出 key 路徑）
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：五組橫跨三個 workspace，需要一次看完整個 diff，確認 L4～L6 會照抄的錯誤碼慣例一致。
- **when**：§1～§7 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 8.5 紀錄）：
  - [ ] 錯誤碼命名、`errorCode`／`errorParams` 欄位名、`describeError` 用法在核心、後端、前端與三份 `CLAUDE.md` 一致，可直接作為 L4～L6 範本
  - [ ] 沒有跨組重複的錯誤碼清單或翻譯邏輯（例如後端另列一份 `score.*` 常數）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、lockfile 無改動
  - [ ] 測試檔數＝基線＋前端 5、後端 1、核心 3；既有測試檔只動 2 處（各 1 檔 1 處）
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 L2 尚未合併封存，或 L2 合併後的 `client-namespaces.ts`、matchmaker provider、允許清單、主 spec「client 元件只收到所需的 namespace」「寫死漢字的允許清單只減不增」與 coordinator 裁定（`matchmaker = ["sync", "errors"]`、本棒不建 provider）衝突 → 停止並回報 coordinator，不得自行改寫主 spec
  - 1.3 查證結果與 design 不同（`t.has` 不存在或型別無法對齊、ICU 寫法不被接受）→ 停止並回報 coordinator
  - 需要修改「既有測試檔變動清單」以外的既有測試才能綠 → 停止回報，屬範圍變更
  - 發現必須改 `labels.ts`、hooks、元件、`lib/**` 或新增相依才能達成 → 停止並升級

## 合併前流程（coordinator）

1. 獨立驗證（runbook「標準流程」4；不含 E2E）。
2. Final Code Review（opus）。
3. `/opsx:verify`：critical／warning／suggestion 全部處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`）。
4. 全瀏覽器 gate（tasks 8.6；整棒唯一一次 E2E）。
5. `git merge --no-ff change/core-error-codes`（在 `main`）→ archive。**不 push**（D3）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫（含 `hono-test-writer`）明確帶 `model`。
