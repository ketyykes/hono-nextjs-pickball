# Tasks: post-i18n-cleanup

> **TDD 分層**（design「Decision D11」）：**本 change 沒有真紅燈**。測試列一律標 **regression guard**（加入即綠，照實寫並記下執行結果）、**E2E 驗收（合併前 gate）** 或 **不適用 TDD**（只改註解、編譯指示或刪除零使用者的匯出）。各 `RED` task 是「先確立／先改測試」的步驟，不是紅燈承諾；**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> `reason` 欄位（runbook 第 3 項）與過期檢查漏洞（第 6 項）**已移出**（design D3、D6），本 tasks 不含對應 task；`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 與 `hardcodedHan.test.ts` 的過期檢查邏輯不得改動。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（6.6）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔 vitest 不需鎖。
>
> **單檔測試**：前端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`；後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run test/<檔>.test.ts`（`--run` 前不可加 `--`）。
>
> **標註**：`regression guard`；`E2E 驗收（合併前 gate）`；`不適用 TDD`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、不改翻譯檔、不改允許清單的資料陣列、不改 `playwright.config.ts`、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：恰為 design「既有測試檔變動清單」十一檔；其他既有測試檔零修改。既有 test／it 名稱一律不改，不新增 it／test。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/post-i18n-cleanup`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck`、雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification（含 `git rev-parse` 的完整起點 SHA）並 commit（`chore:`）
  - 紀錄：前端 255／1538、後端 29／240、核心 13／36 全綠；tsc 三段 exit 0；lint 0 errors／3 warnings；`--list` 1027 tests in 51 files（五瀏覽器各 176、i18n 85、user-data 50、recording 12）；install 後工作樹乾淨。細節見 environment.md Verification。本批依使用者硬規則**不用 git worktree**，在主 repo `change/post-i18n-cleanup` 分支上 apply
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**——
  ① `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log --oneline bce9ba37..main` 若有新 commit，以 `git diff bce9ba37 main --stat` 確認未動 proposal Impact 所列檔案；有動到就停下回報 coordinator；
  ② 逐列核對 design「Context」表與「既有測試檔變動清單」的行號與原文（`ServeIndicator.tsx` 無 directive；`hardcoded-han-allowlist.ts:2-10`；`hardcodedHan.test.ts:28-37`、`:195-197`；五個逐 change 測試的行號；`core-error-messages.test.ts:108`、`:152`；`guide.spec.ts:50`、`:146-149`；`tour.spec.ts:59`、`:292-295`；`matchmaker-data-transfer.spec.ts:5-9`；`matchmaker-score.test.ts:254`、`:287`、`:312`、`:342`、`:364`、`:535`；`nextjs-pickball/CLAUDE.md:144`）；
  ③ 重跑 test-plan「4 個常數零引用」grep：除 `labels.ts` 定義處外無輸出；以 `messages/zh-TW.json` 逐字比對 design Open Questions 3 的四個 key 未變；
  ④ `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball grep -n 'removeIn === "' -- nextjs-pickball` 恰為 design 所列五處。
  任一項不符：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：四項皆與 design 相符（細節見 design.md Open Questions 5）

## 2. 允許清單型別與 `toSample`（A 組，i18n）

Depends on: §1

- [x] 2.1 RED（regression guard）：依 design D5 修改五個逐 change 守門測試——`nextjs-pickball/i18n/hardcoded-han-core.test.ts:32`、`hardcoded-han-guide.test.ts:53`、`hardcoded-han-matchmaker-data.test.ts:27`、`hardcoded-han-quiz.test.ts:40`、`hardcoded-han-scoreboard.test.ts:35` 的 `item.removeIn === "<id>"` 改為 `item.removeIn !== null`，期望值與 it 名稱不變；
  `nextjs-pickball/i18n/hardcodedHan.test.ts` 刪除 `VALID_REMOVE_IN`（第 28～37 行），第 195～197 行改為 ``expect(item.removeIn, `${item.path} 應為永久項目`).toBeNull()``。
  執行六檔：改動前後皆綠（照實寫「加入即綠」，記下檔數／測試數）；tsc exit 0。commit（`test:`）
  - 紀錄：regression guard，加入即綠——六檔 11 測試全綠（未宣稱紅燈）；tsc exit 0、ESLint 0 errors。commit `d24ec291`
- [x] 2.2 GREEN：依 design D5，`nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 刪除 `I18nChangeId`，`HardcodedHanAllowance.removeIn` 型別改為 `null` 並改寫其 JSDoc；資料陣列不動（`git diff` 該檔只在型別宣告區）。
  執行 test-plan 指令驗收「change id 已清除」無輸出、tsc exit 0；`nextjs-pickball/i18n/` 下全部 `hardcoded*` 測試與 `hardcodedHan.test.ts` 皆綠。commit（`refactor:`）
  - 紀錄：「change id 已清除」grep 無輸出；`git diff -U0` 該檔不含 `path:` 行；tsc exit 0；`nextjs-pickball/i18n/` 整目錄 23 檔 44 測試綠。commit `43d019e4`
- [x] 2.3 RED（不適用 TDD）：確立 `nextjs-pickball/i18n/core-error-messages.test.ts` 現況全綠（記下測試數），作為 2.4 的對照
  - 紀錄：不適用 TDD——1 檔 3 測試全綠
- [x] 2.4 GREEN：依 design D9，`toSample` 加 `index: number` 參數與 JSDoc 一句，拋錯訊息改為 `` `第 ${index} 則樣本必須是核心的失敗結果` ``；`results.map(toSample)` 與 it 不變。執行該檔全綠、測試數與 2.3 相同；ESLint 0 errors。commit（`test:`）
  - 紀錄：1 檔 3 測試全綠（與 2.3 相同）；ESLint 0 errors、tsc exit 0。commit `5d7de454`
- [x] 2.5 REFACTOR：檢查五個逐 change 測試改寫後是否與同檔既有 `removeIn !== null` 斷言重複到可合併（不得刪 it、不得改名）；無壞味道註記 skipped
  - 紀錄：skipped——`hardcoded-han-core.test.ts`、`-scoreboard.test.ts` 同 it 內已有「本區段項目 `removeIn !== null` 為空」的斷言，改寫後那一行是全清單版本，範圍不同；合併須刪斷言，與「不刪 it、不改名」衝突。無改動、無 commit
  - A 組審查：Stage 1（sonnet）PASS（4 項全過，自跑 grep 無輸出、tsc exit 0、9 檔 17 測試綠）；Stage 2（opus）PASS（5 項全過，無必修；建議 S1、S2 為 `hardcoded-han-allowlist.ts` 的 `path` JSDoc 與陣列上方註解偏歷史描述，不在本 change 範圍，記入 design Open Questions 6）

## 3. 整理項與英文頁 console 檢查（B 組）

Depends on: §2

- [x] 3.1 RED（regression guard）：執行 `nextjs-pickball/components/scoreboard/ServeIndicator.en.test.tsx`、`TeamPanel.en.test.tsx`、`TeamPanel.contract.test.ts`，記下現況全綠（不改檔）
  - 紀錄：regression guard，加入即綠——3 檔 10 測試綠（未宣稱紅燈）
- [x] 3.2 GREEN：依 design D1，`nextjs-pickball/components/scoreboard/ServeIndicator.tsx` 第 1 行加 `"use client";`、第 2 行空行。3.1 的測試仍綠；tsc exit 0；ESLint 0 errors。commit（`refactor:`）
  - 紀錄：3 檔 10 測試仍綠；tsc exit 0、ESLint 0 errors。commit `f937297d`
- [x] 3.3 RED（regression guard）：執行匯入 `labels.ts` 的六個既有測試（`components/matchmaker/CourtCard.test.tsx`、`PlayerStatsTable.test.tsx`、`RoundControls.test.tsx`、`RoundTimerBanner.test.tsx`、`lib/matchmaker/export-scene.test.ts`、`lib/matchmaker/csv-vocabulary.test.ts`）與 `i18n/hardcodedHan.test.ts`，記下現況全綠（不改檔）
  - 紀錄：regression guard，加入即綠——7 檔 100 測試綠
- [x] 3.4 GREEN：依 design D2，`packages/pickball-core/src/matchmaker/labels.ts` 刪除 `TEAM_LABELS_BY_KEY`、`SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL`；改寫檔頭與四個保留常數的 JSDoc；保留常數的字串值不動。
  執行 test-plan「4 個常數零引用」grep 無輸出；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` 與根目錄 tsc exit 0；3.3 的測試仍綠（`labels.ts` 仍含漢字，允許清單項目不得變過期）；核心套件單元測試全綠。commit（`refactor:`）
  - 紀錄：「4 個常數零引用」grep 無輸出；核心 `typecheck` 與根目錄 tsc exit 0；3.3 的 7 檔 100 測試仍綠；核心 13 檔 36 測試綠；保留常數字串值 diff 為 0。commit `42832079`。Stage 2 必修（`DRAW_LABEL` JSDoc 未對齊主 spec `match-stage`「結果標籤 SHALL NOT 以樣板字串或翻譯參數拼接」）由 leader 修正，commit `0f16ee80`（核心 typecheck exit 0、核心 13／36、`hardcodedHan.test.ts` 5 測試綠）
- [x] 3.5 RED（不適用 TDD）：只改註解——確立 `--list` 總數 1027（記錄）
  - 紀錄：不適用 TDD——`--list` 1027 tests in 51 files（i18n 85）
- [x] 3.6 GREEN：依 design D4，改寫 `nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts` 第 5～6、8～9 行註解，程式碼不動。tsc exit 0、ESLint 0 errors、`--list` 仍 1027。commit（`docs:`）
  - 紀錄：只改註解（roster 兩行縮為一行，語意依 D4）；tsc exit 0、ESLint 0 errors、`--list` 1027。commit `6824466c`
- [x] 3.7 RED（E2E 驗收（合併前 gate））：依 design D7，`nextjs-pickball/tests/e2e/i18n/guide.spec.ts` 第 50 行與 `tour.spec.ts` 第 59 行註解改寫；斷言（`guide.spec.ts:146-149`、`tour.spec.ts:292-295`）改為 `expect(errors, "console 不應有任何錯誤或未捕捉的例外").toEqual([])`；test 名稱不變；**不建立白名單**。
  不執行；tsc exit 0、ESLint 0 errors、`--list` 仍 1027（i18n 85）。commit（`test(e2e):`）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈；未建白名單；tsc exit 0、ESLint 0 errors、`--list` 1027（i18n 85）。commit `d047998e`
- [x] 3.8 REFACTOR：檢查 `labels.ts` 新 JSDoc 與 `packages/pickball-core/CLAUDE.md`、`nextjs-pickball/CLAUDE.md`「對戰分配共用標籤」的敘述一致；兩個 E2E 檔的斷言訊息一致；無壞味道註記 skipped
  - 紀錄：skipped——`labels.ts` 新 JSDoc 與兩份 CLAUDE.md 敘述一致；兩個 E2E 檔斷言訊息逐字相同。無改動
  - B 組審查：Stage 1（sonnet）PASS（5 項全過，建議 `DRAW_LABEL` JSDoc 比主 spec 籠統）；Stage 2（opus）第 1 輪 FAIL（必修 1：同一點），leader 修正 `0f16ee80` 後複審 PASS；Stage 2 其餘建議（檔頭「單一來源」改過去式、`TEAM_LABELS` 等三常數 JSDoc 仍寫「顯示文案」）不在 D2 範圍，記入 design Open Questions 7

## 4. 後端錯誤碼斷言（C 組）

Depends on: §3

- [x] 4.1 RED（regression guard）：依 design D8，`hono-pickball/test/matchmaker-score.test.ts` 第 254、287、312、342、364 行的 `expect(result.kind).toBe("conflict")` 之後各加 `expect(result).not.toHaveProperty("code")`；第 535 行之後加 `expect(await noRound.json()).toEqual({ error: "VERSION_CONFLICT" })`；it 名稱不變。
  執行該檔：加入即綠（照實寫，記下測試數）；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck` exit 0。commit（`test:`）
  - 紀錄：regression guard，加入即綠——1 檔 18 測試綠（未宣稱紅燈）；只新增 6 行（插入後位於第 255、289、315、346、369、541 行，第 255 行在迴圈內）；hono typecheck、根目錄 tsc exit 0。commit `fa629359`
- [x] 4.2 GREEN：不適用——實作（`hono-pickball/src/matchmaker/score-repository.ts`）已省略 `code`，SHALL NOT 改 `src/**`；記錄「無實作變更」
  - 紀錄：無實作變更（`src/**` 零 diff）
- [x] 4.3 REFACTOR：檢查 6 處斷言位置與同檔既有寫法一致；無壞味道註記 skipped
  - 紀錄：skipped——6 處緊接原斷言、縮排與同檔一致，HTTP 層寫法同第 218 行。無改動
  - C 組審查：Stage 1（sonnet）PASS（3 項全過，自跑 1 檔 18 測試綠）；Stage 2（opus）PASS（4 項全過，於 /tmp 以 vitest 4.1.8 實測 `not.toHaveProperty("code")` 可擋 `code: undefined`、`toEqual` 會放過，D8 理由成立；`SubmitScoreOutcome` conflict 分支 `code?` 為選用鍵，斷言非空）

## 5. 文件（leader）

Depends on: §4

- [x] 5.1 依 design D10，`nextjs-pickball/CLAUDE.md` 第 144 行「兩個 page 都是 client component」改為「對戰頁、參賽者頁、統計頁三個 page 是 client component」，只改這一句；test-plan「文件」指令驗收為 0。commit（`docs:`）
  - 紀錄：只改這一句；`grep -c` 為 0；實測 `matchmaker/page.tsx`、`players/page.tsx`、`stats/page.tsx` 有 directive，`history/page.tsx` 只在註解提及、`data/page.tsx` 無。commit `4eaca52d`

## 6. 驗收

Depends on: §5

- [x] 6.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、核心與後端 `typecheck` 皆 exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` errors／warnings 與 1.1 相同
  - 紀錄：tsc 三段（根目錄、核心 `typecheck`、後端 `typecheck`）exit 0；雙鎖 lint 0 errors／3 warnings，與 1.1 相同
- [x] 6.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠，檔數／測試數與 1.1 實測值**完全相同**（依 environment.md 基線預期為前端 255／1538、後端 29／240、核心 13／36）
  - 紀錄：雙鎖 `pnpm test`（load 5.4）前端 255／1538、後端 29／240、核心 13／36 全綠，與 1.1 完全相同
- [x] 6.3 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- nextjs-pickball hono-pickball packages` ⊆ proposal Impact（恰 15 檔：產品 3、測試 11、文件 1）；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- openspec/specs openspec/schemas docs followup-runbook-f1-f4.md pnpm-lock.yaml package.json '**/package.json' nextjs-pickball/playwright.config.ts nextjs-pickball/messages nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 無輸出；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -U0 -- nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 只動型別宣告區（不含任何 `path:` 行）；`playwright test --list` 與 1.1 相同（1027 tests in 51 files）
  - 紀錄：產品／測試／文件 diff 恰 15 檔（產品 3：`ServeIndicator.tsx`、`hardcoded-han-allowlist.ts`、`labels.ts`；測試 11；文件 1：`nextjs-pickball/CLAUDE.md`），44 insertions／83 deletions；禁改路徑 diff 0 行；允許清單 diff 不含 `path:` 行；`--list` 1027 tests in 51 files
- [x] 6.4 驗收（指令）：先停 dev server、`rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`，雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball build`：路由表的 ●／ƒ 與 F2 封存 tasks 6.4 紀錄相同（`ServeIndicator` 加 directive 不得改變靜態產出）。紀錄路由表；build 後再清 `.next`
  - 紀錄：build 前確認 :3005／:8787 無 listener、已清 `.next`；雙鎖 build exit 0（一次成功）。路由表：● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`、`/[locale]/matchmaker/data`、`/[locale]/matchmaker/history`、`/[locale]/matchmaker/players`、`/[locale]/matchmaker/stats`、`/[locale]/quiz`、`/[locale]/tour`（各含 `/zh-TW/…`、`/en/…`）；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、`Proxy (Middleware)`——與 F2 封存 tasks 6.4 紀錄完全相同，6.7 preview 依規則預設不需跑。build 後已清 `.next`
- [x] 6.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate post-i18n-cleanup --strict` 通過且 0 WARNING；以 `openspec show post-i18n-cleanup --json --deltas-only` 量測各 Requirement 本文 ≤ 500；Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`openspec validate post-i18n-cleanup --strict` valid（0 WARNING）；Requirement 本文字數：i18n ADDED 263、i18n MODIFIED 373，皆 ≤ 500。審查結論：A 組 Stage 1／Stage 2 PASS；B 組 Stage 1 PASS、Stage 2 第 1 輪 FAIL（`DRAW_LABEL` JSDoc）→ leader 修正 `0f16ee80` 後 PASS；C 組 Stage 1／Stage 2 PASS；§5.1 由 leader 直接改，交 Final 審。Final（opus）PASS、無必修——diff ⊆ Impact、三組寫法一致、數字與基線相同、delta 與實作一致、`nextjs-pickball/CLAUDE.md` 與實測三個 client page 相符、tasks 無宣稱真紅燈、16 個 commit 皆無 footer；建議 S2（`labels.ts`、允許清單殘留歷史敘述）已記於 design Open Questions 6、7。勾選 1.1～6.5 共 24 項（6.6～6.9 屬 coordinator，未勾）；`git log main..HEAD` 含 propose 與本 task commit。本 change 無真紅燈：regression guard 為 2.1、3.1、3.3、4.1（皆加入即綠），E2E 驗收（合併前 gate）為 3.7，其餘不適用 TDD
  - verify 第 1 輪處置後重量（coordinator，HEAD `5577da03`）：`openspec show post-i18n-cleanup --json --deltas-only` 本文字數 ADDED 263、MODIFIED「允許清單的最終狀態」418、MODIFIED「寫死漢字的允許清單只減不增」496，皆 ≤ 500；`validate --strict` 仍 valid、0 WARNING
- [x] 6.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清 `.next`、雙鎖、預熱後執行——
  ① **全瀏覽器 gate 全綠**（chromium、firefox、webkit 三分片、mobile-chrome、mobile-safari 三分片、i18n、user-data、recording）；
  ② `guide.spec.ts`「英文首頁可見文字不含中日韓字元且沒有缺漏翻譯」與 `tour.spec.ts`「英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯」通過；**i18n project 整組連跑兩次**皆全過。兩條若因 console 錯誤失敗，依 design D7 先判斷是否為產品錯誤，處置與白名單條目（若有）記入 design Open Questions 4；
  ③ 依 runbook「整批完成判準」4，以兩份 APFS 複本（`main` 與最終 HEAD）各起 dev server 比對中文頁可見文字：**無差異**（測驗首題隨機、health 時間戳與延遲除外）。
  數字記入本 task 紀錄（coordinator 另寫回 runbook「各棒紀錄」）
  - 紀錄（HEAD `ed24983b`，雙鎖、預熱一次成功）：① i18n 85 passed；chromium 176 passed；firefox 163 passed＋13 skipped；mobile-chrome 173 passed＋3 skipped；user-data 50 passed；recording 12 passed；webkit 三分片 54／51／58 passed；mobile-safari 三分片 54／51（＋8 skipped）／58 passed；含首頁 CTA 的第 3 分片再跑一次：webkit 58、mobile-safari 58 passed。② `guide.spec.ts`／`tour.spec.ts` console 檢查每次 13 passed／0 failed，未新增白名單，Open Questions 4 無條目。i18n 第 2 次 84 passed／1 failed：`routing.spec.ts:165`「404 頁 › 直接開啟或站內導覽進入 404 頁時正常渲染且不出現 Slot 錯誤」在 `/en/nope` 第 3 次直接開啟時 h1 未出現，錯誤為 dev server `net::ERR_CONTENT_LENGTH_MISMATCH` 後 `global-not-found` chunk 載入失敗——與 F2 gate mobile-chrome 404 失敗同型；同一時段 dev log 有 Google 字型 `Connection timed out`（`global-not-found.tsx` 經 `site-document.tsx` 載入 Noto Sans TC），屬環境網路暫時故障；本 change 未改 404、路由或字型。網路恢復（字型下載 0.08 s）後 i18n 第 3 次 85 passed／0 failed（metadata 4.0 s，guide/tour console 13／0），以第 1、3 次作為連跑兩次全過。metadata 耗時：17.4 s、8.3 s、4.0 s。③ 中文可見文字（12 頁，各 522 行）：第一次 gate 的 F3 擷取因同一字型逾時在 `/no-such-page-f2` 卡住，網路恢復後補擷取；與 main 差異 12 行＝測驗首題 1 處、health timestamp 與 latency 各 1 處，皆屬預期例外，**無其他差異**
- [x] 6.7 preview（coordinator，視需要）：本 change 不改路由、metadata 與 middleware，**預設不跑**；只有 6.4 路由表與 F2 紀錄不同時，才在最終 HEAD 清 `.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball preview`（workerd）檢查 `/scoreboard`、`/en/scoreboard` 與首頁皆 200。是否執行與理由記入本 task
  - 紀錄：不執行——6.4 路由表與 F2 封存紀錄完全相同，依本 task 規則預設不跑
- [x] 6.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  - 紀錄：verify 四輪（critical／warning／suggestion）：第 1 輪 0／1／2、第 2 輪 0／1／2、第 3 輪 0／0／1、第 4 輪 0／0／0，處置 commit `5577da03`、`7b279109`、`104b02bc`、`ed24983b`，逐項處置見 design「Verify 處置紀錄」
- [x] 6.9 合併封存（coordinator）：合併後 archive；封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 不多於 164，`i18n` 以 root `CLAUDE.md` 的 python 計數法回報無重複標題；本 change 無新增翻譯用語，術語表不追加；把 design Open Questions 1（`reason` 欄位另開 change 的建議）與 2（過期檢查漏洞結案）寫回 runbook，「狀態快照」與「各棒紀錄」更新後 commit
  - 紀錄：合併 `93dfb070`（`--no-ff`）；合併後 tsc exit 0、雙鎖 `pnpm test` 前端 255／1538、後端 29／240、核心 13／36 全綠；archive 後 `openspec validate --specs --strict` 0 ERROR／164 WARNING，`i18n` 無重複標題；術語表不追加；Open Questions 1、2 與 6、7 已寫回 runbook
