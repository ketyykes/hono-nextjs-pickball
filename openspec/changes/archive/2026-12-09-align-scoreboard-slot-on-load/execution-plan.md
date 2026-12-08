<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: align-scoreboard-slot-on-load

## Mode

`subagent-driven`

**前提**：`align-setup-slot-with-round` 已合併封存（tasks 1.2 核對）。

四組實作**依序**派工（後一組依賴前一組的函式），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 純函式 `alignSlotWithRound`、型別 `SlotAction`、純函式 `applySlotAction` | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`、`scoreboard-binding.test.ts` |
| B | §3 | 事件訂閱 `subscribePageRevisit`、雲端讀取器 `createRemoteRoundReader` | `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts`（新）、`slot-round-recheck.test.ts`（新） |
| C | §4、§5 | 雲端分槽 store 接受對齊動作；選擇器與本機 store 接線 | `nextjs-pickball/hooks/useRemoteMatchSlotStore.ts`、`useRemoteMatchSlotStore.test.tsx`、`nextjs-pickball/hooks/useScoreboardStore.ts`、`useScoreboardStore.test.tsx` |
| D | §6 | 撰寫 E2E（不執行） | `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`、`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；四組都過後由 Final Code Review 一次看完整個 diff。
§1、7.1～7.5 由 leader 自己執行；7.6～7.9 由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/align-scoreboard-slot-on-load` 分支上進行。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明。
2. **test-plan.md** 該組對應段落全文（含檔頭說明）：
   - A → `match-stage`「依目前回合判定綁定槽是否需要對齊」的三列。
   - B → `scoreboard`「綁定場次的計分板頁重讀本輪設定的時機」前兩列（`slot-round-recheck.test.ts`）與「雲端綁定場次的計分板頁對齊本輪設定」前三列。
   - C → `useRemoteMatchSlotStore.test.tsx` 一列、`useScoreboardStore.test.tsx` 六列（分布在三條 scoreboard ADDED）、「登入時獨立計分板以雲端為準（MODIFIED）」段落。
   - D → 全部 e2e 列與「指令驗收」的 E2E 載入列。
3. **相關 spec 片段**：
   - A → `match-stage` ADDED「依目前回合判定綁定槽是否需要對齊」全文；主 spec `match-stage`「尚未開打的計分板槽對齊該輪設定」的本文段（`alignSetupSlot` 的語意）。
   - B → `scoreboard` ADDED「綁定場次的計分板頁重讀本輪設定的時機」「雲端綁定場次的計分板頁對齊本輪設定」全文。
   - C → `scoreboard` 三條 ADDED 全文；MODIFIED「對戰場次綁定與失效處理」的「綁定的建立」與其後理由兩段；MODIFIED「登入時獨立計分板以雲端為準」的本機實作一句與雲端分槽差異清單。
   - D → `scoreboard`「本機綁定場次的計分板頁對齊本輪設定」「雲端綁定場次的計分板頁對齊本輪設定」全文。
4. **相關 design 片段**：
   - 共同：Context（含現況表）、Goals、Non-Goals、Decision D1、D7、D8、「既有測試檔變動清單」、Risks 全文。
   - A：Decision D2、D3。
   - B：Decision D4、D5。
   - C：Decision D3、D5（結果對應表）、D6。
   - D：Decision D1、D6。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`（`alignSetupSlot`、`ensureMatchSlot`）與 `scoreboard-binding.test.ts`（C3 新增的 `alignSetupSlot` it 寫法）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/src/scoreboard/reducer.ts`、`types.ts`（`Action`）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/src/matchmaker/round-types.ts`（`Round`）。
   - B：A 組完成後的 `scoreboard-binding.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/sync/round-api.ts`、`api-client.ts`（結果種類）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/storage-keys.ts`（`ROUND_STORAGE_KEY`）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/remote-slot-entry.ts` 與其測試（同層 `vi.mock("@/lib/sync/round-api", …)` 的替身寫法）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/hooks/useRecordingSession.test.tsx`（`visibilityState` 的 stub 寫法）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/CLAUDE.md` 的 TDD 節。
   - C：A、B 組完成後的兩個 `lib/matchmaker` 檔；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/hooks/useScoreboardStore.ts`、`useScoreboardStore.test.tsx`（「useScoreboardStore 儲存模式選擇器」describe 的 fetch 替身）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/hooks/useRemoteMatchSlotStore.ts`、`useRemoteMatchSlotStore.test.tsx`（佇列替身與 `settle`）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/round-storage.ts`（`readRound`）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/sync/storage-mode.ts`。
   - D：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`（C3 的「進過計分板但未開打的場次改了本輪設定後再進入採用新設定」與其輔助函式）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`（C3 的「登入時進過計分板但未開打的場次…」、`enterScoreboard`、`withSecondContext`）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/matchmaker/RoundControls.tsx`（目標分數與計分方式選擇器的角色與名稱）。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability 的主 spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/align-scoreboard-slot-on-load`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **真紅燈要真的**：標「真紅燈」的 it 寫完後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗的 it 名稱與 failed／passed 數（預期見 tasks）；失敗原因必須是行為不存在或行為差異，不是語法或 tsc 型別錯誤。regression guard 照實寫「加入即綠」。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
d. **每個 commit 都必須 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0**（主 repo 的 Stop hook 會擋）；RED 的寫法照 tasks 指定（`import * as` 後轉型、只有簽章的骨架、`as unknown as Action`）；GREEN 之後把轉型改回直接匯入或正確型別。
e. 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 的定稿。既有 it／test 的名稱與斷言一律不改。已開打的槽（`status !== "setup"`）在任何情況下都不得被改寫。**不得新增 `nextjs-pickball/hooks/` 下的檔案**（design D7）；`components/scoreboard/**`、`lib/scoreboard/**` 不改。
f. commit 訊息用 Conventional Commits、繁體中文（`test:`、`feat:`、`refactor:`、`chore:`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
g. 編輯器診斷不可信，一律以 tsc 的 exit code 為準。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。
h. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
i. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
j. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `hono-pickball/**`、`packages/pickball-core/**`、`nextjs-pickball/messages/**`、`openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`playwright.config.ts`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED`。
k. 不新增使用者可見文字；程式碼內不得出現寫死的中文字串，不得新增 `i18n/hardcoded-han-allowlist.ts` 的項目。E2E 的文案取自 `messages/*.json`。
l. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：函式簽章、結果對應表與接線步驟都已在 design 定稿；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 真紅燈的失敗數或失敗原因與 tasks 預期不同
  - GREEN 後既有測試轉紅（特別是 `useScoreboardStore.test.tsx` 的雲端綁定 it、`useRemoteMatchSlotStore.test.tsx` 的佇列替身 it）
  - C 組：React Strict Mode 雙掛載或 effect 依賴造成重複讀取、重複訂閱
  - D 組：`round-sync.spec.ts` 既有的登入、同步等待、第二分頁或清理輔助函式無法直接沿用
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 的檔案 ⊆ 該組範圍；`hooks/` 下沒有新增檔案
  - [ ] 每個真紅燈都有 shell 紅燈紀錄；每個 commit tsc exit 0；GREEN 後沒有殘留的轉型取用或骨架
  - [ ] 既有 it 數量不減、斷言未改
  - [ ] A：`applySlotAction` 不需對齊時回傳同一參考；判定只經 `alignSetupSlot`
  - [ ] B：`subscribePageRevisit` 的取消函式移除全部監聽；`createRemoteRoundReader` 每一列與 design D5 的表一致
  - [ ] C：本機只在 `local` 模式接線；雲端對齊未改變狀態時不寫入；讀取器在世代結束時 `dispose`
  - [ ] D：只跑 `--list`，總數為 1.1 的值 ＋22

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、test-plan 與 design 的結果對應表檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試，it／test 名稱與 delta「驗收」逐字相同
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實；regression guard 沒有被寫成真紅燈；B 組的骨架確實不含監聽、請求或分支
  - [ ] 沒有做 spec 沒要求的事（例如定時輪詢、監聽 `online`／`pageshow`、對齊已開打的槽或球員顯示資訊、新增文案或提示、雲端回應 `storage` 事件、登入時改寫本機 key、讀取失敗時改變 `syncStatus`）
  - [ ] GREEN 只滿足 RED，沒有碰無關 Requirement
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷「已開打的進度絕不被改寫」在所有時序都成立、effect 生命週期與帳號世代沒有洩漏或重複，最強模型最能抓到遺漏。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：純函式、不修改輸入；`ALIGN_WITH_ROUND` 不需對齊時的同一參考在型別與實作上都成立
  - [ ] B：監聽移除與加入使用同一個函式參考；`visibilitychange` 只在 `visible` 時通知；讀取器在 `dispose` 後完成的請求被忽略；沒有吞掉 `unauthorized`
  - [ ] C：`trackedReducer` 對未改變的對齊回傳原物件（不觸發儲存 effect）；effect 依賴與 design D6 一致，`state.status` 以 ref 讀取；Strict Mode 雙掛載時取消訂閱並釋放讀取器；選擇器對外仍回傳 `Dispatch<Action>`
  - [ ] D：E2E 不寫死文案、不用固定等待；負向斷言（已開打不變）以後續動作確認事件已處理；雲端 test 等到回合同步完成才觸發
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號）
- **SHALL NOT**：重新爭論規格或 design 已定的取捨（例如不輪詢、讀取失敗不提示、依序而非平行 GET、不新增 hook 檔）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2～§6 勾完、7.1～7.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋design「既有測試檔變動清單」＋本 change 的 openspec 目錄；`hono-pickball`、`packages`、`messages`、`components/scoreboard`、`lib/scoreboard`、主 spec、schemas、`docs/`、lockfile、`playwright.config.ts` 無改動
  - [ ] 對齊判定只有 `alignSetupSlot` 一份（入口與計分板頁共用）；回合相依只出現在 `lib/matchmaker/` 兩檔與兩個 hook
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` ＋22
  - [ ] delta spec 與實作一致；tasks 對真紅燈與 regression guard 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 C3 尚未合併封存，或實際介面與 design Context 表不同 → 停止回報 coordinator
  - 真紅燈沒有紅（或失敗數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 清單之外的既有測試需要修改（特別是 design 列出的三個雲端綁定 it）→ 停止回報（範圍變更）
  - 需要新增 hook 檔、改動 `components/scoreboard/**`、後端、核心套件或翻譯檔才能完成 → 停止回報
  - `/tmp/lock-fast.sh` 或 `/tmp/heavy-lock.sh` 不存在 → 停止回報，不得略過雙鎖

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
