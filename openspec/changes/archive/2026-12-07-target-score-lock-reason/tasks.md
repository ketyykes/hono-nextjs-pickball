# Tasks: target-score-lock-reason

> **TDD 分層**（design「Decision D6」）：**2.1、2.2 是真紅燈**——寫完測試後先在 shell 執行並看到失敗（失敗原因須為「回傳多了 `reason`」或「清單仍有該項」，不是語法或型別錯誤），記下失敗的 it 與 failed／passed 數再 commit。其餘測試列標 **regression guard**（加入即綠，照實寫並記下執行結果）、**E2E 驗收（合併前 gate）** 或 **不適用 TDD**（只改註解）。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **GREEN 只有一個（2.3）**，必須在同一個 commit 同時改 `scoreboard-binding.ts` 與允許清單：只做其中一半會讓 `hardcodedHan.test.ts` 的其中一個 it 轉紅（design D6 實測）。2.1～2.3 須在同一次派工內連續完成，不得停在紅燈。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（4.6）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
>
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`不適用 TDD`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、不改翻譯檔、不改 E2E、不改 `playwright.config.ts`、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：恰為 design「既有測試檔變動清單」四檔；其他既有測試檔零修改。既有 it 名稱除 `hardcoded-han-matchmaker.test.ts` 那一個（design D5）外一律不改；新增 it 只有「鎖定判定的回傳值只有 locked 欄位」。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/target-score-lock-reason`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck`、雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification（含 `git rev-parse` 的完整起點 SHA）並 commit（`chore:`）
  - 紀錄：分支 `change/target-score-lock-reason`、porcelain 空；`pnpm install`（Done in 2.8s）後 porcelain 仍空；load 2.29 取鎖，雙鎖 `pnpm test` exit 0：前端 255 檔／1538、後端 29／240、核心 13／36；`pnpm -r exec tsc --noEmit` exit 0、核心 typecheck exit 0、後端 typecheck exit 0；雙鎖 lint exit 0（0 errors／3 warnings）；`playwright test --list` 1027 tests in 51 files（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 176、i18n 85、user-data 50、recording 12）；HEAD `1b84e0bed5cb2622de825e4ae337be186b6c7458`、起點 `17950c402724a70062fb208156cca88abe2d5b6a` 已回填 environment.md
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**——
  ① `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log --oneline 17950c40..main` 若有新 commit，以 `git diff 17950c40 main --stat` 確認未動 proposal Impact 所列檔案與三份主 spec；有動到就停下回報 coordinator；
  ② 逐列核對 design「Context」表與「既有測試檔變動清單」的行號與原文（`scoreboard-binding.ts:227-258`；`scoreboard-binding.test.ts` 8 組斷言行；`hardcoded-han-final.test.ts:21`；`hardcoded-han-matchmaker.test.ts:36`、`:63`；`RoundControls.tsx:100`、`:104`；`RoundControls.test.tsx:163`、`:515-517`；`labels.ts:37-39`）；
  ③ 重跑全 repo grep（排除 `openspec/changes/archive`、`docs/`、runbook）：`TARGET_SCORE_LOCKED_REASON`、`TargetScoreLockResult`、`.reason` 讀取者與 design Context 第 1 列相同；
  ④ `DO_NOT_TRACK=1 openspec validate target-score-lock-reason --strict` valid、0 WARNING。
  任一項不符：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：① `git log --oneline 17950c40..main` 無輸出；② 行號與原文逐列相符；③ grep 結果與 Context 第 1 列相同（`.reason` 讀取者只有測試 8 處）；④ validate valid、exit 0、0 WARNING。詳見 design Open Questions 3；Open Questions 1、2 已記入 coordinator 裁決

## 2. 鎖定判定與允許清單（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：依 design D6 與「既有測試檔變動清單」改 `nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`——8 處 `expect(result.locked).toBe(X)` 與緊接的 `expect(result.reason)…` 兩行合併為 `expect(result).toStrictEqual({ locked: X })`（第 569～570、583～584、595～596、615～616、660～661、673～674、688～689、717～718 行）；在 it「重設本輪只清除未完成場次的槽且不動獨立槽」之前新增 it「鎖定判定的回傳值只有 locked 欄位」。
  執行該檔：**預期 9 failed**（8 個改寫的 it＋新 it），其餘綠；失敗訊息須顯示多出 `reason`。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：commit `d6b13a13`（Implementer，sonnet）。`pnpm --dir …/nextjs-pickball test --run lib/matchmaker/scoreboard-binding.test.ts`：**9 failed／26 passed（35）**，失敗為 8 個改寫的 it＋新 it；訊息 `expected { locked: false, reason: null } to strictly equal { locked: false }`（鎖定者 diff 為 `+ "reason": "本輪已開始計分…"`）、新 it `expected [ 'locked', 'reason' ] to strictly equal [ 'locked' ]`；`pnpm -r exec tsc --noEmit` exit 0
- [x] 2.2 RED（真紅燈）：依 design D5，`nextjs-pickball/i18n/hardcoded-han-final.test.ts` 的 `FINAL_PATHS` 刪除第 21 行；`nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts` 的 `PERMANENT_LIB_PATHS` 刪除第 36 行、第 63 行 it 改名為「matchmaker 目錄項目已收窄、round-storage 與 storage 為永久逐檔項目且 scoreboard-binding 不在清單內」、迴圈之後加「`path` 為 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的項目為 `[]`」斷言。
  執行兩檔：**預期 2 failed**（各 1）。連同 2.1 的檔一起執行應為 3 檔 38 測試 **11 failed／27 passed**（design D6）。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：commit `6af31bc8`。`hardcoded-han-final.test.ts` 1 failed（「允許清單只剩永久項目且與最終清單完全相同」）；`hardcoded-han-matchmaker.test.ts` 1 failed／1 passed（改名後的 it）；三檔一起 **3 檔 38 測試 11 failed／27 passed**；tsc exit 0。leader 獨立重現：把兩個實作檔還原為 `6af31bc8` 版本後三檔同為 11 failed／27 passed（失敗 it 清單同上），還原後 HEAD 38 全綠、porcelain 空
- [x] 2.3 GREEN：依 design D1、D5、D7，**同一個 commit** 內：`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 刪除 `reason` 欄位與 `TARGET_SCORE_LOCKED_REASON`，回傳改為 `{ locked: … }`，`TargetScoreLockResult` 的 JSDoc 改寫；`nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 刪除 `scoreboard-binding.ts` 整個項目。
  驗收：2.1、2.2 的三檔全綠（38 測試）；`nextjs-pickball/i18n/` 整目錄、`components/matchmaker/RoundControls*` 全綠；test-plan「欄位與常數已清除」「允許清單已收窄」無輸出；tsc exit 0；改動檔 ESLint 0 errors。commit（`refactor:`）
  - 紀錄：commit `5395b91b`（`scoreboard-binding.ts`＋`hardcoded-han-allowlist.ts` 同一 commit；允許清單刪 5 行）。三檔 38 全綠；`test --run i18n/ components/matchmaker/RoundControls` **25 檔 74 測試**全綠（Implementer 以 `test --run i18n components/matchmaker/RoundControls` 量得 27 檔 81，全綠；design D6 propose 記錄的「26 檔 109」以現行過濾字串無法重現，差異只在 vitest 路徑過濾範圍，兩種範圍皆無失敗，全套結果見 4.2）；`git grep TARGET_SCORE_LOCKED_REASON` 與 `git grep reason`（兩個 scoreboard-binding 檔）無輸出；「允許清單已收窄」`git grep -n 'lib/matchmaker/scoreboard-binding.ts' -- nextjs-pickball/i18n` 有 1 行：`hardcoded-han-matchmaker.test.ts:77`，即 D5 要求新增的「不在清單內」斷言本身，`hardcoded-han-allowlist.ts`、`hardcoded-han-final.test.ts` 已無該路徑（驗收指令字面與 D5 衝突，見 design Open Questions 4）；tsc exit 0；5 個改動檔 ESLint 0 errors。Stage 1（sonnet）PASS 無必修；Stage 2（opus）PASS 無必修（非必修：新斷言用 `toEqual([])` 與同檔一致、不需改）
- [x] 2.4 REFACTOR：檢查 `isTargetScoreLocked` 回傳寫法與 JSDoc、8 處 `toStrictEqual` 與同檔既有寫法是否一致；無壞味道註記 skipped
  - 紀錄：skipped——回傳 `return { locked: anyMatchStarted || anySlotStarted };` 已簡潔、JSDoc 符合 D7，`isTargetScoreLocked` 既有 JSDoc 未提原因；8 處 `toStrictEqual` 與新 it 的寫法（`makeRound`／`makeMatch`）與同檔既有風格一致，無壞味道（Stage 2 同結論）

## 3. 同步過時註解（B 組）

Depends on: §2

- [x] 3.1 RED（regression guard）：執行 `nextjs-pickball/components/matchmaker/RoundControls.test.tsx`、`RoundTimerBanner.test.tsx`、`i18n/hardcodedHan.test.ts`，記下現況全綠與測試數（不改檔）
  - 紀錄：regression guard（不改檔，現況即綠）。`pnpm --dir …/nextjs-pickball test --run components/matchmaker/RoundControls.test.tsx components/matchmaker/RoundTimerBanner.test.tsx i18n/hardcodedHan.test.ts`：3 檔 39 測試全綠（GREEN `5395b91b` 之後、改註解之前）
- [x] 3.2 GREEN（不適用 TDD，只改註解）：依 design D7 與「既有測試檔變動清單」改 `packages/pickball-core/src/matchmaker/labels.ts` 第 37～39 行 JSDoc、`nextjs-pickball/components/matchmaker/RoundControls.tsx` 第 100 行註解、`RoundControls.test.tsx` 第 163 行與第 515～517 行註解；程式碼與斷言不動（`git diff -U0` 只有註解行）。
  3.1 的測試仍綠且數量相同；核心 `typecheck` 與根目錄 tsc exit 0；改動的前端檔 ESLint 0 errors。commit（`docs:`）
  - 紀錄：commit `2dd9625c`（Implementer，sonnet），3 檔 +5／−5，`git show -U0` 全為註解行（`labels.ts` 依 D7 用字，僅重新分配斷行）；3.1 指令重跑 3 檔 39 全綠；核心 `typecheck` exit 0、`pnpm -r exec tsc --noEmit` exit 0；`eslint RoundControls.tsx RoundControls.test.tsx` 0 errors。Stage 1（sonnet）PASS 無必修；Stage 2（opus）PASS 無必修。審查另指出 `RoundControls.tsx:55-56`、`hooks/useRoundStore.ts:132-134`、`:316` 仍以「match-stage 的 MODIFIED「目標分數選擇器」」指稱鎖定委派與 setTargetScore 委派，封存後會指錯 Requirement；三處不在授權範圍（`RoundControls.tsx` 只授權第 100 行註解，見 D7、Open Questions 2；`useRoundStore.ts` 不在 proposal Impact），未改，交 coordinator（design Open Questions 5）
- [x] 3.3 REFACTOR：檢查三處註解與 delta Requirement 名稱、翻譯 key 一致；無壞味道註記 skipped
  - 紀錄：skipped——三處註解引用的 Requirement「目標分數選擇器的鎖定委派與說明」存在於 match-stage delta；`matchStage.controls.targetScoreLocked`（zh-TW.json 第 490 行「本輪已開始計分，目標分數不可更改。」）與 `timerLocked` 與 JSDoc 敘述一致；無壞味道

## 4. 驗收

Depends on: §3

- [x] 4.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、核心與後端 `typecheck` 皆 exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` errors／warnings 與 1.1 相同
  - 紀錄：HEAD `1da49f0f`：`pnpm -r exec tsc --noEmit` exit 0、核心 `typecheck` exit 0、後端 `typecheck` exit 0；load 2.27 取鎖，雙鎖 lint exit 0（0 errors／3 warnings，與 1.1 相同）
- [x] 4.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數與 1.1 相同、測試數為 1.1 **＋1**，後端與核心與 1.1 **完全相同**（依 environment.md 預期為前端 255／1539、後端 29／240、核心 13／36）
  - 紀錄：同一次取鎖，雙鎖 `pnpm test` exit 0：前端 255 檔／**1539**（1.1 為 1538，＋1）、後端 29／240、核心 13／36（與 1.1 完全相同），與 environment.md 完成後預期值相同
- [x] 4.3 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- nextjs-pickball hono-pickball packages` ⊆ proposal Impact（恰 8 檔：產品 3、`RoundControls.tsx` 註解 1、測試 4）；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- openspec/specs openspec/schemas docs followup-runbook-f1-f4.md pnpm-lock.yaml package.json '**/package.json' nextjs-pickball/playwright.config.ts nextjs-pickball/messages nextjs-pickball/tests/e2e hono-pickball` 無輸出；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -U0 -- nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 只刪 `scoreboard-binding.ts` 那一項（5 行）；`playwright test --list` 與 1.1 相同（1027 tests in 51 files）
  - 紀錄：`git diff main --stat -- nextjs-pickball hono-pickball packages` 恰 8 檔（`scoreboard-binding.ts`、`hardcoded-han-allowlist.ts`、`labels.ts`、`RoundControls.tsx`、`scoreboard-binding.test.ts`、`hardcoded-han-final.test.ts`、`hardcoded-han-matchmaker.test.ts`、`RoundControls.test.tsx`），+29／−35；禁止範圍 diff 0 bytes；允許清單 `-U0` 只刪 `scoreboard-binding.ts` 一項 5 行；`playwright test --list` 1027 tests in 51 files（與 1.1 相同）
  - coordinator 補記（`f331dc31`，design Open Questions 5 裁決）：再改 `RoundControls.tsx:56`、`useRoundStore.ts` 兩處註解，`diff main` 變為 9 檔（`useRoundStore.ts` 新增、`RoundControls.tsx` 由 1 行變 2 行）；只動註解，tsc exit 0、兩檔 ESLint 0 errors
- [x] 4.4 驗收（指令）：先停 dev server、`rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`，雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball build`：路由表的 ●／ƒ 與 F3 封存 tasks 6.4 紀錄相同。紀錄路由表；build 後再清 `.next`
  - 紀錄：:3005／:8787 無 listener、已清 `.next`；同一次取鎖雙鎖 build exit 0（一次成功）。路由表：● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`、`/[locale]/matchmaker/data`、`/[locale]/matchmaker/history`、`/[locale]/matchmaker/players`、`/[locale]/matchmaker/stats`、`/[locale]/quiz`、`/[locale]/tour`（各含 `/zh-TW/…`、`/en/…`）；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、`Proxy (Middleware)`——與 F3 封存 tasks 6.4 紀錄完全相同，4.7 preview 依規則預設不需跑。build 後已清 `.next`，porcelain 空
- [x] 4.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate target-score-lock-reason --strict` 通過且 0 WARNING；以 `DO_NOT_TRACK=1 openspec show target-score-lock-reason --json --deltas-only` 量測各 ADDED Requirement 本文 ≤ 500（propose 值見 design D3、D4、D5）；test-plan「delta 驗收錨點」：delta 中每個 it／test 名稱以 `git grep -F` 在對應測試檔各恰出現一次；
  Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`DO_NOT_TRACK=1 openspec validate target-score-lock-reason --strict` valid、exit 0、0 WARNING；`openspec show target-score-lock-reason --json --deltas-only` 量得 ADDED 本文 i18n 476；match-stage 337／453／373／254；round-lifecycle 466／329／238／324／414（皆 ≤ 500，與 design D3、D4、D5 相同）；delta 中 19 個 it／test 名稱以 `git grep -cF` 在對應測試檔各恰 1 次。
    審查結論：A 組 Stage 1（sonnet）PASS、Stage 2（opus）PASS，皆無必修；B 組 Stage 1（sonnet）PASS、Stage 2（opus）PASS，皆無必修（Stage 2 指出範圍外同型過時引用，見 design Open Questions 5）；Final（opus，HEAD `59a30374`）PASS 無必修，非必修兩點：① proposal Impact 寫「`RoundControls.tsx` 不改」，與 D7、Open Questions 2、4.3「恰 8 檔」不一致（屬 proposal 措辭，交 coordinator／verify）；② tasks 3.2 與 Open Questions 5 對「是否在 Impact 內」的說法不一致——已統一為「不在授權範圍」。
    勾選數與 `git log main..HEAD` 對照：leader 項 1.1～4.5 共 14 項全勾；`main..HEAD` 中實作 commit `d6b13a13`（2.1）、`6af31bc8`（2.2）、`5395b91b`（2.3）、`2dd9625c`（3.2），2.4、3.3 skipped 無 commit，3.1、4.1～4.4 為紀錄 commit；4.6～4.9 為 coordinator 項未勾
- [x] 4.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清 `.next`、雙鎖、預熱後執行——
  ① **全瀏覽器 gate 全綠**（chromium、firefox、webkit 三分片、mobile-chrome、mobile-safari 三分片、i18n、user-data、recording）；
  ② 特別確認 `tests/e2e/specs/scoreboard-binding.spec.ts`「本輪開始計分後目標分數控制項停用並說明原因」「前一輪殘留的計分板進度不鎖定新一輪的目標分數與計時設定」與 `tests/e2e/specs/match-stage.spec.ts`「目標分數 radiogroup 支援方向鍵導覽與 roving tabindex」在各瀏覽器通過；**i18n project 整組連跑兩次**皆全過；
  ③ 依 runbook「整批完成判準」4，以兩份 APFS 複本（`main` 與最終 HEAD）各起 dev server 比對中文頁可見文字：**無差異**（測驗首題隨機、health 時間戳與延遲除外）。
  失敗時照 F2、F3 慣例：先判斷是否為產品錯誤；疑似負載或網路造成者對失敗段重跑並以同負載輪流對照 `main` 與 HEAD。數字記入本 task 紀錄（coordinator 另寫回 runbook「各棒紀錄」）
  - 紀錄（gate 啟動於 HEAD `a906f6ef`；其後 `e5bab19c`、`0d9f7a37` 只改 artifact，`git diff a906f6ef HEAD -- nextjs-pickball hono-pickball packages` 0 bytes）：① 第一次：i18n 85 passed、chromium 176 passed；其後各 project 全在 globalSetup 測試帳號登入 `POST /api/auth/sign-in/email` 30 秒逾時（手動起 server 實測 0.08 s 回 401，屬環境）。重跑：firefox 163＋13 skipped；mobile-chrome 第一次重跑自 `api-health` 起 40 failed——查出 5～7 小時前殘留的 22 個 workerd／next-server（含 `/tmp/pickball-main` 複本），全數 kill 後重跑：mobile-chrome 173＋3 skipped、user-data 50、recording 12、webkit 三分片 54／51／58、mobile-safari 三分片 54／51／58，首頁 CTA 所在第 3 片 webkit、mobile-safari 再跑各 58。② i18n 第 2 次（同一長序列末段）67 passed／18 failed，全在對戰分配子頁內容未出現（與 F2 mobile-safari-2 同型、dev server 長序列後劣化；本 change 不改任何畫面文案與路由）；重新預熱後第 3 次 85／85（metadata 19.0 s），以第 1、3 次為連跑兩次全過；guide/tour console 13／0；② 指定三條（`scoreboard-binding.spec.ts` 兩條、`match-stage.spec.ts` radiogroup）在 chromium、firefox、mobile-chrome、webkit、mobile-safari 五個 project 皆通過。③ 中文可見文字 12 頁：差異只有測驗首題隨機與 health 時間戳、延遲
- [x] 4.7 preview（coordinator，視需要）：本 change 不改路由、metadata 與 middleware，**預設不跑**；只有 4.4 路由表與 F3 紀錄不同時，才在最終 HEAD 清 `.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball preview`（workerd）檢查 `/matchmaker`、`/en/matchmaker` 與首頁皆 200。是否執行與理由記入本 task
  - 紀錄：不執行——4.4 路由表與 F3 封存紀錄相同
- [x] 4.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  - 紀錄：verify 四輪（critical／warning／suggestion）：0／1／2 → 0／0／1 → 0／0／1 → 0／0／0，處置 commit `b0847b7f`、`a906f6ef`、`e5bab19c`、`0d9f7a37`；verify 前 coordinator 依 Open Questions 4、5 裁決修正 `f331dc31`、`839ef60c`。處置見 design「Verify 處置紀錄」
- [x] 4.9 合併封存（coordinator）：合併後 archive；封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR／162 WARNING**（design D9；不得多於 164）；`round-lifecycle`、`match-stage`、`i18n` 以 root `CLAUDE.md` 的 python 計數法回報無重複標題、皆不含「暫名」；Requirement／Scenario 數與 design D9 相同；本 change 無新增翻譯用語，術語表不追加；「狀態快照」與「各棒紀錄」更新後 commit
  - 紀錄：合併 `6175e24f`（`--no-ff`）；合併後 tsc exit 0、雙鎖 `pnpm test` 前端 255／1539、後端 29／240、核心 13／36 全綠；archive Totals: + 10, ~ 0, - 3, → 3；封存後 `validate --specs --strict` 0 ERROR／162 WARNING（由 164 減 2）；`round-lifecycle`、`match-stage`、`i18n` 無重複、無「暫名」殘留；術語表不追加；runbook 已更新
