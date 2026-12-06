<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: ui-small-fixes

## Mode

`subagent-driven`

三組實作**依序**派工（三組都改 `messages/*.json` 或共用 E2E 目錄，不並行），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 對話框關閉鈕：測試前置、`ui.dialog.close`、`dialog.tsx`、`CLIENT_NAMESPACES`、`dialog-close.spec.ts` | `components/ui/dialog.tsx`、`components/ui/dialog.test.tsx`、`messages/{zh-TW,en}.json`（只加 `ui`）、`i18n/client-namespaces.ts`、`i18n/client-namespaces.test.ts`、`i18n/client-namespaces-scoreboard.test.ts`、`components/scoreboard/GameOverDialog.test.tsx`、`components/scoreboard/GameOverDialog.en.test.tsx`、`tests/e2e/specs/scoreboard-binding.spec.ts`、`tests/e2e/user-data/round-sync.spec.ts`、`tests/e2e/i18n/dialog-close.spec.ts` |
| B | §3 | 對戰分配五頁的頁面標題 | `messages/{zh-TW,en}.json`（只加五個 `metaTitle`）、`i18n/page-metadata.ts`、`app/[locale]/matchmaker/layout.tsx`、`players/layout.tsx`（新）、`stats/layout.tsx`（新）、`history/page.tsx`、`data/page.tsx`、`app/[locale]/metadata.test.ts`、`app/[locale]/layout.metadata.test.ts`、`tests/e2e/i18n/metadata.spec.ts` |
| C | §4.1～4.2 | `/tour` 320 寬版面與 E2E | `components/tour/TourSkipButton.tsx`、`components/tour/stages/*.tsx`（六檔）、`tests/e2e/helpers/tour-narrow-layout.ts`（新）、`tests/e2e/specs/tour.spec.ts`、`tests/e2e/i18n/tour.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；三組都過後由 Final Code Review 一次看完整個 diff。
§1、§4.3（版面量測）、§5（文件）、§6.1～6.5 由 leader 自己執行；6.6（E2E gate）、6.7（preview 矩陣）、6.8（verify）、6.9（合併封存）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/ui-small-fixes` 分支上進行。
**真紅燈只在 design D9 標明的四列**（`dialog.test.tsx` 中文 it、兩個 `client-namespaces` 測試、`metadata.test.ts` 新 it）；其他列一律標 regression guard 或 E2E 驗收（合併前 gate），**不得偽造紅燈**。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、實作期間不執行 E2E、雙鎖、標註、範圍、授權改動的既有測試）。
2. **test-plan.md** 該組對應的 Requirement 段落全文（含檔頭說明）；B 組另附「指令驗收」表。
3. **相關 spec 片段**：
   - A：`specs/i18n/spec.md` 的「對話框關閉鈕的可及名稱依語系」全文，及 MODIFIED「client 元件只收到所需的 namespace」的本文與「登記的範圍」「計分板範圍含計分板與錄影的翻譯」兩個 Scenario。
   - B：`specs/i18n/spec.md` 的「對戰分配五頁各有依語系的頁面標題」全文；`specs/dev-workflow/spec.md` 全文。
   - C：`specs/tour-experience/spec.md` 全文。
4. **相關 design 片段**：
   - 共同：Context 首表、Goals、Non-Goals、「既有測試檔變動清單」中屬於該組的列、Risks 全文。
   - A：「對話框的使用者與翻譯範圍」、Decision D1、D2、D3、D9、「新增中英文案對照」的 `ui.dialog.close` 列。
   - B：Decision D4、D5、D8、D9、「新增中英文案對照」五個 `metaTitle` 列、「Context7 查證」。
   - C：「320 寬量測」「原型驗證」、Decision D6、D7、D9。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`nextjs-pickball/components/ui/dialog.tsx`、`nextjs-pickball/components/scoreboard/GameOverDialog.tsx`、兩個 GameOverDialog 測試檔、`nextjs-pickball/i18n/client-namespaces.ts`、`nextjs-pickball/tests/i18n-mock.ts`、`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`（`RALLY_US` 與既有寫法）、`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts` 第 202～227 行（開啟參賽者頁對話框的既有寫法）。
   - B：`nextjs-pickball/i18n/page-metadata.ts`、`nextjs-pickball/app/[locale]/tour/page.tsx`（`generateMetadata` 範本）、`nextjs-pickball/app/[locale]/matchmaker/layout.tsx`、`history/page.tsx`、`data/page.tsx`、`nextjs-pickball/app/[locale]/metadata.test.ts`、`layout.metadata.test.ts`、`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`。
   - C：`nextjs-pickball/components/tour/TourSkipButton.tsx`、`TourShell.tsx`、六個 stage 檔、`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`（`withContext`、`waitForTourHydrated`、375px test）、`nextjs-pickball/tests/e2e/specs/tour.spec.ts`。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`followup-runbook-f1-f4.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/ui-small-fixes`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；新增或改過的 E2E 只做載入檢查：tsc exit 0，加上 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`（記錄總數與各 project 數量）。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **紅燈要是真的**：RED 必須在 shell 實際看到失敗並把失敗摘要（失敗的 it 名稱與錯誤訊息一行）記入 tasks 紀錄；標 regression guard 的 task 照實寫「加入即綠」。**不得以改斷言、暫時拿掉 key 或 class 等方式偽造紅燈**。RED 與 GREEN 分開 commit，且必須在同一回合內接續完成（本 change 的 RED 不產生型別錯誤，RED commit 的 tsc 為 exit 0 屬正常，不代表 RED 寫錯）。
d. 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 的定稿：文案依「新增中英文案對照」、class 依 D6 表、測試改動依「既有測試檔變動清單」。test／it 名稱只能是 test-plan 列出的名稱；既有 test／it 名稱除 `client-namespaces-scoreboard.test.ts` 那一條外一律不改。
e. commit 訊息用 Conventional Commits、繁體中文（`test:`、`feat:`、`fix:`、`test(e2e):`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
f. 編輯器診斷不可信，一律以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。改動檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors（PostToolUse hook 也會逐檔 lint，被擋時先讀輸出）。
g. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔 vitest 不需鎖。
h. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
i. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`followup-runbook-f1-f4.md`、`playwright.config.ts`、`i18n/hardcoded-han-allowlist.ts`、後端與核心套件、範圍外的任何檔案。`messages/en.json` 不得含中日韓字元；兩個翻譯檔的 key 集合與 ICU 參數必須一致。需要時回報 `BLOCKED`。
j. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：三組的寫法與數值都已在 design 定稿（文案表、D6 class 表、測試變動清單），sonnet 足以照稿實作；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - C 組在 4.3 版面量測後需要調整 D6 數值（要在三個瀏覽器引擎間取捨）
  - RED 沒有如 test-plan 預期轉紅、或 GREEN 後出現 test-plan 未列的既有測試失敗
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 的產品與測試檔 ⊆ 該組範圍
  - [ ] RED 有 shell 失敗摘要；regression guard 照實標註
  - [ ] tsc exit 0；改動檔 ESLint 0 errors；該組相關單元測試檔全綠；`--list` 數量符合 environment.md 的預期增量
  - [ ] A：`dialog.tsx` 只有兩處文字來源與一行註解的差異（無 props、data-slot、class 變動）
  - [ ] B：五個 `metaTitle` 與 design 對照表逐字相同；兩個新 layout 呼叫 `setRequestLocale`；回傳值只有 `title`
  - [ ] C：`components/tour/` diff 只有新增 token，且全部以 `max-[375px]:` 開頭

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、文案表與 class 表檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 都有對應的測試或指令驗收，test／it 名稱與 test-plan 逐字相同
  - [ ] 沒有做 spec 沒要求的事（例如：A 組把 `ui` 登記到其他範圍、B 組加 description、C 組改 375px 以上的 token）
  - [ ] RED 對應正確的 Scenario，且確有 shell 失敗紀錄；regression guard 沒有被宣稱為紅燈
  - [ ] 中英文案與 design 對照表逐字相同；中文可見文字除新增項目外未改
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷 next-intl hook 在 shadcn 元件內的用法、server／client 邊界、metadata 合併語意、Tailwind 變體排序與 E2E 外框檢查的穩定性，最強模型最能抓到誤用。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：`useTranslations` 在兩個函式元件頂層呼叫；測試以頁尾範圍定位的 helper 不與既有工具重複；E2E 收集 console 的寫法與既有 spec 一致
  - [ ] B：`generateMetadata` 都在 server 檔；新 layout 不輸出多餘 DOM；`PageNamespace` 與五個 namespace 一致；`metadata.test.ts` 新陣列不與既有 `PAGE_CASES` 混用
  - [ ] C：`!` 只加在與 `max-md:` 同屬性的 token；helper 的外框檢查有容差、不用 `waitForTimeout`、以翻譯檔取名稱
  - [ ] 改動符合所在檔案既有格式（shadcn 檔為兩格空白縮排、無分號；其他檔 tab 縮排、雙引號）
- **SHALL NOT**：重新爭論規格或數值。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2～§5 勾完、6.1～6.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、允許清單無改動
  - [ ] 三組命名與寫法一致（例如兩處頁尾定位、兩條 320 test 共用 helper）；沒有跨組重複的邏輯
  - [ ] 單元測試數與 environment.md「完成後預期值」相同；`--list` 1027
  - [ ] delta spec 與實作一致；各 Requirement 本文 ≤ 500 字；`nextjs-pickball/CLAUDE.md` 與實作一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、原文或 Context7 結論與 design 不符 → 停止回報 coordinator，不得自行改寫 delta 或修法
  - 4.3 版面量測在任一引擎不過、且調整 `max-[375px]:` 數值兩輪仍不過 → 停止回報 coordinator
  - 需要動到 375px 以上的 token、範圍外檔案或允許清單 → 停止回報（範圍變更）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
