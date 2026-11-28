# Execution Plan: add-skills-and-levels-guide

## Mode

`subagent-driven`

本 change 分三組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN）、`docs:`）：

| 組 | tasks | 內容 |
|---|---|---|
| A | §2 | 三個資料檔與測試 |
| B | §3 | 三個 section 元件、`page.tsx` 組合、TocBar 13 項 |
| C | §4 | PlayerForm 改名與分級表提示 |

每組完成後跑 Stage 1 → Stage 2；三組都完成後，再由 Final Code Review 一次看完整個 diff。§1、§5、§6 由 leader 自己執行。
**不用 git worktree**：在主 repo 的 `change/add-skills-and-levels-guide` 分支上依序進行，**不可並行**（共用同一個工作樹）。
資料檔的 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時 `tsc` 必須 exit 0（Stop hook 會擋主 worktree）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、雙鎖寫法、Stop hook、授權改寫的既有測試）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭「授權改寫的既有測試」與「regression guard」兩段＋相關指令驗收（A：C7、C8；B：C7、C8；C：C6）。
3. **相關 spec 片段**：
   - A：`specs/pickleball-guide-page/spec.md` 的「Part 03 技術與實力進階內容」（含全部 Scenario）。
   - B：同上，加「首頁顯示含 Part 01～03 的完整匹克球指南」與 MODIFIED「拆檔結構符合 components / data / hooks 三層」。
   - C：`specs/player-roster/spec.md` 全文（MODIFIED「快速帶入強度分數」與 ADDED「新增參賽者時提示參考實力分級表」）。
4. **相關 design 片段**：
   - A：Decision「資料型別」與「內容稿」全文。
   - B：Decision「Part 03 放在 Part 02 之後…」「實力分級用單一份 grid 列表…」「該做／不該做用兩欄列表…」「擊球術語用卡片 grid」、內容稿的「段落標題」表、標語與 DUPR 說明原文、Risks 第三條（錨點落點）。
   - C：Decision「快速帶入改名，名稱一致性以測試綁住」「分級表提示只在新增模式顯示，以新分頁開啟」、Context 中 `match-rating` 的限制、Risks 第二條。
5. **既有介面與範本**（全文貼上）：
   - A：`nextjs-pickball/data/guide/kitchenMyths.ts`（資料檔範本）、`nextjs-pickball/data/guide/tocItems.test.ts`（測試範本）。
   - B：`components/guide/shared/Section.tsx`、`HighlightBox.tsx`、`TipCard.tsx`、`components/guide/StarterSection.tsx`、`components/guide/KitchenSection.tsx`（section 範本）、`components/guide/PartDivider.tsx`、`app/page.tsx`、`data/guide/tocItems.ts`、`data/guide/tocItems.test.ts`、任一既有 E2E spec 的檔頭（如 `tests/e2e/specs/quiz.spec.ts`，取 `trackConsoleIssues` 等慣例）、A 組產出的三個資料檔。
   - C：`components/matchmaker/PlayerForm.tsx`、`components/matchmaker/PlayerForm.test.tsx`、`tests/e2e/specs/player-roster.spec.ts`、`data/guide/skillLevels.ts`。
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-skills-and-levels-guide`（environment.md）。
   禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔 vitest：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：刪一則術語、對調兩則術語順序、某級分類名稱改字（如「初中階」→「中階」）、`5.5+` 改 `5.5`、某條「該做」複製成重複、在某說明加入未附中文的「Kitchen」；對照組：資料陣列改用 `as const` 宣告或調整物件屬性順序，須維持綠。
   - B：拿掉某 section 的 `id`、Part 03 移到 Part 02 之前、某條「該做」的圖示換成文字符號、分級列表加上固定寬度使 375px 溢出、tocItems 漏一項或順序對調；對照組：調整卡片間距 class，須維持綠。（E2E 變異只跑 chromium 單條，雙鎖。）
   - C：見 tasks 4.7 列出的四條；對照組：提示文字包一層 `<span>`，須維持綠。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔 vitest 輸出須含 `Test Files`。
d. Stage 2 Reviewer MUST 獨立再做 mutation，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（產品檔在 RED 前後內容相同；改寫的既有 it 確認 RED 前為舊標籤）；查核不過改標 regression guard。
f. **重負載雙鎖**：E2E、eslint 全套、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"`（每秒輪詢 mkdir 鎖 `/tmp/heavy-compute.lock`）→ `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；
   不得在 heavy.py 內再包 heavy.py；單檔 vitest 免鎖。
g. 單檔 E2E：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --workers=1 --project=<p> <spec 路徑> [-g <test 名稱>]`（雙鎖）。
   跑 E2E 前後用 `lsof -i :3005 -i :8787` ＋ `ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep` 清殘留，**只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`**。**E2E 失敗不得自行判定為雜訊**，證據上報。
h. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。**E2E SHALL NOT 使用 `waitForTimeout`**。
i. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
j. **SHALL NOT 新增任何 npm 相依**；SHALL NOT 改動 proposal Impact「不改」清單中的檔案、`openspec/specs/**`、`openspec/schemas/**`、`docs/prd.md`；SHALL NOT 修改共用元件（`components/guide/shared/**`）的介面。需要時回報 `BLOCKED`。
k. **既有 it／test 的名稱與斷言一律不得修改**，唯一例外為 test-plan 檔頭列出的授權改寫。
l. 介面文字不得含 emoji 或 ✓、✕、★（`app/emojiFree.test.ts` 會擋）；勾、叉一律用 `lucide-react` 的 `Check`／`X`。內容文字以 design「內容稿」逐字為準，用全形標點。
m. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，不寫 change 名稱、task 編號或審查流程。
n. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：資料檔、靜態 section 與表單提示都有現成範本可循，沒有時序或狀態邏輯；sonnet 足以勝任。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 2 次。
  - B 組的 375px 不溢出 E2E 在 GREEN 後仍紅，且無法以單一 class 調整解決。
  - E2E 在 GREEN 後仍紅且原因不明（例如新分頁事件或錨點捲動時序）。
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註。
  - [ ] 內容與 design「內容稿」逐字相同；Kitchen 用詞合規。
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 只含本組 tasks 列出的檔案與本 change artifact。
  - [ ] `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；改動檔 ESLint 0 errors。

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致。
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註。
  - [ ] 沒有做 spec 沒要求的事（例如加 quiz 題目、放圖片、標註出處、在編輯模式顯示提示、新增共用元件）。
  - [ ] 提示文案沒有宣稱強度分數等同分級或 DUPR；分級段標題沒有寫成「DUPR 等級」。
  - [ ] 「不改」清單中的檔案未改動。
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：版面在窄螢幕的可讀性、a11y（圖示 `aria-hidden`、視覺隱藏文字、連結 `rel`）與 mutation 守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組。
  - [ ] 新元件與既有 section 的樣式、色票（Tailwind palette 或 shadcn token）一致；沒有寫死色碼。
  - [ ] B 組：375px 與桌機截圖檢視版面；heading 階層（Section 的 h3、組標題 h4）合理。
  - [ ] C 組：提示與快速帶入按鈕的排版一致；連結可及名稱含「實力分級表」並告知另開分頁。
  - [ ] 魔法字串：TOC 標籤、段落標題、提示文案各只有一個來源。
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：三組分別由不同 Implementer 完成，需要一次看完整個 diff 檢查跨組一致性。
- **when**：§1～§5 全部勾完後一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 6.8 紀錄）：
  - [ ] 三個 section 元件的命名、結構、樣式一致；資料檔型別與 export 命名一致。
  - [ ] `RATING_PRESETS` 名稱、`skillLevels` 名稱、spec 三者一致；舊標籤在產品碼與測試中已清除（C6）。
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` ⊆ proposal Impact；主 spec、schemas、`docs/prd.md` 無任何改動。
  - [ ] C1～C10 的結果與 test-plan 一致；前端測試數與檔數＝基線＋8／＋3。
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 內容稿有疑似錯字或與原圖不符 → 不得自行改寫，記入 design.md Open Questions 由使用者裁定。
  - 既有 E2E 出現任何新失敗（特別是 `player-roster.spec.ts`、`user-data/roster-sync.spec.ts`、`user-data/account-switch.spec.ts` 中使用「新手 1.00」的流程）→ 證據上報 coordinator 裁定，不得自行改既有 spec。
  - 實作上發現必須改共用元件介面、新增相依或改 `match-rating` 相關行為才能達成 → 停止並升級（屬範圍變更）。

## 合併前流程（coordinator）

1. 全瀏覽器 gate：矩陣檔 `/tmp/cgate-add-skills-and-levels-guide.e2e` 由 coordinator 準備，執行 `/tmp/cgate2.sh add-skills-and-levels-guide`，結果寫進 tasks 6.7。
2. Final Code Review（opus）。
3. `/opsx:verify`：critical／warning／suggestion 全部處理完（逐項查證、修正並 commit）才進下一步。
4. `git merge --no-ff change/add-skills-and-levels-guide`（在 `main`）→ archive。**不 push**（push 即觸發正式站部署，由使用者決定）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
