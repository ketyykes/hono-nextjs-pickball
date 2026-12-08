# Tasks: add-round-scoring-mode

> **前提**：`add-rally-scoring-mode` 已合併封存。未完成時不得開始本 change（1.2 會核對）。
>
> **TDD 分層**（design D8）：標「真紅燈」的 it 寫完後先在 shell 執行並看到失敗（失敗原因須為行為不存在或行為差異，不是語法或 tsc 型別錯誤），記下失敗的 it 名稱與 failed／passed 數再 commit。標「regression guard」的 it 加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
>
> **每個 commit 都必須 tsc exit 0**（主 repo 的 Stop hook 會擋）：尚不存在的欄位、函式與 props，RED 以未標型別的物件、展開運算或 `import * as` 取用（各 task 指定）。RED 與其 GREEN 須在同一次派工內連續完成。
>
> **實作期間不執行 E2E**（使用者指示）：只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。E2E 由 coordinator 在合併前 gate 一次跑（9.6）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
>
> **單檔測試**：前端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`；後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run <path>`；核心 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test --run <path>`（`--run` 前不可加 `--`）。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：proposal Impact 與 design「既有測試檔變動清單」。不新增或升級任何相依、無 migration、不新增核心錯誤碼、不改 `hono-pickball/src/**`、不改 `playwright.config.ts`、不改 `openspec/specs/**`、禁止任何遠端 CF 操作、**不 push**。既有 it／test 的名稱與斷言一律不改；既有 fixture 只補 `scoringMode: "sideOut"` 一行。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/add-round-scoring-mode`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；確認 `/tmp/lock-fast.sh`、`/tmp/heavy-lock.sh` 存在（不存在則停下回報）；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、根目錄 tsc、核心與後端 `typecheck`、雙鎖前端 lint（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification（含完整起點 SHA）並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**前提與現況查證**——
  ① `DO_NOT_TRACK=1 openspec list --json` 不含 `add-rally-scoring-mode`、`openspec/changes/archive/` 有它，且 `main` 已含其合併 commit；
  ② 核對 design「Context」第一段的前提：`ScoringModeSchema`、`MatchSettings.scoringMode`、`createInitialState` 接受 `scoringMode`、`ScoreboardSetup` 的 `scoringMode` prop、`ScoreboardSetup.test.tsx` 存在、翻譯 key `scoreboard.panel.targetScoreRally` 存在；
  ③ 逐列核對 design「Context」表的位置與現況；`matchStage`、`scoreboard` 皆在 `nextjs-pickball/i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`；
  ④ `git grep -c "seenSignatures:" -- nextjs-pickball hono-pickball packages` 的檔案清單涵蓋 design「既有測試檔變動清單」的 19 檔；
  ⑤ `DO_NOT_TRACK=1 openspec validate add-round-scoring-mode --strict` valid。
  任一項不符：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）

## 2. 核心：回合欄位與向後相容（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：`nextjs-pickball/lib/matchmaker/round-types.test.ts` 新增 it「scoringMode 僅接受 sideOut 與 rally」「缺少 scoringMode 的回合資料補為 sideOut」；`round.test.ts` 新增 it「產生本輪時決定計分方式，未指定時採發球得分制」（`scoringMode` 以展開物件傳入 `createRound`）；`backup.test.ts` 新增 it「不含 scoringMode 的舊備份可被還原且回合為發球得分制」。回合物件不標型別、斷言用 `toMatchObject`。
  執行三檔：**預期 4 failed**，其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`73b76d18`。三檔 **4 failed／89 passed**（失敗：「scoringMode 僅接受 sideOut 與 rally」「缺少 scoringMode 的回合資料補為 sideOut」「不含 scoringMode 的舊備份可被還原且回合為發球得分制」「產生本輪時決定計分方式，未指定時採發球得分制」；原因為欄位不存在、`"freeze"` 被接受）。leader 以 APFS 複本 checkout 該 commit 實跑複驗相符
- [x] 2.2 GREEN：依 design D1、D2，`packages/pickball-core/src/matchmaker/round-types.ts` 新增 `RoundScoringModeSchema`、`RoundScoringMode`、`ROUND_SCORING_MODE_OPTIONS`、`DEFAULT_SCORING_MODE`、`RoundSchema.scoringMode`（附向後相容的註解）；`round.ts` 的 `CreateRoundInput` 與 `createRound` 帶入 `scoringMode`；design「既有測試檔變動清單」中因 `Round` 型別而報錯的既有 fixture 各補一行（`RoundSettings` 相關的留到 4.2）。
  驗收：2.1 的三檔全綠；`lib/matchmaker/`、`components/matchmaker/`、`lib/sync/`、`i18n/` 全綠且既有 it 數量不減；根目錄 tsc、核心 `typecheck`、後端 `typecheck` exit 0（`round-settings.ts` 此時不應有錯誤，若有則把 4.1、4.2 提前）。commit（`feat:`）
  - 紀錄：`3f42ec5e`。補一行的既有檔 19 檔（與 design 清單一致；`round-settings.test.ts` 只補 `buildRound`，`RoundSettings` 留 4.2）；三檔 93 passed、`lib/matchmaker/` 445、`components/matchmaker/` 247、`lib/sync/` 60、`i18n/` 51；tsc 三項 exit 0
- [x] 2.3 RED（regression guard）：`round-types.test.ts` 新增 it「計分方式選項與 scoreboard 的 ScoringModeSchema 值域一致」；`round.test.ts` 新增 it「重排未完成場次與臨時換人時保留計分方式」。加入即綠；記錄後 commit（`test:`）
  - 紀錄：`ffc734bc`，regression guard，加入即綠（兩檔 78 passed，leader 複驗）
- [x] 2.4 GREEN：不需實作（2.3 為 regression guard）；註記 skipped
  - skipped
- [x] 2.5 REFACTOR：檢查 `round-types.ts` 新欄位的註解與同檔 `timer` 的向後相容註解寫法一致、與 `targetScore`「不帶預設」的差異有說明；無壞味道註記 skipped
  - skipped：`scoringMode` 註解與 `timer` 寫法一致並說明與 `targetScore` 的差異

## 3. 核心：setScoringMode（A 組）

Depends on: §2

- [x] 3.1 RED（真紅燈）：`round.test.ts` 新增 it「所有場次皆為 pending 時可改計分方式，已有場次離開 pending 時拒絕」「setScoringMode 的失敗結果不帶 errorCode」。`setScoringMode` 以 `import * as` 取用後轉型呼叫，使 tsc 在函式尚未匯出時仍為 exit 0。
  執行該檔：**預期 2 failed**（執行期 TypeError：不是函式），其餘綠。記錄後 commit（`test:`）
  - 紀錄：`4f6dd5af`。**2 failed／65 passed**（`TypeError: setScoringMode is not a function`），leader 複驗相符
- [x] 3.2 GREEN：依 design D2 在 `round.ts` 新增 `SET_SCORING_MODE_FAILURE_CODE`、結果型別與 `setScoringMode`（不帶 `errorCode`）；把 3.1 的轉型呼叫改為直接匯入。
  驗收：`lib/matchmaker/round.test.ts` 全綠；核心 `test --run test/api/core-error-codes.test.ts` 全綠（仍為 28 個）；`i18n/` 全綠（寫死漢字守門）；tsc 三項 exit 0。commit（`feat:`）
  - 紀錄：`671ec8ac`。`round.test.ts` 全綠、核心錯誤碼測試仍 28 個、`i18n/` 全綠、tsc 三項 exit 0；轉型已改回直接匯入
- [x] 3.3 REFACTOR：檢查 `setScoringMode` 與 `setTargetScore`、`setTimerDuration` 三者的 JSDoc 一致且各自說明差異；無壞味道註記 skipped
  - skipped：三者 JSDoc 一致且各自說明差異

## 4. 前端：本輪設定與回合 store（B 組）

Depends on: §3

- [x] 4.1 RED（真紅燈）：`nextjs-pickball/lib/matchmaker/round-settings.test.ts` 新增 it「每輪設定預設計分方式為發球得分制」「回合存在時計分方式取回合，沒有回合時取變更過的設定」（draft 以展開物件帶入 `scoringMode`、斷言用 `toMatchObject`）。執行該檔：**預期 2 failed**。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`afa92b09`。**2 failed／9 passed**（「每輪設定預設計分方式為發球得分制」「回合存在時計分方式取回合，沒有回合時取變更過的設定」；設定物件沒有 `scoringMode`），leader 以 APFS 複本實跑複驗相符
- [x] 4.2 GREEN：依 design D4，`round-settings.ts` 的 `RoundSettings`、`createRoundSettings`、`resolveRoundSettings` 加入 `scoringMode`；既有測試中標了 `RoundSettings` 型別的物件各補一行。驗收：該檔全綠、既有 it 數量不減；tsc exit 0。commit（`feat:`）
  - 紀錄：`bc630dc1`。該檔全綠；另補 4 個既有 `toEqual` 期望物件與 3 個 `RoundSettings` 型別物件各一行（design「既有測試檔變動清單」apply 追記）。此 commit 使 `RoundControls.test.tsx` 兩個既有 it 暫時轉紅，至 `99e3945a` 補上（design Open Questions 5）
- [x] 4.3 RED：`nextjs-pickball/hooks/useRoundStore.test.tsx` 新增 it「setScoringMode 成功時更新回合，沒有回合時回傳 noActiveRound」（真紅燈）、「產生本輪時帶入設定的計分方式」（regression guard）；`useRemoteRoundStore.test.tsx` 新增 it「雲端回合 store 的 setScoringMode 更新回合並寫入雲端」（真紅燈）。store 的新方法以轉型取用。
  執行兩檔：**預期 2 failed**，其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`3695c8ff`。**2 failed／77 passed**（`setScoringMode is not a function`：「setScoringMode 成功時更新回合，沒有回合時回傳 noActiveRound」「雲端回合 store 的 setScoringMode 更新回合並寫入雲端」）；「產生本輪時帶入設定的計分方式」為 regression guard、加入即綠。leader 複驗相符
- [x] 4.4 GREEN：依 design D4，`useRoundStore.ts`（介面、reducer action、`setScoringMode`、`GenerateRoundInput`）、`useRemoteRoundStore.ts`（`setScoringMode`）、`round-store-failure.ts`（`SetScoringModeResult`）；把 4.3 的轉型改為直接呼叫。替身化回合 store 的既有測試若因介面多一個方法而 tsc 失敗，只補替身並記錄檔名。
  驗收：`hooks/` 全綠、既有 it 數量不減；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`6e8edbd9`。`hooks/` 26 檔／268 passed；雲端新 it 補 `onPutEcho(3)`；頁面測試不需補替身；tsc exit 0；改動檔 ESLint 0 errors
- [x] 4.5 REFACTOR：檢查兩個 store 的 `setScoringMode` 與各自 `setTargetScore` 的寫法、註解一致；無壞味道註記 skipped
  - skipped：兩個 store 的 `setScoringMode` 與各自 `setTargetScore` 逐行同形

## 5. 前端：對戰頁的計分方式選擇器（B 組）

Depends on: §4

- [x] 5.1 RED（真紅燈）：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx` 新增 it「計分方式選項為發球得分與落地得分且預設選中發球得分」「計分方式 radiogroup 支援方向鍵導覽與 roving tabindex」「本輪已開始計分時計分方式選擇器 disabled 並顯示鎖定原因」「回合存在但尚未開始計分時變更計分方式委派 setScoringMode」「尚無回合時變更計分方式只更新本輪設定」；`RoundControls.en.test.tsx` 新增 it「英文語系的計分方式選擇器與鎖定原因為英文」。新 prop `setScoringMode` 以展開物件傳入。
  執行兩檔：**預期 6 failed**，其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`99e3945a`。**6 failed／30 passed**（六個新 it，找不到「計分方式」／「Scoring」radiogroup），leader 複驗相符；同 commit 補 `RoundControls.test.tsx` 既有期望物件 5 處的 `scoringMode` 行
- [x] 5.2 GREEN：依 design D3、D5、D7，同一個 commit 內：兩個翻譯檔新增 `matchStage.controls` 的四個 key；`RoundControls.tsx` 新增選擇器與 prop；`app/[locale]/matchmaker/page.tsx` 接線（`setScoringMode`、`generateRound` 帶 `scoringMode`）；兩個 `RoundControls` 測試檔的 render 輔助函式補傳新 prop 的替身。
  驗收：`components/matchmaker/`、`app/`、`i18n/` 全綠、既有 it 數量不減；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`29ffb60e`。`components/matchmaker/` 253、`app/` 48、`i18n/` 44 passed；全套 257 檔／1583 passed（雙鎖）；tsc exit 0；ESLint 0 errors。`RoundControls.en.test.tsx` 既有 it 的群組清單插入 scoringMode、計時索引改為 `groups[3]`（design apply 追記）
- [x] 5.3 REFACTOR：檢查 `RoundControls.tsx` 三個 radiogroup 的鍵盤處理是否有可共用而未共用的重複（只在不改既有行為與測試的前提下整理）；檔頭註解的控制項清單與實際一致；無壞味道註記 skipped
  - 紀錄：`27ca5fb9`（檔頭控制項順序改為與畫面一致、補計分方式鎖定原因註解）、`623ea791`（方向鍵 it 補 focus 斷言，加入即綠）、`b02eaaa8`（leader 修正縮排）；不抽共用鍵盤 helper
  - B 組審查：Stage 1（sonnet）✅ PASS；Stage 2（opus）✅ PASS（Minor 4 項，其中 1、2、4 於 5.3 處理）；5.3 REFACTOR Stage 2（opus）✅ PASS。Minor 3（英文測試群組名稱寫死英文字面）不修

## 6. 前端：seed 與綁定計分板（C 組）

Depends on: §5

- [x] 6.1 RED：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts` 新增 it「seed 帶入該輪的計分方式」（真紅燈）；`components/scoreboard/ScoreboardSetup.test.tsx` 新增 it「綁定落地得分制的場次時唯讀文字顯示本輪落地與目標分數」（真紅燈）、「綁定發球得分制的場次時唯讀文字維持本輪與目標分數」（regression guard）；`ScoreboardSetup.en.test.tsx` 新增 it「英文綁定落地得分制的唯讀文字為 Round: rally to」（真紅燈）。
  執行三檔：**預期 3 failed**，其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`2c50da20`。三檔 **3 failed／41 passed**（「seed 帶入該輪的計分方式」`expected 'sideOut' to be 'rally'`；「綁定落地得分制的場次時唯讀文字顯示本輪落地與目標分數」「英文綁定落地得分制的唯讀文字為 Round: rally to」找不到文字）；「綁定發球得分制的場次時唯讀文字維持本輪與目標分數」為 regression guard、加入即綠。leader 以 APFS 複本實跑複驗相符
- [x] 6.2 GREEN：依 design D6、D7，`scoreboard-binding.ts` 的 `buildMatchSlotSeed` 帶入 `scoringMode`；`ScoreboardSetup.tsx` 綁定模式的唯讀文字；兩個翻譯檔新增 `scoreboard.setup.roundTargetScoreRally`。
  驗收：`lib/matchmaker/`、`components/scoreboard/`、`i18n/` 全綠、既有 it 數量不減；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`65eee27b`。`lib/matchmaker/`、`components/scoreboard/`、`i18n/` 合跑 78 檔／552 passed；tsc exit 0；改動檔 ESLint 0 errors；既有測試只新增 it
- [x] 6.3 REFACTOR：檢查 `buildMatchSlotSeed` 的 JSDoc 提到的帶入欄位與實際一致；無壞味道註記 skipped
  - skipped：`buildMatchSlotSeed` 的 JSDoc 已於 6.2 改為「目標分數、計分方式與對戰方式」
  - C 組審查：Stage 1（sonnet）✅ PASS；Stage 2（opus）✅ PASS。Minor 1 項（`scoreboard-binding.test.ts` 既有「整體比對」測試的註解未提 `scoringMode`）涉及改既有測試，不修，記入 design Open Questions 6

## 7. 後端：雲端保存（A 組延伸，只加測試）

Depends on: §2

- [x] 7.1 RED（regression guard）：`hono-pickball/test/matchmaker-round.test.ts` 新增 it「PUT 落地得分制的回合後 GET 取回 scoringMode 為 rally」「PUT 不含 scoringMode 的回合仍被接受並補為 sideOut」，加入即綠。執行該檔全綠；後端 `typecheck` exit 0。記錄後 commit（`test:`）
  - 紀錄：`5cbdf32b`，regression guard，加入即綠（該檔 22 passed）；後端 typecheck exit 0
- [x] 7.2 GREEN：不需實作（`hono-pickball/src/**` 零修改）；以 `git diff main --stat -- hono-pickball/src` 無輸出為證，註記 skipped
  - skipped：`git diff main --stat -- hono-pickball/src` 無輸出
  - A 組審查：Stage 1（sonnet）✅ PASS；Stage 2（opus）✅ PASS，Minor 4 項不修（見 design Open Questions 4）

## 8. E2E 撰寫（D 組，不執行）

Depends on: §6

- [x] 8.1 RED（E2E 驗收，合併前 gate）：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts` 新增 test「落地得分制的回合進入計分板後以落地得分制計分並回填比分」「本輪開始計分後計分方式控制項停用並說明原因」「產生本輪前選擇落地得分後新回合為落地得分制且重新整理後保留」「綁定落地得分制含球員姓名色塊時多 viewport 仍零捲動」；`tests/e2e/i18n/matchmaker-play.spec.ts` 新增 test「英文對戰頁選擇 Rally 後進入計分板顯示 Round: rally to」。文案取自 `messages/*.json`；種子與輔助函式比照同檔既有 test。
  **不執行**，只跑 `playwright test --list`：總數為 1.1 的值 ＋21（1.1 實測 1095，預期 1116）、檔數不變。tsc exit 0；改動檔 ESLint 0 errors。commit（`test:`）
  - 紀錄：`7be3b44d`（五個 test）、`e82dda65`／`40acb08b`（英文 test 的 CJK 掃描改為排除 header 的可見文字：計分板頁有 navbar 且沒有 `<main>`，比照 `i18n/scoreboard.spec.ts` 的 `visibleTextOutsideHeader`）、`4eff364a`（Stage 2 Minor：`seedMatchSlot` 加選填 `scoringMode` 取代未定義執行順序的第二段 init script；名稱行斷言改為帶「· 」前綴以免命中設定列）。**E2E 驗收（合併前 gate），未執行、未宣稱紅燈**。`--list` **1116 tests in 53 files**（四個 specs test ×5 project、英文 test ×1 i18n）；tsc exit 0；兩檔 ESLint 0 errors
  - D 組審查：Stage 1（sonnet）✅ PASS；Stage 2（opus）✅ PASS（Minor 6 項，1、2 已修，3～6 不修）
- [x] 8.2 GREEN：不需實作（行為已由 §2～§6 提供）；註記 skipped
  - skipped

## 9. 驗收

Depends on: §7, §8

- [x] 9.1 驗收（指令）：根目錄 tsc、核心與後端 `typecheck` 皆 exit 0；雙鎖前端 lint 的 errors／warnings 與 1.1 相同
  - 紀錄（HEAD `c1565b5c`）：`pnpm -r exec tsc --noEmit` exit 0、核心 `typecheck` exit 0、後端 `typecheck` exit 0；雙鎖前端 lint **0 errors／3 warnings**（與 1.1 相同）
- [x] 9.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端為 1.1 的 ＋0 檔／＋23 個 it、後端 ＋0 檔／＋2 個 it、核心與 1.1 完全相同（預期 257／1587、29／244、13／36）
  - 紀錄（HEAD `c1565b5c`）：前端 **257 檔／1587**、後端 **29 檔／244**、核心 **13 檔／36**，全綠、無 EPERM；與 environment 預期值完全一致（前端 ＋0／＋23、後端 ＋0／＋2、核心不變）
  - verify 修正追記：前端新增 2 個 regression guard it（`e674704a`），預期改為 **257／1589**（後端、核心不變），由 coordinator 於合併前複驗
- [x] 9.3 驗收（指令）：`git diff main --stat -- nextjs-pickball hono-pickball packages` ⊆ proposal Impact＋design「既有測試檔變動清單」；`git diff main --stat -- hono-pickball/src openspec/specs openspec/schemas docs pnpm-lock.yaml '**/package.json' nextjs-pickball/playwright.config.ts packages/pickball-core/src/api` 無輸出；test-plan「指令驗收」五項通過
  - 紀錄：禁區路徑 diff 無輸出；`nextjs-pickball hono-pickball packages` 變動 38 檔，皆在 proposal Impact＋design「既有測試檔變動清單」（含 apply 追記）內；補一行的 fixture 檔 `git diff -U0` 皆只有一行 `+scoringMode: "sideOut",`；`i18n/` 只有 `core-error-messages.test.ts` 的 fixture 一行；`core-error-codes.test.ts` 綠（28 碼不變，`setScoringMode` 無 errorCode）；delta spec 42 個驗收錨點在對應檔各恰 1 處；`--list` **1116 tests in 53 files**
- [x] 9.4 驗收（指令）：先停 dev server、清 `.next`，雙鎖前端 build 成功且路由表的 ●／ƒ 與 `main` 相同；雙鎖後端 build（`wrangler deploy --dry-run`）成功。build 後清 `.next`
  - 紀錄：dev server 未啟動（`lsof -i :3005 -i :8787` 無輸出），清 `.next` 後雙鎖前端 build exit 0、後端 build（`tsc --noEmit && wrangler deploy --dry-run`）exit 0；以 APFS 複本 `/tmp/pickball-red` checkout `95150c85` 雙鎖 build 取得 `main` 路由表，兩者 14 行 ●／ƒ 完全相同（`diff` 無輸出）；build 後清 `.next`，`next-env.d.ts` 無變動
- [x] 9.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate add-round-scoring-mode --strict` 通過；各 ADDED Requirement 本文 ≤ 500；Stage 1、Stage 2 各組結論與 Final 結論記於本 task；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`openspec validate add-round-scoring-mode --strict` valid；ADDED Requirement 本文長度 match-stage 339／276／318／148／192、round-lifecycle 415／306／244／344、scoreboard 262，皆 ≤ 500。
    各組審查：A 組 Stage 1 ✅ PASS／Stage 2 ✅ PASS（Minor 4 不修，design OQ4）；B 組 Stage 1 ✅ PASS／Stage 2 ✅ PASS（Minor 1、2、4 於 5.3 處理，5.3 REFACTOR Stage 2 ✅ PASS）；C 組 Stage 1 ✅ PASS／Stage 2 ✅ PASS（Minor 1 不修，design OQ6）；D 組 Stage 1 ✅ PASS／Stage 2 ✅ PASS（Minor 1、2 已修 `4eff364a`）。B 組的 commit 順序瑕疵見 design OQ5。
    Final Code Review（opus）：⚠️ APPROVED WITH MINORS，無 Critical／Important；M2 已修（`3e182977`），其餘記入 design OQ7。審查者寫入的 agent memory 另以 `2d15d61f` commit。
    勾選 30／34（未勾 9.6～9.9 屬 coordinator）；各 task 紀錄引用的 commit 皆在 `git log main..HEAD` 內
- [x] 9.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清殘留 process、清 `.next`、雙鎖、預熱後執行全瀏覽器 gate 全綠；特別確認 8.1 的五個 test 與既有的 `scoreboard-binding.spec.ts`、`match-stage.spec.ts`、`i18n` project 在各 project 通過。失敗不得自行判定為雜訊：隔離重跑 → 看負載 → 以 APFS 複本對照 `main`。數字記入本 task
  **紀錄**：gate 在 HEAD `fe6070b8`（程式碼與 `ebacc94d` 相同）：i18n 89 ×2（metadata 18.3s／8.1s、guide/tour console 13／0）、user-data 50、recording 12 全過；chromium 192＋1 failed、firefox 179＋13s＋1 failed、mobile-chrome 188＋3s＋2 failed；webkit 分 4 片 44＋5s／40＋8s／47＋1 failed／48、mobile-safari 同 44＋5s／40＋8s／47＋1 failed／48。
  ① 五個 project 共同失敗 `player-stats.spec.ts:543`「瀏覽統計頁不改動任何持久化資料」：該 test 逐字比對 `matchmaker:round:v1`，前提是種子已是 schema 正規化形狀；種子缺 `scoringMode`，統計頁 hydrate 後依 `RoundSchema` 回寫補上 `"scoringMode":"sideOut"`（向後相容的預期行為）。以 `c15700bc` 只在該 fixture 補欄位（design「既有測試檔變動清單」gate 追記），五個 project 重跑該檔 40／40 全過。
  ② mobile-chrome `route-view-transition.spec.ts:79`（三次重試都沒量到過場）：gate 當時 15 分鐘 load 約 20；隔離 `--repeat-each=5` 分支 30／30、APFS 複本對照 `main@95150c85` 30／30，本 change 未動導覽，判定環境性。
- [x] 9.7 preview（coordinator）：最終 HEAD 清 `.next` 後以 workerd preview 檢查 `/matchmaker`、`/en/matchmaker` 皆 200；選「落地得分」產生本輪、進計分板打兩球、返回對戰頁，計分方式為鎖定狀態。結果記入本 task
  **紀錄**（HEAD `c15700bc`）：`opennextjs-cloudflare build` 成功；preview（:8796，:8790 被他專案佔用故改埠）下 `/`、`/en`、`/matchmaker`、`/en/matchmaker`、`/scoreboard`、`/en/scoreboard`、`/api/health` 皆 200。4 人名單選「落地得分」產生本輪 → 進計分板顯示「本輪落地 11 分制」→ 對方連贏兩球得 2 分 → 回對戰頁「落地得分」為 checked 且 disabled、顯示 `scoringModeLocked` 文案；`/en/matchmaker` 有 `Scoring` radiogroup；console 0 錯誤。
- [x] 9.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  **紀錄**：第 1 輪 0／1／4 → 全部處置；第 2 輪 0／2／2 → 全部修正；第 3 輪 0／0／1 → `a2078449` 修正；收斂，無 critical。處置見 design「Verify 處置紀錄」。
- [x] 9.9 合併封存（coordinator）：合併後複驗 tsc 與單元測試；archive；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 不多於封存前（design D9）；`round-lifecycle`、`match-stage`、`scoreboard`、`pickball-core`、`user-data-sync` 以 root `CLAUDE.md` 的 python 計數法確認無重複標題；合併後於 `docs/i18n-runbook-l1-l9.md`「術語表」新增 `#### C2 追加（2026-12-08 add-round-scoring-mode）`：計分方式（句中受詞）→ scoring method（design「新增翻譯用語」）；design Open Questions 1 的處置結果告知使用者；**提醒使用者 push 後先確認 `hono-pickball` 部署完成再部署前端**
  **紀錄**：`1eca4877` 合併（`--no-ff`）；合併後 tsc 三段 exit 0、lint 0／3、單元前端 257／1589、後端 29／244、核心 13／36、build 成功。`openspec archive` 套用 ＋10／~5（match-stage ＋5／~1、pickball-core ~1、round-lifecycle ＋4／~2、scoreboard ＋1、user-data-sync ~1）；封存前後 `validate --all --strict` 皆 0 ERROR／161 WARNING；五份主 spec 無重複標題。術語表新增「C2 追加」。Open Questions 1（setup 槽不跟回合更新）由下一個 change `align-setup-slot-with-round` 處理，已告知使用者；部署順序提醒（先 hono-pickball 後前端）已告知使用者。
