# Tasks: scoreboard-wake-lock

> **TDD 分層**（design「Decision D7」）：**2.1、3.1 是真紅燈**——寫完測試後先在 shell 執行並看到失敗，記下失敗訊息摘要與 failed／passed 數再 commit。2.1 的失敗原因須為「`./screen-wake-lock` 模組解析失敗」；3.1 須為「`holdScreenWakeLock` 未被呼叫」類的斷言失敗，不是語法、型別或 mock 設定錯誤。其餘列標 **regression guard**（不改即綠，照實寫）、**E2E 驗收（合併前 gate）** 或 **不適用 TDD**。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **2.1 的 RED commit 有 TS2307**（測試匯入尚不存在的模組，root `CLAUDE.md`「Hooks」所述的合法 RED）：2.1、2.2 須在同一次派工內連續完成，leader 不得停在兩者之間（主 repo 的 Stop hook 會擋）。其餘每個 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **逐 task 一個 commit**：RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（skipped 則不 commit）、文件 `docs:`、紀錄 `chore:`；`test:` 與 `feat:` 不合併。commit 不加任何 footer。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --filter ./nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（6.6）。
>
> **指令一律在 repo 內執行**：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && <指令>`（同一個 shell 呼叫內）。在 repo 外的 cwd 執行 pnpm 會被 corepack 換成 12.9.1 而失敗。
> **單檔測試**：`pnpm --filter ./nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
> **重負載**（全套單元測試、全套 lint、build、dev server）：一次只跑一個、前景執行；單檔或單目錄 vitest 不算。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`不適用 TDD`；`驗收（指令）`；`使用者手動驗收`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、不改翻譯檔與 `i18n/**`、不改 `hooks/**`（含 `useRecordingSession.ts` 與其測試）、不改 `playwright.config.ts`、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：**無**（design「既有測試檔變動清單」）。既有測試因改動轉紅時停下回報。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/scoreboard-wake-lock`、`git status --porcelain` 為空；`pnpm install` 後 porcelain 仍為空；
  依序（一次一個、前景）跑 `pnpm test`（記錄前端／後端／核心三組檔數與測試數）、`pnpm -r exec tsc --noEmit`、`pnpm --filter ./packages/pickball-core typecheck`、`pnpm --filter ./hono-pickball typecheck`、`pnpm lint`（errors／warnings）、`pnpm --filter ./nextjs-pickball exec playwright test --list`（總數與各 project 數量，預期 `1144 tests in 53 files`）；
  回填 environment.md「Verification」（含 `git rev-parse HEAD` 的完整 SHA 與分支起點）並 commit（`chore:`）
  - 紀錄：HEAD `b7be13561e3b0325f1343ee2a475c6158923d2ed`；porcelain 空（install 前後）。`pnpm test` 以 `test:web`／`test:api`／核心 `test --run` 三段依序執行（單一前景呼叫時限所致，範圍相同）：前端 259 檔／1620、後端 29 檔／244、核心 13 檔／36，全過；tsc 三段 exit 0；lint 0 errors／3 warnings；`--list` `Total: 1144 tests in 53 files`（五個瀏覽器各 198、i18n 89、user-data 53、recording 12）。與 P0 基準完全相同
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**——
  ① `git log --oneline 3ce367f0..main` 若有新 commit，以 `git diff 3ce367f0 main --stat` 確認未動 proposal Impact 所列檔案、`hooks/useRecordingSession*`、`hooks/hooksInventory.test.ts` 與 `openspec/specs/scoreboard/spec.md`；有動到就停下回報 coordinator；
  ② 逐列核對 design「Context」：`hooks/useRecordingSession.ts:84-134` 為螢幕常亮 effect；`components/scoreboard/Scoreboard.tsx` 的 hook 呼叫在兩處早退（`bindingStatus === "missing"`、`isContentBlocked(syncStatus)`）之前；`hooks/hooksInventory.test.ts` 讀主 spec `pickleball-guide-page`；`components/scoreboard/Scoreboard.en.test.tsx` 有 `status: "playing"` 的渲染；
  ③ `nextjs-pickball/lib/scoreboard/screen-wake-lock.ts`、`screen-wake-lock.test.ts`、`components/scoreboard/Scoreboard.wake-lock.test.tsx`、`tests/e2e/specs/scoreboard-wake-lock.spec.ts` 皆不存在；
  ④ `DO_NOT_TRACK=1 openspec validate scoreboard-wake-lock --strict` valid、0 WARNING。
  任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：①～④ 全部符合（scoped diff 無輸出；Context 行號不變；四個新檔不存在；validate valid、0 WARNING），詳見 design.md「apply 1.2 查證結果」，commit `a60b708e`

## 2. 螢幕常亮模組（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`，依 test-plan「測試替身約定」與下列 7 個 it（名稱逐字）：
  「頁面可見時以 screen 申請螢幕常亮，停止時釋放自己的 sentinel」「頁面隱藏時不申請，回到可見時才申請」「瀏覽器自行釋放後回到可見時重新申請，停止後不再申請」「申請尚未完成就停止時，晚到的 sentinel 立即釋放」「不支援螢幕常亮時靜默略過」「申請或釋放被拒時靜默略過，回到可見時再試」「兩個持有者各自持有 sentinel，停止其中一個不釋放另一個」；
  測試以 `import { holdScreenWakeLock } from "./screen-wake-lock"` 取用（檔案尚不存在）。
  執行 `pnpm --filter ./nextjs-pickball test --run lib/scoreboard/screen-wake-lock.test.ts`：**預期該檔 1 個 suite 失敗、0 個 it 執行**，訊息為 `./screen-wake-lock` 模組解析失敗。記下訊息摘要後 commit（`test:`）；tsc 預期只有該 import 的 TS2307
  - 紀錄（A 組 Implementer，sonnet）：`pnpm --filter ./nextjs-pickball test --run lib/scoreboard/screen-wake-lock.test.ts` → `Error: Failed to resolve import "./screen-wake-lock" from "lib/scoreboard/screen-wake-lock.test.ts". Does the file exist?`（`vite:import-analysis`），`Test Files  1 failed (1)`、`Tests  no tests`（1 個 suite 失敗、0 個 it 執行），只跑一次；RED commit 時 `pnpm -r exec tsc --noEmit` 只有 `screen-wake-lock.test.ts(2,36): error TS2307`。commit `9532f34a`
- [x] 2.2 GREEN：新增 `nextjs-pickball/lib/scoreboard/screen-wake-lock.ts`，匯出 `holdScreenWakeLock(): () => void`，行為依 delta「計分板螢幕常亮的申請與重新申請」「…靜默降級」「…各自持有」與 design D1、D3；瀏覽器 API 只在函式內觸碰；檔頭註解說明與 `hooks/useRecordingSession.ts` 的錄影常亮各自獨立、刻意不共用（design D2）。
  驗收：2.1 的檔 7 passed；`pnpm -r exec tsc --noEmit` exit 0；兩檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`Test Files  1 passed (1)`、`Tests  7 passed (7)`；tsc exit 0；兩檔 ESLint exit 0。commit `ceb6163a`（與 2.1 同一次派工內連續完成）
- [x] 2.3 REFACTOR：檢查申請防重入、停止後的清理、rejection 接住的位置與測試替身還原是否清楚一致；有改動則 7 個 it 仍綠並 commit（`refactor:`），無壞味道註記 skipped
  - 紀錄：skipped（防重入以 `stopped`／`requesting`／`sentinel` 三個旗標集中在 `acquire` 開頭；rejection 集中在 `acquire` 的 try/catch 與 `releaseQuietly`；`afterEach` 以 `vi.unstubAllGlobals()` 與 `Reflect.deleteProperty` 還原），無 commit
  - 附記：Implementer 回報 Write 工具的 PostToolUse 逐檔 ESLint hook 兩次出現 `Can't spawn program: program not found`（corepack），屬 hook 執行環境問題、非 lint 錯誤；改以 `pnpm --filter ./nextjs-pickball exec eslint <檔案>` 手動驗證 exit 0

## 3. 計分板接線（B 組）

Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`，依 test-plan「測試替身約定」mock `next/navigation`、`@/hooks/useScoreboardStore`、`@/hooks/useRecordingSession` 與 `@/lib/scoreboard/screen-wake-lock`，4 個 it（名稱逐字）：
  「計分進行中申請螢幕常亮，回到 setup 或比賽結束時釋放」「卸載計分板時釋放螢幕常亮」「綁定場次與雲端模式計分進行中同樣申請螢幕常亮」「提示畫面取代計分板時不申請螢幕常亮，回到計分畫面才申請」。
  執行 `pnpm --filter ./nextjs-pickball test --run components/scoreboard/Scoreboard.wake-lock.test.tsx`：**預期 4 failed／0 passed**，失敗皆為 `holdScreenWakeLock` 呼叫次數斷言（第四個 it 失敗在最後「改 `synced` 後呼叫 1 次」的斷言）。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄（B 組 Implementer，sonnet）：`pnpm --filter ./nextjs-pickball test --run components/scoreboard/Scoreboard.wake-lock.test.tsx` → `Test Files  1 failed (1)`、`Tests  4 failed (4)`（0 passed）；四個 it 皆為 `expected "vi.fn()" to be called 1 times, but got 0 times`，分別在第一次 `playing`（第 71 行）、render 後（第 93 行）、第一個組合（第 115 行）、改 `synced` 再 rerender 後（第 138 行；前兩個「不申請」斷言先通過）；tsc exit 0；新檔 ESLint exit 0。commit `869fc724`
- [x] 3.2 GREEN：依 design D1、D4 修改 `nextjs-pickball/components/scoreboard/Scoreboard.tsx`：匯入 `holdScreenWakeLock`；在 `useLeaveConfirm` 之後、`bindingStatus === "missing"` 早退之前加入 `keepScreenAwake` 衍生布林與 effect（依賴只有 `keepScreenAwake`），附一句說明「為什麼排在早退之前、為什麼提示畫面不持有」的註解。
  驗收：3.1 的檔 4 passed；`pnpm --filter ./nextjs-pickball test --run components/scoreboard/ hooks/useRecordingSession` 全綠（既有檔不改即綠，regression guard）；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：3.1 的檔 `Tests  4 passed (4)`；`components/scoreboard/ hooks/useRecordingSession` → `Test Files  21 passed (21)`、`Tests  67 passed (67)`（既有 `Scoreboard*.test.tsx` 三檔與 `useRecordingSession` 兩檔不改即綠，regression guard）；tsc exit 0；兩檔 ESLint exit 0。`Scoreboard.tsx` +13 行（`useEffect` 匯入、`holdScreenWakeLock` 匯入、`keepScreenAwake` 與 effect 於第 109～117 行，在 `useLeaveConfirm` 之後、第一個早退之前）。commit `255c3a57`
- [x] 3.3 REFACTOR：檢查 `keepScreenAwake` 的命名與位置、註解與 delta 用語是否一致；有改動則 3.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped
  - 紀錄：skipped（`keepScreenAwake` 命名與 design D1、D4 一致，條件與 delta 用語逐字對應，註解只寫為什麼），無 commit

## 4. E2E spec（C 組）

Depends on: §3

- [x] 4.1 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`，依 design D6 與 test-plan 三個 `e2e` 列撰寫 3 個 test（名稱逐字）：「計分進行中持有螢幕常亮，重置比賽後釋放」「瀏覽器不支援螢幕常亮時計分照常且頁面無錯誤」「螢幕常亮申請被拒時計分照常且頁面無錯誤」；文案一律取自 `@/messages/zh-TW.json`（帶參數者以 `createTranslator` 渲染），不寫死中文字面量。
  **不執行**；驗收：`pnpm --filter ./nextjs-pickball exec playwright test --list` 為 `Total: 1159 tests in 54 files`、新檔的 3 個 test 各出現在 chromium、firefox、webkit、mobile-chrome、mobile-safari 五個 project；tsc exit 0；該檔 ESLint 0 errors。commit（`test:`）
  - 紀錄（C 組 Implementer，sonnet）：**未執行**（E2E 驗收（合併前 gate），未宣稱紅燈或綠燈）。`playwright test --list` → `Total: 1159 tests in 54 files`；新檔 3 個 test（第 110、138、153 行）各出現在 chromium、firefox、webkit、mobile-chrome、mobile-safari；tsc exit 0；該檔 ESLint exit 0。中文只出現在註解、3 個 test 名稱與 `test.describe("/scoreboard 螢幕常亮")` 群組名稱（與既有 `scoreboard.spec.ts`、`match-stage.spec.ts` 的中文 describe 同類）；文案皆取自 `zh` 與 `createTranslator`。commit `658490b0`

## 5. 文件（C 組）

Depends on: §3

- [x] 5.1 不適用 TDD（只改文件）：`nextjs-pickball/CLAUDE.md`「目錄約定」`lib/` 那一列的 `scoreboard/（storage、storage-keys、match-slots、radio-navigation；…）` 在 `radio-navigation` 之後補上 `screen-wake-lock`（`holdScreenWakeLock`：計分進行中的螢幕常亮，由 `Scoreboard.tsx` 依計分狀態呼叫，與錄影的螢幕常亮各自持有），其餘文字不動。
  驗收：`git diff main -- nextjs-pickball/CLAUDE.md` 只有這一處。commit（`docs:`）
  - 紀錄：`git diff main -- nextjs-pickball/CLAUDE.md` 為 1 行改動（`radio-navigation` 之後插入「、screen-wake-lock（`holdScreenWakeLock`：…各自持有）」），LF。commit `895d4f00`

## 6. 驗收

Depends on: §4、§5

- [x] 6.1 驗收（指令）：`pnpm -r exec tsc --noEmit`、核心與後端 `typecheck` 皆 exit 0；`pnpm lint` errors／warnings 與 1.1 相同
  - 紀錄：`pnpm -r exec tsc --noEmit`、`pnpm --filter ./packages/pickball-core typecheck`、`pnpm --filter ./hono-pickball typecheck` 皆 exit 0；`pnpm lint` 0 errors／3 warnings（與 1.1 相同的三個既有 `no-unused-vars`）
- [x] 6.2 驗收（指令）：`pnpm test` 三個 workspace 全綠；前端檔數為 1.1 **＋2**、測試數為 1.1 **＋11**，後端與核心與 1.1 **完全相同**（regression guard：`useRecordingSession.test.tsx`「開啟相機且頁面可見時申請螢幕常亮，關閉後釋放」與 `hooksInventory.test.ts` 皆在其中且綠）
  - 紀錄（三個 workspace 依序各跑一次，同 1.1 的拆法）：前端 **261 檔／1631 測試**全過（1.1 的 259／1620 ＋2／＋11）；後端 **29 檔／244 測試**全過（未出現 bad port）；核心 **13 檔／36 測試**全過——後端、核心與 1.1 完全相同。regression guard 另以 `pnpm --filter ./nextjs-pickball test --run hooks/useRecordingSession.test.tsx hooks/hooksInventory.test.ts --reporter=verbose` 確認：「開啟相機且頁面可見時申請螢幕常亮，關閉後釋放」與 `hooksInventory.test.ts` 兩個 it 皆綠（2 檔／7 測試）
- [x] 6.3 驗收（指令）：test-plan「指令驗收」表逐列執行並記錄：`hooks/` 零修改且無新增檔；文案、設定、主 spec、lockfile、後端、核心零修改；`git diff main --stat -- nextjs-pickball` 恰為 proposal Impact 的 6 檔（新增 4、修改 2）；`--list` 1159／54；E2E 新檔不含寫死中文
  - 紀錄：`git diff main --stat -- nextjs-pickball/hooks` 無輸出；`git diff main --name-status --diff-filter=A -- nextjs-pickball/hooks` 無輸出；`git diff main --stat -- nextjs-pickball/messages nextjs-pickball/i18n nextjs-pickball/playwright.config.ts openspec/specs pnpm-lock.yaml package.json nextjs-pickball/package.json hono-pickball packages` 無輸出；`git diff main --name-status -- nextjs-pickball` 恰 6 檔（A：`components/scoreboard/Scoreboard.wake-lock.test.tsx`、`lib/scoreboard/screen-wake-lock.test.ts`、`lib/scoreboard/screen-wake-lock.ts`、`tests/e2e/specs/scoreboard-wake-lock.spec.ts`；M：`CLAUDE.md`、`components/scoreboard/Scoreboard.tsx`），587 行增、2 行刪；`--list` `Total: 1159 tests in 54 files`，新檔在五個瀏覽器 project 各 3；新 spec 排除註解後含漢字的行只有第 109 行 `test.describe` 群組名稱與第 110、138、153 行三個 test 名稱
- [x] 6.4 驗收（指令）：確認 :3005／:8787 無本 repo 的 listener 後 `rm -rf nextjs-pickball/.next`，`pnpm --filter ./nextjs-pickball build` exit 0；路由表中 `/[locale]/scoreboard` 仍為 ƒ，其餘路由的 ●／ƒ 與封存 `2026-12-07-target-score-lock-reason` tasks 4.4 的紀錄相同（本 change 不改路由、metadata 與 middleware）。build 後再清 `.next`，porcelain 為空
  - 紀錄：:3005／:8787 無 listener；`rm -rf nextjs-pickball/.next` 後 `pnpm --filter ./nextjs-pickball build` exit 0（一次成功）。路由表：● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`、`/[locale]/matchmaker/data`、`/[locale]/matchmaker/history`、`/[locale]/matchmaker/players`、`/[locale]/matchmaker/stats`、`/[locale]/quiz`、`/[locale]/tour`（各含 `/zh-TW/…`、`/en/…`）；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、`Proxy (Middleware)`——與封存 `2026-12-07-target-score-lock-reason` tasks 4.4 紀錄完全相同。build 後已清 `.next`，porcelain 空
- [x] 6.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate scoreboard-wake-lock --strict` 通過且 0 WARNING；以 `DO_NOT_TRACK=1 openspec show scoreboard-wake-lock --json --deltas-only` 量測四條 ADDED 本文皆 ≤ 500（propose 值 454／408／262／263）；test-plan「delta 驗收錨點」15 個名稱以 `git grep -cF` 在對應測試檔各恰 1 次；
  Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`DO_NOT_TRACK=1 openspec validate scoreboard-wake-lock --strict` → `Change 'scoreboard-wake-lock' is valid`、0 WARNING；`openspec show scoreboard-wake-lock --json --deltas-only` 量得四條 ADDED 本文 **454／408／262／263**（與 propose 值相同，皆 ≤ 500）；test-plan「delta 驗收錨點」15 個名稱（新增 it 11、新增 E2E test 3、既有 it 1）以 `git grep -cF` 在對應測試檔各恰 1 次。
    封存模擬（6.9 預期值的實測）：把 `openspec/` 複製到 scratchpad，在複本內執行 `openspec archive scoreboard-wake-lock -y`（openspec 2.3.0）→ `Totals: + 4, ~ 0, - 0, → 0`，封存目錄名為 `2026-12-11-scoreboard-wake-lock`（執行時已跨日）；`scoreboard` 主 spec Requirement **29 → 33**、Scenario **171 → 186**，python 計數法「無重複」；`validate --specs --strict` 封存前（主 repo）**0 ERROR／150 WARNING**、封存後（複本）**0 ERROR／150 WARNING**。與 tasks 6.9 的預期（Requirement 33、Scenario 186、0／150）一致。複本用完已刪除，主 repo `git status --porcelain` 為空。
    審查結論：
    - A 組：Stage 1（sonnet）**PASS**——7 個 it 名稱逐字各 1 次；紅燈以 `git show 9532f34a --stat`（只有測試檔）、`git show 9532f34a:…/screen-wake-lock.ts`（不存在）、`git diff 9532f34a HEAD -- …test.ts`（無輸出）機械複驗成立；實跑 7 passed、tsc exit 0；minor 2 項（第 127 行「stop 後 resolve 前 release 未呼叫」斷言恆真；不支援以 TypeError 進 catch 的路徑較迂迴）不要求修改。Stage 2（opus）**APPROVED**——同時最多一個申請在途、晚到 sentinel 釋放、停止時移除 listener、rejection 全接住、模組層級零觸碰；以 scratchpad 腳本實測 unhandledRejection 偵測在一個 macrotask 後有效；邊界（release 與 visibilitychange 交錯、被拒不無限重試、停止兩次安全、自行釋放後舊 listener 無害、getter 拋錯亦進 catch）皆無問題；minor 4 項（產品註解出現「替身」一詞、`requesting` 防重入與停止兩次無測試覆蓋、中途失敗時 listener 殘留影響診斷、可選的 `acquired.released` 防護）不要求修改
    - B 組：Stage 1（sonnet）**PASS**——4 個 it 名稱逐字各 1 次；斷言序列（0、1、1、2、2／0、0、1、1、2 等）與 test-plan 一致；紅燈以 `git show 869fc724 --stat`（只有測試檔）、`git diff 869fc724 HEAD -- …wake-lock.test.tsx`（無輸出）、RED 時 `Scoreboard.tsx` 的 `holdScreenWakeLock` 計數 0、RED 時模組已存在（不會因 import 提早失敗）機械複驗成立（未在 RED commit 實跑重現，因禁止改動工作樹）；實跑 4 passed、`components/scoreboard/ hooks/useRecordingSession` 21 檔／67 測試、tsc exit 0；無問題。Stage 2（opus）**APPROVED**——依賴只有布林、每得一分不重跑；Strict Mode 下兩次持有各自 closure、晚到 sentinel 釋放；`bindingStatus` 為 `pending` 且 `playing` 的組合實務上碰不到且與「pending 視同一般畫面」一致；與錄影無共用狀態；minor 3 項（未以測試釘住「playing 期間換分數不重跑」；未直接測「已持有→轉為 loading／load-failed 時呼叫 stop」，test-plan 未列、行為以同一布林翻轉處理；本機 Node 版本警告）不要求修改
    - C 組：Stage 1（sonnet）**PASS**——3 個 test 名稱逐字各 1 次；斷言與 test-plan 一致；定位用 key 與 `TeamPanel.tsx`、`ActionBar.tsx` 一致；漢字只在註解、test 名稱與 describe 名稱；`--list` 1159／54，新檔 15 行只在五個瀏覽器 project；確認 E2E 未執行（`test-results/.last-run.json` 時間早於本 change 的 commit）；5.1 只有一行；無問題。Stage 2（opus）**APPROVED**——無固定等待、探針 `configurable: true` 定義在 prototype 且只作用於該 test 的 context、Strict Mode 以 `active` 判定；以讀碼推演 (1)～(7)（載入時為 setup、`RALLY_WON` 必轉 playing、RESET 回 setup 後釋放、各引擎 prototype 覆寫可行、reject 在同一 tick 被 await 不會成為 unhandled、`createTranslator` 用法與既有 spec 一致、平行執行不共用狀態）皆預期穩定；minor 3 項（探針的 `unhandled` 未套用 `KNOWN_DEV_ONLY_NOISE` 過濾、贏球鈕定位器重複兩處、「尚未計分時 0 次」對「一掛載就申請」的錯誤實作鑑別力較弱）不要求修改
    - Final（opus，HEAD `6874cd7e`）**PASS**——範圍 9 檔（nextjs-pickball 6 檔＋本 change 目錄 3 檔）⊆ proposal Impact；主 spec、schemas、docs、runbook、lockfile、`playwright.config.ts`、翻譯檔、`i18n/**`、`hooks/**`、後端、核心無改動，既有測試檔無修改；命名一致；兩個新單元測試檔實跑 2 檔／11 測試、`--list` 1159／54、tsc exit 0；四條本文字數與錨點同上；12 個 commit 皆無 footer、標註與 commit 一一對應；跨組行為（初始 setup 不申請、RESET 後釋放、Strict Mode 下持有數仍為 1、錄影不干擾探針）一致。minor 1 項（`nextjs-pickball/CLAUDE.md` 的「依計分狀態呼叫」比 D4 的實際條件粗略，不矛盾）不要求修改；三組既有 minor 皆維持 minor
    勾選數與 `git log main..HEAD` 對照：leader 項 1.1～6.5 共 15 項全勾；實作 commit `9532f34a`（2.1）、`ceb6163a`（2.2）、`869fc724`（3.1）、`255c3a57`（3.2）、`658490b0`（4.1）、`895d4f00`（5.1），2.3、3.3 skipped 無 commit；1.1、1.2 與各組紀錄、6.1～6.5 為 `chore:`／`docs:` 紀錄 commit；6.6～6.10 為 coordinator／使用者項，未勾
- verify 前收斂（coordinator 指示，2026-12-11；不另立 checkbox，6.6～6.10 勾選未動）：
  - ① delta「提示畫面取代計分畫面時不持有螢幕常亮」Scenario 的 WHEN／THEN 補上「再改為 `"load-failed"` 重新渲染 → 停止函式被呼叫 1 次、`holdScreenWakeLock` 仍為 1 次」，test-plan 對應列同步（Requirement 本文未改，四條仍 454／408／262／263；`validate --strict` valid、0 WARNING）。commit `c61eb7a4`，test-plan 再補 `synced` 後 `stop` 0 的基準值於本紀錄同一個 commit
  - ② **regression guard**（行為已由 3.2 實作，加入即綠，未以 mutation 製造紅燈）：`Scoreboard.wake-lock.test.tsx` 第四個 it 結尾追加 `synced` 後 `stop` 為 0、改 `load-failed` 並 rerender 後 `stop` 為 1 且 `holdScreenWakeLock` 仍為 1；不新增 it、不改名稱（15 個錨點與 +11 測試數不變）。單檔 `Tests 4 passed (4)`（第一次即綠）、`components/scoreboard/` 19 檔／60 測試全綠、tsc exit 0、ESLint 0 errors。commit `bf4048aa`（Implementer sonnet）。收斂 B 組 Stage 2 的 minor「未直接測已持有→轉為 loading／load-failed 時呼叫 stop」
  - ③ `nextjs-pickball/CLAUDE.md` 的 `screen-wake-lock` 說明改為「計分畫面本體顯示且計分進行中時由 `Scoreboard.tsx` 持有的螢幕常亮，場次失效或資料未就緒的提示畫面不持有，與錄影的螢幕常亮各自持有」，與 design D4 一致；`git diff main -- nextjs-pickball/CLAUDE.md` 仍只有一行。commit `6dcb51aa`。收斂 Final 的 minor
  - 複審：Stage 2（opus）**APPROVED**——斷言、delta Scenario、test-plan 三者一致，`load-failed` 在 `isContentBlocked` 範圍內，新步驟能抓到「只排除部分提示狀態」「持有後不隨提示釋放」兩類錯誤；`bf4048aa` 只改測試檔；四條本文字數不變；commit 無 footer。minor 3 項：依賴誤含 `syncStatus` 時（非提示狀態間切換會釋放再申請）四個 it 仍抓不到，屬既有「重新渲染不重跑 effect 未以測試釘住」的延伸，不要求修改；tasks 尚未記錄本次收斂（即本段）；test-plan 漏列 `stop` 0 的基準值（已於本 commit 補上）
- [x] 6.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清 `.next`、預熱後依序（一次一個、前景）執行全瀏覽器 gate（chromium、firefox、webkit、mobile-chrome、mobile-safari、i18n、user-data、recording）全綠；特別確認 `tests/e2e/specs/scoreboard-wake-lock.spec.ts` 三個 test 在五個瀏覽器 project 皆通過，且 `tests/e2e/recording/scoreboard-recording.spec.ts` 通過（錄影常亮並存）；依 runbook「整批完成判準」5，以 `git worktree add <repo 外暫存目錄> main` 的對照複本比對中文頁可見文字**無差異**（測驗首題隨機、health 時間戳與延遲除外），用完 `git worktree remove`。失敗時先判斷是否為產品錯誤；疑似負載造成者對失敗段重跑並以同負載對照 `main`。數字記入本 task 紀錄
  - 紀錄（2026-12-11，這台為 Linux 容器，**不適用 Windows 的「WebKit 已知失敗 10 個除外」，要求真正全綠**；HEAD `da93ba1f`，Playwright 1.60.0，一次只跑一段、`--workers=2`，兩個 dev server 為手動起的單一組，預熱中英各 11 路由後確認閒置，404 相關測試排最後並 `--workers=1`）：
    - chromium 199 passed；firefox 186 passed／13 skipped；webkit 184 passed／13 skipped／**2 failed**；mobile-chrome 196 passed／3 skipped；mobile-safari 186 passed／13 skipped；user-data 53 passed；recording 12 passed；i18n（排除 404 樣式）80 passed／**1 failed**；i18n 404 段 8 passed；五個瀏覽器「全站 404 頁」10 passed。合計 1159 個，與 `--list` 相同。
    - `scoreboard-wake-lock.spec.ts` 的 3 個 test 在五個瀏覽器皆通過；`recording/scoreboard-recording.spec.ts` 通過（錄影常亮並存）。
    - 3 個失敗都不在本 change 的檔案：webkit `matchmaker-data-transfer.spec.ts:559`（`page.goto` 被另一次導覽打斷）、webkit `matchmaker-history.spec.ts:500`（navigation 使 execution context 被銷毀）、i18n `routing.spec.ts:29`（`ECONNRESET`）。三者各以 `--workers=1 --repeat-each=5` 重跑：webkit 兩個 10／10、i18n 5／5 全過。判定為偶發的時序／連線問題。**未另以同負載對照 `main` 重跑**（教訓 26 的對照以「同一測試在本 change 檔案之外、重跑全過」代替，coordinator 於此如實註記）。
    - 對照 `main`：`git worktree add /home/user/main-compare main`（repo 外），後端沿用同一個，前端分別從 HEAD 與 `main` 各起一次，以 chromium 抓中英各 11 個頁面（首頁、scoreboard、matchmaker 與其四個子頁、quiz、tour、login、health）的 `document.body.innerText`（時間戳與毫秒數已正規化）逐頁 `diff -r`：22 頁中只有 3 個檔案不同，皆為已知例外而非產品差異——`/quiz`、`/en/quiz` 首題隨機；`/en/tour` 的捲動計數器（`CourtSizeStage` 由 260 跑到 81）停在 83 對 85。其餘 19 頁逐字相同，`/tour` 中文頁同。用完 `git worktree remove`，`git worktree list` 只剩主 repo。
- [x] 6.7 preview（coordinator）：最終 HEAD 清 `.next` 後 `pnpm --filter ./nextjs-pickball preview`（workerd），`/scoreboard` 與 `/en/scoreboard` 皆 200；結束後清 `.next`
  - 紀錄（2026-12-11，最終 HEAD `da93ba1f`）：`rm -rf nextjs-pickball/.next` 後 `pnpm --filter ./nextjs-pickball preview`（`opennextjs-cloudflare build` ＋ `preview`，workerd）起於 `localhost:8787`：`/scoreboard` **200**、`/en/scoreboard` **200**（`/en/scoreboard` 的 `<title>` 為 `Scoreboard | Pickleball Guide`）。啟動時 `Request.cf` 取不到（容器擋 `workers.cloudflare.com`，wrangler 自動退回預設值）與 `/api/health` 回「Worker "hono-pickball" not found」都是因為這次只起前端、未起後端，與計分板頁無關。結束後依 PID 停止、清 `.next`，`git status --porcelain` 為空（`.open-next/` 在 gitignore）。
- [x] 6.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（最多四輪；critical 依前批裁決可再多兩輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  - 第 1 輪（2026-12-11，對象 `9545ed31`）：CRITICAL 0／WARNING 0／SUGGESTION 3。S1 不改程式碼，記入 design Risks 與後續候選（列入 runbook 後續候選，runbook 由 coordinator 更新），commit `045970b9`。S2 修正 E2E 探針：rejection 改記原因並與 `pageerror` 套用同一個 `KNOWN_DEV_ONLY_NOISE`；Implementer sonnet、Stage 2 opus **APPROVED**；tsc exit 0、該檔 ESLint 0 errors、`--list` 1159／54；commit `250f35f3`。S3 中文字面量規則納入 `test.describe(...)` 名稱，commit `045970b9`。紀錄（design「Verify 處置紀錄」、本註記）另以 docs commit 提交。處置後 `openspec validate scoreboard-wake-lock --strict` valid、0 WARNING。
  - 第 1 輪 verify **未獨立驗證**的項目：全套測試、tsc、lint、build、`--list` 採 coordinator 提供的數字；E2E 未執行（留給 6.6）；封存模擬沿用 6.5 的紀錄；真機未測（以上於第 2 輪補做，見下；6.8 已於第 2 輪收斂後勾選）
  - 第 2 輪（2026-12-11，對象 `da93ba1f`）：CRITICAL 0／WARNING 0／SUGGESTION 0，**已收斂**（verify 兩輪：0／0／3 → 0／0／0）。第 1 輪 S1～S3 皆已處置且仍成立。
  - 第 2 輪**獨立驗證**（補第 1 輪未做的項目，皆在 `da93ba1f` 上實跑）：`pnpm -r exec tsc --noEmit`、核心與後端 `typecheck` exit 0；`pnpm lint` 0 errors／3 warnings（與 1.1 相同）；核心 13 檔／36 測試、後端 29／244、前端 **261／1631** 全過；`rm -rf nextjs-pickball/.next` 後 `pnpm --filter ./nextjs-pickball build` exit 0，路由表與 6.4 相同（`/[locale]/scoreboard` 為 ƒ）；根目錄 `pnpm build` 通過；`playwright test --list` `Total: 1159 tests in 54 files`；`openspec validate scoreboard-wake-lock --strict` valid；`validate --specs --strict` 0 ERROR／150 WARNING；delta 15 個驗收錨點在測試碼中各恰 1 次；`git diff main --name-status` 產品範圍為 6 檔（A 4、M 2）。
  - 處置未改程式或測試，故 6.6 gate 不需重跑。6.8 已勾選。
- [x] 6.9 合併封存（coordinator）：`--no-ff` 合併後 archive；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR／150 WARNING**（design Context 第 12 列；不得多於封存前）；`openspec/specs/scoreboard/spec.md` 以 root `CLAUDE.md` 的 python 計數法回報「無重複」，Requirement 33、Scenario 186；本 change 無新增翻譯用語，術語表不追加；runbook「狀態快照」與「各棒紀錄」更新後 commit
  - 紀錄（2026-12-12）：在 `main` 上 `git merge --no-ff change/scoreboard-wake-lock` → 合併 commit `9241c624`（分支 HEAD `655617ca`）。`DO_NOT_TRACK=1 openspec archive scoreboard-wake-lock -y`（openspec 2.3.0）→ `Totals: + 4, ~ 0, - 0, → 0`，封存為 `openspec/changes/archive/2026-12-12-scoreboard-wake-lock`。封存後 `openspec/specs/scoreboard/spec.md` 以 root `CLAUDE.md` 的 python 計數法為 Requirement **33**、Scenario **186**、「無重複」；`validate --specs --strict` **0 ERROR／150 WARNING**（與封存前相同）。本 change 無新增翻譯用語，術語表未追加。runbook 的狀態快照與 P2「各棒紀錄」另以 docs commit 更新。
- [ ] 6.10 使用者手動驗收（不擋合併）：iPhone Safari 與 Android Chrome 各一次，未開錄影——① 開始計分後放著不動超過手機的自動鎖定時間，螢幕不熄；② 切到其他 App 再回來，仍在計分中時螢幕依然不熄；③ 比賽結束或重置後，恢復自動鎖定；④ 計分中開啟錄影相機再關閉，螢幕依然不熄（並存）。結果與機型、系統與瀏覽器版本記入 runbook「各棒紀錄」
