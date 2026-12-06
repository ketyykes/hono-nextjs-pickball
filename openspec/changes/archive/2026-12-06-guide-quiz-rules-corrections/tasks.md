# Tasks: guide-quiz-rules-corrections

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔測試（免鎖；**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0；路徑含 `[locale]` 時加雙引號）：
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
>
> **授權修改中文內容**：使用者 2026-12-06 指示，本 change 不受 i18n 批次「中文逐字不變」約束。中英文值一律**逐字照 design「查證依據」的定稿**（含全形標點、空白與 `<strong>` 標籤），不得自行潤飾；題目 `id`、題型、選項順序與個數、`correctIndex`、`correct` 一律不變；翻譯檔與題庫只以精準字串替換修改，不得整檔重新格式化。
>
> **實作期間不執行 E2E**（使用者 2026-12-05 指示）：本 change 不新增、不修改 E2E；leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前全瀏覽器 gate 一次跑（4.6），標「E2E 驗收（合併前 gate）」，**不得宣稱看過紅燈**。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
>
> **`.next` 清除**：本 change 不新增路由檔；每次 build 前先停本 repo 的 dev server（`lsof -i :3005 -i :8787`，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`），再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同）。
> 新測試只以值匯入既有模組，RED 不是型別錯誤；仍依 runbook R10，**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」第 1 項（`nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`，只能在 3.2 以 `vitest -u` 產生並以 python 替換比對證明）。**其他既有測試檔零修改，既有 it／test 的名稱一律不得修改**。
> **授權改動的主 spec**：無（delta 在 archive 時同步）。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/guide-quiz-rules-corrections`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，記錄前端路由表；回填 environment.md Verification（含 Initial commit hash）並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**對齊 main**——
  ① 以 python 從 design「查證依據」取出每一項的「現有原文」（Q1～Q7、G1～G9），逐字確認存在於分支起點的 `nextjs-pickball/data/quiz/questions{,.en}.ts`、`messages/{zh-TW,en}.json`、`data/guide/brands{,.en}.ts`（中文全形標點照錄；英文原文只列片段者以片段比對）；
  ② 以 python difflib 比對本 change 的 `specs/quiz/spec.md`、`specs/pickleball-guide-page/spec.md` 三條 MODIFIED 與分支起點的主 spec 原文：除 design Decision「delta spec」列出的句子外逐字相同，主 spec 的 Scenario 無一遺失（`quiz`「題庫依語系分為資料模組」4 個、`pickleball-guide-page`「首頁的英文語系呈現」6 個、「指南資料每語系一個模組並以結構一致性綁住」6 個）；以 python `len()` 量兩條 ADDED 的本文字數（標題下一行起至第一個 Scenario 前，含空白與標點；上限 500，propose 時為 489、494）；
  ③ 依 design「既有測試檔盤點與變動清單」的關鍵字重新 grep `nextjs-pickball/` 下所有測試檔、E2E spec、快照與 `tests/**`，確認沒有清單外的新命中；
  ④ 確認舊值在中文首頁快照中各出現恰好 2 次（八個中文 key 去 `<strong>` 標籤後的舊值與 JOOLA 舊 `origin`）。
  任一項不符：停下回報 coordinator，不得自行改寫定稿或 delta。結果記入 design.md Open Questions「待 apply 回填」第 1 點並 commit（`docs:`）

## 2. 測驗題庫勘誤（quiz）

Depends on: §1

- [x] 2.1 RED（TDD）：新增 `nextjs-pickball/data/quiz/questions.rules.test.ts`，九個 it 名稱逐字照 test-plan（「serve-05 發球落在 Kitchen 線的結果為失去發球權」「serve-01 三項揮拍限制只適用凌空發球且不以肚臍定義腰部」「serve-02 發球站位只在擊球瞬間判定且延長線本身合法」「score-01 接球方贏得 rally 的結果依單打與雙打發球員而定」「score-03 報分以發球方與接球方稱呼」「score-04 發球員編號於每次換邊後依站位決定且開局報 0-0-2」「foul-04 接球方隊友場內場外皆可站」「勘誤題目的題型、選項數與正解不變」「two-bounce-03 兩語系皆說明前兩拍須落地」），斷言片段逐項照 design「斷言片段」表；`QUESTION_BANK` 從 `./questions`、`QUESTION_BANK_EN` 從 `./questions.en` 匯入；以 id 取題的 helper 寫在檔內，找不到時以帶 id 與語系的訊息失敗；每個斷言的失敗訊息帶題目 id 與語系。
  單檔執行貼出紅燈：前七個 it 失敗（列出 it 名稱）；「勘誤題目的題型、選項數與正解不變」「two-bounce-03 兩語系皆說明前兩拍須落地」為 **regression guard**（誠實標註，綠燈）。commit（`test:`）
  - 紀錄：`ade82eed` test: 新增測驗題庫規則勘誤的內容守門測試（只新增 1 檔，183 行）。單檔 `Tests 7 failed | 2 passed (9)`：紅＝serve-05、serve-01、serve-02、score-01、score-03、score-04、foul-04；綠＝兩個 regression guard（檔內註明）。機械複驗：`git show ade82eed^:nextjs-pickball/data/quiz/questions.rules.test.ts` 回 fatal（RED 前不存在）；`ade82eed` 的兩個題庫與 `main` 相同；Stage 1、Stage 2 各自以 `git archive ade82eed` 副本實跑，皆 7 紅 2 綠。
- [x] 2.2 GREEN（TDD）：依 design「查證依據」Q1～Q7 的定稿逐字修改 `nextjs-pickball/data/quiz/questions.ts`（`serve-05` 選項 0 與解說、`serve-01` 題目與解說、`serve-02` 題目與解說、`score-01` 解說、`score-03` 解說、`score-04` 解說、`foul-04` 選項 0 與解說）與 `data/quiz/questions.en.ts`（`serve-05` 解說、`serve-01` 題目與解說、`serve-02` 題目與解說、`score-01` 解說、`score-04` 解說、`foul-04` 選項 0 與解說；`score-03`、`two-bounce-03` 不動）；含撇號的英文字串沿用檔內既有寫法改用雙引號。
  單檔跑 2.1 轉綠；另單檔跑既有 `data/quiz/questions.test.ts`、`data/quiz/questions.en.test.ts`、`components/quiz/question-bank-imports.test.ts` 皆綠；以 python 比對 `git show main:` 與工作樹的兩個題庫：每題 `id`、`type`、選項個數、`correctIndex`、`correct` 全同，文字差異只在上列欄位，且新值與 design 定稿逐字相同（輸出記於本 task 後方）；`pnpm -r exec tsc --noEmit` exit 0。commit（`fix(quiz):`）
  - 紀錄：`93c09270` fix(quiz): 依 2026 規則書勘誤七題發球、計分與站位敘述（`questions.ts` 22 行、`questions.en.ts` 18 行，20 刪 20 增）。單檔：`questions.rules.test.ts` 9 passed、`questions.test.ts` 7、`questions.en.test.ts` 3、`question-bank-imports.test.ts` 2，皆綠；tsc exit 0；三檔 eslint 0 errors。
  - python 比對（leader 以 node 解析 `git show main:` 與 HEAD 的兩個題庫，各 25 題，腳本 `/tmp/r1-scripts/check_quiz.py`）：id 順序、`type`、選項數、`correctIndex`、`correct` 全同；差異欄位 zh＝serve-01 text／explanation、serve-02 text／explanation、serve-05 explanation／options[0]、score-01、score-03、score-04 explanation、foul-04 explanation／options[0]；en＝同上但無 score-03，serve-05 只有 explanation；以「題目＋欄位」對應 design 定稿逐字比對 **20／20 相符、0 不符**。
  - mutation（Implementer 8 次：必做 7 項全轉紅、空行對照組維持綠；Stage 2 獨立 101 次：必做項、九個 it 每個斷言片段至少一次、找不到 id 兩次全數依預期轉紅，3 個縮排對照組維持綠；三重落地檢查全通過，結束時工作樹乾淨）。
  - 審查：Stage 1（sonnet）PASS；Stage 2（opus）PASS，無必修；非阻擋建議（前置分號的 `;[...].forEach`、`getChoice` 命名、註解「regression guard」字樣）交 3.3 REFACTOR 評估。

## 3. 指南勘誤（pickleball-guide-page）

Depends on: §2

- [x] 3.1 RED（TDD）：新增 `nextjs-pickball/messages/guide-rules.test.ts`，九個 it 名稱逐字照 test-plan（「starter.tip 室內球孔洞較大、室外球孔洞較小」「JOOLA 產地兩語系皆為美國並註明源自德國桌球品牌」「scoring.p1 接球方贏得回合不得分且結果依單打與雙打發球員而定」「scoring.tip 拉力計分的決勝分不限發球方且屬暫行規則」「serve.p1 下手方式與三項限制只適用凌空發球」「serve.p2 發球站位只在擊球瞬間判定且至少一腳著地」「serve.p3 每局開始且由發球員與隊友互換位置」「serve.tip 落地發球彈跳次數不限」「kitchen.p2 動量犯規以動量結束為限」），斷言片段逐項照 design「斷言片段」表；以值匯入 `@/messages/zh-TW.json`、`@/messages/en.json`、`@/data/guide/brands`（`brands`）、`@/data/guide/brands.en`（`brandsEn`）；JOOLA 以 `name === "JOOLA"` 取筆，找不到時明確失敗；失敗訊息帶 key 路徑與語系。
  單檔執行貼出紅燈：九個 it 全部失敗（列出 it 名稱）。commit（`test:`）
  - 紀錄：`aa63636a` test: 新增指南規則勘誤的內容守門測試（只新增 1 檔，151 行）。單檔 `Tests 9 failed (9)`，九個 it 全紅。機械複驗：`git show aa63636a^:nextjs-pickball/messages/guide-rules.test.ts` 回 fatal（RED 前不存在）；`aa63636a` 只新增測試檔；Stage 1、Stage 2 各自以 `git archive` 副本實跑，皆 9 紅。誠實註記：JOOLA 那個 it 內 `twMarket.tip` 中英兩條 includes 改前即成立（本 change 不改 `twMarket.tip`），屬同 it 內的守門，該 it 的紅燈來自兩條 `origin` 的 `toBe`；`serve.p3` 英文兩條同為守門，紅燈來自中文。
- [x] 3.2 GREEN（TDD）：
  ① 依 design「查證依據」G1、G3～G9 的定稿逐字修改 `nextjs-pickball/messages/zh-TW.json` 的 `guide.starter.tip`、`guide.scoring.p1`、`guide.scoring.tip`、`guide.serve.p1`、`guide.serve.p2`、`guide.serve.p3`、`guide.serve.tip`、`guide.kitchen.p2`（8 個值）與 `messages/en.json` 的同名 key（`guide.serve.p3` 不動，7 個值）；依 G2 修改 `data/guide/brands.ts`、`data/guide/brands.en.ts` 中 JOOLA 的 `origin`；
  ② 單檔跑 3.1 轉綠；單檔跑既有 `messages/messages.test.ts`、`messages/rich-tags.test.ts`、`app/emojiFree.test.ts`、`data/guide/bilingual.test.ts`、`components/guide/sections.en-data.test.tsx`、`app/[locale]/page.en.test.tsx` 皆綠；
  ③ **快照更新**（design Decision「中文首頁快照只在指南的 GREEN commit 內更新」）：先單檔跑 `"app/[locale]/page.zh-text.test.tsx"` 貼出快照不符的失敗輸出（預期失敗，不是 TDD 紅燈）；再以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run "app/[locale]/page.zh-text.test.tsx" -u` 更新、不帶 `-u` 重跑為綠；以 python 對 `git show HEAD:nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` 做九組舊值→新值替換（去 `<strong>` 標籤；每個舊值恰好 2 處），結果 MUST 與新快照完全相同，且 `ariaLabels`、`emphasis` 兩段零差異（腳本與輸出記於本 task 後方）；
  ④ 以 python 比對 `git show main:` 與工作樹的兩個翻譯檔：除上列 key 外完全相同，新值與 design 定稿逐字相同；`pnpm -r exec tsc --noEmit` exit 0。
  ①～③ 在同一個 commit（`fix(guide):`）；快照不得另開 commit
  - 紀錄：`846f4f91` fix(guide): 依 2026 規則書勘誤指南的器材、計分、發球與動量敘述（5 檔：`zh-TW.json` 8 值、`en.json` 7 值、`brands.ts`／`brands.en.ts` JOOLA `origin` 各 1 行、中文首頁快照 3 行文字）。單檔：`guide-rules.test.ts` 9、`messages.test.ts` 6、`rich-tags.test.ts` 1、`emojiFree.test.ts` 7、`bilingual.test.ts` 4、`sections.en-data.test.tsx` 2、`page.en.test.tsx` 2，皆綠；快照先 `Snapshots 1 failed`（預期失敗，非 TDD 紅燈）→ `-u` 後 `1 updated` → 不帶 `-u` 重跑 1 passed；tsc exit 0；eslint 0 errors。
  - 快照替換比對（Implementer `/tmp/r1b/snap.py`，Stage 1、Stage 2 各自獨立重跑）：以 `git show aa63636a:` 舊快照，八個中文 key 舊值與 JOOLA 舊 `origin`（皆去 `<strong>`）九組各出現恰好 2 次，逐一替換為新值後與 `846f4f91` 的新快照完全相同（True）；`ariaLabels`（16 行）、`emphasis`（43 行）零差異；`blocks` 只有 index 3、5 不同，整檔差異只在第 27、29、80 行。
  - 翻譯檔比對（leader 以 `/tmp/r1-scripts/check_guide.py` 對 `main` 獨立重跑）：兩檔 key 集合與順序相同；差異 key zh＝`guide.kitchen.p2`、`scoring.p1`、`scoring.tip`、`serve.p1`、`serve.p2`、`serve.p3`、`serve.tip`、`starter.tip`（8），en＝同上去掉 `serve.p3`（7）；15 個值與 2 個 `origin` 皆與 design 定稿逐字相同（17／17）；`git diff main --check` 乾淨、無整檔重排。
  - mutation（Implementer 9 次：必做 8 項全轉紅、`guide.court.p1` 對照組維持綠；Stage 2 獨立 88 次：必做項、每個斷言片段各自一次、找不到 key／非字串／找不到 JOOLA 四種示範，全數依預期，對照組維持綠；結束時工作樹乾淨）。
  - 審查：Stage 1（sonnet）PASS；Stage 2（opus）PASS，無必修；非阻擋建議（`part in node` 改 `Object.hasOwn`、`getJoolaOrigin` 參數型別改用 `BrandCardData`）交 3.3 評估。
- [x] 3.3 REFACTOR：檢查兩支新測試（`questions.rules.test.ts`、`guide-rules.test.ts`）有無可抽出的重複樣板（例如「含／不含片段」的斷言 helper）；若抽出只限各自檔內、不新增共用模組、不改既有測試；無壞味道註記 skipped
  - 紀錄：`4aa4a043` refactor: 整理規則勘誤測試的命名、型別與屬性檢查（只動兩支新測試，+15／−13）：A 檔前置分號的 `;[...].forEach` 改具名常數 `multipleChoiceIds`／`trueFalseIds`、`getChoice` 更名 `getMultipleChoice`；B 檔 `part in node` 改 `Object.hasOwn`、`getJoolaOrigin` 參數型別改用 `BrandCardData`；「含／不含片段」helper 已在各檔內，未再抽共用模組。前後 18 個 it 名稱與順序相同、字面字串多重集合相同；Implementer 雙鎖前端全套 245／1510 全綠。Stage 2（opus）PASS：獨立 6 次 mutation 全依預期轉紅，無必修。

## 4. 指令驗收（leader；4.6、4.7 由 coordinator）

Depends on: §2、§3

- [x] 4.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` 0 errors、warning 不多於 1.1 基線
  - 紀錄（HEAD `4aa4a043`）：`pnpm -r exec tsc --noEmit` exit 0；雙鎖 lint exit 0、0 errors／3 warnings（＝1.1 基線）。
- [x] 4.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數＝1.1 基線＋2、測試數＝基線＋18；後端、核心與基線相同
  - 紀錄（HEAD `4aa4a043`，雙鎖）：前端 245 檔／1510 測試（基線 243／1492，＋2 檔、＋18 測試）、後端 29／240、核心 13／36，全綠，exit 0。
- [x] 4.3 驗收（指令）：清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`；前端路由表與 1.1 逐列相同（`/[locale]`、`/[locale]/quiz` 兩個語系仍為 ●）
  - 紀錄：無 dev server 佔用 :3005／:8787；清 `.next` 後雙鎖 `pnpm build` exit 0；前端路由表（`Route (app)` 至圖例）與 1.1 基線 `diff` 無差異，`/[locale]`、`/[locale]/quiz` 兩語系仍為 ●，24 個靜態頁。
- [x] 4.4 驗收（指令）：
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' '*.snap' 'nextjs-pickball/tests/**'` 的既有檔只有 `nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`，新增檔恰為兩支新測試；
  `git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出；`git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md nextjs-pickball/i18n` 無輸出；
  `git diff main --stat` 的產品檔恰為 `data/quiz/questions.ts`、`data/quiz/questions.en.ts`、`messages/zh-TW.json`（8 行增刪）、`messages/en.json`（7 行增刪）、`data/guide/brands.ts`、`data/guide/brands.en.ts`（各 1 行增刪）；
  `messages/en.json`、`data/quiz/questions.en.ts`、`data/guide/brands.en.ts` 不含中日韓字元；以 python 再跑一次 2.2 與 3.2 ④ 的比對（題庫結構全同、翻譯檔只差定稿 key），輸出記於本 task 後方
  - 紀錄（HEAD `4aa4a043`）：測試檔 diff 只有既有 `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`（M，3 行文字）與兩支新測試（A）；`pnpm-lock.yaml`、`**/package.json` 無輸出；`openspec/specs`、`openspec/schemas`、`docs`、`i18n-runbook-l1-l9.md`、`nextjs-pickball/i18n` 無輸出；產品檔恰為六檔，numstat：`zh-TW.json` 8／8、`en.json` 7／7、`brands.ts` 1／1、`brands.en.ts` 1／1、`questions.ts` 11／11、`questions.en.ts` 9／9；`git diff main --check` 乾淨。`en.json` 的值無中日韓字元；`questions.en.ts`、`brands.en.ts` 的中日韓字元只在 `main` 既有的註解行（未改動），題目與資料值無。重跑比對：`/tmp/r1-scripts/check_quiz.py`（結構全同、定稿 20／20）、`/tmp/r1-scripts/check_guide.py`（key 集合相同、差異 key 恰為 zh 8／en 7、定稿 17／17）。
- [x] 4.5 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 的總數與各 project 數量與 1.1 相同；`DO_NOT_TRACK=1 openspec validate guide-quiz-rules-corrections --strict` 通過；本檔勾選數與 `git log main..HEAD` 對得上；Final Code Review（opus）結論記於本 task 後方；commit 本檔（`chore:`）
  - 紀錄（HEAD `18b1b22b`）：`playwright test --list` 為 `Total: 986 tests in 44 files`，各 project 與 1.1 相同（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 173，user-data 49，recording 11，i18n 61）；`openspec validate guide-quiz-rules-corrections --strict` 回 `Change 'guide-quiz-rules-corrections' is valid`。
  - 勾選數對照 `git log main..HEAD`：勾選 12 項（1.1～1.2、2.1～2.2、3.1～3.3、4.1～4.5），對應 commit——1.1 `a453e243`、1.2 `36218a74`、2.1 `ade82eed`、2.2 `93c09270`（勾選紀錄 `3659c0b8`）、3.1 `aa63636a`、3.2 `846f4f91`（勾選紀錄 `dba9824e`）、3.3 `4aa4a043`、4.1～4.4 `18b1b22b`、4.5 為本 commit；4.6、4.7 留給 coordinator。
  - Final Code Review（opus）：✅ PASS，無必修。design「查證依據」Q1～Q7、G1～G9 的定稿在六個產品檔逐字存在（改動數 quiz 中 7／英 6、guide 中 8／英 7、JOOLA 各 1，與 design 相符）；七組跨規則一致性（`score-01`↔`scoring.p1`、`serve-05`↔`scoring.p1`、`serve-02`↔`serve.p2`、`serve-01`↔`serve.p1`、`equip-04`↔`starter.tip`、`score-04`↔`serve.p3`、`serve-01`↔`serve.tip`）全部一致；相鄰未勘誤內容（`scoring.calloutDoubles`、`serve.p4`、`kitchen.*`、`fouls.p2`、`court.p2`、`twMarket.tip`、題庫其他題、`kitchenMyths` 兩語系）無新矛盾；兩支新測試 helper、明確失敗與訊息格式一致；diff 12 檔皆在 proposal Impact 內，禁區無改動；抽驗單檔測試與 tsc exit 0；抽查規則書 14.A.2、15.C.2、7.C.2、7.C.3、7.D.3、第 2 節 Momentum 與定稿一致。
    - 非阻擋建議：`questions.rules.test.ts` 的 serve-01 英文負向斷言用 `.not.toMatch(/navel|underhand/i)` 而非 `mustExclude`，寫法與檔內其他處略不一致（功能正確）。
    - 範圍外觀察（交 coordinator，本 change 不修改）：① `guide.serve.tip`「上述三項揮拍限制」中的「球不得高於腰部」不屬揮拍動作，用詞略有落差；② `serve.p3` 未勘誤句「第一位從右側開始」與 `scoring.p1`「第一發球員」用語不同、語意一致；③ `guide.scoring.tip` 未提規則書 14.A.3（拉力計分報兩個數字）與 14.A.5（雙打每次換邊前只有一位發球員），屬說明不完整，可作後續候選；④ `foul-05` 未提截擊後動量，但同頁 `kitchen.p2` 有說明，不衝突。（後續：①② 已於 verify 第 1 輪 S1、S2 修正，③ 列後續候選，④ verify 判定不需修改；見 4.8 與 design「Verify 處置紀錄」）
- [x] 4.8 verify 第 1 輪處置（W1～W3、S1～S6、Final 非阻擋建議；處置與定稿見 design「Verify 處置紀錄」）：RED（TDD，`test:`）在兩支新測試既有 it 補斷言並單檔跑出紅燈 → GREEN（TDD，`fix:`）逐字照 design 定稿改題庫與翻譯檔，同一 commit 以 `-u` 更新中文首頁快照並重跑 python 替換比對 → REFACTOR（`refactor:`）`serve-01` 英文負向斷言改走 `mustExclude`；W3 斷言為 regression guard，不算紅燈；兩階段審查與 Final（opus）後記錄 commit、RED 證據、測試數、快照比對與 validate 結果
  - 紀錄：處置與定稿先由 leader 寫入 design／test-plan（`855792e1` docs(openspec)）；commit——RED `f8fddbce` test: 補上規則勘誤第二輪的守門斷言（只動兩支新測試，既有 it 名稱與數量不變、既有斷言未刪改）、GREEN `2930d1c9` fix: 修正發球站位、拉力計分、發球輪轉與動量規則的措辭（`questions.ts` 1／1、`questions.en.ts` 1／1、`zh-TW.json` 5／5、`en.json` 3／3、中文首頁快照 2／2）、REFACTOR `8f064310` refactor: 規則測試的英文負向斷言改用共用 helper 並合併同語系同 key 的重複呼叫（serve-01 英文以 `.toLowerCase()` 後走 `mustExclude`，保留不分大小寫）。
  - RED 證據：`git show f8fddbce^` 的產品檔與 `f8fddbce` 相同（RED 只動測試）；單檔 `questions.rules.test.ts` 2 failed（serve-02、score-04）／7 passed，`guide-rules.test.ts` 6 failed（scoring.p1、scoring.tip、serve.p2、serve.p3、serve.tip、kitchen.p2）／3 passed，失敗訊息皆點名新增片段；Stage 1 以 `git archive f8fddbce` 副本實跑得同樣 8 個 it 紅。**W3 五條為 regression guard（不算紅燈）**：score-04 中文含「2 號輸球才換邊」、不含「再失去才換邊」，英文含 `when server 2 loses a rally`；scoring.p1 中文含「單打」、英文含 `in singles`——改前以 python 讀 `f8fddbce` 現值證明即成立；其餘 14 條新片段（題庫 3、指南 11；含 serve.tip 英文 `swing requirements`）改前皆不成立（verify 第 2 輪更正：原記 15 條為誤算，新增片段共 19 條＝14＋W3 的 5 條）。
  - 快照比對（Implementer、Stage 1、Stage 2 各自重跑）：以 `f8fddbce` 舊快照，五個中文 key（scoring.p1、scoring.tip、serve.p3、serve.tip、kitchen.p2）舊值去 `<strong>` 後各恰好 2 次，替換為新值後與 `2930d1c9` 快照完全相同（True）；`ariaLabels`、`emphasis` 零差異；差異只在 `blocks` index 3 與 `text` 各一行。Final 另從 `main` 快照起算九組替換亦與 HEAD 相同。
  - 測試數：GREEN 與 REFACTOR 後各雙鎖跑前端全套，皆 245 檔／1510 測試全綠（本輪不新增 it）；時序註記：GREEN 因取鎖等待約 25 分鐘，先 commit 後在同一 HEAD 跑完全套（全綠、commit 內容未再變）；REFACTOR 於全綠後才 commit。後端 29／240、核心 13／36 本輪未動。
  - 驗收（HEAD `8f064310`）：tsc exit 0；雙鎖 lint 0 errors／3 warnings（＝基線）；`playwright test --list` 為 986 tests in 44 files（＝基線）；`openspec validate guide-quiz-rules-corrections --strict` 為 valid；`/tmp/r1-scripts/check_quiz.py` 20／20、`check_guide.py` 17／17（以更新後的 design 定稿比對）；對 `main` 的 numstat：`zh-TW.json` 8／8、`en.json` 7／7、`questions.ts` 11／11、`questions.en.ts` 9／9、`brands{,.en}.ts` 各 1／1、快照 3／3。delta spec 的 THEN 未提到本輪改動的措辭，未改（Final 確認判斷正確）。
  - 審查：RED／GREEN Stage 1（sonnet）PASS、Stage 2（opus）PASS（獨立 19＋1 次 mutation 全依預期；W3 中文「單打」被同 it 的 S5 片段涵蓋，拿掉 S5 後確實生效，屬 design 已知冗餘）；REFACTOR Stage 2（opus）PASS（四元組集合只多出 serve-01 英文 `navel`、`underhand`；`/navel|underhand/i` 與 `toLowerCase()`＋`includes` 全碼位比對 0 差異）；Final Code Review（opus）PASS，無必修、無定稿疑慮。Final 非阻擋建議 1、3（verify 輪負向片段來源、serve-02 斷言範圍敘述）已於本 commit 對齊 design／test-plan；建議 2（spec、it 名稱、proposal 的「三項揮拍限制」屬 meta 描述）維持現狀並記於 design「Verify 處置紀錄」。範圍外觀察交 coordinator：`guide.fouls.p2` 以「發球方」為主詞說失去發球權（括註已補雙打情況、語意無誤），與 `scoring.p1` 主詞不一致，可列後續候選；S6 維持後續候選。
- [x] 4.6 E2E 驗收（合併前 gate）：coordinator 在 verify 收斂後的最新 HEAD 雙鎖跑全瀏覽器 gate（runbook「標準流程」5a：chromium、firefox、mobile-chrome、user-data、recording、i18n 各一次，webkit、mobile-safari 各分 3 份）；本 change 不新增 E2E，重點為零迴歸——五個瀏覽器 project 的 `tests/e2e/specs/quiz.spec.ts` 全綠、`i18n` project 的 `guide.spec.ts`、`quiz.spec.ts`、`tour.spec.ts` 全綠；結果記於本 task 後方
- [x] 4.7 驗收（指令）：coordinator 在**最終 HEAD**（gate 或 verify 期間改過程式碼就在新 HEAD 重跑；runbook 教訓 13）跑 preview（workerd）curl 矩陣：後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball dev:api`（:8787），前端清 `.next` 後 `opennextjs-cloudflare build` 再 `preview --port 8790`；
  ① `/`、`/quiz`、`/tour`、`/matchmaker`、`/login`、`/scoreboard?match=m1` 回 200、`lang="zh-Hant"`、中文 `<title>`；
  ② `/en`、`/en/quiz`、`/en/tour`、`/en/matchmaker`、`/en/login`、`/en/scoreboard`、`/en/health` 回 200、`lang="en"`、英文 `<title>`；
  ③ 勘誤內容：`/` 的 HTML 含「室內球孔洞較大」「源自德國桌球品牌」「決勝分也不例外」、不含「室內球孔洞較小」「甚至比賽已結束」；`/en` 含 `indoor balls have larger holes`、`originally a German table tennis brand`、`including the game-winning point`、不含 `indoor balls have smaller holes`、`the game is over`；`/quiz` 含「失誤，失去發球權」、不含「失誤，換邊發球」；`/en/quiz` 含 `only server 2`、`on or off the court`、不含 `navel level`；
  ④ `/zh-TW`、`/zh-TW/quiz` 回 307 並轉到 `/`、`/quiz`；
  ⑤ `/no-such-page`、`/en/no-such-page`、`/foo.txt` 回完整 404（非 `__next_error__` 外殼）；
  ⑥ `/api/health` 回 200；以上回應皆無 `Set-Cookie`；
  結果記於本 task 後方

  - **4.6 結果**（coordinator，2026-12-06 07:39～08:20，HEAD `6e27fce8`，產品檔與最終 HEAD 相同）：雙鎖、清 `.next` 預熱一次成功，全瀏覽器 gate **一次全綠、無 flaky**——i18n 61、chromium 173、firefox 160＋13 skipped、mobile-chrome 170＋3 skipped、user-data 49、recording 11、webkit 三份 53＋5／50＋8／57、mobile-safari 三份 53＋5／50＋8／57（skipped 皆為既有的瀏覽器條件略過）；既有 `tour.spec.ts:31` 本次未發作。
  - **4.7 結果**（coordinator，最終 HEAD `e8af883a`）：tsc 三段 exit 0；lint 0 errors／3 warnings（同基線）；全套單元測試前端 245／1510、後端 29／240、核心 13／36；清 `.next` 後 `opennextjs-cloudflare build`＋`preview --port 8790`：通用矩陣 25 列全 OK（①②④⑤⑥，含無 `Set-Cookie`），preview log 有「Populating Workers static assets」；③ 勘誤內容 `/`、`/en`、`/quiz`、`/en/quiz` 四列全 OK（應含片段皆在、舊說法皆不在、無 cookie）。