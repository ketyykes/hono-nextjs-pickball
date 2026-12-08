# Tasks: add-rally-scoring-mode

> **TDD 分層**（design D8）：標「真紅燈」的 it 寫完後先在 shell 執行並看到失敗（失敗原因須為行為差異，不是語法或型別錯誤），記下失敗的 it 名稱與 failed／passed 數再 commit。同一個 RED task 內標「regression guard」的 it 加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
>
> **每個 commit 都必須 tsc exit 0**（主 repo 的 Stop hook 會擋）：RED 的寫法見各 task；RED 與其 GREEN 須在同一次派工內連續完成，不得停在紅燈。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（9.6）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
>
> **單檔測試**：前端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`；後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run <path>`（`--run` 前不可加 `--`）。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：proposal Impact 與 design「既有測試檔變動清單」。不新增或升級任何相依、無 migration、不改 `playwright.config.ts`、不改 `openspec/specs/**`、禁止任何遠端 CF 操作、**不 push**。既有 it／test 的名稱與斷言除清單所列外一律不改。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/add-rally-scoring-mode`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；確認 `/tmp/lock-fast.sh`、`/tmp/heavy-lock.sh` 存在（不存在則停下回報）；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、核心與後端 `typecheck`、雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification（含 `git rev-parse` 的完整起點 SHA）並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**——
  ① `git log --oneline <environment 的起點>..main` 若有新 commit，確認未動 proposal Impact 所列檔案與 `scoreboard`、`scoreboard-recording` 主 spec；有動到就停下回報 coordinator；
  ② 逐列核對 design「Context」表的位置與現況；
  ③ `git grep -n "isFirstServiceOfGame:" -- nextjs-pickball hono-pickball packages` 的檔案清單與 propose 時相同（`useScoreboardStore.test.tsx`、`rules.test.ts`、`storage.test.ts`、四個 E2E 檔、核心 `rules.ts`／`types.ts`、核心 `reducer.ts`（漏列，查證結果見 design Open Questions 1.2 ③）），design「既有測試檔變動清單」的 5 處仍在原位；
  ④ `DO_NOT_TRACK=1 openspec validate add-rally-scoring-mode --strict` valid。
  任一項不符：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）

## 2. 核心：計分方式欄位與向後相容（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：`nextjs-pickball/lib/scoreboard/storage.test.ts` 新增 it「舊版資料缺 scoringMode 時補為 sideOut 且不清除 key」「scoringMode 為未知值時 read 回 null 並清 key」。種子用未標型別的物件、斷言用 `toMatchObject({ scoringMode: "sideOut" })`（不讀 `result.scoringMode`，避免型別錯誤）。執行該檔：**預期 2 failed**，其餘綠。tsc exit 0。記錄後 commit（`test:`）
  **紀錄**：`a3930a0b`。真紅燈：`test --run lib/scoreboard/storage.test.ts` → **2 failed／16 passed**，失敗為「舊版資料缺 scoringMode 時補為 sideOut 且不清除 key」「scoringMode 為未知值時 read 回 null 並清 key」（AssertionError，行為差異）。tsc exit 0。leader 於 APFS 複本 checkout 該 commit 機械複驗相同。
- [x] 2.2 GREEN：依 design D1、D3、D8，`packages/pickball-core/src/scoreboard/types.ts` 新增 `ScoringModeSchema`、`ScoringMode`、`ScoreboardStateSchema.scoringMode`（`.default("sideOut")`，附向後相容的註解）、`MatchSettings.scoringMode`、Action `SET_SCORING_MODE`；`reducer.ts` 的 `createInitialState` 帶入 `overrides.scoringMode ?? "sideOut"`、`settingsOf` 回傳 `scoringMode`（此時尚無落地得分的起手差異與 reducer case）；`nextjs-pickball/lib/scoreboard/rules.test.ts` 四處標了型別的物件與 `nextjs-pickball/hooks/useScoreboardStore.test.tsx` 的 `m1Seed` 補 `scoringMode: "sideOut"`（design「既有測試檔變動清單」，propose 實測 tsc 錯誤恰為這 5 處）。
  驗收：2.1 的檔全綠；`lib/scoreboard/`、`hooks/useScoreboardStore.test.tsx` 全綠且既有 it 數量不減；根目錄 tsc、核心 `typecheck`、後端 `typecheck` exit 0。commit（`feat:`）
  **紀錄**：`9ac4c733`。`lib/scoreboard/`＋`hooks/useScoreboardStore.test.tsx` 19 檔／144 passed；tsc、核心與後端 typecheck exit 0。既有測試檔只改清單所列 5 處（`rules.test.ts` 4 處、`m1Seed` 1 行）。
- [x] 2.3 REFACTOR：檢查 `types.ts` 新欄位的註解與同檔 `targetScore`／`matchId` 的向後相容註解寫法一致；無壞味道註記 skipped
  **紀錄**：skipped：新欄位註解與 `matchId`／`courtNumber`／`teamPlayers` 的向後相容寫法一致（Stage 2 同意）。

## 3. 核心：落地得分制的規則（A 組）

Depends on: §2

- [x] 3.1 RED：`nextjs-pickball/lib/scoreboard/rules.test.ts` 新增 it「落地得分制：發球方贏球 +1 且續發」（regression guard）、「落地得分制：接發方贏球 +1 並取得發球權」（真紅燈）、「落地得分制：雙打連續失球都直接換發，發球員編號維持 1」（真紅燈）；`reducer.test.ts` 新增 it「落地得分制雙打起手為發球員 1 且沒有 0-0-2」（真紅燈）、「落地得分制：接發方取得致勝分時比賽結束」（真紅燈）。
  執行兩檔：**預期 4 failed**（四個真紅燈），其餘綠。tsc exit 0。記錄後 commit（`test:`）
  **紀錄**：`fef11fce`。`test --run lib/scoreboard/rules.test.ts lib/scoreboard/reducer.test.ts` → **4 failed／44 passed**，失敗為四個真紅燈（接發方贏球 +1 並取得發球權、雙打連續失球都直接換發、雙打起手為發球員 1、接發方取得致勝分），皆 AssertionError；「發球方贏球 +1 且續發」為 regression guard 加入即綠。tsc exit 0。leader 機械複驗相同。
- [x] 3.2 GREEN：依 design D2，`rules.ts` 的 `applyRallyResult` 開頭加入落地得分制分支；`reducer.ts` 的 `createInitialState` 在落地得分制下一律 `serverNumber: 1`、`isFirstServiceOfGame: false`。既有 side-out 邏輯一行不改。
  驗收：3.1 的兩檔全綠、既有 it 數量不減；tsc 三項 exit 0。commit（`feat:`）
  **紀錄**：`94f69c65`。`applyRallyResult` 開頭加入落地得分制分支，side-out 分支一行未改；`lib/scoreboard/`＋hooks 測試 149 passed；tsc 三項 exit 0。
- [x] 3.3 RED（regression guard）：`rules.test.ts` 新增 it「落地得分制：取得發球權後依該隊分數決定發球位置」，加入即綠；記錄後 commit（`test:`）
  **紀錄**：`df63f7d7`。regression guard，加入即綠：`rules.test.ts` 21 passed。tsc exit 0。
- [x] 3.4 GREEN：不需實作（3.3 為 regression guard，行為已由 3.2 與既有 `getServeSide` 提供）；註記 skipped
  **紀錄**：skipped：3.3 為 regression guard，行為由 3.2 與既有 `getServeSide` 提供。
- [x] 3.5 REFACTOR：檢查 `applyRallyResult` 兩個分支的可讀性與註解（只寫「為什麼」）；無壞味道註記 skipped
  **紀錄**：skipped：落地得分制分支提早 return、註解說明 `serverNumber` 固定的理由，可讀性無壞味道（Stage 2 同意）。

## 4. 核心：SET_SCORING_MODE 與鎖定（A 組）

Depends on: §3

- [x] 4.1 RED：`reducer.test.ts` 新增 it「setup 階段可切換計分方式並重建起手狀態」（真紅燈）、「playing 與 finished 階段忽略 SET_SCORING_MODE」「綁定對戰場次時任何階段都忽略 SET_SCORING_MODE」「落地得分制下 Undo 與重置後仍為落地得分制」「變更比賽形式、先發球方或目標分數時保留計分方式」（後四個為 regression guard）。
  執行該檔：**預期 1 failed**，其餘綠。tsc exit 0。記錄後 commit（`test:`）
  **紀錄**：`678d7fe3`。`test --run lib/scoreboard/reducer.test.ts` → **1 failed／32 passed**，失敗為「setup 階段可切換計分方式並重建起手狀態」（AssertionError）；其餘四個為 regression guard 加入即綠。tsc exit 0。leader 機械複驗相同。
- [x] 4.2 GREEN：依 design D3，`reducer.ts` 新增 `SET_SCORING_MODE` case（`status !== "setup" || matchId !== null` 時回傳原 state，否則以 `settingsOf` 重建）。
  驗收：`lib/scoreboard/` 全綠；tsc 三項 exit 0。commit（`feat:`）
  **紀錄**：`cd94b7f2`。`SET_SCORING_MODE` case 的條件與 `SET_TARGET_SCORE` 相同；`lib/scoreboard/` 131 passed；tsc 三項 exit 0。
- [x] 4.3 REFACTOR：檢查三個 `SET_*` case 與新 case 的註解是否仍正確（例如「保留現有的模式與先發球隊設定」的敘述）；無壞味道註記 skipped
  **紀錄**：`de70fff8`（refactor，只動註解）：Stage 2 指出三個 `SET_*` case 的「保留現有的…設定」逐項列舉在加入計分方式後已不完整、`createInitialState` 的註解只描述發球得分制，改為「其餘賽前設定由 settingsOf 原樣保留」並區分兩種計分方式。另以 `068e9ada`（test）補強 A 組新增測試的斷言（後端直接斷言 `body.data.scoringMode` 與比分、Undo 後 `toEqual` 兩球後的狀態、致勝分後 `servingTeam`），it 名稱不變，加入即綠。

## 5. 前端：設定列、發球指示與名稱行（B 組）

Depends on: §4

- [x] 5.1 RED：新增 `nextjs-pickball/components/scoreboard/ScoreboardSetup.test.tsx`（it「未綁定時顯示計分方式下拉並在比賽開始後停用」真紅燈、「綁定對戰場次時不顯示計分方式下拉」regression guard）與 `TeamPanel.test.tsx`（it「落地得分制雙打的發球指示不顯示發球員編號」真紅燈、「發球得分制雙打的發球指示仍顯示發球員編號」regression guard、「落地得分制的名稱行顯示落地與目標分數」真紅燈、「發球得分制的名稱行維持只顯示目標分數」regression guard）；`ScoreboardSetup.en.test.tsx` 新增 it「英文計分方式下拉的名稱為 Scoring」（真紅燈）；`TeamPanel.en.test.tsx` 新增 it「英文落地得分制的名稱行顯示 Rally to 與目標分數」（真紅燈）。
  新 props 以展開物件傳入（`<ScoreboardSetup {...props} />`），使 tsc 在 props 尚未宣告時仍為 exit 0；測試的渲染包裝比照同目錄 `*.en.test.tsx`。
  執行四檔：**預期 5 failed**（五個真紅燈），其餘綠。tsc exit 0。記錄後 commit（`test:`）
  **紀錄**：`a0a866d9`。四檔 → **5 failed／9 passed**，失敗為五個真紅燈（未綁定時顯示計分方式下拉並在比賽開始後停用：找不到 combobox「計分方式」；英文計分方式下拉的名稱為 Scoring：找不到 combobox「Scoring」；落地得分制雙打的發球指示不顯示發球員編號：面板含「Server #」；落地得分制的名稱行顯示落地與目標分數：「我方 · 15 分制」不含「落地 15 分制」；英文落地得分制的名稱行：「Us · Play to 15」不含「Rally to 15」），皆為行為差異；其餘 4 個 regression guard 加入即綠。tsc exit 0。`ScoreboardSetup.en.test.tsx` 既有 `buildProps` 的兩個新 props 在此 commit 先補（展開傳入不影響 tsc）。leader 於 APFS 複本機械複驗相同。
- [x] 5.2 GREEN：依 design D4、D5、D7，同一個 commit 內：`messages/zh-TW.json` 與 `en.json` 新增四個 key；`ScoreboardSetup.tsx` 新增計分方式 Select 與 props；`Scoreboard.tsx` 傳入 `scoringMode` 並 dispatch `SET_SCORING_MODE`；`TeamPanel.tsx` 改 `showServerNumber` 與名稱行；`ScoreboardSetup.en.test.tsx` 既有 render 補傳新的必填 props（斷言不改；逐字比對若因新控制項失敗，依 design「既有測試檔變動清單」的限定改法處理並記錄）。
  驗收：`components/scoreboard/`、`i18n/` 全綠、既有 it 數量不減；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  **紀錄**：`c5c1aeed`。四個 key 兩語系同步；Select `w-28`／`position="popper"`／`disabled={locked}`、綁定時不渲染；`Scoreboard.tsx` dispatch `SET_SCORING_MODE`；`TeamPanel` 的 `showServerNumber` 與名稱行（if/else）。`components/scoreboard`＋`i18n`＋`messages` 48 檔／129 tests 全綠；tsc exit 0、ESLint 0 errors。`ScoreboardSetup.en.test.tsx` 既有 it 未因新控制項失敗，**未使用**限定改法。
- [x] 5.3 REFACTOR：檢查設定列註解（「三者皆為 disabled」等敘述）與實際控制項數一致、名稱行條件用 if/else 而非巢狀三元；無壞味道註記 skipped
  **紀錄**：`4c9d7a5c`（refactor，只動註解）：Stage 2 指出設定列兩處過時註解（綁定時不渲染的控制項清單漏列計分方式下拉；「計分方式由該輪決定」與本 change 行為不符），改寫為完整清單與「同一輪各場地須用相同計分方式，回填的比分才可比」。名稱行為 if/else。另以 `119f0227`（test）把兩個新測試檔的 overrides 型別由 `Record<string, unknown>` 收緊為與 en 測試相同的 `Partial<…>`，斷言不變。

## 6. 前端：錄影字幕（B 組）

Depends on: §5

- [x] 6.1 RED（真紅燈）：`nextjs-pickball/lib/scoreboard/recording/captions.test.ts` 新增 it「落地得分制雙打字幕不顯示發球員編號」。執行該檔：**預期 1 failed**。tsc exit 0。記錄後 commit（`test:`）
  **紀錄**：`8b509e21`。`captions.test.ts` → **1 failed／5 passed**，失敗為「落地得分制雙打字幕不顯示發球員編號」（回傳 `servingDoubles`，預期 `servingSingles`）。新 it 以別名匯入描述物件版 `describeScoreCaption`（檔頭既有同名匯入為 zh-text 字串版）。tsc exit 0。leader 機械複驗相同。
- [x] 6.2 GREEN：依 design D6 改 `captions.ts` 的分支條件。驗收：`lib/scoreboard/recording/` 全綠、既有 it 數量不減；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  **紀錄**：`55550f2a`。分支條件改為 `mode === "doubles" && scoringMode === "sideOut"`；`lib/scoreboard/recording/` 12 檔／37 tests、`i18n/` 25 檔／51 tests 全綠；tsc exit 0、ESLint 0 errors。
- [x] 6.3 REFACTOR：檢查 `describeScoreCaption` 的註解與分支條件一致；無壞味道註記 skipped
  **紀錄**：skipped：分支旁註解與條件一致，JSDoc 描述的兩行結構仍正確（Stage 2 同意）。

## 7. 後端：雲端保存（A 組延伸，只加測試）

Depends on: §4

- [x] 7.1 RED（regression guard）：`hono-pickball/test/scoreboard-current.test.ts` 新增 it「PUT 落地得分制的狀態後 GET 取回 scoringMode 為 rally」「PUT 不含 scoringMode 的狀態仍被接受並視為 sideOut」，加入即綠（後端產品程式碼不改）。執行該檔全綠；後端 `typecheck` exit 0。記錄後 commit（`test:`）
  **紀錄**：`21481fb2`。regression guard，加入即綠：`hono-pickball test --run test/scoreboard-current.test.ts` 15 passed；後端 typecheck 與根目錄 tsc exit 0。
- [x] 7.2 GREEN：不需實作（`hono-pickball/src/**` 零修改）；以 `git diff main --stat -- hono-pickball/src` 無輸出為證，註記 skipped
  **紀錄**：skipped：`git diff main --stat -- hono-pickball/src` 無輸出。

## 8. E2E 撰寫（C 組，不執行）

Depends on: §6

- [x] 8.1 RED（E2E 驗收，合併前 gate）：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts` 新增 test「落地得分制下接發方贏球直接得分並取得發球權」「計分方式在比賽開始後鎖定且重置後保留」「重新整理後保留落地得分制」「專注模式下名稱行仍顯示落地得分制」「加入計分方式後 390 寬設定列仍為兩列」「落地得分制在 390x664 面板內容保留邊界餘量」；`tests/e2e/i18n/scoreboard.spec.ts` 新增 test「英文計分板切換為 Rally 後名稱行顯示 Rally to」「英文落地得分制在四種 viewport 皆零捲動且核心按鈕完整可見」。文案取自 `messages/*.json`，不寫死字面量；選取器與量測方式比照同檔既有 test。
  **不執行**，只跑 `playwright test --list`：總數為 1.1 的值 ＋32、檔數不變（verify 修正輪補 1 個 test 後為 ＋37、1095，見 design「Verify 處置紀錄」S3）。tsc exit 0；改動檔 ESLint 0 errors。commit（`test:`）
  **紀錄**：`acd441e4`＋修正 `0103fac5`（Stage 2 指出新 test 內寫死「比賽形式」「確定重置」「我方」，改取自 messages；helper 位置與 reload 前的 localStorage 確認一併修正）。E2E 驗收（合併前 gate）：**未執行**，未宣稱紅燈。`playwright test --list` → **1090 tests in 53 files**（五個瀏覽器 project 各 188、i18n 88、user-data 50、recording 12；＋32）。八個 test 名稱在對應檔 `git grep -cF` 各為 1。tsc exit 0、兩檔 ESLint 0 errors。既有 test 未動。
- [x] 8.2 GREEN：不需實作（行為已由 §2～§6 提供）；註記 skipped
  **紀錄**：skipped：行為已由 §2～§6 提供。

## 9. 驗收

Depends on: §7, §8

- [x] 9.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、核心與後端 `typecheck` 皆 exit 0；雙鎖前端 lint 的 errors／warnings 與 1.1 相同
  **紀錄**：根目錄 `pnpm -r exec tsc --noEmit`、核心 `typecheck`、後端 `typecheck` 皆 exit 0（HEAD `e6a3d87b`）；雙鎖前端 lint **0 errors／3 warnings**，與 1.1 相同。
- [x] 9.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端為 1.1 的 ＋2 檔／＋22 個 it、後端 ＋0 檔／＋2 個 it、核心與 1.1 完全相同
  **紀錄**：雙鎖 `pnpm test` 全綠：前端 **257 檔／1564 tests**（1.1 為 255／1542，＋2 檔／＋22）、後端 **29 檔／242 tests**（＋0 檔／＋2）、核心 **13 檔／36 tests**（不變），與 environment.md「完成後預期值」相同。
- [x] 9.3 驗收（指令）：`git diff main --stat -- nextjs-pickball hono-pickball packages` ⊆ proposal Impact＋design「既有測試檔變動清單」；`git diff main --stat -- hono-pickball/src openspec/specs openspec/schemas docs pnpm-lock.yaml '**/package.json' nextjs-pickball/playwright.config.ts` 無輸出；test-plan「指令驗收」三項通過
  **紀錄**：`git diff main --stat -- nextjs-pickball hono-pickball packages` 共 21 檔，皆屬 proposal Impact（核心三檔、三個元件、`captions.ts`、兩個 messages）＋design「既有測試檔變動清單」＋兩個新增測試檔；禁區清單（`hono-pickball/src`、`openspec/specs`、`openspec/schemas`、`docs`、`pnpm-lock.yaml`、`**/package.json`、`playwright.config.ts`）無輸出。test-plan「指令驗收」：`test --run i18n/` 23 檔／44 tests 全綠；delta 32 個 it／test 名稱 `git grep -cF` 各為 1；`--list` 1090 tests in 53 files（＋32）。
- [x] 9.4 驗收（指令）：先停 dev server、清 `.next`，雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball build` 成功，路由表的 ●／ƒ 與 `main` 相同（`/[locale]/scoreboard` 仍為 ƒ）；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball build`（`wrangler deploy --dry-run`）成功。build 後清 `.next`
  **紀錄**：dev server 未啟動（`:3005`／`:8787` 無 process）、清 `.next` 後雙鎖前端 `build` 成功；路由表 `/[locale]/scoreboard`、`/[locale]/health`、`/_not-found`、`/api/[[...route]]` 為 ƒ，其餘頁面為 ●，`nextjs-pickball/app`、`middleware.ts`、`next.config.ts` 相對 `main` 無改動，路由組成與 `main` 相同。雙鎖後端 `build`（`tsc --noEmit && wrangler deploy --dry-run`）成功。build 後已清 `.next`，`git status` 乾淨。
- [x] 9.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate add-rally-scoring-mode --strict` 通過；各 ADDED Requirement 本文 ≤ 500；Stage 1、Stage 2 各組結論與 Final 結論記於本 task；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  **紀錄**：`DO_NOT_TRACK=1 openspec validate add-rally-scoring-mode --strict` valid；八條 ADDED Requirement 本文長度 318、354、295、176、172、316、174、163（皆 ≤ 500）。
  審查結論：**A 組** Stage 1 ✅ PASS（sonnet）；Stage 2 ✅ PASS（opus，Minor 5 項；不同意 4.3 skipped → `de70fff8` refactor＋`068e9ada` 補強斷言，複審 ✅）。**B 組** Stage 1 ✅ PASS；Stage 2 ✅ PASS（Minor 6 項；5.3 附條件同意 → `4c9d7a5c` refactor＋`119f0227` 收緊測試型別，複審 ✅；`ServeIndicator.tsx` 過時註解不在範圍，記入 design Open Questions）。**C 組** Stage 1 ✅ PASS；Stage 2 ❌ FAIL（Important：新 test 寫死文案）→ `0103fac5` 修正，複審 ✅ PASS。**Final Code Review**（opus）✅ PASS：diff ⊆ Impact＋變動清單＋本 change openspec 目錄、禁區無改動；`scoringMode`／`sideOut`／`rally`／四個翻譯 key 三組一致，TeamPanel 與 captions 的發球員編號條件逐字相同；單元測試數與 `--list` 符合預期；delta 與實作一致、紅燈標註與紀錄一致。Minor 3 項記入 design Open Questions。Escalation：無升級（未被同一 reviewer 連續退回 3 次）。
  勾選對照：§1～9.5 共 28 項勾選（9.6～9.9 屬 coordinator）。`git log main..HEAD` 含本 commit 共 25 個：openspec 紀錄 7（1.1、1.2、A／B／C 組勾選、9.1～9.4、9.5）、feat 5（2.2 `9ac4c733`、3.2 `94f69c65`、4.2 `cd94b7f2`、5.2 `c5c1aeed`、6.2 `55550f2a`）、refactor 2（4.3 `de70fff8`、5.3 `4c9d7a5c`）、test 11（2.1 `a3930a0b`、3.1 `fef11fce`、3.3 `df63f7d7`、4.1 `678d7fe3`、7.1 `21481fb2`、5.1 `a0a866d9`、6.1 `8b509e21`、8.1 `acd441e4`，以及審查補強 `068e9ada`、`119f0227`、`0103fac5`）。skipped 的 task（2.3、3.4、3.5、6.3、7.2、8.2）無 commit。
- [x] 9.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清殘留 process、清 `.next`、雙鎖、預熱後執行全瀏覽器 gate（chromium、firefox、webkit、mobile-chrome、mobile-safari、i18n、user-data、recording）全綠；特別確認 8.1 的八個 test、verify 補的「計分方式下拉展開時不被 navbar 遮擋」 與既有「多 viewport 零捲動」「面板內容不得貼齊邊界」「英文計分板在 390x664 面板內容保留邊界餘量」在各 project 通過。失敗不得自行判定為雜訊：隔離重跑 → 看負載 → 以 APFS 複本對照 `main`。數字記入本 task
  **紀錄**（HEAD `88cb563d`）：i18n 88 ×2、chromium 189、firefox 176＋13 skipped、mobile-chrome 186＋3 skipped、user-data 50、recording 12 全過；webkit、mobile-safari 各分 4 片皆 43＋5 skipped／39＋8 skipped／47／47 全過。
  先前分 3 片時，第 3 片（63 條）的 `visual-export.spec.ts:478`、`:564` 在 webkit 與 mobile-safari 各有 1 條 `page.goto` 逾時；單獨跑該檔 webkit 10／10、mobile-safari 10／10 皆過，符合同一個 WebKit 瀏覽器開到約 64 個 context 會卡住的已知現象（新增 E2E 使兩個 project 各達 189 條），改分 4 片後全過，判定非迴歸。
- [x] 9.7 preview（coordinator）：最終 HEAD 清 `.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball preview`（workerd），`/scoreboard`、`/en/scoreboard` 皆 200，切換為落地得分後打兩球、重新整理仍保留。結果記入本 task
  **紀錄**：`opennextjs-cloudflare build` 成功；preview（:8790，後端 :8787）下 `/`、`/en`、`/scoreboard`、`/en/scoreboard`、`/matchmaker`、`/en/matchmaker`、`/api/health` 皆 200。`/scoreboard` 切換為落地得分、我方與對方各贏一球後重新整理：下拉仍為「落地得分」、對方持發；`/en/scoreboard` 有 `Scoring` 下拉；console 0 錯誤。
- [x] 9.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  **紀錄**：第 1 輪 critical 0／warning 2／suggestion 3，全部修正；第 2 輪 0／0／1，已修正；收斂，無 critical。處置見 design「Verify 處置紀錄」。
- [x] 9.9 合併封存（coordinator）：合併後複驗 tsc 與單元測試；archive；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 不多於封存前（design D9）；`scoreboard`、`scoreboard-recording` 以 root `CLAUDE.md` 的 python 計數法確認無重複標題；design「新增翻譯用語」三項追加到 `docs/i18n-runbook-l1-l9.md` 術語表；**提醒使用者 push 後先確認 `hono-pickball` 部署完成再部署前端**（design Migration Plan）
  **紀錄**：`904b05bb` 合併（`--no-ff`）；合併後 tsc 三段 exit 0、lint 0 errors／3 warnings、單元前端 257／1564、後端 29／242、核心 13／36、build 成功。`openspec archive` 套用 scoreboard ＋8／~4、scoreboard-recording ~1；封存前後 `validate --all --strict` 皆 0 ERROR／161 WARNING；兩個主 spec 無重複標題。新增翻譯用語三項已追加到術語表「C1 追加」。
