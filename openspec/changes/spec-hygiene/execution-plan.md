<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: spec-hygiene

## Mode

`subagent-driven`

本 change **沒有實作工作**：delta 已在 propose 定稿，apply 只做核對與驗收指令（tasks §1、§2），由 leader 自己執行。**不派 Implementer**。
審查照常：§2 指令驗收完成後派一次 Spec Reviewer（Stage 1）核對 delta 與主 spec；Stage 2 不適用（沒有程式碼）；最後派一次 Final Code Reviewer 看整個分支 diff。
§3（程式碼樹比對取代 E2E gate、preview、verify、合併封存）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/spec-hygiene` 分支上進行。
**本 change 沒有 TDD**（design D6）：tasks 一律標「驗收（指令）」或「不適用 TDD」，**不得偽造紅燈**；不跑 `pnpm test`、E2E 或 dev server。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md** 檔頭說明全文與該角色要核對的 task 全文（Stage 1：§2 全部；Final：§1、§2 全部及其紀錄）。
2. **test-plan.md** 全文（篇幅小，全部給）。
3. **spec 片段**：本 change `specs/site-navbar/spec.md`、`specs/backend-database/spec.md`、`specs/player-roster/spec.md`、`specs/i18n/spec.md` 全文，以及要比對的主 spec 路徑（`/Users/m2_24gb/Desktop/project/nextjs-pickball/openspec/specs/{site-navbar,backend-database,player-roster,i18n}/spec.md`，以 Read 讀對應 Requirement 整段）。
4. **design 片段**：Context 表、Goals、Non-Goals、Decision D1～D7、Risks 全文。
5. **不給你**清單：其他 capability spec、過去 change 的 artifact、`docs/**`、`followup-runbook-f1-f4.md`、overview.md、proposal.md 以外的 `openspec/changes/` 內容。缺 context 回報 `NEEDS_CONTEXT`。
6. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/spec-hygiene`（environment.md）。審查員**唯讀**：不得編輯任何檔案、不得 commit、禁止 `git worktree add`、切換分支、`git merge`、`git push`；**不得在主 repo 執行 `openspec archive`**（預演一律在 `/tmp` 的 APFS 複本，用完刪除）。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. 指令一律用絕對路徑（`git -C <repo>`）；openspec 指令從 repo root 執行並帶 `DO_NOT_TRACK=1`。
b. 不跑 `pnpm test`、`playwright test`、dev server、build；本 change 沒有程式碼。
c. 不得以任何 mutation 方式製造或宣稱紅燈。
d. 不得改動 `openspec/specs/**`、`openspec/schemas/**`、`docs/**`、`followup-runbook-f1-f4.md` 與任何程式碼、測試檔。
e. 稽核重複標題**不要用 `sort | uniq -d`**，改用 root `CLAUDE.md` 的 python 計數法。
f. 回報以繁體中文（台灣用語）；結論為 PASS／FAIL，FAIL 附必修項與證據（指令與輸出）。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **本 change 不派工**：沒有程式碼或測試要寫，delta 已在 propose 定稿；§1、§2 由 leader 執行。若 §2 核對發現 delta 與 design 不符，停止回報 coordinator，不派 Implementer 修 delta。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**：不適用

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：逐行比對 delta 與主 spec、確認只改目標字句，屬中等判斷的機械核對。
- **required first action**：覆述收到的 delta 檔與 design Decision 標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 四個 MODIFIED／ADDED 區塊與主 spec 原 Requirement 整段相同，差異恰為 design D1、D3、D4、D5 定稿的一行（各 1 行）
  - [ ] `backend-database`、`player-roster` 的 RENAMED 暫名、REMOVED 暫名、ADDED 原名三者一致；REMOVED 附 Reason 與 Migration
  - [ ] change 層級 strict 0 ERROR，WARNING 恰為 design D4 記錄的 1 個
  - [ ] 新 Scenario 標題反映 THEN 的內容，且與同 Requirement 其他 Scenario 標題不重複；被改名的 Scenario 所引用的 it 名稱未變
  - [ ] tasks §2 的指令紀錄與自行重跑結果相同（validate、字數、diff 範圍、預演結果）
  - [ ] 沒有 design 未列的改動（例如順手改第 232、320 行或 i18n Scenario）
- **SHALL NOT**：評論措辭風格或重新爭論 design 已定的取捨。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **本 change 不派工**：沒有程式碼可審；措辭與結構的整體檢查併入 Final。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§1、§2 勾完並 commit 後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含 `openspec/changes/spec-hygiene/`
  - [ ] proposal、design、test-plan、tasks 對三項（四份 spec）與 D4 strict 例外的描述彼此一致，字數與 `openspec show` 實測相同
  - [ ] 在 `/tmp` APFS 複本自行重跑一次 archive 預演：archive 成功、四份主 spec 無重複、`validate --specs --strict` 0 ERROR／WARNING 164；跑完刪除複本
  - [ ] design Open Questions 1 的選項敘述與實測證據可供 coordinator 直接裁決
- **SHALL NOT**：重審 Stage 1 已逐行核對的細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → 升級給 coordinator（本 change 沒有 Implementer 可升級）。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- 風格分歧 → 既有 spec 寫法勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.1 發現 `main` 在分支起點後動到 `openspec/specs/{site-navbar,backend-database,player-roster,i18n}` → 停止回報 coordinator（delta 須重新自主 spec 複製）
  - `openspec validate spec-hygiene --strict` 出現 ERROR 或 D4 以外的 WARNING、預演 archive 失敗或 WARNING > 164 → 停止回報，不得自行改寫 delta

## Model selection principle

用能勝任該角色的最弱模型；審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
