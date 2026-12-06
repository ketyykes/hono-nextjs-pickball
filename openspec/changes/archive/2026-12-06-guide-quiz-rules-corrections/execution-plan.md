<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: guide-quiz-rules-corrections

## Mode

`subagent-driven`

本 change 分兩組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`fix:`（GREEN，內容勘誤））：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 測驗題庫七題勘誤與內容守門測試 | `data/quiz/questions.ts`、`data/quiz/questions.en.ts`、新增 `data/quiz/questions.rules.test.ts` |
| B | §3 | 指南九處勘誤、內容守門測試、中文首頁快照更新 | `messages/{zh-TW,en}.json`（只動 `guide` 八個 key）、`data/guide/brands{,.en}.ts`（只動 JOOLA `origin`）、新增 `messages/guide-rules.test.ts`、`app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` |

每組完成後跑 Stage 1 → Stage 2；兩組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§4.1～4.5 由 leader 自己執行；4.6（全瀏覽器 gate）與 4.7（最終 HEAD 的 preview curl 矩陣）由 coordinator 在合併前執行。
**不用 git worktree**：在主 repo 的 `change/guide-quiz-rules-corrections` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序 A → B（兩組不共用檔案，但序列執行可讓 B 的全套測試涵蓋 A 的結果）。
新測試只以值匯入既有模組，RED 不是型別錯誤；仍依 runbook R10，同一組內 RED → GREEN MUST 連續完成，組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0。
**實作期間不執行 E2E**：本 change 不新增、不修改 E2E；任何角色都不跑 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、授權修改中文、實作期間不執行 E2E、雙鎖、Stop hook、標註、範圍、授權改動的既有測試）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明：
   - A：`quiz`「測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致（ADDED）」整節、「題庫依語系分為資料模組（MODIFIED）」整節
   - B：`pickleball-guide-page` 三節全部（ADDED「指南的規則敘述…」、MODIFIED「首頁的英文語系呈現」、MODIFIED「指南資料每語系一個模組…」）
   - 全組：「指令驗收」表
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - A：`quiz` 的 delta 全文
   - B：`pickleball-guide-page` 的 delta 全文
4. **相關 design 片段**：
   - 全組：Context、Goals、Non-Goals、「修正項目總表」、Decision「授權修改中文、中英同步、正解與結構不變」、Decision「測試設計」（含「斷言片段」全表）、「既有測試檔盤點與變動清單」、Risks 全文
   - A：「查證依據」的 Q1～Q8 全文（**定稿逐字照抄**）、Decision「英文措辭照術語表」
   - B：「查證依據」的 G1～G9 全文（**定稿逐字照抄**）、Decision「中文首頁快照只在指南的 GREEN commit 內更新」全文、Decision「英文措辭照術語表」
5. **既有介面與範本**（全文貼上）：
   - A：`nextjs-pickball/data/quiz/questions.ts`、`data/quiz/questions.en.ts`、`data/quiz/questions.en.test.ts`（測試寫法範本）
   - B：`nextjs-pickball/messages/zh-TW.json` 與 `en.json` 的 `guide.serve`、`guide.scoring`、`guide.kitchen`、`guide.starter`、`guide.twMarket` 五個物件、`data/guide/brands.ts`、`data/guide/brands.en.ts`、`messages/rich-tags.test.ts`（以值匯入翻譯檔的測試範本）、`app/[locale]/page.zh-text.test.tsx`
6. **「不給你」清單**：另一組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`i18n-runbook-l1-l9.md`（leader 依需要摘錄術語表與硬規則）、查證報告（`/tmp` 不保證存在；design「查證依據」已收錄全部內容）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/guide-quiz-rules-corrections`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**）。路徑含 `[locale]` 時以雙引號包住。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：把任一題的中文定稿改回舊值（例如 `serve-05` 選項 0 改回「失誤，換邊發球」、`score-03` 解說改回「我方分–對方分」）；把英文 `score-01` 解說改回含 `at most`；把 `serve-02` 的 `correct` 改為 `false`；把 `foul-04` 的 `correctIndex` 改為 1；刪除 `serve-01` 一個選項；把 `two-bounce-03` 英文解說的 `the first two shots of every rally` 刪掉——每次都應轉紅。對照組：只調整定稿以外的空白縮排（不改字串內容），須維持綠。
   - B：把任一 key 的中文或英文定稿改回舊值（至少 `starter.tip` 中、`scoring.tip` 英、`serve.p3` 中、`kitchen.p2` 英各一次）；JOOLA 英文 `origin` 少一個字；`twMarket.tip` 的「JOOLA 等美國品牌」改「JOOLA 等品牌」；在 `scoring.p1` 中文拿掉 `<strong>` 標籤（`rich-tags.test.ts` 應轉紅）；在 `en.json` 的 `guide.serve.tip` 留一個中文字（`messages.test.ts` 應轉紅）——每次都應轉紅。對照組：暫改不在範圍的 `guide.court.p1` 文字，本組新測試須維持綠（證明斷言不依賴無關 key）。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。Reviewer 的 mutation 可能被權限分類器拒絕：預先在 `/tmp` 以 `git archive` 副本進行（`node_modules` 以 `cp -RP` 帶入並確認 `@pickball/core` 的 realpath 落在副本內），或由 Implementer 負責。
d. Stage 2 Reviewer MUST 獨立再做 mutation，逐 it 逐欄位機械盤點，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同）；查核不過改標 regression guard。**嚴禁改斷言偽造紅燈**。
f. **重負載雙鎖**：全套 eslint、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"`（每秒輪詢 mkdir 鎖 `/tmp/heavy-compute.lock`）→ 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
g. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只允許 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。清殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，**禁止 `pkill -f`**。
h. **`.next` 清除**：每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`（用到 `vi`、`beforeEach`、`afterEach` 亦同）。
j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
k. **SHALL NOT 新增或升級任何相依**；SHALL NOT 改動 `openspec/specs/**`、`openspec/schemas/**`、`openspec/changes/` 下其他 change、`docs/**`、`i18n-runbook-l1-l9.md`、`messages/*.json` 中 `guide` 以外的 namespace 與 `guide` 內本組定稿以外的 key、`data/guide/` 中 `brands{,.en}.ts` 以外的模組與 `brands` 中 JOOLA `origin` 以外的欄位、題庫中 design 總表以外的題目與欄位、`i18n/hardcoded-han-allowlist.ts`、後端與核心套件。需要時回報 `BLOCKED`。
l. **授權修改中文內容**（使用者 2026-12-06 指示，本 change 不受 i18n 批次「中文逐字不變」約束）：中英文值一律**逐字照 design「查證依據」的定稿**，含全形標點、空白與 `<strong>` 標籤；不得自行潤飾。題目 `id`、題型、選項順序與個數、`correctIndex`、`correct` 一律不變。翻譯檔只以精準字串替換修改，不得整檔重新格式化。
m. **既有 it／test 的名稱一律不得修改**；既有測試檔只允許 design「既有測試檔變動清單」的 1 項（B 組 3.2 的中文首頁快照，只能以 `vitest -u` 產生並以 python 替換比對證明）。介面文字不得含 emoji（JOOLA 的國旗為既有允許的國旗序列）。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
o. **術語表**：runbook「術語表」整段（含「Wave 3 追加」與「Kitchen 全稱規則」）由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）；design 的定稿已依術語表撰寫，表內沒有的新譯名已列於 design「英文措辭照術語表」，不得另創譯名。
p. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：兩組都是「照定稿逐字替換＋寫片段斷言測試」，定稿與斷言片段已在 design 寫死，有 `questions.en.test.ts`、`rich-tags.test.ts` 可照抄寫法；快照更新有固定步驟與比對腳本規格，sonnet 足以勝任。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - RED 在改內容前就綠（表示定稿或斷言片段與現況不符）且原因不明
  - B 組的快照替換比對對不上（替換後與新快照不同、或某舊值出現次數不是 2）且原因不明
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出（列出失敗的 it 名稱）；regression guard 已誠實標註
  - [ ] 每個改動值與 design 定稿逐字相同（以 python 從 design 取定稿字串與檔案內容比對，不靠目視）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案
  - [ ] `pnpm -r exec tsc --noEmit` exit 0；改動的前端檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、逐字核對定稿、檢查是否越界，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it 名稱與 spec 驗收錨點逐字一致；斷言涵蓋 design「斷言片段」表該列的每一個片段
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] **定稿逐字核對**：每個改動值與 design「查證依據」定稿完全相同（以 python 比對）；中文全形標點、`<strong>` 位置與原值一致
  - [ ] **語意核對**：中英兩語系說法一致；是非題真假未翻轉；英文譯名與術語表（含「Wave 3 追加」）及 design 的新譯名表一致
  - [ ] 沒有做 spec 沒要求的事：未改 `serve.title`、結論卡、`calloutRule`、`serveFaults`、`twMarket.tip`、其他題目、互動體驗；既有測試檔變動 ⊆ 授權的 1 項
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：內容守門測試的強度（負向斷言是否真能攔下舊說法回歸、片段是否過鬆）、快照差異的完整性、翻譯檔與題庫是否只有精準替換，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 失敗訊息足以定位（帶題目 id 或 key 路徑與語系）；以 id／name 取資料找不到時明確失敗，不會因 `undefined` 靜默通過
  - [ ] B 組：獨立重跑快照替換比對腳本並貼出結果；`ariaLabels`、`emphasis` 零差異
  - [ ] `git diff main` 的翻譯檔與題庫只有定稿所在的行，沒有空白、引號或排序的連帶變動
- **SHALL NOT**：重新爭論規格或定稿用字（定稿屬 Stage 1 與 design 範圍）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：兩組分別動了題庫與指南，需一次看完整個 diff，確認兩邊對同一條規則的說法一致（例如 `score-01` 與 `scoring.p1`、`serve-02` 與 `serve.p2`、`serve-01` 與 `serve.p1`、`equip-04` 與 `starter.tip`）。
- **when**：§1～§3 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 4.5 紀錄）：
  - [ ] 指南與測驗對同一條規則的中英說法彼此一致，且與 design「查證依據」一致
  - [ ] 兩支新測試的寫法一致（取資料的 helper、失敗訊息格式）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、runbook、lockfile 無改動
  - [ ] 測試檔數＝基線＋前端 2；測試數＝基線＋18；既有測試檔只動快照 1 檔
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 design「現有原文」與分支起點的檔案內容不同，或主 spec 三條 MODIFIED 的 Requirement 原文已被其他 change 改動 → 停止並回報 coordinator，不得自行改寫定稿或主 spec
  - 任一 reviewer 認為定稿與規則書不符 → 停止並回報 coordinator（定稿屬 design，不在 apply 期間改寫）
  - 需要修改「既有測試檔變動清單」以外的既有測試才能綠 → 停止回報，屬範圍變更
  - 需要擴大範圍（例如 `serve.title`、結論卡、`calloutRule`）→ 不做，記入 design Open Questions 後回報

## 合併前流程（coordinator）

1. 獨立驗證（runbook「標準流程」4；不含 E2E）。
2. Final Code Review（opus）。
3. `/opsx:verify`：critical／warning／suggestion 全部處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`）。
4. 全瀏覽器 gate（tasks 4.6；整棒唯一一次 E2E）。
5. 最終 HEAD 的 preview curl 矩陣（tasks 4.7；gate 或 verify 期間改過程式碼就在新 HEAD 重跑）。
6. `git merge --no-ff change/guide-quiz-rules-corrections`（在 `main`）→ archive。**不 push**（D3）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
