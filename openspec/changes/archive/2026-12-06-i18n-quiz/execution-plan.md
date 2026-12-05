<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-quiz

## Mode

`subagent-driven`

本 change 分四組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN））：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 英文題庫（逐字照 design）與 `getQuestionBank` | `data/quiz/` |
| B | §3 | `useQuiz(bank)`、題庫 props 串接、client 只以型別匯入題庫（含既有測試變動清單第 1 項） | `hooks/`、`components/quiz/QuizShell.tsx`、`app/[locale]/quiz/` |
| C | §4 | `quiz` namespace 與 client 範圍、頁首、`QuestionCard`、`ResultScreen`、E2E spec（只寫不跑） | `messages/`、`i18n/client-namespaces.ts`、`components/quiz/`、`app/[locale]/quiz/page.tsx`、`tests/e2e/i18n/` |
| D | §5 | 允許清單移除與收窄 | `i18n/hardcoded-han-allowlist.ts` |

每組完成後跑 Stage 1 → Stage 2；四組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§6、§7.1～7.5 由 leader 自己執行；7.6（全瀏覽器 gate）與 7.7（最終 HEAD 的 preview curl 矩陣）由 coordinator 在合併前執行。
**前提**：Wave 3 序列中 L7（`i18n-guide-tour`）已合併封存；§1.2 完成對齊後才派 A 組。
**不用 git worktree**：在主 repo 的 `change/i18n-quiz` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序 A → B → C → D（B 依賴 A 的 `getQuestionBank`；C 的 E2E 匯入兩個題庫模組；D 依賴 C 把漢字搬完）。
新測試檔匯入尚不存在的符號時 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0（Stop hook 會擋主 worktree）。
**實作期間不執行 E2E**：C 組的 4.7 只寫 spec、跑 tsc 與 `playwright test --list`，不得執行 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、實作期間不執行 E2E、雙鎖、`.next` 清除、Stop hook、標註、範圍、授權改動）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明：
   - A：`quiz`「題庫依語系分為資料模組」整節（3 列）、「題庫依語系由伺服器端選定並傳入」第 1 列
   - B：`quiz`「抽題與洗牌（MODIFIED）」整節（5 列）、「題庫依語系由伺服器端選定並傳入」第 2 列
   - C：`quiz`「測驗介面依語系呈現」整節（8 列）、「題庫依語系由伺服器端選定並傳入」第 3 列、`i18n`「client 元件只收到所需的 namespace（MODIFIED）」整節（propose 時 11 列；前九列為既有 regression guard，§1.2 重寫後以實際列數為準）
   - D：`quiz`「測驗範圍的寫死漢字只剩中文題庫」整節（3 列）
   - 全組：「指令驗收」表
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - A：`quiz`「題庫依語系分為資料模組」「題庫依語系由伺服器端選定並傳入」
   - B：`quiz`「抽題與洗牌」（MODIFIED）、「題庫依語系由伺服器端選定並傳入」；主 spec `openspec/specs/quiz/spec.md` 的「作答狀態機」「計分與重玩」「Client-only 渲染避免 hydration mismatch」（不變，供參照）
   - C：`quiz`「測驗介面依語系呈現」「題庫依語系由伺服器端選定並傳入」、`i18n`「client 元件只收到所需的 namespace」（MODIFIED，§1.2 重寫後的版本）；主 spec `quiz`「測驗 UI 呈現」、`emoji-free-ui` 中 `ResultScreen` 圖示的段落（不變，供參照）
   - D：`quiz`「測驗範圍的寫死漢字只剩中文題庫」；主 spec `i18n`「寫死漢字的允許清單只減不增」
4. **相關 design 片段**：
   - 全組：Context、Goals、Non-Goals、盤點表、「既有測試檔盤點與變動清單」、Risks 全文
   - A：「題庫每語系一個資料模組，中文檔不改名」「英文題庫的譯法」「英文題庫（逐字稿）」全表、「術語對照」全表、「測試位置與 TDD 紅燈來源」
   - B：「題庫由 server 端 `page.tsx` 選定，以 props 傳到 `useQuiz`」「`useQuiz(bank)` 為必填參數，既有 `useQuiz.test.ts` 改 16 處呼叫」「測試位置與 TDD 紅燈來源」
   - C：「單一 `quiz` namespace，client 範圍 `quiz: ["quiz"]`」「key 與 ICU（中文逐字相同）」全表與說明、「E2E 與執行時機」「測試位置與 TDD 紅燈來源」「術語對照」全表、「與其他 Wave 3 棒重疊的檔案」、tasks 1.3 的查證結論
   - D：「`hardcodedHan` 允許清單——移除三項、收窄一項」（含新項目原文）
5. **既有介面與範本**（全文貼上）：
   - A：`nextjs-pickball/data/quiz/questions.ts`、`data/quiz/questions.test.ts`、`tests/cjk.ts`、`i18n/routing.ts`
   - B：`hooks/useQuiz.ts`、`hooks/useQuiz.test.ts`、`components/quiz/QuizShell.tsx`、`app/[locale]/quiz/{page,QuizClient}.tsx`、A 組的 `data/quiz/question-bank.ts`、`lib/sync/sync-status.keys.test.ts`（AST 匯入檢查的範本）
   - C：`messages/{zh-TW,en}.json`（`quiz` namespace 與檔案結構）、`messages/messages.test.ts`、`i18n/client-namespaces.ts`、`i18n/client-namespaces.test.ts`、`i18n/pick-messages.ts`、`app/[locale]/scoreboard/page.tsx`（巢狀 provider 範本）、B 組後的 `app/[locale]/quiz/page.tsx`、`components/quiz/{QuestionCard,ResultScreen}.tsx`、`components/quiz/ResultScreen.test.tsx`、`tests/i18n-mock.ts`、`tests/setup.ts`、一個既有英文元件測試範本（`components/sync/SyncStatusNotice.en.test.tsx`）、`tests/e2e/specs/quiz.spec.ts`、`tests/e2e/i18n/core-errors.spec.ts`、`tests/e2e/i18n/namespaces.spec.ts`、`playwright.config.ts`
   - D：`i18n/hardcoded-han-allowlist.ts`、`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts`（範本）
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`i18n-runbook-l1-l9.md`（leader 依需要摘錄術語表與硬規則）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-quiz`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：英文題庫某單選題 `correctIndex` 改 1、刪一個選項、兩題對調順序、某是非題 `correct` 反轉、某題 `id` 改字、某解說留一個中文字、某選項改成與另一選項相同、serve-04 解說拿掉 `no longer` 與 `eliminated`；`getQuestionBank("en")` 回傳中文題庫、回傳 `[...QUESTION_BANK_EN]`（`toBe` 應轉紅）。對照組：調整英文題庫物件的屬性順序，須維持綠。
   - B：`useQuiz` 忽略參數改回中文題庫；`restart` 改用中文題庫；`useQuiz.ts` 的匯入改回以值匯入 `QUESTION_BANK`；`QuestionCard.tsx` 新增一行以值匯入 `@/data/quiz/questions`（imports 守門應轉紅）；以 `import { type Question, QUESTION_BANK }` 混合匯入（應轉紅）。對照組：`useQuiz.ts` 的 `import type` 改為行內 `import { type … }` 全型別，須維持綠。（verify 第 2 輪 W1 收緊後，行內 `type` 的對照組改為應轉紅）
   - C：`zh-TW` 的 `progress` 改「第 {current} 題 / 共 {total} 題」、`explanationLabel` 多一個空白、en 的 `explanationLabel` 去掉結尾空白、en 的 `scoreLabel` 拿掉 `one` 分支、zh 的 `scoreLabel` 改成不帶參數的「答對題數」（`messages.test.ts` 應轉紅）、en 某值留中文、`CLIENT_NAMESPACES.quiz` 多列 `sync`、`getEncouragement` 門檻 0.8 改 0.9、`ResultScreen` 傳 `count: total`（plural 應轉紅：9→「correct answers」仍對，需以 1／10 檢查）。對照組：JSON 內 key 順序調整，須維持綠。
   - D：留下任一 `i18n-quiz` 項目；新項目 `removeIn` 改 `"i18n-quiz"`；新項目改成目錄 `nextjs-pickball/data/quiz/`；多加 `nextjs-pickball/components/quiz/` 的永久項目。對照組：`reason` 改寫措辭，須維持綠。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。Reviewer 的 mutation 可能被權限分類器拒絕：預先在 `/tmp` 以 `git archive` 副本進行（`node_modules` 以 `cp -RP` 帶入並確認 `@pickball/core` 的 realpath 落在副本內），或由 Implementer 負責。
d. Stage 2 Reviewer MUST 獨立再做 mutation，逐分支逐欄位機械盤點，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同；B 組 3.2 的既有檔修改須確認 commit 只改了 16 行 `useQuiz()`）；查核不過改標 regression guard。**嚴禁改斷言偽造紅燈**。
f. **重負載雙鎖**：全套 eslint、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"`（每秒輪詢 mkdir 鎖 `/tmp/heavy-compute.lock`）→ 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
g. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；E2E spec 只做 tsc 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`。清殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，**禁止 `pkill -f`**。E2E spec SHALL NOT 使用 `waitForTimeout`。
h. **`.next` 清除**：每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。
j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
k. **SHALL NOT 新增或升級任何相依**；SHALL NOT 改動 `openspec/specs/**`、`openspec/schemas/**`、`openspec/changes/` 下其他 change、`docs/**`、`i18n-runbook-l1-l9.md`、`nextjs-pickball/data/quiz/questions.ts`、`nextjs-pickball/i18n/page-metadata.ts`、`nextjs-pickball/i18n/hardcodedHan.test.ts`、`hooks/hooksInventory.test.ts`、`messages/*.json` 中 `quiz` 以外的 namespace、`i18n/client-namespaces.ts` 中 `quiz` 以外的範圍、後端與核心套件。需要時回報 `BLOCKED`。
l. **既有 it／test 的名稱一律不得修改**；既有測試檔只允許 design「既有測試檔變動清單」的 1 項（B 組 3.2 的 `hooks/useQuiz.test.ts` 16 處呼叫）。中文值以 `git show main:<原檔>` 的字面量為準、逐字不變；英文值以 design「key 與 ICU」表與「英文題庫（逐字稿）」逐字為準。介面文字不得含 emoji。
m. next-intl 只能在 React 元件、頁面與 `i18n/` 基礎建設內使用；`hooks/useQuiz.ts`、`data/**` 不得匯入 next-intl。`tests/i18n-mock.ts` 不得匯入 `"next-intl"`。client 端測驗模組對 `data/quiz/` 只能 `import type`。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
o. **本批（雙語系）硬規則與術語表**：runbook「本批（雙語系）硬規則——原樣寫進每一張派工單」十條與「術語表」整段，由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）；表內沒有的新術語回報 leader 補表，不得自行定譯名（design「術語對照」已由 coordinator 收錄進術語表「Wave 3 追加」，兩者不一致時以術語表為準）。
p. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每組都有明確範本（L2 的巢狀 provider 與英文元件測試、`sync-status.keys.test.ts` 的 AST 檢查、L3 的允許清單測試），英文題庫逐字稿已在 design，sonnet 足以勝任。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - B 組把題庫傳過 `dynamic(…, { ssr: false })` 後 prop 型別推不出來、或 `metadata.test.ts` 因 page 模組新增匯入而無法載入且原因不明
  - C 組巢狀 provider 讓 build 路由表的 `/[locale]/quiz` 退化為 ƒ，或 ICU plural／撇號在替身下的渲染與 design 不符且原因不明
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- nextjs-pickball/data/quiz/questions.ts` 無輸出；`zh-TW.json` 的 `quiz.*` 值與 `git show main:<原檔>` 的字面量逐字相同
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] `pnpm -r exec tsc --noEmit` exit 0；改動的前端檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界、逐條核對譯文與中文字面量，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事：改抽題數或洗牌、改 `ssr: false`、加 aria-label 或焦點管理、改中文題庫、改 `page-metadata.ts`、把 `errors`／`sync` 加進 `quiz` 範圍、拆第二個 namespace
  - [ ] 「不改」清單中的檔案未改動；既有測試檔變動 ⊆ 授權的 1 項
  - [ ] **英文題庫逐題核對**：與 design 逐字稿相同；與中文題目語意一致，**是非題真假未翻反**；Kitchen 全稱規則、單位逐項對譯規則有遵守；譯名與術語表（含「Wave 3 追加」與「Kitchen 全稱規則」）、design「術語對照」一致
  - [ ] `en` 與 `zh-TW` 的 key 集合與 ICU 參數一致；`zh-TW` 值與搬移前字面量逐字相同（以 `git show main:<原檔>` 比對）
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：server／client 邊界（題庫只走 props、只以型別匯入）、巢狀 provider 與靜態產出、ICU 與替身 `onError`、AST 守門的強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 題庫只有 `question-bank.ts` 一個選擇處；`question-bank.ts` 沒有被任何 `"use client"` 模組或 client 元件鏈匯入
  - [ ] `quiz` namespace 只有 `CLIENT_NAMESPACES.quiz` 一個登記處，且測驗頁只有一個巢狀 provider；`page.tsx` 仍呼叫 `setRequestLocale`
  - [ ] imports 守門能抓到多行匯入、混合匯入（`import { type A, B }`）與 `export … from`
  - [ ] 失敗訊息足以定位（結構測試列出題目 id；imports 守門列出檔案與宣告原文）
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：四組分別動了資料、hook、元件與允許清單，需要一次看完整個 diff，確認「每語系資料模組」的寫法可作為 L9 收尾與後續 change 的範本。
- **when**：§1～§6 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 7.5 紀錄）：
  - [ ] 資料模組命名、選擇器寫法與 Wave 3 定案及 L5、L7 的實際寫法一致，`nextjs-pickball/CLAUDE.md` 的描述與實作相符
  - [ ] 沒有跨組重複的題庫選擇或翻譯邏輯（例如 client 端另寫一份語系判斷）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、lockfile、`data/quiz/questions.ts` 無改動
  - [ ] 測試檔數＝基線＋前端 8；既有測試檔只動 1 檔
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 L7 尚未合併封存，或主 spec i18n「client 元件只收到所需的 namespace」不是 L7 結構（本文只寫原則、範圍清單在 Scenario「登記的範圍」）或本文超過 500 字，或 L5／L7 合併後的資料模組寫法與 Wave 3 定案（同目錄 `.en.ts`、匯出名加 En、領域選擇器）不同 → 停止並回報 coordinator，不得自行改寫主 spec 其他句子
  - 1.3 查證結果與 design 不同（ICU plural／撇號渲染、巢狀 provider 的語系繼承、props 傳過 `dynamic` 的行為）→ 停止並回報 coordinator
  - 需要修改「既有測試檔變動清單」以外的既有測試才能綠 → 停止回報，屬範圍變更
  - 發現必須改中文題庫、`page-metadata.ts`、新增相依或新增 hook 才能達成 → 停止並升級

## 合併前流程（coordinator）

1. 獨立驗證（runbook「標準流程」4；不含 E2E）。
2. Final Code Review（opus）。
3. `/opsx:verify`：critical／warning／suggestion 全部處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`）。
4. 全瀏覽器 gate（tasks 7.6；整棒唯一一次 E2E）。
5. 最終 HEAD 的 preview curl 矩陣（tasks 7.7；gate 或 verify 期間改過程式碼就在新 HEAD 重跑）。
6. `git merge --no-ff change/i18n-quiz`（在 `main`）→ archive。**不 push**（D3）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
