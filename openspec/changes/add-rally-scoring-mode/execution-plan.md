<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: add-rally-scoring-mode

## Mode

`subagent-driven`

三組實作**依序**派工（B 組依賴 A 組的核心型別與規則，C 組依賴 B 組的畫面），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2、§3、§4、§7 | 核心欄位、落地得分規則、`SET_SCORING_MODE`；後端雲端保存測試 | `packages/pickball-core/src/scoreboard/{types,rules,reducer}.ts`、`nextjs-pickball/lib/scoreboard/{rules,reducer,storage}.test.ts`、`nextjs-pickball/hooks/useScoreboardStore.test.tsx`（只補 `m1Seed` 一行）、`hono-pickball/test/scoreboard-current.test.ts` |
| B | §5、§6 | 設定列、發球指示、名稱行、字幕、文案 | `nextjs-pickball/components/scoreboard/{ScoreboardSetup,TeamPanel,Scoreboard}.tsx`、`ScoreboardSetup.test.tsx`（新）、`TeamPanel.test.tsx`（新）、`ScoreboardSetup.en.test.tsx`、`TeamPanel.en.test.tsx`、`nextjs-pickball/lib/scoreboard/recording/captions.ts`、`captions.test.ts`、`nextjs-pickball/messages/{zh-TW,en}.json` |
| C | §8 | 撰寫 E2E（不執行） | `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`、`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；三組都過後由 Final Code Review 一次看完整個 diff。
§1、9.1～9.5 由 leader 自己執行；9.6～9.9 由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/add-rally-scoring-mode` 分支上進行。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明。
2. **test-plan.md** 該組對應段落全文（含檔頭說明）：A → 「計分規則 — 落地得分制」「計分方式設定與階段鎖定」「計分方式欄位的向後相容」「計分規則 — Traditional Side-Out（MODIFIED）」；B → 「計分方式的設定控制項」「落地得分制的發球指示與提示」「計分方式可見性」「落地得分制的英文呈現」的 unit 列與 `scoreboard-recording` 全段；C → 全部 e2e 列與「指令驗收」的 E2E 載入列。
3. **相關 spec 片段**：`specs/scoreboard/spec.md` 中該組對應的 Requirement 全文（對應關係同上）；B 另貼 `specs/scoreboard-recording/spec.md` 全文；C 貼 `specs/scoreboard/spec.md` 全文。
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、Decision D8、「既有測試檔變動清單」中屬於該組的列、Risks 全文。
   - A：Decision D1、D2、D3。
   - B：Decision D4、D5、D6、D7。
   - C：Decision D4（寬度估算）、D5、D7。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/src/scoreboard/types.ts`、同目錄 `rules.ts`、`reducer.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/scoreboard/rules.test.ts`、`reducer.test.ts`、`storage.test.ts`、`storage.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball/test/scoreboard-current.test.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/CLAUDE.md`。
   - B：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx`、`TeamPanel.tsx`、`ServeIndicator.tsx`、`Scoreboard.tsx`、`ScoreboardSetup.en.test.tsx`、`TeamPanel.en.test.tsx`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/scoreboard/recording/captions.ts`、`captions.test.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/messages/zh-TW.json` 與 `en.json` 的 `scoreboard` 區段；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/CLAUDE.md` 的 TDD 與多語系兩節。
   - C：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`、B 組完成後的 `ScoreboardSetup.tsx` 與 `TeamPanel.tsx`。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change（含 `add-round-scoring-mode`）、`docs/**`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-rally-scoring-mode`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **真紅燈要真的**：標「真紅燈」的 it 寫完後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗的 it 名稱與 failed／passed 數（預期見 tasks）；失敗原因必須是行為差異，不是語法或型別錯誤。regression guard 照實寫「加入即綠」。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
d. **每個 commit 都必須 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0**（主 repo 的 Stop hook 會擋）；RED 的寫法照 tasks 指定（未標型別的物件、`toMatchObject`、展開 props）。
e. 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 的定稿。既有 it／test 的名稱與斷言除 design「既有測試檔變動清單」所列外一律不改。發球得分制的行為與畫面文字不得改變。
f. commit 訊息用 Conventional Commits、繁體中文（`test:`、`feat:`、`refactor:`、`chore:`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
g. 編輯器診斷不可信，一律以 tsc 的 exit code 為準；A 組另跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck`。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。
h. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
i. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
j. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`playwright.config.ts`、`hono-pickball/src/**`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED`。
k. 使用者可見文字一律經翻譯檔（兩個語系同一個 key），元件內不寫死中文或英文；不得新增 `i18n/hardcoded-han-allowlist.ts` 的項目。
l. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：欄位、分支條件、文案與測試名稱都已在 design 與 test-plan 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 真紅燈的失敗數或失敗原因與 tasks 預期不同
  - GREEN 後出現 design 未列的 tsc 錯誤或既有測試轉紅
  - C 組：既有 E2E 的選取器或量測輔助函式無法直接沿用
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 的檔案 ⊆ 該組範圍
  - [ ] 每個真紅燈都有 shell 紅燈紀錄（失敗 it 名稱與數字）；每個 commit tsc exit 0
  - [ ] 既有 it 數量不減、斷言未改（清單所列除外）
  - [ ] A：side-out 分支一行未改；`settingsOf` 與 `MatchSettings` 同步
  - [ ] B：兩個翻譯檔 key 集合一致；元件內無寫死文字
  - [ ] C：只跑 `--list`，總數為 1.1 的值 ＋32

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、test-plan 與「既有測試檔變動清單」檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試，it／test 名稱與 delta「驗收」逐字相同
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實（失敗原因是行為差異）；regression guard 沒有被寫成真紅燈
  - [ ] 沒有做 spec 沒要求的事（例如加了換發提示、freeze、改了發球得分制的文字、動了綁定模式的畫面）
  - [ ] GREEN 只滿足 RED，沒有碰無關 Requirement
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷規則分流是否涵蓋 UNDO replay、型別收窄對呼叫端的連動、測試斷言的強度與版面量測的可靠性，最強模型最能抓到遺漏。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：落地得分制分支是不變式（`serverNumber` 1、`isFirstServiceOfGame` false）而非靠 UI 隱藏；`SET_SCORING_MODE` 的鎖定條件與 `SET_TARGET_SCORE` 一致；向後相容註解說明「為什麼」
  - [ ] B：Select 的無障礙名稱、`disabled`、`position="popper"`；名稱行條件用 if/else；`showServerNumber` 條件單一來源；字幕分支與 TeamPanel 條件一致
  - [ ] C：E2E 不寫死文案、不用固定等待；版面量測自行 `setViewportSize`
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號）
- **SHALL NOT**：重新爭論規格或 design 已定的取捨（例如不顯示換發提示、重用 `servingSingles`）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2～§8 勾完、9.1～9.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋design「既有測試檔變動清單」＋本 change 的 openspec 目錄；`hono-pickball/src`、主 spec、schemas、`docs/`、lockfile、`playwright.config.ts` 無改動
  - [ ] 三組之間命名一致（`scoringMode`、`sideOut`／`rally`、翻譯 key）；「是否顯示發球員編號」的條件在 TeamPanel 與 captions 兩處寫法一致
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` ＋32
  - [ ] delta spec 與實作一致；tasks 對真紅燈與 regression guard 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現現況與 design Context 不符，或清單外的檔案因型別而需要修改 → 停止回報 coordinator
  - 真紅燈沒有紅（或失敗數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 既有的逐字比對測試、零捲動或邊界餘量相關測試需要放寬才能通過 → 停止回報（範圍變更）
  - `/tmp/lock-fast.sh` 或 `/tmp/heavy-lock.sh` 不存在 → 停止回報，不得略過雙鎖

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
