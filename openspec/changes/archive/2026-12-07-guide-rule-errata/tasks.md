# Tasks: guide-rule-errata

> **TDD 分層**（design「Decision D3」）：**2.1 是真紅燈**——寫完三個新 it 後先在 shell 執行並看到失敗（失敗原因須為「缺少新片段」`expected false to be true`，不是語法或型別錯誤），記下失敗的 it 與 failed／passed 數再 commit。`multipleChoiceIds` 加 `court-04` 是 **regression guard**（加入即綠）；中文首頁快照屬**快照更新**（GREEN 後預期失敗，以 `-u` 更新，不算紅燈）。**SHALL NOT 以改斷言、暫時改內容再改回等 mutation 方式製造或宣稱紅燈**。
> **GREEN 只有一個（2.2）**，必須在同一個 commit 同時改四個內容檔與快照，否則會留下快照紅燈的 HEAD。2.1～2.2 須在同一次派工內連續完成，不得停在紅燈。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（3.6）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
>
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
>
> **標註**：`真紅燈`；`regression guard`；`快照更新`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、翻譯檔只改 `guide.scoring.tip`、`guide.fouls.p2`、題庫只改 `court-04` 的 `explanation`、不改 E2E、不改 `playwright.config.ts`、禁止任何遠端 CF 操作、**不 push**。定稿**逐字**照 design「中英對照表」。
>
> **授權改動的既有測試**：恰為 design「既有測試檔變動清單」三檔（`questions.rules.test.ts`、`guide-rules.test.ts`、`page.zh-text.test.tsx.snap`）；其他既有測試檔零修改。既有 it 名稱與斷言一律不改（`multipleChoiceIds` 加 `'court-04'` 除外）；新增 it 只有 design 列的三個。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/guide-rule-errata`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification（含 `git rev-parse` 的完整起點 SHA）並 commit（`chore:`）
  - 紀錄：`git branch --show-current`＝change/guide-rule-errata、`status --porcelain` 空；`pnpm install`（Done in 2.8s）後仍空；`lsof -i :3005 -i :8787` 無輸出；雙鎖 `pnpm test` exit 0：前端 255／1539、後端 29／240、核心 13／36；`pnpm -r exec tsc --noEmit` exit 0；雙鎖 `lint` exit 0，0 errors／3 warnings；`playwright test --list` 1027 tests in 51 files（五個瀏覽器 project 各 176、i18n 85、user-data 50、recording 12）；起點 SHA `483c4f3b3f64d15dd68e95d0e3bf7502a81bbd58` 已回填 environment.md
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**——
  ① `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log --oneline 483c4f3b..main` 若有新 commit，以 `git diff 483c4f3b main --stat` 確認未動 proposal Impact 所列檔案與 `quiz`、`pickleball-guide-page`、`i18n` 三份主 spec；有動到就停下回報 coordinator；
  ② 逐列核對 design「Context」與「中英對照表」的行號與現有原文（`questions.ts:81`、`questions.en.ts:50`、`zh-TW.json:269`、`:279`、`en.json:269`、`:279`；`questions.rules.test.ts:42`、`:166`；`guide-rules.test.ts:108`、`:160`），以 python 讀值比對逐字相同；
  ③ 重跑 grep（排除 `openspec/changes/archive`、`docs/`、runbook）：`柱子`、`at the posts`、`發球方犯規則失去發球權`、`it loses the serve` 只出現在 design 列的內容檔與快照；
  ④ `DO_NOT_TRACK=1 openspec validate guide-rule-errata --strict` valid、0 WARNING。
  任一項不符：停下回報 coordinator，不得自行改寫定稿或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：① `git log --oneline 483c4f3b..main` 無輸出；② python 讀值比對六個現有原文逐字相同、四個測試檔行號相符；③ grep 四個舊說法只出現在 design 列的內容檔與快照（`發球方犯規則失去發球權` 在快照 2 次，其餘三者快照 0 次）；④ `openspec validate guide-rule-errata --strict` valid、0 issue。結果與 coordinator 兩項裁決記入 design.md Open Questions 1～3

## 2. 三處勘誤（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：依 design D3 與「既有測試檔變動清單」——
  `nextjs-pickball/data/quiz/questions.rules.test.ts`：第 42 行 `describe('題庫規則勘誤', …)` 內最前面新增 it「court-04 球網兩側高度在邊線處量測」；第 166 行 `multipleChoiceIds` 最前面加 `'court-04'`（regression guard）。
  `nextjs-pickball/messages/guide-rules.test.ts`：第 108 行 it「serve.p1 …」之前新增 it「scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員」；第 160 行 it「kitchen.p2 …」之前新增 it「fouls.p2 發球方犯規時由發球員失去發球權」。斷言片段逐字照 design 斷言片段表。
  執行兩檔：**預期 2 檔 21 測試 3 failed／18 passed**，失敗恰為三個新 it，首個失敗訊息依序為「應含『兩側邊線處高度為 36 英吋』」「應含『報分只報兩個數字（發球方分數—接球方分數）』」「應含『發球方犯規時，發球員失去發球權』」。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄（真紅燈，commit `cc200fa3`）：`pnpm --dir …/nextjs-pickball test --run data/quiz/questions.rules.test.ts messages/guide-rules.test.ts` → Test Files 2 failed (2)、Tests **3 failed／18 passed (21)**，失敗恰為「court-04 球網兩側高度在邊線處量測」「scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員」「fouls.p2 發球方犯規時由發球員失去發球權」，皆 `expected false to be true`，首個訊息依序為「court-04 zh-TW 解說 應含『兩側邊線處高度為 36 英吋』」「guide.scoring.tip zh-TW 應含『報分只報兩個數字（發球方分數—接球方分數）』」「guide.fouls.p2 zh-TW 應含『發球方犯規時，發球員失去發球權』」；`multipleChoiceIds` 加 `court-04` 為 regression guard（加入即綠）；`pnpm -r exec tsc --noEmit` exit 0
- [x] 2.2 GREEN：依 design D1、D4，**同一個 commit** 內——
  ① 依「中英對照表」E1～E3 逐字改 `nextjs-pickball/data/quiz/questions.ts:81`、`questions.en.ts:50`、`nextjs-pickball/messages/zh-TW.json:269`、`:279`、`en.json:269`、`:279`；
  ② 2.1 的兩檔全綠（21 測試）；
  ③ 單檔跑 `app/[locale]/page.zh-text.test.tsx` 貼出快照不符的失敗（快照更新，非紅燈），以 `-u` 更新後不帶 `-u` 再跑一次綠燈；
  ④ 依 D4 python 機械比對：兩組舊字串在 `git show HEAD:` 舊快照各恰 2 次、替換結果與新快照完全相同，`emphasis`、`ariaLabels` 無差異（輸出記入紀錄）；
  ⑤ `pnpm --dir …/nextjs-pickball test --run messages/ data/quiz/ "app/[locale]/" components/guide components/quiz i18n/` 全綠（含 `en-acceptance.test.ts`、`messages.test.ts`、`rich-tags.test.ts`、`questions.en.test.ts`）；
  ⑥ 以 python 讀 JSON 與題庫模組，確認六個值與 design 定稿逐字相同，且 `zh-TW.json`、`en.json` 的 `git diff -U0` 各恰 2 行增、2 行刪；tsc exit 0；改動的 `.ts` 檔 ESLint 0 errors。
  commit（`fix:`）
  - 紀錄（commit `028c92c9`，四個內容檔＋快照同一 commit）：① 六值依 E1～E3 逐字改；② 2.1 兩檔 2 files／21 tests 全綠；③ `page.zh-text.test.tsx` 先 1 failed（快照不符，快照更新非紅燈）→ `-u` Snapshots 1 updated → 不帶 `-u` 1 passed；④ D4 機械比對：兩組舊字串在 `git show HEAD:` 舊快照各 2 次，`mechanical match: True`，`emphasis`、`ariaLabels` same；⑤ `test --run messages/ data/quiz/ "app/[locale]/" components/guide components/quiz i18n/` 62 檔／153 測試全綠；⑥ python 讀 JSON 四值與定稿逐字相同、題庫兩值含定稿句；`zh-TW.json`、`en.json` `git diff -U0` 各 +2／−2；tsc exit 0；`eslint` 改動的四個 `.ts` 檔 0 errors。leader 複核：`git diff main --stat -- nextjs-pickball hono-pickball packages` 恰 7 檔（快照 +2／−2）；三檔單跑 3 files／22 tests 全綠；兩 commit 無 footer
- [x] 2.3 REFACTOR：檢查三個新 it 與同檔既有寫法（helper、格式、片段粒度）是否一致、有無與既有 it 重複的斷言；無壞味道註記 skipped
  - 紀錄：skipped（無 commit）——新 it 沿用 `getMultipleChoice`／`mustInclude`／`mustExclude`，格式與各檔既有一致，片段粒度相同；`scoring.tip` 新 it 未重複排除既有片段，`fouls.p2` 內的接球方守門片段為 design 指定。self-review 五項皆通過（範圍 7 檔、RED 紀錄與單一 GREEN commit、機械比對 True、定稿逐字、tsc 0／eslint 0 errors）

## 3. 驗收

Depends on: §2

- [x] 3.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` errors／warnings 與 1.1 相同
  - 紀錄：`pnpm -r exec tsc --noEmit` exit 0；雙鎖 `lint`（load 4.3）exit 0，0 errors／3 warnings，與 1.1 相同
- [x] 3.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數與 1.1 相同、測試數為 1.1 **＋3**，後端與核心與 1.1 **完全相同**（依 environment.md 預期為前端 255／1542、後端 29／240、核心 13／36）
  - 紀錄：雙鎖 `pnpm test`（load 4.4）exit 0：前端 **255 檔／1542 測試**（1.1 為 255／1539，＋3）、後端 29／240、核心 13／36（與 1.1 完全相同）
- [x] 3.3 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- nextjs-pickball hono-pickball packages` 恰 7 檔（內容 4、測試 2、快照 1，見 proposal Impact）；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- openspec/specs openspec/schemas docs followup-runbook-f1-f4.md pnpm-lock.yaml package.json '**/package.json' nextjs-pickball/playwright.config.ts nextjs-pickball/tests/e2e hono-pickball packages` 無輸出；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -U0 -- nextjs-pickball/data/quiz/questions.ts nextjs-pickball/data/quiz/questions.en.ts nextjs-pickball/messages` 恰為 design「中英對照表」六列的舊→新（各 1 行刪 1 行增，共 6／6）；`playwright test --list` 與 1.1 相同（1027 tests in 51 files）
  - 紀錄：`diff main --stat -- nextjs-pickball hono-pickball packages` 恰 7 檔（51 insertions、9 deletions）；禁區 pathspec 的 `diff main` 0 行；四個內容檔 `diff main -U0` 共 6 刪／6 增，恰為中英對照表六列（指令原文 pathspec `nextjs-pickball/messages` 會一併含 `guide-rules.test.ts` 的新 it，故改以四個內容檔路徑計數）；`playwright test --list` 1027 tests in 51 files，與 1.1 相同
- [x] 3.4 驗收（指令）：先停 dev server、`rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`，雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball build`：路由表的 ●／ƒ 與 V5（`target-score-lock-reason`）封存 tasks 4.4 紀錄相同。紀錄路由表；build 後再清 `.next`
  - 紀錄：:3005／:8787 無 listener；依教訓 24 以 `pgrep` 找到 8 個殘留 process（09:52 啟動，早於本次 apply）——4 個 cwd 為已刪除的 `/private/tmp/pickball-main/hono-pickball`、4 個 cwd 為本 repo `hono-pickball`，皆未佔 port，逐 PID kill 後 `pgrep` 無殘留；已清 `.next`；雙鎖 build（load 5.0）exit 0，一次成功。路由表：● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`、`/[locale]/matchmaker/data`、`/[locale]/matchmaker/history`、`/[locale]/matchmaker/players`、`/[locale]/matchmaker/stats`、`/[locale]/quiz`、`/[locale]/tour`（各含 `/zh-TW/…`、`/en/…`）；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、`Proxy (Middleware)`——與 V5 封存 tasks 4.4 紀錄完全相同，3.7 preview 依規則預設不需跑。build 後已清 `.next`，porcelain 空
- [x] 3.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate guide-rule-errata --strict` 通過且 0 WARNING；以 `DO_NOT_TRACK=1 openspec show guide-rule-errata --json --deltas-only` 量測兩條 MODIFIED 本文 ≤ 500（propose 值 `quiz` 499、`pickleball-guide-page` 498，design D2）；delta 中每個 it 名稱以 `git grep -cF` 在對應測試檔各恰 1 次；
  Stage 1（sonnet）、Stage 2（opus）結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`DO_NOT_TRACK=1 openspec validate guide-rule-errata --strict` valid、0 issue；`openspec show guide-rule-errata --json --deltas-only` 量得 MODIFIED 本文 `quiz` 499、`pickleball-guide-page` 498（≤ 500，與 design D2 相同）；delta 驗收行 22 個 it 名稱以 `git grep -cF` 在對應測試檔各恰 1 次（含 `questions.en.test.ts` 1 個既有 it）。
    Stage 1（sonnet）：APPROVED，四項皆 PASS（Scenario 對應、RED 可信、六值與斷言片段逐字、GREEN 不越界；快照機械比對 True）。
    Stage 2（opus）：APPROVED，三項皆 PASS（22 片段在新舊值的正負向驗證、中英語意與條文與術語表、格式）；交 coordinator 參考：`scoring.tip` 的「報分只報兩個數字」緊接在 `calloutDoubles`「三個數字」之後，已限定拉力計分語境，屬文案取捨非錯誤。
    Final（opus）：APPROVED，四項皆 PASS（範圍 17 檔＝內容 4、測試 2、快照 1、change 目錄 10；相鄰內容無新矛盾；測試數符合預期；delta 與實作一致、標註與 commit 對得上）；低嚴重度建議（不擋合併，定稿已裁決故不改）：英文 `scoring.tip` 以冒號接「once the serving side loses a rally, it is a side out」讀來像只講雙打，中文用逗號為通則；中文 `fouls.p2` 括號沿用 `scoring.p1` 句型略跳躍。
    勾選數與 `git log main..HEAD` 對照：leader 項 1.1～3.5 共 10 項全勾；1.1 `e69401fb`、1.2 `8c0ee3b8`、2.1 `cc200fa3`、2.2 `028c92c9`、2.1～2.3 紀錄 `2c58e336`、3.1～3.4 紀錄 `48ef5eb1`、3.5 為本 commit；2.3 skipped 無 commit；3.6～3.9 為 coordinator 項未勾
- [x] 3.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，依 runbook 教訓 24 清光殘留 server、清 `.next`、雙鎖、預熱後執行——
  ① **全瀏覽器 gate 全綠**（chromium、firefox、webkit 三分片、mobile-chrome、mobile-safari 三分片、i18n、user-data、recording）；
  ② 特別確認 `tests/e2e/i18n/guide.spec.ts`（英文首頁無中文、無缺漏翻譯、console 無錯誤）與 `tests/e2e/specs/quiz*.spec.ts` 在各瀏覽器通過；**i18n project 整組連跑兩次**皆全過；
  ③ 依 runbook「整批完成判準」4，以兩份 APFS 複本（`main` 與最終 HEAD）各起 dev server 比對中文頁可見文字：除測驗首題隨機、health 時間戳與延遲外，**差異恰為首頁以下兩行**（`/quiz` 首屏不顯示解說，`court-04` 預期不出現在差異中；可見文字不含 `<strong>` 標籤）：
     ```
     - 新增了拉力計分法（Rally Scoring）作為選擇性規則，每回合勝方皆可得分，決勝分也不例外。此制度屬暫行規則，單打與雙打皆可採用；錦標賽由主辦單位決定是否採用（部分賽事不得採用，例如雙敗淘汰制的雙打與 USA Pickleball 全國錦標賽）。
     + 新增了拉力計分法（Rally Scoring）作為選擇性規則，每回合勝方皆可得分，決勝分也不例外；此制度下報分只報兩個數字（發球方分數—接球方分數），雙打每次換邊前只有一位發球員，發球方輸掉回合即換邊發球。此制度屬暫行規則，單打與雙打皆可採用；錦標賽由主辦單位決定是否採用（部分賽事不得採用，例如雙敗淘汰制的雙打與 USA Pickleball 全國錦標賽）。
     - 犯規後果：發球方犯規則失去發球權（雙打中換下一位發球員，或換邊）；接球方犯規則發球方得一分。
     + 犯規後果：發球方犯規時，發球員失去發球權（單打的發球員或雙打的第二發球員即換邊發球，雙打的第一發球員則換隊友發球）；接球方犯規則發球方得一分。
     ```
     （擷取工具若把「完整犯規清單」提示卡與 `p2` 併成同一行，比對時以包含上列字串為準。）
  失敗時照 F2、F3、V5 慣例：先判斷是否為產品錯誤；疑似負載或網路造成者對失敗段重跑並以同負載輪流對照 `main` 與 HEAD。數字記入本 task 紀錄（coordinator 另寫回 runbook「各棒紀錄」）
  - 紀錄（gate 啟動於 HEAD `c53bf5c1`，其後只改 artifact，`git diff c53bf5c1 HEAD -- nextjs-pickball hono-pickball packages` 0 bytes；gate 開頭先清本專案殘留 workerd／next-server）：① i18n 84／1 failed（`locale-switcher.spec.ts:187` 從 404 頁切換語系，`global-not-found` ChunkLoadError）、chromium 176、firefox 163＋13 skipped、mobile-chrome 173＋3 skipped、user-data 50、recording 12、webkit 第 1 片 54＋5（首次 webServer 逾時自動重新預熱）、mobile-safari 三分片 54／51／58、i18n 第 2 次 85／85，第 3 片 webkit、mobile-safari 再跑各 58；webkit 第 2、3 片因 gate 腳本清程序函式覆寫迴圈變數而以錯誤 project 名執行（腳本錯誤，非測試失敗），另行重跑 51＋8 skipped、58。② **i18n 對照**（使用者指示，2026-12-07）：同條件（清 `.next`、預熱、i18n 連跑兩次不重啟）——F3 合併前 main `bce9ba37`：85／85、84／1 failed（`routing.spec.ts:165` 404 頁，同一 `global-not-found` ChunkLoadError）；本 change HEAD：85／85、85／85。404 頁 chunk 載入失敗在本批之前即存在，非迴歸；本 change 以 HEAD 連跑兩次 85／85 達「連跑兩次全過」。guide/tour console 13／0；metadata 19.9 s、49.3 s。③ 中文可見文字 12 頁：差異只有 `scoring.tip`、`fouls.p2` 兩行（與本 task 預期逐字相同）、測驗首題隨機、health 時間戳與延遲
- [x] 3.7 preview（coordinator，視需要）：本 change 不改路由、metadata 與 middleware，**預設不跑**；只有 3.4 路由表與 V5 紀錄不同時，才在最終 HEAD 清 `.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball preview`（workerd）檢查首頁、`/en`、`/quiz` 皆 200。是否執行與理由記入本 task
  - 紀錄：不執行——3.4 路由表與 V5／F3 封存紀錄相同
- [x] 3.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  - 紀錄：verify 前 coordinator 措辭調整 `aa31f6d7`（RED，`guide-rules.test.ts` 1 failed：缺「此制度下報分只報兩個數字…」）→ `b484df7a`（GREEN：兩個翻譯檔＋中文首頁快照，機械比對 True）→ `c53bf5c1`（artifact 同步）。verify：第 1 輪 0／2／1（`7e8524ae`、本紀錄）、第 2 輪 0／0／1（`5924098a`）、第 3 輪 0／1／0（`4b471671` 補上本紀錄即處理）、第 4 輪 0／0／0 收斂；處置見 design「Verify 處置紀錄」
- [x] 3.9 合併封存（coordinator）：合併後 archive；封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR／162 WARNING**（propose 演練值，不得多於 162）；`quiz`、`pickleball-guide-page` 以 root `CLAUDE.md` 的 python 計數法回報無重複標題，Requirement／Scenario 數為 `quiz` 12／40、`pickleball-guide-page` 19／76（propose 演練值）；本 change 無新增翻譯用語，術語表不追加；runbook「狀態快照」與「各棒紀錄」更新後 commit
  - 紀錄：合併 `245e344c`（`--no-ff`）；合併後 tsc exit 0、雙鎖 `pnpm test` 前端 255／1542、後端 29／240、核心 13／36 全綠；archive Totals: + 0, ~ 2, - 0, → 0；封存後 `validate --specs --strict` 0 ERROR／162 WARNING；`quiz`、`pickleball-guide-page` 無重複；無新增翻譯用語，術語表不追加；runbook 已更新
