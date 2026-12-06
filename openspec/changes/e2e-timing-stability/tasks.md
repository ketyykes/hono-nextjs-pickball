# Tasks: e2e-timing-stability

> **TDD 例外**：三項皆為 `nextjs-pickball/tests/**` 測試基礎建設（`nextjs-pickball/CLAUDE.md` TDD 例外層），沒有產品行為可紅燈，前端 Vitest 亦排除 `**/e2e/**`。
> 本 change **沒有真紅燈**：守門 test 皆為既有 E2E（test-plan），標「regression guard／E2E 驗收（合併前 gate）」；**SHALL NOT 以改斷言、縮短逾時等方式偽造紅燈**，任何角色不得宣稱看過紅燈。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（3.5）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。
>
> **標註**：`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、不改產品程式碼與 `playwright.config.ts`、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：恰為 design「既有測試檔變動清單」三檔（`tests/e2e/i18n/metadata.spec.ts`、`tests/e2e/specs/tour.spec.ts`、`tests/e2e/helpers/user-data.ts`），其他測試檔零修改；既有 test 名稱一律不得修改。
> **授權改動的主 spec**：無（delta ADDED，archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/e2e-timing-stability`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification 並 commit（`chore:`）
  - 紀錄（2026-12-06，leader）：分支與工作樹確認無誤，install 後仍乾淨；`pnpm test` 前端 254／1535、後端 29／240、核心 13／36 全綠；tsc exit 0；lint 0 errors／3 warnings；`--list` 1019 tests in 50 files（五瀏覽器各 175、i18n 82、user-data 50、recording 12）。已回填 environment.md
- [x] 1.2 驗收（指令）：**對齊 main**——
  ① `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff af56c897 main -- nextjs-pickball/tests nextjs-pickball/playwright.config.ts` 無輸出（`main` 未在分支建立後改動測試）；
  ② 確認 design「Context」與「既有測試檔變動清單」的行號與原文仍成立：`metadata.spec.ts:56` 為該 test 且無 `setTimeout`、`tour.spec.ts:38` 為 `await expect(page).toHaveURL(/\/tour$/);`、`helpers/user-data.ts:51` 為 `const response = await request.get("/api/session");`；
  ③ `playwright test --list --project=webkit --shard=3/3` 與 `--project=mobile-safari --shard=3/3` 皆含 `tour.spec.ts:31`；
  ④ **Context7 查證**：以 Context7 查 Playwright 現行文件，確認 (a) `test.setTimeout` 在 test 內呼叫只改目前 test 的上限、(b) `expect(page).toHaveURL` 的 `timeout` 選項與預設 5 秒、(c) `page.waitForURL` 的 `timeout`／`waitUntil` 行為（design 未採用，確認取捨理由仍成立）、(d) `APIRequestContext` 的 `maxRetries` 只重試 `ECONNRESET`、HTTP 非 2xx 不 throw；並以本機 `@playwright/test` 版本與型別確認 `maxRetries` 存在。
  任一項不符：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄（2026-12-06，leader）：①～④ 全數相符，詳見 design.md Open Questions「apply §1.2 對齊與查證結果」

## 2. 測試基礎設施修正（dev-workflow）

Depends on: §1

- [x] 2.1 RED：不適用——regression guard／E2E 驗收（合併前 gate）。守門 test 為 test-plan 列出的三組既有 E2E（`metadata.spec.ts:56`、`tour.spec.ts:31`、user-data project），本 task 不寫新測試、不跑 E2E、不製造紅燈；只在紀錄寫明「無紅燈，理由：tests/** TDD 例外層」
  - 紀錄（2026-12-06）：無紅燈，理由：tests/** TDD 例外層。未寫新測試、未跑 E2E；任何角色皆未宣稱看過紅燈
- [x] 2.2 GREEN：依 design「既有測試檔變動清單」逐字修改三檔各一行——
  `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts` 第 56 行 test 本體第一行加 `test.setTimeout(120_000);`；
  `nextjs-pickball/tests/e2e/specs/tour.spec.ts` 第 38 行改為 `await expect(page).toHaveURL(/\/tour$/, { timeout: 15_000 });`；
  `nextjs-pickball/tests/e2e/helpers/user-data.ts` 第 51 行改為 `const response = await request.get("/api/session", { maxRetries: 1 });`（JSDoc 可補一句只對 `ECONNRESET` 重試一次的原因）。
  `pnpm -r exec tsc --noEmit` exit 0；三檔 ESLint 0 errors；`playwright test --list` 為 1019 tests in 50 files。commit（`test(e2e):`）
  - 紀錄（2026-12-06，Implementer sonnet，commit `c88eeb3a`）：self-review ① `diff main --numstat -- nextjs-pickball` 恰三檔：`metadata.spec.ts` 1／0、`tour.spec.ts` 1／1、`user-data.ts` 2／1（多 1 行為 JSDoc 補句「session 請求偶發連線被重設（ECONNRESET），只對此錯誤重試一次，其他錯誤與非 2xx 照常失敗。」）② 三處文字與派工單 d 逐字相同 ③ tsc exit 0、三檔 ESLint exit 0 無輸出、`--list` Total 1019 tests in 50 files（Stage 1 另核各 project 數量與基線相同）
- [x] 2.3 REFACTOR：檢查三處改動有無需抽出的重複數值（限檔內）；無壞味道註記 skipped
  - 紀錄：skipped——三個數值在各自檔內皆只出現一次，無重複可抽；design 亦要求不新增常數（Stage 2 同意，`15_000` 不具名不列為問題）

## 3. 驗收

Depends on: §2

- [x] 3.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` errors／warnings 與 1.1 相同
  - 紀錄（2026-12-06，leader，HEAD `818d6e6e`）：tsc exit 0；lint 0 errors／3 warnings（與 1.1 相同）
- [x] 3.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠，檔數與測試數與 1.1 相同
  - 紀錄（2026-12-06，leader，load 約 2.7）：前端 254／1535、後端 29／240、核心 13／36 全綠，與 1.1 相同（`pnpm test` exit 0）
- [x] 3.3 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --numstat -- nextjs-pickball hono-pickball packages` 恰為三個授權檔；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- openspec/specs openspec/schemas docs followup-runbook-f1-f4.md pnpm-lock.yaml package.json '**/package.json' nextjs-pickball/playwright.config.ts` 無輸出；
  `playwright test --list` 總數與各 project 數量與 1.1 相同；design「同模式盤點」排除項的檔案無改動
  - 紀錄（2026-12-06，leader）：numstat 恰三檔（`user-data.ts` 2／1、`metadata.spec.ts` 1／0、`tour.spec.ts` 1／1）；禁改路徑 diff 0 行；`--list` Total 1019 tests in 50 files，各 project 數量與 1.1 相同，且清單逐列與 1.1 完全一致；同模式盤點排除項的檔案皆不在 diff 內
- [x] 3.4 驗收（指令）：`DO_NOT_TRACK=1 openspec validate e2e-timing-stability --strict` 通過且 0 WARNING；以 openspec parser 量測 ADDED 本文 ≤ 500；Stage 1（sonnet）、Stage 2（opus）、Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄（2026-12-06，leader）：`openspec validate e2e-timing-stability --strict --json` valid、issues 為空（0 ERROR／0 WARNING）；`openspec show --json --deltas-only` 量得 ADDED 本文 496 字（≤ 500）。
    Stage 1（sonnet）：APPROVED——Requirement 三點各有對應改動且數值正確、無越界、無宣稱紅燈、`--list` 各 project 數量與基線相同。
    Stage 2（opus）：APPROVED，Critical／Important／Minor 皆無——`test.setTimeout` 位於 test 本體第一行同 `seo.spec.ts`；`maxRetries` 只出現在 `GET /api/session`，選項名稱以本機 `playwright-core` 1.60.0 型別確認；格式符合；JSDoc 對 `_sendRequestWithRetries` 與 `response.ok()` 行為描述正確。
    Final（opus）：APPROVED，Critical／Important 無；Minor 兩項不擋合併：① proposal Impact 寫 `user-data.ts`「1 行」，實際 +2／-1（多的是 design 允許的 JSDoc 補句，2.2 已如實記錄），未改 proposal ② 實際效果待 3.5 gate 驗證，請 coordinator 記下 `metadata.spec.ts:56` 兩次秒數與兩個觀察項（`i18n/matchmaker-data.spec.ts:206`、`i18n/tour.spec.ts:303`）是否逾時。
    勾選 9 項對應 `git log main..HEAD`：1.1 → `2fc9f771`；1.2 → `4ca9d8d3`；2.1～2.3 → `c88eeb3a`（實作）＋`818d6e6e`（勾選紀錄）；3.1～3.3 → `bf27e2ff`；3.4 → 本 commit。3.5～3.7 屬 coordinator，維持未勾
- [x] 3.5 E2E 驗收（合併前 gate）：coordinator 在 verify 收斂後的最新 HEAD，雙鎖、預熱後執行——
  ① **全瀏覽器 gate 全綠**（chromium、firefox、webkit 三分片、mobile-chrome、mobile-safari 三分片、i18n、user-data、recording）；
  ② **i18n project 整組連跑兩次**（`--project=i18n`）皆全過，每跑完一次即從 list reporter 該列的 `(xx.xs)` 記下 `metadata.spec.ts:56` 的秒數（不依賴事後的 `results.json`）；
  ③ **webkit shard 3/3 連跑兩次**（`--project=webkit --shard=3/3`）皆全過；
  ④ user-data project 0 failed（重試成功時不留輸出；若訊息為 `Failed after 2 attempt(s): …`，代表首次 ECONNRESET 後重試仍失敗，照實記錄冒號後的第二次錯誤（為 ECONNRESET 即連續兩次重設））。
  本 change 不跑 preview 矩陣（產品與建置設定零變動）。
  數字記入本 task 紀錄（coordinator 另寫回 runbook「各棒紀錄」）；design Open Questions 的觀察項若出現逾時，交 coordinator 決定處置
  - **紀錄（coordinator，2026-12-06，HEAD `f7f11ec3`，load 約 3）**：
    ① 全瀏覽器 gate 全綠：i18n 82、chromium 175、firefox 162＋13 skipped、mobile-chrome 172＋3 skipped、user-data 50、recording 12、webkit 54＋5／50＋8／58、mobile-safari 54＋5／50＋8／58，皆 0 failed（i18n 首段 webServer 兩次啟動逾時，依教訓 17 重新預熱後通過，非測試失敗）；
    ② i18n 連跑兩次皆 82 passed；`metadata.spec.ts:56` 為 42.4 秒、7.8 秒（第一次超過原 30 秒上限，證實 T1 必要）；
    ③ webkit 3/3 連跑兩次皆 58 passed；`tour.spec.ts:31` 為 3.5 秒、13.3 秒（mobile-safari 3/3 為 9.8 秒）；
    ④ user-data 0 failed，log 無 `ECONNRESET`、無 `Failed after 2 attempt(s)`；觀察項 `matchmaker-data.spec.ts:206`、`i18n/tour.spec.ts:298` 兩次皆通過（14.7／2.1 秒、2.7／4.1 秒）
- [x] 3.6 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪）
  - **紀錄**：verify 兩輪：0／0／2 → 0／0／0（處置見 design「Verify 處置紀錄」）
- [x] 3.7 合併封存（coordinator）：合併後 archive，封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 不多於 164，`dev-workflow` 以 root `CLAUDE.md` 的 python 計數法回報無重複標題
