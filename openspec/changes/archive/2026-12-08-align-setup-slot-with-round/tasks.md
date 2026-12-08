# Tasks: align-setup-slot-with-round

> **前提**：`add-rally-scoring-mode` 與 `add-round-scoring-mode` 皆已合併封存。未完成時不得開始本 change（1.2 會核對）。
>
> **TDD 分層**（design D5）：標「真紅燈」的 it 寫完後先在 shell 執行並看到失敗（失敗原因須為行為不存在或行為差異，不是語法或 tsc 型別錯誤），記下失敗的 it 名稱與 failed／passed 數再 commit。標「regression guard」的 it 加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
>
> **每個 commit 都必須 tsc exit 0**（主 repo 的 Stop hook 會擋）。RED 與其 GREEN 須在同一次派工內連續完成。
>
> **實作期間不執行 E2E**（使用者指示）：只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。E2E 由 coordinator 在合併前 gate 一次跑（6.6）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
>
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：proposal Impact 與 design「既有測試檔變動清單」。只改前端；不新增或升級任何相依、無 migration、無新文案（`messages/*.json` 不改）、不改 `hono-pickball/**`、`packages/pickball-core/**`、`playwright.config.ts`、`openspec/specs/**`；禁止任何遠端 CF 操作、**不 push**。既有 it／test 的名稱與斷言一律不改。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/align-setup-slot-with-round`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；確認 `/tmp/lock-fast.sh`、`/tmp/heavy-lock.sh` 存在（不存在則停下回報）；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、根目錄 tsc、核心與後端 `typecheck`、雙鎖前端 lint（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification（含完整起點 SHA）並 commit（`chore:`）
  - 紀錄：起點 `a2b514a0`；前端 257／1589、後端 29／244、核心 13／36 全綠；tsc、核心與後端 typecheck exit 0；lint 0 errors／3 warnings；`--list` 1116 tests in 53 files（五瀏覽器各 193、i18n 89、recording 12、user-data 50）。完成後預期改為前端 258／1601、`--list` 1122（見 environment.md）
- [x] 1.2 驗收（指令）：**前提與現況查證**——
  ① `DO_NOT_TRACK=1 openspec list --json` 不含 `add-rally-scoring-mode`、`add-round-scoring-mode`，`openspec/changes/archive/` 有這兩者；
  ② 核對 design「Context」第一段的前提：`ScoreboardStateSchema` 與 `RoundSchema` 皆有 `scoringMode`；`buildMatchSlotSeed` 帶入 `round.scoringMode`；reducer 的 `settingsOf` 含 `scoringMode`（即 `RESET` 會保留它）；落地得分制的初始狀態 `serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`；
  ③ 逐列核對 design「Context」表的位置與現況；
  ④ 以腳本比對本 change 兩個 MODIFIED 區塊與主 spec 同名 Requirement：`match-stage`「場地區塊的計分板入口」、`round-lifecycle`「登入時回合與場次分槽以雲端為準」各恰一行不同（design D6）；不符時以最新主 spec 重新產生該區塊並只套用預期的那一句修改，記錄後繼續；
  ⑤ 讀過 `nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`、`account-switch.spec.ts` 中攔截 `/api/matchmaker/slots` 的 test，確認入口在 409 後多一次 GET 不會改變其斷言；有疑慮的列出檔名與 test 名稱；
  ⑥ `git grep -n "ensureMatchSlot\|putRemoteSlot" -- nextjs-pickball ':!*.test.*'` 的呼叫點與 design 所述一致（`CourtCard.tsx`、`useRemoteMatchSlotStore.ts`、定義處）；
  ⑦ `DO_NOT_TRACK=1 openspec validate align-setup-slot-with-round --strict` valid。
  任一項不符（④ 除外）：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：①②③⑤⑥⑦ 相符；④ `round-lifecycle` 區塊因 `add-round-scoring-mode` 封存改了「八個操作」與第 3 點列舉，已從最新主 spec 重新產生、只套用雲端入口一句，複驗恰一行不同；細節見 design Open Questions

## 2. 本機：alignSetupSlot 與 ensureMatchSlot（A 組）

Depends on: §1

- [x] 2.1 RED：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts` 新增 it「尚未開打的槽再次進入時對齊該輪的目標分數與計分方式」（真紅燈）、「對齊時保留先發球方、球員顯示資訊與場地編號」（真紅燈）、「該輪設定與槽相同時不重寫槽」（regression guard）、「alignSetupSlot 對已開打或設定相同的槽回傳 null」（真紅燈；`alignSetupSlot` 以 `import * as` 取用後轉型呼叫）。
  執行該檔：**預期 3 failed**，其餘綠（含既有的「已有進度的場次再次進入時保留既有進度不覆蓋」）。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄（`ec914b06`）：3 failed／37 passed。真紅燈：「尚未開打的槽再次進入時對齊…」`expected 11 to be 15`、「對齊時保留…」`expected 11 to be 21`、「alignSetupSlot 對已開打…」`TypeError: alignSetupSlot is not a function`；「該輪設定與槽相同時不重寫槽」regression guard 加入即綠。leader 以 `git checkout ec914b06 -- 兩檔` 重放 RED 狀態機械複驗為 3 failed | 37 passed 後還原；`git show ec914b06^:…/scoreboard-binding.ts` 無 `alignSetupSlot`。tsc exit 0
- [x] 2.2 GREEN：依 design D2、D3，`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 新增並匯出 `alignSetupSlot`，`ensureMatchSlot` 已有條目時改用它並更新 JSDoc；把 2.1 的轉型呼叫改為直接匯入。
  驗收：該檔全綠、既有 it 數量不減；`lib/matchmaker/`、`components/matchmaker/` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄（`ae903551`）：單檔 40 passed（既有 36＋新增 4）；leader 複驗 `lib/matchmaker`＋`components/matchmaker` 81 檔／709 測試全綠；tsc exit 0；兩檔 ESLint 0 errors
- [x] 2.3 REFACTOR：檢查 `ensureMatchSlot` 與 `alignSetupSlot` 的 JSDoc 沒有互相矛盾的敘述（「原樣回傳」只適用於已開打或設定相同）、`alignSetupSlot` 說明為何用 `RESET` 重建與為何以 `status === "setup"` 判定；無壞味道註記 skipped
  - skipped：兩段 JSDoc 無矛盾（原樣回傳只用於已開打或設定相同），`alignSetupSlot` 已說明 `RESET` 與 `status === "setup"` 的理由。A 組 Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，Minor 三項未處理（保留斷言 `mode` 在雙打下無鑑別力、第二個 it 未讀回持久化槽、未直接測不改輸入），不構成退回

## 3. 雲端：ensureRemoteMatchSlot（B 組）

Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `nextjs-pickball/lib/matchmaker/remote-slot-entry.ts` 的**骨架**（只有 `RemoteSlotEntryResult` 型別與 `ensureRemoteMatchSlot` 簽章，本體 `return Promise.reject(new Error("not implemented"))`，不含任何分支）；新增 `remote-slot-entry.test.ts`，以 `vi.mock("@/lib/sync/round-api", …)` 替身化 `putRemoteSlot`、`fetchRemoteSlot`，寫入 it「分槽建立成功時不再讀取並回報可導向」「分槽已存在且尚未開打時以讀回的版本寫入對齊後的分槽」「分槽已存在且已開打或設定相同時不寫入直接可導向」「分槽已不存在時仍可導向由計分板頁說明失效」「對齊寫入遇到版本衝突時仍可導向」「任一步驟未授權時回報未授權，其他失敗回報失敗」。
  執行該檔：**預期 6 failed**（promise 被拒絕）。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄（`c4838b3c`）：6 failed／0 passed，皆 `promise rejected "Error: not implemented"`；骨架無分支（`if (` 0 次）。leader 以 `git checkout c4838b3c -- 兩檔` 重放複驗 6 failed 後還原。tsc exit 0
- [x] 3.2 GREEN：依 design D4 的步驟表實作 `ensureRemoteMatchSlot`。
  驗收：該檔全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄（`a08da805`）：6 passed；tsc exit 0；ESLint 0 errors
- [x] 3.3 REFACTOR：檢查三段請求的結果對應是否有可讀性問題（例如把「結果種類 → 回傳值」的重複判斷收斂成一個小函式），註解說明 409 後為何一律 GET、第三步 409 為何視為可導向；無壞味道註記 skipped
  - 紀錄（`d7bc1259`）：`failureResult` 的參數型別改為 `RequestResult<unknown>["kind"]`；兩段「為什麼」註解已於 3.2 寫入

## 4. 雲端：CourtCard 改用新流程（B 組）

Depends on: §3

- [x] 4.1 RED（真紅燈）：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx` 的 `vi.mock("@/lib/sync/round-api", …)` 工廠補上 `fetchRemoteSlot: vi.fn()`、「雲端分槽入口」的 `afterEach` 補 `mockReset`（既有 it 不改）；新增 it「雲端分槽已存在且尚未開打時對齊該輪設定後才導向」「雲端對齊分槽失敗時不導向並提示」。
  執行該檔：**預期 2 failed**（現況 409 後直接導向），其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄（`68af2666`）：2 failed／27 passed（「雲端分槽已存在且尚未開打時對齊該輪設定後才導向」`expected "vi.fn()" to be called 2 times, but got 1 times`；「雲端對齊分槽失敗時不導向並提示」現況直接導向）。leader 以 `git checkout 68af2666 -- CourtCard.tsx CourtCard.test.tsx remote-slot-entry.ts` 重放複驗 2 failed | 27 passed 後還原。tsc exit 0
- [x] 4.2 GREEN：依 design D4，`CourtCard.tsx` 的 `handleEnterScoreboardRemote` 改為呼叫 `ensureRemoteMatchSlot` 並依三種結果處理；移除不再使用的 `putRemoteSlot` 匯入；更新該函式上方的註解與 `remoteNavigate` prop 的註解。
  驗收：`components/matchmaker/`、`lib/matchmaker/` 全綠、既有 it 數量不減（含「雲端建立分槽帶入目前帳號且未授權時刷新 session 並不導向」）；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄（`d59ab153`；`remoteNavigate` prop 註解漏改，Stage 1 後退回一次，以 `4de977a8` 補上）：`CourtCard.test.tsx` 29 passed（27＋2）；leader 複驗 `lib/matchmaker`＋`components/matchmaker` 82 檔／717 測試全綠；tsc exit 0；四檔 ESLint 0 errors
- [x] 4.3 REFACTOR：檢查 `CourtCard.tsx` 內不再有分槽 API 結果種類的判斷殘留、註解與實際流程一致；無壞味道註記 skipped
  - skipped：`CourtCard.tsx` 已無 `putRemoteSlot`、`.kind`、`conflict` 殘留，註解與流程一致。B 組 Stage 1（sonnet）APPROVED（提出 prop 註解漏改，已修）；Stage 2（opus）APPROVED，Minor 兩項未處理（`fetchRemoteSlot` 呼叫參數未斷言、GET `ok` 但 `value` 為 `undefined` 的分支無對應測試）

## 5. E2E 撰寫（C 組，不執行）

Depends on: §4

- [x] 5.1 RED（E2E 驗收，合併前 gate）：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts` 新增 test「進過計分板但未開打的場次改了本輪設定後再進入採用新設定」；`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts` 新增 test「登入時進過計分板但未開打的場次改了本輪設定後再進入採用新設定」。文案取自 `messages/*.json`；種子、登入狀態與等待同步的輔助函式比照同檔既有 test；雲端 test 結束時的清理方式比照同檔。
  **不執行**，只跑 `playwright test --list`：總數為 1.1 的值 ＋6、檔數不變。tsc exit 0；改動檔 ESLint 0 errors。commit（`test:`）
  - 紀錄（`7ab0227a`）：E2E 驗收（合併前 gate），未執行、未宣稱紅燈；`--list` 1122 tests in 53 files（1116＋6）；tsc exit 0；兩檔 ESLint 0 errors；兩個 test 名稱各恰 1 次。C 組 Stage 1（sonnet）APPROVED；Stage 2（opus）以靜態推演 APPROVED，Minor：訪客 test 第一次進入的「本輪 11 分制」前置斷言可能在 HYDRATE 前即成立（不影響鑑別力）、`selectRallyScoring` 既有註解寫「產生本輪之前」已不完全準確（不在本 diff）、radio「15」未加 `exact`（已限定在 radiogroup 內）、雲端舊行為的紅燈形式為 `waitForResponse` 逾時
- [x] 5.2 GREEN：不需實作（行為已由 §2～§4 提供）；註記 skipped
  - skipped：行為已由 §2～§4 提供

## 6. 驗收

Depends on: §5

- [x] 6.1 驗收（指令）：根目錄 tsc、核心與後端 `typecheck` 皆 exit 0；雙鎖前端 lint 的 errors／warnings 與 1.1 相同
  - 紀錄：根目錄 tsc、核心與後端 typecheck 皆 exit 0；雙鎖前端 lint 0 errors／3 warnings（與 1.1 相同）
- [x] 6.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端為 1.1 的 ＋1 檔／＋12 個 it、後端與核心與 1.1 完全相同
  - 紀錄：雙鎖全綠；前端 258 檔／1601 測試（1.1 為 257／1589，＋1 檔／＋12 it）、後端 29／244、核心 13／36（與 1.1 相同）
  - verify 第 1 輪後預期：`remote-slot-entry.test.ts` 新增 1 個 it（regression guard），前端改為 258 檔／1602 測試（＋1 檔／＋13 it）；該檔單檔 7 passed、`scoreboard-binding.test.ts` 單檔 40 passed。全套由 coordinator 於 6.6 前複驗
- [x] 6.3 驗收（指令）：`git diff main --stat -- nextjs-pickball hono-pickball packages` ⊆ proposal Impact＋design「既有測試檔變動清單」；`git diff main --stat -- hono-pickball packages nextjs-pickball/messages openspec/specs openspec/schemas docs pnpm-lock.yaml '**/package.json' nextjs-pickball/playwright.config.ts` 無輸出；test-plan「指令驗收」五項通過
  - 紀錄：`git diff main --stat -- nextjs-pickball hono-pickball packages` 共 8 檔，皆在 proposal Impact＋既有測試檔變動清單內；禁改路徑清單 diff 無輸出；指令驗收五項通過（兩個 MODIFIED 區塊各恰一行不同；後端與核心、翻譯檔無 diff；14 個新 it／test 名稱 `git grep -cF` 各 1；`--list` 1122）
- [x] 6.4 驗收（指令）：先停 dev server、清 `.next`，雙鎖前端 build 成功且路由表的 ●／ƒ 與 `main` 相同。build 後清 `.next`
  - 紀錄：無 dev server 佔用 :3005／:8787；清 `.next` 後雙鎖 build 成功；以 APFS 複本（`cp -cR` 至 `/tmp/pickball-main`，切 `main@a2b514a0`）雙鎖 build 對照，13 條路由的 ●／ƒ 完全相同（`/[locale]` 與 matchmaker 五頁、login、quiz、tour 為 ●；`_not-found`、health、scoreboard、`/api/[[...route]]` 為 ƒ）；build 後清 `.next`、刪除複本
- [x] 6.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate align-setup-slot-with-round --strict` 通過；兩條 ADDED Requirement 本文 ≤ 500；Stage 1、Stage 2 各組結論與 Final 結論記於本 task；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`openspec validate align-setup-slot-with-round --strict` valid；ADDED 本文 437（match-stage）、492（round-lifecycle）皆 ≤ 500；ADDED 標題與主 spec 無逐字重複
  - Stage 1／Stage 2：A 組 sonnet APPROVED／opus APPROVED；B 組 sonnet APPROVED（提出 `remoteNavigate` prop 註解漏改，退回一次以 `4de977a8` 修正）／opus APPROVED；C 組 sonnet APPROVED／opus APPROVED（靜態推演）。各組 Minor 已記於 2.3、4.3、5.1，未處理、不構成退回
  - Final Code Review（opus）：APPROVED，Critical 無；Important 1 項屬 coordinator 職責——`nextjs-pickball/CLAUDE.md` 對戰頁雲端模式條目（「PUT（version 0）結果為 ok 或 conflict 才導向」）已過時，該檔不在 Impact，apply 期間未改，建議合併前由 coordinator 以獨立 `docs:` commit 更新（見 design Open Questions）；Minor：同意 match-stage「計分板入口的 seed 帶入該輪計分方式」一句不需 MODIFIED 的判定
  - 勾選對照：§1～§5 與 6.1～6.5 共 18 項已勾（總 22 項），6.6～6.9 由 coordinator 執行；`git log main..HEAD` 中實作 commit 為 A `ec914b06`（2.1）、`ae903551`（2.2）；B `c4838b3c`（3.1）、`a08da805`（3.2）、`d7bc1259`（3.3）、`68af2666`（4.1）、`d59ab153`＋`4de977a8`（4.2）；C `7ab0227a`（5.1）；2.3、4.3、5.2 skipped 無 commit；其餘為 leader 的 `chore:`／`docs:` 紀錄 commit
- [x] 6.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清殘留 process、清 `.next`、雙鎖、預熱後執行全瀏覽器 gate 全綠；特別確認 5.1 的兩個 test、既有的 `scoreboard-binding.spec.ts` 與 `user-data` project（`round-sync.spec.ts`、`account-switch.spec.ts`）通過。失敗不得自行判定為雜訊：隔離重跑 → 看負載 → 以 APFS 複本對照 `main`。數字記入本 task
  - 紀錄（`b3ad6af2`，其後僅改文件）：i18n 89／89、chromium 194／194、firefox 181 passed＋13 skipped、mobile-chrome 191 passed＋3 skipped、user-data 51／51、recording 12／12、webkit 四片 180 passed＋13 skipped＋1 failed、mobile-safari 四片 169 passed＋13 skipped＋12 failed、i18n 第二輪 89／89；metadata 與 guide／tour console 檢查通過
  - 失敗處置：13 個失敗（webkit `visual-export.spec.ts` 1；mobile-safari `auth-session`／`guide-skills`／`match-stage` 10、`matchmaker-history` 2）全為 page 建立或 `beforeEach` 逾時，發生於系統負載 40～52 期間（其他 session 的全碟 `bfs` 掃描與 Spotlight 索引；mobile-safari 第 1 片耗時 41.9 分鐘，平常約 3 分鐘）。負載降至 20 以下後隔離重跑：webkit `visual-export.spec.ts` 10／10、mobile-safari 四檔 52／52 全綠，判定為環境因素，非迴歸
  - 5.1 兩個 test 於 chromium、firefox、mobile-chrome、webkit、mobile-safari 與 user-data 皆通過；`scoreboard-binding.spec.ts` 全檔、`round-sync.spec.ts`、`account-switch.spec.ts` 皆通過
- [x] 6.7 preview（coordinator）：最終 HEAD 清 `.next` 後以 workerd preview 檢查 `/matchmaker` 為 200；產生一輪、進第一場計分板後返回、改目標分數與計分方式、再進同一場，設定列為新的設定。結果記入本 task
  - 紀錄（`54a03f7c`，埠 8796）：OpenNext build exit 0；`/`、`/en`、`/matchmaker`、`/en/matchmaker`、`/scoreboard`、`/en/scoreboard`、`/api/health` 皆 200。訪客走查：第一次進入顯示「本輪 11 分制」→ 返回改為 15 分、落地得分 → 再進同一場顯示「本輪落地 15 分制」，舊設定文字不存在；console error 0
- [x] 6.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  - 紀錄：第 1 輪 0 critical／1 warning／5 suggestion，全部處理（W1 由 coordinator 更新 `nextjs-pickball/CLAUDE.md`）；第 2 輪 0／0／2，兩項皆為文件敘述，已修正（`54a03f7c`）。第 2 輪無 critical 與 warning、修正僅動文件，收斂不再跑第 3 輪
- [x] 6.9 合併封存（coordinator）：合併後複驗 tsc 與單元測試；archive；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 不多於封存前（design D6）；`match-stage`、`round-lifecycle` 以 root `CLAUDE.md` 的 python 計數法確認無重複標題；proposal「已知限制」兩點告知使用者
  - 紀錄：合併 `6595320b`；合併後複驗 tsc 三段 exit 0、lint 0 errors／3 warnings、單元測試前端 258／1602、後端 29／244、核心 13／36 全綠；build 首次因 Google 字型下載暫時失敗（`Error while requesting resource`），清 `.next` 重跑成功。封存後 `openspec validate --specs --strict` 0 ERROR、161 WARNING（與封存前相同）；`match-stage`、`round-lifecycle` 無重複標題；「已知限制」兩點已告知使用者
