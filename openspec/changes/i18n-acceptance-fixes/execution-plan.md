<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-acceptance-fixes

## Mode

`subagent-driven`

本 change 只有一組實作，派一個全新 Implementer，逐 task commit（`test:`（RED）、`fix(i18n):`（GREEN，英文文案修正）、REFACTOR 有改動才 `refactor:`）：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 英文文案十一項修正與內容守門測試 | `messages/en.json`（design 表列 13 個 key 的值）、`data/quiz/questions.en.ts`（`score-04` 解說）、新增 `messages/en-acceptance.test.ts` |
| B | §4 | coordinator 第 2 輪追加 A13～A16（組 A 完成後） | `messages/en.json`（design 表列 A13～A16 的 6 個 key 的值）、擴充本 change 新增的 `messages/en-acceptance.test.ts`（不新增 it） |

組完成後跑 Stage 1 → Stage 2，再由 Final Code Review 一次看完整個 diff。§1、§3.1～3.4 由 leader 自己執行；3.5（E2E gate）、3.6（preview 矩陣）、3.7（verify）、3.8（合併封存）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/i18n-acceptance-fixes` 分支上進行。
新測試只以值匯入既有模組，RED 不是型別錯誤；仍依 runbook R10，同一組內 RED → GREEN MUST 連續完成，組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0。A12（主 spec 縮短）屬 delta spec，archive 時同步，apply 期間不改主 spec。
**實作期間不執行 E2E**：本 change 不新增、不修改 E2E；任何角色都不跑 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md §2 完整文字**，連同檔頭全部說明（TDD 規則、中文逐字不變、實作期間不執行 E2E、雙鎖、標註、範圍、既有測試零修改）。
2. **test-plan.md**：`i18n`「英文文案與中文原意及站內稱呼一致（ADDED）」整節（五欄一字不改）＋檔頭全部說明＋「指令驗收」表。
3. **相關 spec 片段**：`specs/i18n/spec.md` 的 delta 全文。
4. **相關 design 片段**：Context、Goals、Non-Goals、「修正項目與定稿」全文（含表格與「替換後的完整值」，**定稿逐字照抄**）、Decision「只改英文、精準替換、中文與結構不動」、Decision「A3 沿用 attempt」、Decision「測試設計」（含「斷言片段」全表）、Decision「新增翻譯用語」、「既有測試檔盤點與變動清單」、Risks 全文。
5. **既有介面與範本**（全文貼上或指定以 Read 讀取的絕對路徑並要求讀完）：`nextjs-pickball/messages/guide-rules.test.ts`（以值匯入翻譯檔、key 路徑 helper、含／不含片段斷言的範本）、`nextjs-pickball/data/quiz/questions.rules.test.ts` 的 `getQuestion` helper；`messages/en.json` 由 Implementer 以 Read 讀取。
6. **「不給你」清單**：與本組無關的 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`i18n-runbook-l1-l9.md`（leader 已摘錄術語表與硬規則）、`specs/pickleball-guide-page/spec.md`（A12 屬 spec 文字，不在實作範圍）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-acceptance-fixes`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0）。
b. RED 與對應 GREEN 在同一個任務內連續完成，不得停在 RED 狀態結束（Stop hook 會擋主 worktree 的 tsc 紅燈）。
c. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。必做變異：13 個 key 與 `score-04` 各至少一次改回舊值（每次都應轉紅）；在 `matchmakerData` 以外任一值插入 `roster page`（全檔掃描應轉紅）；把 `guide.scoring.tip` 定稿句尾改回含 `may not`；`guide.serve.p1` 改回 `(unlike tennis)` 後置；在 `en.json` 刪掉 `goToRoster` key（helper 應以帶 key 的訊息失敗）；把 `score-04` 的 id 改錯（helper 應以帶 id 的訊息失敗）。對照組：暫改不在範圍的 `guide.court.p1` 文字，新測試須維持綠。
d. Stage 2 Reviewer MUST 獨立再做 mutation，逐 it 逐欄位機械盤點，不採信 Implementer 自述。mutation harness 三重落地檢查：`src.count(old) == 1`（`old` 須帶足以在全檔唯一定位的前後文，例如含 key 名稱的整行；`on the Players page` 等片段在全檔出現多次，不可單獨當 `old`）、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同）；查核不過改標 regression guard。**嚴禁改斷言偽造紅燈**。
f. Stage 1 Reviewer 額外逐條核對：英文譯文與術語表一致、en 與 zh-TW 的 key 與 ICU 參數一致、中文值與修改前的字面量相同（`git diff main -- nextjs-pickball/messages/zh-TW.json nextjs-pickball/data/quiz/questions.ts` 無輸出）。
g. 逐 task commit：test: 一個、feat／fix: 一個（本 change 用 `fix(i18n):`）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。Conventional Commits、繁體中文。
h. 編輯器診斷不可信，一律以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`。
i. **重負載雙鎖**（全套 eslint、全套 vitest、build）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
j. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；新寫或改過的 E2E spec（本 change 無）只做載入檢查：tsc exit 0，加上 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
k. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。禁止把任何密碼、secret 寫進會被 commit 的檔案或 commit 訊息。
l. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`i18n-runbook-l1-l9.md`、`messages/zh-TW.json`、`data/quiz/questions.ts`、`messages/en.json` 中 design 表列 13 個 key 以外的值與所有 key 名稱、`questions.en.ts` 中 `score-04` 解說以外的內容、`i18n/hardcoded-han-allowlist.ts`、後端與核心套件。翻譯檔只以精準字串替換修改，不得整檔重新格式化。需要時回報 `BLOCKED`。
m. **既有測試檔不得修改**；確有必要時先停下來回報，經 leader 確認並逐檔記入 design.md 才可改。既有 it／test 的名稱一律不得修改。
n. **本批（雙語系）硬規則**（原樣）：
   - 中文文案逐字不變（含全形標點與空白）：搬進 messages/zh-TW.json 是搬移，不是改寫。
   - 既有測試檔不得修改；確有必要時先停下來回報，經 leader 確認並逐檔記入 design.md 才可改。
   - messages/en.json 不得殘留中文、不得留 TODO 或佔位字串；譯名一律依下方「術語表」，表內沒有的新術語回報 leader 補表。
   - 英文單複數用 ICU plural，不得用字串相加拼句子；日期數字格式化一律帶 locale。
   - 非 React 模組（lib/**、hooks/** 的純函式、@pickball/core）不得 import next-intl 的 hook：回傳 key／code＋參數，由元件層翻譯。
   - 禁止直接 import next/link 與 next/navigation 的 useRouter／usePathname／redirect，一律用 @/i18n/navigation。
   - 每個 layout／page 都要維持靜態產出：不得在 request config 讀 cookie／header；改完跑 build 看路由表。
   - hardcodedHan 允許清單只減不增；本組負責的目錄先從允許清單移除（紅燈）再搬字串（綠燈）。
   - 台灣在地內容（市場價格等）的英文版必須明確標示為台灣價格、幣別 NT$。
   - 實作期間不執行 E2E（使用者指示）：E2E spec 照寫照 commit，但 leader 與所有 subagent 都不跑 playwright test；E2E 由 coordinator 在合併前一次跑。以 E2E 驗收的 task 標「E2E 驗收（合併前 gate）」，不得宣稱看過紅燈。
o. **術語表**：runbook「術語表」整段（含「Wave 3 追加」「R1 追加」與「Kitchen 全稱規則」）由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer、Final 皆同）；design 的定稿已依術語表撰寫，新增用語只有「名單頁＝the Players page」（design Decision「新增翻譯用語」），不得另創譯名。
p. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：照定稿逐字替換＋照 `guide-rules.test.ts` 範本寫片段斷言測試，定稿與斷言片段已在 design 寫死，sonnet 足以勝任。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - RED 在改文案前就綠（表示定稿或斷言片段與現況不符）且原因不明
  - 既有測試在 GREEN 後轉紅且原因不明
- **self-review checklist**（自查準則；實際結果記入 tasks.md 各 task 紀錄）：
  - [ ] RED 的紅燈輸出已貼出（列出失敗的 it 名稱）；regression guard 已誠實標註
  - [ ] 每個改動值與 design 定稿逐字相同（以 python 從 design 取定稿與檔案內容比對，不靠目視）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat -- nextjs-pickball` 只含 `messages/en.json`、`data/quiz/questions.en.ts`、`messages/en-acceptance.test.ts`
  - [ ] `pnpm -r exec tsc --noEmit` exit 0；改動的前端檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與 it 名稱、逐字核對定稿、檢查越界，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 五個 Scenario 都有對應 it，名稱與 spec 驗收錨點逐字一致；斷言涵蓋 design「斷言片段」表每一個片段
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）
  - [ ] **定稿逐字核對**：13 個值與 `score-04` 解說與 design 定稿完全相同（python 比對）；`<strong>` 位置與 ICU 結構與原值一致
  - [ ] **翻譯核對**（派工單必帶 f）：術語表一致、key 與 ICU 參數一致、中文零變動
  - [ ] 沒有做 spec 沒要求的事：B 類五項未動、其他 key 未動、既有測試檔零修改
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：內容守門測試的強度（負向斷言能否攔下回歸、片段是否過鬆、全檔掃描是否正確走訪）需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] 獨立 mutation（c、d），含對照組
  - [ ] 失敗訊息足以定位（帶 key 路徑或題目 id）；取值找不到時明確失敗，不會因 `undefined` 靜默通過
  - [ ] 測試寫法與 `guide-rules.test.ts`、`questions.rules.test.ts` 一致（helper 形狀、訊息格式、縮排與引號依各自所在目錄的既有風格）
  - [ ] `git diff main` 的翻譯檔與題庫只有定稿所在的行，沒有空白、引號或排序的連帶變動
- **SHALL NOT**：重新爭論規格或定稿用字。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2 勾完、§3.1～3.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] 改過的英文與同頁其他文案、術語表一致（例如 the Players page 與 `cloudNotEmpty`、`appendRuleRatingUnchanged`；`serve.p1` 與 R1 守門；`score-04` 與 `score-01`、`guide.scoring.p1` 的換邊說法）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile 無改動
  - [ ] 測試檔數＝基線＋1；測試數＝基線＋5；既有測試檔零修改
  - [ ] delta spec 與實作一致；A12 模擬量測 496
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 design「現有原文」與分支起點不同，或主 spec「首頁的英文語系呈現」已被其他 change 改動 → 停止回報 coordinator，不得自行改寫定稿或 delta
  - 需要修改任何既有測試檔才能綠 → 停止回報（範圍變更）
  - 任一 reviewer 認為定稿與中文原意或規則書不符 → 停止回報 coordinator（定稿屬 coordinator 裁定）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
