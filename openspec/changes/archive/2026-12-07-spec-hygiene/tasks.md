# Tasks: spec-hygiene

> **TDD 分層**（design「Decision D6」）：**本 change 沒有程式碼變更，TDD 不適用**——沒有 RED／GREEN 對，tasks 一律標 **驗收（指令）** 或 **不適用 TDD**；**SHALL NOT 以任何 mutation 方式製造或宣稱紅燈**。不改任何既有測試檔，不新增 it／test。
> delta 已在 propose 定稿（design D1、D3、D5）；apply 只核對與驗收，**不改寫 delta**。核對不符時停下回報 coordinator。
>
> **不跑** `pnpm install`、`pnpm test`、`playwright test`、dev server、build；不需要雙鎖。E2E 依 design D7 由 coordinator 以程式碼樹比對取代（3.1）。
>
> **不得在主 repo 執行 `openspec archive`**：預演一律在 `/tmp` APFS 複本（`cp -cR /Users/m2_24gb/Desktop/project/nextjs-pickball /tmp/pickball-f4-rehearsal`，刪複本內 `nextjs-pickball/.next`、`nextjs-pickball/.open-next`），跑完 `rm -rf /tmp/pickball-f4-rehearsal`。
>
> **重複標題計數**：一律用 root `CLAUDE.md` 的 python 計數法，不用 `sort | uniq -d`。openspec 指令從 repo root 執行並帶 `DO_NOT_TRACK=1`。
>
> **標註**：`驗收（指令）`；`不適用 TDD`。
>
> **範圍**：只有 `openspec/changes/spec-hygiene/`。不改主 spec（delta 於 archive 時同步）、`docs/`、runbook、程式碼、測試、翻譯檔；禁止任何遠端 CF 操作；**不 push**。commit 訊息不加任何 footer。
> **授權改動的既有測試**：無。**授權改動的主 spec**：無。

## 1. 對齊與查證（leader）

- [x] 1.1 驗收（指令）：確認分支為 `change/spec-hygiene`、工作樹乾淨；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log --oneline b16f83f7..main` 若有新 commit，以 `git diff b16f83f7 main --stat -- openspec/specs nextjs-pickball hono-pickball packages` 確認沒有動到 `openspec/specs/{site-navbar,player-roster,i18n,backend-database}` 與三個程式碼目錄——有動到就停下回報 coordinator；
  `DO_NOT_TRACK=1 openspec validate --specs --strict` 記錄 ERROR／WARNING（預期 0／164）；以 python 計數法記錄四份 spec 的重複標題（預期 `backend-database`、`player-roster` 各 1 組，`site-navbar`、`i18n` 無重複）。
  結果回填 environment.md Verification 並 commit（`chore:`）
  - 紀錄：分支 `change/spec-hygiene`、`status --porcelain` 為空；`log b16f83f7..main` 無輸出（main 未前進，免比對 diff）；`validate --specs --strict` 0 ERROR／164 WARNING（exit 1）；python 計數法：`backend-database`「user_id 必須參照既有使用者」×2、`player-roster`「刪除參賽者」×2，`site-navbar`、`i18n` 無重複——皆與預期相同，已回填 environment.md Verification
- [x] 1.2 驗收（指令）：重跑 design Context 2'' 的引用盤點——`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball grep -n -e "user_id 必須參照既有使用者" -e "刪除參賽者" -- ':!openspec/changes/archive'`，確認沒有測試檔或現行文件以 Scenario 名稱引用「刪除參賽者」（`player-roster` 第 109 行那一個）；命中清單與 design 相同。不符時停下回報。結果記入本 task
  - 紀錄：沒有任何測試檔或現行文件以 Scenario 名稱引用兩個舊標題。design 點名的命中全數出現（`d1-schema.test.ts:206`、`:288` 的 it 名稱本就帶表名前綴；`docs/backend-scoring-runbook-b1-b9.md:613-614`、`docs/i18n-runbook-l1-l9.md:946` 為歷史紀錄；`followup-runbook-f1-f4.md:104`；`matchmaker-players.test.ts:352`、`version-floor.test.ts:294`、`:312`、`:406`、`messages/zh-TW.json:574` `deleteTitle`、`user-data-sync` 主 spec `:964`、`:971` 的「版本下限：刪除參賽者…」；兩份主 spec 的重複標題本身）。另有 design 未逐一列出、但同屬「只是字串含『刪除參賽者』」的命中：`docs/prd.md:70`、`:508`（PRD 敘述「刪除參賽者」）、`PlayerRoster.zh.test.tsx:80`（對話框標題文字，即 `deleteTitle`）、`tests/e2e/user-data/roster-sync.spec.ts:224` 的 test 名稱「刪除參賽者後重新整理不再出現」與 `player-roster` 主 spec `:654`、`:785` 引用它及 `matchmaker-players.test.ts:352` 的驗收行——皆與被改名的兩個 Scenario 無關，判定與 design 結論一致，未停下

## 2. delta 核對與驗收（leader）

Depends on: §1

- [x] 2.1 驗收（指令）：以 python 從主 spec 取出四個原 Requirement 整段（`site-navbar`「navbar 帳號入口於各寬度可見且預留固定寬度」、`backend-database`「對戰分配機參賽者資料表由 migration 建立」、`player-roster`「參賽者的新增、編輯與刪除」、`i18n`「各頁 metadata 依語系產生」），與 delta 的 MODIFIED／ADDED 區塊逐行比對：
  各恰 1 行不同，且差異恰為 design D1（括註）、D4（`#### Scenario: user_id 必須參照既有使用者` → `matchmaker_players 的 user_id 必須參照既有使用者`）、D3（`#### Scenario: 刪除參賽者` → `刪除參賽者後其餘參賽者順序不變`）、D5（`（` → `（例如 `）的定稿字句；`player-roster` 原 block 結尾的 `---` 不在 ADDED 內。
  另確認 `backend-database`、`player-roster` 兩份 delta 的 RENAMED `TO` 與 REMOVED 標題皆為「<原名>（Scenario 改名前的暫名）」，REMOVED 附 Reason 與 Migration。結果記入本 task
  - 紀錄：python 取主 spec 原 block（至下一個 `### Requirement:` 前、去尾端空行）與 delta 區塊逐行比對，四份皆恰 1 行不同且行數相同：`site-navbar` 101 行，主 spec 第 310 行↔delta 第 85 行，只差 D1 括註；`backend-database` 45 行，第 141↔51 行，只差 D4 標題；`player-roster` 42 行，第 109↔48 行，只差 D3 標題，主 spec block 結尾的空行＋`---`（第 122 行）不在 ADDED 內；`i18n` 23 行，第 335↔7 行，只差 D5「（例如 `login`」。兩份 delta 的 RENAMED `TO` 與 REMOVED 標題皆為「<原名>（Scenario 改名前的暫名）」，REMOVED 附 Reason 與 Migration；delta 檔除這些區段外無其他內容
- [x] 2.2 驗收（指令）：`DO_NOT_TRACK=1 openspec validate spec-hygiene --strict` 0 ERROR、恰 1 個 WARNING（`backend-database` ADDED「對戰分配機參賽者資料表由 migration 建立」本文 826 字 > 500；strict 下因此回報 `has issues`、exit 1），不帶 `--strict` 為 valid（exit 0）；不得有其他 WARNING 或任何 ERROR（design D4 記錄在案的例外）
  - 紀錄：`--strict`：`Change 'spec-hygiene' has issues`，0 ERROR、恰 1 個 WARNING（`backend-database/spec.md: ADDED "對戰分配機參賽者資料表由 migration 建立": Requirement text is very long`），exit 1；不帶 `--strict`：`Change 'spec-hygiene' is valid`（同一 WARNING 顯示），exit 0。無其他 WARNING／ERROR
- [x] 2.3 驗收（指令）：`DO_NOT_TRACK=1 openspec show spec-hygiene --json --deltas-only` 量測各 delta Requirement 本文（`requirement.text`）字數，記錄：
  `site-navbar` MODIFIED 1,525（與主 spec 原文逐字相同；原本即 > 500，已計入基線 164 WARNING，MODIFIED 後仍是同一條，封存後 WARNING 不增加）、`backend-database` ADDED 826（同理：與原文逐字相同、原本即 > 500，即 2.2 那 1 個 WARNING 的來源，封存後淨增 0）、`player-roster` ADDED 359、`i18n` MODIFIED 500（原 497）；後兩者 ≤ 500
  - 紀錄：`show --json --deltas-only` exit 0，8 筆 delta：`site-navbar` MODIFIED 1,525、`backend-database` ADDED 826、`player-roster` ADDED 359、`i18n` MODIFIED 500；以 `openspec show <spec> --type spec --json` 對照主 spec：前三者本文與主 spec 逐字相同，`i18n` 主 spec 原 497。另 REMOVED 的 Reason／Migration 被計為本文（`backend-database` 311、`player-roster` 276），≤ 500、不影響 WARNING
- [x] 2.4 驗收（指令）：封存預演——在 `/tmp` APFS 複本執行 `DO_NOT_TRACK=1 openspec archive spec-hygiene -y`：
  ① archive 成功（預期 Totals: + 2, ~ 2, - 2, → 2）；② 對 `site-navbar`、`player-roster`、`i18n`、`backend-database` 四份主 spec 跑 python 計數法——四份皆「無重複」；
  ③ 複本內 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 164（淨增 0）；
  ④ 複本內 `git diff --stat -- openspec/specs` 只有四份 spec；`player-roster` 的 diff 只有「該 Requirement 移到檔尾＋一個 Scenario 標題＋移除一條 `---`」，`backend-database` 的 diff 只有「該 Requirement 移到檔尾＋一個 Scenario 標題」；
  跑完刪除複本。結果記入本 task
  - 紀錄：於 `/tmp/pickball-f4-rehearsal`（`cp -cR`，刪 `.next`／`.open-next`，HEAD `4fbe6ac4`）：① archive 成功，`Totals: + 2, ~ 2, - 2, → 2`，archived as `2026-12-07-spec-hygiene`；② 四份主 spec python 計數法皆「無重複」，且四份皆不含「暫名」字樣；③ `validate --specs --strict` 0 ERROR／164 WARNING（淨增 0）；④ `git diff --stat -- openspec/specs` 只有四份（`backend-database` 92、`player-roster` 88、`i18n` 2、`site-navbar` 2 行變動）。python 比對：`player-roster` 該 Requirement 由第 2／14 條移到第 14／14 條（檔尾），block 只差一個 Scenario 標題，舊 block 尾端的 `---` 被移除，其餘內容逐行相同；`backend-database` 由第 4／7 條移到第 7／7 條，block 只差一個 Scenario 標題，其餘逐行相同；`i18n`、`site-navbar` 各只改一行。複本已 `rm -rf` 刪除
- [x] 2.5 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 只含 `openspec/changes/spec-hygiene/`；`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff ed24983b HEAD -- nextjs-pickball hono-pickball packages` 無輸出
  - 紀錄：`diff main --stat` 12 檔全在 `openspec/changes/spec-hygiene/`（量測時 HEAD `4fbe6ac4`，827 insertions；§1 紀錄 commit 後 835）；`diff ed24983b HEAD -- nextjs-pickball hono-pickball packages` 輸出 0 bytes
- [x] 2.6 不適用 TDD：派 Spec Reviewer（Stage 1，sonnet）依 execution-plan 核對 §2；Stage 2 不派（無程式碼）；Stage 1 PASS 後派 Final Code Reviewer（opus）。兩者結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：Spec Reviewer（Stage 1，sonnet）**PASS**，無必修：自寫 python 逐行比對四區塊各只差定稿 1 行；RENAMED／REMOVED／ADDED 名稱一致且附 Reason／Migration；change strict 0 ERROR／1 WARNING（D4）；字數 1525／826／359／500；diff 範圍與 `ed24983b` 比對無輸出；`/tmp` 複本重跑預演 `+2 ~2 -2 →2`、四份無重複、164 WARNING。Stage 2 不派（無程式碼）。Final Code Reviewer（opus）**PASS**，無必修：範圍、文件一致性、字數皆符；自行在 `/tmp` 複本重跑預演結果同上，且以 Requirement 為單位比對封存前後主 spec，語意只差目標字句（`player-roster` `---` 5→4 為 design 接受的代價）；`log b16f83f7..main` 為空，§3 封存無風險。1 項建議（非必修，未處理、交 coordinator）：design D2 Rationale 仍寫納入 `backend-database` 前的預演數字「Totals: + 1, ~ 2, - 1, → 1」，與現值 `+ 2, ~ 2, - 2, → 2` 不一致。（coordinator 已於 `b265bb7c` 修正）兩份預演複本皆已刪除。本檔 leader 項 1.1～2.6 共 8 項勾選；`git log main..HEAD` 中 apply 的 commit 為 §1、§2.1～2.5、本 task 各一

## 3. 合併前驗收與封存（coordinator）

Depends on: §2

- [x] 3.1 驗收（指令，取代全瀏覽器 E2E gate，design D7）：在 verify 收斂後的最新 HEAD 執行 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff ed24983b HEAD -- nextjs-pickball hono-pickball packages`，**無輸出**即視為 E2E gate 通過（產品與測試程式碼樹與 F3 gate 已驗證的 `ed24983b` 完全相同）。有任何輸出則此條件不成立，改跑正常的全瀏覽器 gate（比照 F3 封存 tasks 6.6）。結果記入本 task
  - 紀錄（HEAD `694366c1`）：`git diff ed24983b HEAD -- nextjs-pickball hono-pickball packages` 輸出 0 bytes，產品與測試程式碼樹與 F3 gate 已驗證者相同，視為 E2E gate 通過
- [x] 3.2 preview（coordinator）：本 change 不改路由、metadata、middleware 與任何程式碼，**不跑**；記錄理由
  - 紀錄：不跑——無任何程式碼、路由、metadata 或 middleware 變更（同 3.1）
- [x] 3.3 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」（首輪時新增該節）
  - 紀錄：verify 三輪（critical／warning／suggestion）：第 1 輪 0／0／3（`5858895e` 處置）、第 2 輪 0／0／1（`694366c1` 處置）、第 3 輪 0／0／0 收斂；另於 verify 前由 coordinator 修正 D2 預演數字（`b265bb7c`）。處置見 design「Verify 處置紀錄」
- [x] 3.4 合併封存（coordinator）：合併後 archive；封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING ≤ 164，`site-navbar`、`player-roster`、`i18n`、`backend-database` 以 root `CLAUDE.md` 的 python 計數法回報「無重複」；本 change 無新增翻譯用語，術語表不追加；runbook「狀態快照」與「各棒紀錄」更新（含 design D4 的 strict 例外、Open Questions 2 列入暫緩清單）後 commit
  - 紀錄：合併 `796513fd`（`--no-ff`）；合併後 tsc exit 0（無程式碼變更，未重跑 `pnpm test`）；archive Totals: + 2, ~ 2, - 2, → 2；封存後 `validate --specs --strict` 0 ERROR／164 WARNING；`site-navbar`、`player-roster`、`i18n`、`backend-database` python 計數法皆「無重複」，主 spec 無「暫名」殘留；術語表不追加；runbook 已更新
