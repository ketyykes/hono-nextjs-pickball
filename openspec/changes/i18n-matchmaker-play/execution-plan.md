<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-matchmaker-play

## Mode

`subagent-driven`

本 change 分四組實作，依序各派一個全新的 Implementer，逐 task commit（RED 用 `test:`，GREEN 用 `feat:`）：

| 組 | tasks | 內容 | 主要檔案 |
|---|---|---|---|
| A | §2 | key 範式：回合 store 失敗改帶 `messageKey`、對戰頁翻譯、section-nav `labelKey` 與 `MatchmakerTabs` | `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`、`lib/matchmaker/round-store-failure.ts`、`app/[locale]/matchmaker/page.tsx`、`lib/matchmaker/section-nav.ts`、`components/matchmaker/MatchmakerTabs.tsx` |
| B | §3 | 對戰頁元件 | `RoundControls`、`CourtCard`、`ScoreEntry`、`PlayerTile`、`MatchStage`、`RestingPanel`、`RoundTimerBanner` |
| C | §4 | 實力分級英文模組與參賽者元件 | `data/guide/skillLevels.en.ts`、`PlayerForm`、`PlayerCard`、`PlayerList` |
| D | §5 | 收尾：namespace 登記、允許清單收窄與純呈現元件、E2E spec（只寫不跑）、`routing.spec.ts` 修正 | `i18n/client-namespaces.ts`、`i18n/hardcoded-han-allowlist.ts`、`page.tsx` 標題、`players/page.tsx`、`EmptyStage`、`EmptyMatches`、`EmptyRoster`、`ResetRosterDialog`、`tests/e2e/i18n/*` |

**審查與分工**

- 每組完成後跑 Stage 1 → Stage 2。四組都完成後，再由 Final Code Review 一次看完整個 diff。
- leader 自己執行 §1、§6、§7.1～7.5。
- coordinator 在合併前執行 7.6（preview 矩陣與全瀏覽器 gate）。

**執行順序與限制**

- **不用 git worktree**：在主 repo 的 `change/i18n-matchmaker-play` 分支上依序進行，**不可並行**（共用同一個工作樹）。
- 順序 A → B → C → D。B、C 互不依賴，但共用工作樹與兩份翻譯檔，仍依序執行。D 依賴前三組全部完成，因為允許清單收窄後，任何未翻的檔都會讓 `hardcodedHan` 轉紅。
- **翻譯檔由各組追加**：每組只新增自己負責的 key，zh 與 en 同一個 commit 加入。`messages.test.ts` 的 key 集合一致檢查在每組結束時 MUST 綠。
- **RED 與 GREEN 必須在同一個任務內連續完成**：新測試檔匯入尚不存在的符號時，RED 是型別錯誤。組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0（Stop hook 會擋主 worktree）。
- **實作期間不執行 E2E**：D 組的 5.5、5.6 只寫 spec，跑 tsc 與 `playwright test --list`，不得執行 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明：TDD 規則、實作期間不執行 E2E、雙鎖、`.next` 清除、Stop hook、標註、範圍、授權改動。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭說明：
   - A：
     - `round-lifecycle` 整節（8 列，前五列為既有 regression guard／E2E）。
     - `i18n`「對戰分配區段的邏輯模組只回傳翻譯 key」整節（2 列）。
     - `match-stage`「對戰頁與區段導覽依語系呈現」前兩列。
   - B：
     - `match-stage`「本輪設定控制項依語系呈現」「場地卡依語系呈現」「休息名單與計時提示依語系呈現」三節。
   - C：
     - `i18n`「實力分級的英文資料模組與中文版結構一致」整節。
     - `player-roster`「參賽者頁依語系呈現」前兩列。
     - `player-roster`「參賽者表單依語系呈現」前四列。
     - `player-roster`「英文快速帶入名稱與英文實力分級表一致」整節。
   - D：
     - `i18n`「client 元件只收到所需的 namespace（MODIFIED）」整節。
     - `i18n`「對戰頁與參賽者頁不在寫死漢字的允許清單內」整節。
     - 所有 Tier 為 e2e 的列。
     - 「指令驗收」表。
3. **相關 spec 片段**：貼 `specs/<capability>/spec.md` 的對應 Requirement，含全部 Scenario。
   - A：`round-lifecycle` 全文、`i18n`「對戰分配區段的邏輯模組只回傳翻譯 key」、`match-stage`「對戰頁與區段導覽依語系呈現」。
   - B：`match-stage` 其餘四條。
   - C：`player-roster` 全文、`i18n`「實力分級的英文資料模組與中文版結構一致」。
   - D：`i18n` 全文（含 MODIFIED，以 1.2 重寫後的版本為準），以及各 capability 中驗收為 E2E 的 Scenario。
4. **相關 design 片段**：
   - 全組都要貼的段落：
     - Context（含盤點表）、Goals、Non-Goals。
     - 「英文文案」中與本組相關的 namespace 表。zh 欄為搬移前的字面量，en 欄逐字為準。
     - 「新譯名」全文。
     - 「既有測試檔變動清單」全文。
     - Risks 全文。
   - A：
     - Decision「hooks 自組的失敗改帶 `messageKey`，型別以同名別名放寬」，含程式碼片段。
     - Decision「section-nav 回傳 `labelKey`」。
     - Decision「namespace 切法」中的 `roundStore`、`matchmakerNav` 兩列。
   - B：
     - Decision「元件不再匯入 `labels.ts` 的中文標籤」。
     - Decision「目標分數鎖定原因改取本棒的翻譯 key」。
     - Decision「英文單複數與插值」。
     - Decision「格式化不引入 `useFormatter`」。
     - Decision「namespace 切法」中的 `matchmakerLabels`、`matchStage` 兩列。
   - C：
     - Decision「分級表提示用 `t.rich`」。
     - Decision「實力分級英文資料模組的形狀」。
     - Decision「英文單複數與插值」。
     - Decision「namespace 切法」中的 `players`、`matchmakerLabels` 兩列。
   - D：
     - Decision「namespace 切法」全文。
     - Decision「允許清單的最終狀態」。
     - 「跨棒協調」表。
     - Open Questions 1～5 的結案結論（Wave 3 裁定）。
5. **既有介面與範本**（全文貼上）：
   - A：
     - `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`，以及兩者的 `.test.tsx`。
     - `app/[locale]/matchmaker/page.tsx`、`page.errors.test.tsx`。
     - `components/matchmaker/RoundControls.tsx` 的 props 段。
     - `lib/matchmaker/section-nav.ts`、`section-nav.test.ts`、`components/matchmaker/MatchmakerTabs.tsx`。
     - 範本：`lib/sync/sync-status.ts`、`lib/sync/sync-status.keys.test.ts`、`tests/zh-text/sync-status.ts`。
     - `i18n/describe-error.ts`、`tests/i18n-mock.ts`、`tests/cjk.ts`、`messages/{zh-TW,en}.json`。
   - B：
     - 七個元件全文，以及 `CourtCard.test.tsx`、`RoundControls.test.tsx`、`RestingPanel.test.tsx`、`RoundTimerBanner.test.tsx`（作為 en 測試的寫法範本，不得修改）。
     - `packages/pickball-core/src/matchmaker/labels.ts`（只讀）。
     - `lib/matchmaker/scoreboard-binding.ts` 的 `isTargetScoreLocked`（只讀）。
     - `tests/i18n-mock.ts`、`messages/*.json`。
   - C：
     - `data/guide/skillLevels.ts`、`skillLevels.test.ts`。
     - `components/matchmaker/PlayerForm.tsx`、`PlayerForm.test.tsx`、`PlayerCard.tsx`、`PlayerList.tsx`。
     - 範本：runbook「Wave 3 交叉檢查與裁定」的長篇資料雙語化條目與術語表「Kitchen 全稱規則」，由 leader 摘錄。
     - `tests/cjk.ts`、`messages/*.json`。
   - D：
     - `i18n/client-namespaces.ts`、`.test.ts`。
     - `i18n/hardcoded-han-allowlist.ts`、`hardcodedHan.test.ts`、`hardcoded-han-core.test.ts`（範本）。
     - `app/[locale]/matchmaker/layout.tsx`、`page.tsx`、`players/page.tsx`。
     - 四個純呈現元件。
     - E2E 部分：`tests/e2e/i18n/{core-errors,sync,routing}.spec.ts`、`tests/e2e/specs/match-stage.spec.ts`（種資料寫法）、`playwright.config.ts`、`lib/matchmaker/storage-keys.ts`。
6. **「不給你」清單**：
   - 其他組的 task、與本組無關的 capability spec、overview.md、過去 change 的 artifact。
   - `openspec/changes/` 下其他進行中的 change。
   - `i18n-runbook-l1-l9.md`：leader 依需要摘錄術語表與硬規則。
   - 缺 context 時回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-matchmaker-play`（見 environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。
   - 單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`。
   - **`--run` 前不可加 `--`**。
   - **不要用 `pnpm --dir <root> --filter ./<ws>`**：cwd 不在 root 時會 "No projects matched" 且 exit 0。

b. Implementer 交件前 MUST 自跑 mutation，並列出「幾次／改什麼／是否轉紅」。各組必做的變異如下。

   **A 組**
   - 本機 store 某一處 `messageKey` 改成 `cloudNotReady`。
   - 雲端 store 的 `rosterNotReady` 與 `submitInProgress` 對調。
   - 某個失敗多帶一個 `message: ""`（「沒有 message 欄位」應轉紅）。
   - page 的 `describeRoundFailure` 改為一律 `describeError`。
   - page 的判斷改成 `result.messageKey !== undefined`，而原本是 `"messageKey" in`（對照：應維持綠）。
   - section-nav 某個 `labelKey` 對調。
   - `MatchmakerTabs` 的 `aria-label` 改回寫死。
   - `tests/zh-text/section-nav.ts` 改讀 `en`（既有三個 it 應轉紅）。

   **B 組**
   - `RoundControls`：
     - 計時選項的 `minutes` 傳成字串。
     - 人數不足的 `format` 固定傳 `"doubles"`。
     - 目標分數鎖定原因改回 `lockResult.reason`（en 應轉紅）。
   - `CourtCard`：
     - `team.teamA` 與 `team.teamB` 對調。
     - 組成 `mens` 與 `womens` 對調。
     - 換人可及名稱漏掉無可換之人。
   - `PlayerTile`：
     - `rating` 改傳數字（`3.00` 會變 `3`，中文既有測試應轉紅）。
   - `RestingPanel`：
     - 兩種空名單文案對調。
     - `count` 傳成字串。
   - `RoundTimerBanner`：
     - 改回匯入 `ROUND_TIMER_EXPIRED_MESSAGE`。

   **C 組**
   - `skillLevelsEn`：
     - 少一筆。
     - 某筆 level 改值。
     - 某筆 name 留一個中文字。
     - 改為以值匯入 `./skillLevels`。
   - `players.form.presetSemiPro` 改成與 `skillLevelsEn` 不同的名稱。
   - `levelsHint` 拿掉 `<srOnly>` 標籤（中文既有連結名稱斷言應轉紅）。
   - `PlayerList` 的 `{name}` 不傳。
   - `PlayerCard` 的 `bringBack` 與 `sitOut` 對調。

   **D 組**
   - `CLIENT_NAMESPACES.matchmaker`：
     - 漏 `roundStore`。
     - 順序調換。
     - 拿掉 `sync`。
   - 允許清單：
     - 加回 `components/matchmaker/` 目錄項目。
     - `round-storage.ts` 的 `removeIn` 改為 `"i18n-matchmaker-data"`。
     - 刪掉 `scoreboard-binding.ts` 的永久逐檔項目（新 it 與既有 `hardcodedHan` 皆應轉紅）。
     - 漏列 L6 的某個逐檔項目（既有 `hardcodedHan` 應轉紅）。
     - 多列一個本棒已翻完的檔（過期檢查應轉紅）。

   **對照組**（各組自選一項，須維持綠）：調整 JSON key 順序、抽出區域變數。

c. mutation harness 三重落地檢查：
   - `src.count(old) == 1`。
   - 替換後 `new != old`。
   - `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出。

   每次變異後還原，並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。

d. Stage 2 Reviewer MUST 獨立再做 mutation，逐分支、逐欄位機械盤點，不採信 Implementer 自述。
   - 若 mutation 被權限分類器拒絕，改在 `/tmp` 以 `git archive` 副本進行。
   - 副本的 `node_modules` 要 `cp -RP`，並確認 `@pickball/core` 的 realpath 落在副本內。

e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗：
   - 新測試檔在 RED 之前不存在。
   - 產品檔在 RED 前後內容相同。
   - 既有測試檔的 RED commit 只含 design「既有測試檔變動清單」對應項的改動。
   查核不過就改標 regression guard。**嚴禁改斷言偽造紅燈**。

f. **重負載雙鎖**：全套 eslint、全套 vitest、build 一律照下列順序執行：
   1. `/tmp/lock-fast.sh nextjspickball "<說明>"`
   2. 取鎖後以 `uptime` 確認 load < 20
   3. `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>`
   4. `/tmp/heavy-lock.sh release nextjspickball`

   不得在 heavy.py 內再包 heavy.py。單檔測試免鎖。

g. **實作期間不執行 E2E**：
   - 任何角色都不跑 `playwright test`。
   - E2E spec 只做 tsc 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`。
   - 清殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，**禁止 `pkill -f`**。
   - E2E spec SHALL NOT 使用 `waitForTimeout`。
   - E2E 種的球員姓名一律用英文，以免干擾「不含中日韓字元」斷言。

h. **`.next` 清除**：每次 build 前先停 dev server，再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。

i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`、`it`、`expect`、`vi`、`beforeEach`、`afterEach`。

j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put），只允許 `--local`、`--dry-run`。**測試帳密不得寫進任何會被 commit 的檔案或 commit 訊息**。

k. **不得新增或升級任何相依**。以下路徑不得改動：
   - `openspec/specs/**`、`openspec/schemas/**`、`openspec/changes/` 下其他 change、`docs/**`、`i18n-runbook-l1-l9.md`。
   - `packages/pickball-core/**`：`labels.ts` 不改。
   - `lib/matchmaker/scoreboard-binding.ts`：本棒不改（Wave 3 裁定：佔位常數由 L4 處理，`TARGET_SCORE_LOCKED_REASON` 與 `reason` 保留，只在允許清單列為永久逐檔項目）。
   - `data/guide/skillLevels.ts`、`components/guide/**`：屬 L7。
   - L6 範圍的元件與 `lib/matchmaker/*`：本棒只改 `section-nav.ts`，並新增 `round-store-failure.ts`。

   需要改動時回報 `BLOCKED`。

l. **既有測試檔只允許改 design「既有測試檔變動清單」的 7 項**（第 7 項為第 1 輪 verify 授權追加），且各項只能做表內描述的改動。
   - 既有 it／test 的名稱一律不得修改，唯一的例外是第 1 項。
   - 中文文案逐字不變：`zh-TW.json` 的值與 `git show main:<原檔>` 的字面量相同；帶參數者渲染後相同。
   - 英文以 design「英文文案」表逐字為準。
   - 介面文字不得含 emoji。

m. next-intl 只能在 React 元件與 `i18n/` 基礎建設內使用。`lib/**`、`hooks/**`、`@pickball/core` 不得匯入 next-intl。`tests/i18n-mock.ts` 不得匯入 `"next-intl"`。

n. Commit 用 Conventional Commits、繁體中文。**commit 訊息不得加任何 attribution／footer 行**：不加 Claude-Session、Generated、Co-Authored-By。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。

o. **本批（雙語系）硬規則與術語表**：runbook「本批（雙語系）硬規則——原樣寫進每一張派工單」十條與「術語表」整段，由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同），另附 design「新譯名」一節。表內沒有的新術語回報 leader，不得自行定譯名。

p. 派出 subagent 之後不可結束回合。脈絡將盡時，在派下一組**之前**乾淨停止，把狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`，也不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每組都有明確範本可循：L2 的 key 範式、L3 的 `page.errors.test.tsx` 替身、既有中文元件測試，以及翻譯表逐字給定。sonnet 足以勝任。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）。
  - A 組的同名型別別名無法讓既有 `useRoundStore.test.tsx` 只改 import 就過 tsc，或 `"messageKey" in result` 的型別收窄失敗且原因不明。
  - C 組的 `t.rich` 巢狀標籤在測試替身（`createTranslator`）下渲染結果與 DOM 期望不符，或 `icuArgumentNames` 誤判標籤。
  - D 組登記新 namespace 後 build 路由表出現非預期的 ƒ。
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] `zh-TW.json` 新值與搬移前字面量逐字相同（以 `git show main:<原檔>` 對照）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案
  - [ ] `pnpm -r exec tsc --noEmit` exit 0；改動的前端檔 ESLint 0 errors；`messages/messages.test.ts` 綠

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：工作是對照 Scenario 與測試名稱、檢查是否越界、逐條核對譯文與中文字面量，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上時回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確的 Scenario，且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事。越界的例子：
    - 改 `labels.ts`、`scoreboard-binding.ts`、L6 元件。
    - 建 `getSkillLevels`。
    - 設 `timeZone`、用 `useFormatter`。
    - 把 page 改成 server 外框。
    - 把 hook 訊息放進 `errors`。
  - [ ] 既有測試檔的變動 ⊆ design 清單 7 項（第 7 項為第 1 輪 verify 授權追加），且各項只改表內所述
  - [ ] 英文譯文與 design「英文文案」表、術語表、「新譯名」一致；`en` 與 `zh-TW` 的 key 集合與 ICU 參數一致；zh 值與原字面量逐字相同
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需要最強判斷力的項目：
  - 同名型別別名與聯集收窄。
  - ICU plural、select 與 `t.rich` 的正確性。
  - mutation 守門強度。
  - 元件層翻譯有沒有留下拼句或殘留的 `labels.ts` 匯入。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立做 mutation（b～d），含對照組
  - [ ] hooks 失敗沒有殘留 `message`；`describeRoundFailure` 只有一個呼叫點模式；`roundStore` 的 key 型別只有 `RoundStoreMessageKey` 一個來源
  - [ ] 元件沒有以字串相加拼句；ICU 參數只放語言中立值或元件已翻好的標籤；強度以字串傳入
  - [ ] `lib/**`、`hooks/**` 未匯入 next-intl；`messages/` 只以 `import type` 推導
  - [ ] 英文測試的期望值來自 `en.json`，不是寫死的英文字面量
- **SHALL NOT**：重新爭論規格。風格分歧時以既有 codebase 風格為準。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：四組橫跨 hooks、兩個頁面、十幾個元件、翻譯檔與允許清單，需要一次看完整個 diff。重點是確認 L6 會沿用的 `matchmakerLabels` 與 hooks 範式前後一致。
- **when**：§1～§6 全部勾完後執行一次。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 7.5 紀錄）：
  - [ ] 同一個中文標籤只對應一個 key（例如「取消」在 `players.form`、`players.list`、`players.reset` 各一份，屬刻意分屬不同元件，但不得有兩個 namespace 都定義隊名或性別）
  - [ ] `matchmakerLabels` 的 key 命名可直接給 L6 沿用；`nextjs-pickball/CLAUDE.md` 已記載
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、lockfile、`packages/` 皆無改動
  - [ ] 前端單元測試檔數＝基線＋13（apply 期 C 組追加 `PlayerRoster.zh.test.tsx`）、i18n project E2E＝基線＋7（見 tasks 7.2、7.5）；既有測試檔只動 design 清單的 7 項（第 7 項為第 1 輪 verify 授權追加）
- **SHALL NOT**：重審單一 task 的細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 前後判斷不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 以既有 codebase 風格為準。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 L4 尚未合併封存，或 L6、L7、L8 任一已先合併（違反 Wave 3 裁定的順序 L4 → L5 → L6 → L7 → L8 → L9）→ 停止並回報 coordinator。L4 合併後的檔案形狀與 design「跨棒協調」表不符時，同樣停止回報，不得自行裁決。檔案形狀指：`client-namespaces.ts` 與兩個 client namespace 測試檔、允許清單、`scoreboard-binding.ts`、`skillLevels` 相關檔、主 spec 的「client 元件只收到所需的 namespace」。
  - 1.3 查證結果與 design 不同 → 停止並回報 coordinator。查證項目：`t.rich` 巢狀標籤、ICU plural／select 的渲染、`icuArgumentNames` 對標籤的處理。
  - 需要修改「既有測試檔變動清單」以外的既有測試才能綠 → 停止回報，屬範圍變更。
  - 發現必須改 `labels.ts`、`scoreboard-binding.ts`、L6／L7 檔案或新增相依才能達成 → 停止並升級。

## 合併前流程（coordinator）

1. 獨立驗證（runbook「標準流程」4，不含 E2E）。
2. Final Code Review（opus）。
3. `/opsx:verify`：critical、warning、suggestion 全部處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`）。
4. 在最終 HEAD 跑 preview curl 矩陣與全瀏覽器 gate（tasks 7.6，整棒唯一一次 E2E）。
5. 在 `main` 上 `git merge --no-ff change/i18n-matchmaker-play` → archive。**不 push**。

## Model selection principle

用能勝任該角色的最弱模型：Implementer 下限 `sonnet`，Stage 1 用 `sonnet`，Stage 2 與 Final 用 `opus`。**任何情況都不得使用 `fable`，也不使用 `haiku`**。每次 Agent 呼叫都明確帶 `model`。
