<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: route-view-transition

## Mode

`subagent-driven`

實作只有一組（A 組，§2），由一個全新 Implementer 連續完成 RED → GREEN → REFACTOR；完成後跑 Stage 1 → Stage 2，再由 Final Code Review 看完整 diff。

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 新 E2E helper 與兩個 spec（真紅燈）；外殼 `<ViewTransition>` 加 `update` 對應；更正兩處過時註解 | `nextjs-pickball/tests/e2e/helpers/view-transition-probe.ts`、`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`、`nextjs-pickball/tests/e2e/i18n/route-view-transition.spec.ts`（皆新增）；`nextjs-pickball/app/site-document.tsx`、`nextjs-pickball/app/globals.css`（只改第 158～163 行註解）、`nextjs-pickball/components/tour/TourSkipButton.tsx`（只改第 7～9 行註解） |

§1（對齊與查證）、3.1～3.5 由 leader 自己執行；3.6（E2E gate 與中文可見文字比對）、3.7（preview，**必跑**）、3.8（verify）、3.9（合併封存）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/route-view-transition` 分支上進行。
**本 change 的紅燈是 E2E**（design D6）：2.1 必須在未修正的 HEAD 上實跑兩個新 spec，看到 6 failed／1 passed 並記下；「瀏覽器上一頁不播放過場」照實標 regression guard。**不得偽造紅燈**。
**E2E 限定例外**：只有 2.1、2.2 可跑這兩個新 spec（chromium、i18n project，雙鎖）；任何角色都不跑其他 E2E 或全套。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、E2E 限定例外、雙鎖、標註、範圍、授權改動的既有測試）。
2. **test-plan.md** 全文。
3. **相關 spec 片段**：`specs/tour-experience/spec.md` 與 `specs/site-navbar/spec.md` 全文。
4. **相關 design 片段**：Context、「查證依據」、Decision D1、D2、D4、D5、D6、「既有測試檔變動清單」、Risks。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/app/site-document.tsx`（全檔）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/app/globals.css`（第 155～218 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/tour/TourSkipButton.tsx`、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/tour/stages/ClosingStage.tsx`（第 85～140 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/layout/SiteNavbar.tsx`（第 55～100 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/specs/tour.spec.ts`（全檔，E2E 寫法與匯入翻譯檔的方式）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/i18n/tour.spec.ts`（第 1～80 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/helpers/tour-narrow-layout.ts`（helper 檔頭與格式範本）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/playwright.config.ts`。
6. **「不給你」清單**：overview.md、execution-plan 以外的其他 change artifact、`openspec/changes/` 下其他 change、其他 capability spec、`docs/**`、`followup-runbook-f1-f4.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/route-view-transition`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。
b. **E2E 限定例外**：只在 2.1、2.2 以雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test tests/e2e/specs/route-view-transition.spec.ts --project=chromium` 與 `… exec playwright test tests/e2e/i18n/route-view-transition.spec.ts --project=i18n`；跑前跑後依 runbook 教訓 24 清殘留 server（只 kill cwd 在本 repo 的 PID，`lsof -a -p <pid> -d cwd -Fn`），**禁止 `pkill -f`**；**不得跑其他 E2E、其他 project 或全套**。其餘時間只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。
c. **真紅燈要真的**：2.1 寫完測試後在**未修正**的 HEAD 上實跑，在 shell 看到失敗再 commit；紀錄寫下每條 test 的結果與 failed／passed 數（預期 specs 5 failed／1 passed、i18n 1 failed），失敗訊息必須是「3 次嘗試皆未啟動 view transition」這類 helper 的判定訊息，不是逾時、選擇器或型別錯誤。**不得以暫時拿掉或加回 `update`、改斷言等 mutation 方式製造或宣稱紅燈**。
d. 改動 MUST 落在該組「範圍」欄的檔案內；`globals.css` 與 `TourSkipButton.tsx` **只改註解**，CSS 規則與程式邏輯一字不改；`site-document.tsx` 只加 `update` prop 並改該處註解，`enter`、`exit`、`default="none"` 不動。既有測試檔零修改。helper 與 spec 的行為逐條照 design D5（探針、方向判定、`MAX_ATTEMPTS = 3`、`vt-attempts` annotation、支援偵測、不使用 `waitForTimeout`）；test 名稱與 delta「驗收」行逐字相同；文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`。
e. commit 訊息用 Conventional Commits、繁體中文（`test:`、`fix:`、`refactor:`、`chore:`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
f. 編輯器診斷不可信，一律以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準；**每個 commit 都必須 tsc exit 0**。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。
g. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server、E2E）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。
h. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
i. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`followup-runbook-f1-f4.md`、`playwright.config.ts`、`next.config.ts`、既有測試檔、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED`。
j. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：修法只有一個 prop，探針的每條行為與預期紅綠數字都已在 design 定稿並經 propose 實測；sonnet 足以照稿實作。使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 2.1 的失敗數或失敗原因與預期不同（例如逾時、讀不到 `--slide-offset`）
  - 2.2 GREEN 後 chromium 單檔仍有 test 用完 3 次嘗試，或 annotation 的嘗試次數普遍大於 1
- **self-review checklist**（結果記入 2.3 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- nextjs-pickball` 的檔案恰為範圍欄 6 檔
  - [ ] 2.1 有 shell 紅燈紀錄（每條 test 結果、failed／passed 數與失敗訊息）；GREEN 只改 `site-document.tsx`
  - [ ] `globals.css`、`TourSkipButton.tsx` 的 diff 只在註解行
  - [ ] helper 沒有 `waitForTimeout`；test 名稱與 delta「驗收」行逐字相同；`--list` 為 1058 tests in 53 files
  - [ ] 每個 commit tsc exit 0；改動的 `.ts`／`.tsx` 檔 ESLint 0 errors；跑完 E2E 後無殘留 server

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、test-plan 與 design D5 檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 每個 Scenario 與 test-plan 列都有對應 test，test 名稱與 delta「驗收」逐字相同
  - [ ] RED 紀錄真實：在未修正的 HEAD 上跑、失敗原因是「沒有 view transition」，regression guard 照實標註
  - [ ] 探針的方向判定與 design D5 一致（types、new／old 的 offset 正負、reduced motion 的 duration 與 delay）
  - [ ] GREEN 只加 `update` prop；沒有改呼叫端、`next.config.ts`、CSS 規則或既有測試
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷探針能否在五個瀏覽器穩定運作（`ready` reject、`getComputedStyle` 偽元素、hydration 等待、重試邏輯不會把方向錯誤吞掉），最強模型最能抓到時序與邊界問題。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] 重試只吸收「沒有紀錄」的漏播；方向相反立即失敗；三次皆落空的訊息列出每次紀錄
  - [ ] 「瀏覽器上一頁不播放過場」只在目的頁內容可見後檢查、單次不重試，不會因時序假綠
  - [ ] 不支援 View Transition 時 skip 的條件正確、理由字串清楚；沒有 `waitForTimeout`
  - [ ] 改動符合所在檔案既有格式（E2E 與 helper：tab、雙引號、分號；`site-document.tsx`：兩格空白）
- **SHALL NOT**：重新爭論 design 已定的取捨（例如 dev 漏播用重試處理、不改呼叫端）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2 勾完、3.1～3.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、`next.config.ts`、既有測試檔無改動
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同（不變）；`--list` 1058 tests in 53 files
  - [ ] 路由表與 V2 紀錄相同（3.4）；404 與兩語系的既有 spec 未被修改
  - [ ] delta spec 與實作一致；四條 delta Requirement 本文 ≤ 500 字；tasks 對真紅燈與 regression guard 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、原文或主 spec 與 design 不符 → 停止回報 coordinator，不得自行改寫 delta
  - 2.1 沒有紅燈（或紅燈數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 2.2 後 chromium 單檔有 test 三次皆落空，或出現方向相反的紀錄 → 停止回報（可能是 design D4 以外的新問題）
  - 需要改呼叫端、`next.config.ts`、CSS 規則或既有測試 → 停止回報（範圍變更）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
