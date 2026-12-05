# Tasks: i18n-matchmaker-data

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔測試（免鎖；**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）：
> - 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
> - 核心：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test --run test/<路徑>`
>
> **實作期間不執行 E2E**（使用者 2026-12-05 指示）：E2E spec 照寫照 commit，leader 與所有 subagent 都不跑 `playwright test`，只做 tsc 與
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>` 載入檢查。
> 以 E2E 驗收的 task 標「E2E 驗收（合併前 gate）」，不標 RED／GREEN，**不得宣稱看過紅燈**；執行由 coordinator 在合併前全瀏覽器 gate 一次跑。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
>
> **`.next` 清除**：本 change 不新增路由檔；每次 build 前先停本 repo 的 dev server（`lsof -i :3005 -i :8787`，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`），再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同）。
> RED 若因匯入尚不存在的符號而成為型別錯誤，主 repo 的 Stop hook 會擋：**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時兩段型別檢查（§10.1 前兩項）MUST exit 0。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`設定層`（文件、設定；TDD 例外層，以指令驗收）；`例外層`（`scene-canvas.ts`，以 E2E 驗收）；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。
> 中文文案逐字不變：`zh-TW.json` 的新值以 `git show main:<原檔>` 的字面量為準。英文以 design「英文文案」表與術語表（含 coordinator 裁定）逐字為準。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」的 16 項，且只限該表寫明的行與內容（含 coordinator 裁定後的增刪）。**其他既有測試檔零修改，既有 it／test 名稱一律不得修改**（含 `client-namespaces.test.ts`：L5 已改為不寫數量的名稱，本棒只追加期望值）。
> **授權改動的主 spec**：無（delta 在 archive 時同步）。
>
> **逐組掃描**（取代逐組允許清單紅燈，見 design Decision 11 ③）：組結束時 `grep -nP '\p{Han}' <本組產品檔> | grep -vP '^\S+:\d+:\s*(//|\*|/\*|\{/\*)'`，逐行確認只剩註解，結果記在該組紀錄。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/i18n-matchmaker-data`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、兩段型別檢查、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（各 project 數量）；
  清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，記錄前端路由表；以 `next start`（或 preview）量 `/matchmaker`、`/en/matchmaker`、`/matchmaker/data` HTML 的 gzip 大小作為 payload 基線；回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 驗收（指令）：對齊 L4、L5 合併後的 `main`（`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log main --oneline` 找不到 L4、L5 的合併與封存 commit 即停下回報 coordinator，不得開工）：
  ① **前提掃描**：以逐組掃描的 grep 指令掃 design「兩個目錄項目涵蓋、但屬其他棒的檔案」全表，結果必須只剩註解（已列為 `removeIn: null` 永久逐檔項目的檔案除外）；`round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` MUST 已是 L5 的 `removeIn: null` 永久逐檔項目，三檔**仍含漢字屬預期**（`scoreboard-binding.ts` 的 `TARGET_SCORE_LOCKED_REASON`），本棒不動、不以「已無漢字」為前提；有殘留或上述三檔不是永久項目即 BLOCKED 回報 coordinator（不得代為翻譯）；
  ② 讀 L5 封存後的主 spec `openspec/specs/i18n/spec.md`「client 元件只收到所需的 namespace」（propose 時的 delta 依「L5 改完後的形狀」撰寫：本文只寫原則、範圍清單在 Scenario「登記的範圍」）：本 change `specs/i18n/spec.md` 的 MODIFIED **以當時主 spec 原文為底重寫**，只在 Scenario「登記的範圍」的 `matchmaker` 成員尾端追加本棒四項（`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`），並在末尾保留本棒新增的 Scenario「歷史、統計與資料頁的翻譯只進入對戰分配區段的頁面」；本文與其他 Scenario 不改；以 python 逐段比對確認其餘與主 spec 逐字相同；量本文字數（>500 字 `--strict` 會失敗，超過時回報 coordinator）；
  ③ 依 design「與 L4／L5 重疊的檔案」逐列核對：`CLIENT_NAMESPACES` 與 `client-namespaces.test.ts`（L5 應已把 it 改為「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」；本棒只追加期望值，不改名）、`messages/*.json`（L5 應已建立 `matchmakerLabels`，含 `format`、`team`、`doublesComposition`、`draw`；沒有即 BLOCKED）、`i18n/message-descriptor.ts`（L4 應已建立，形狀同 design Decision 5；不存在或不同即 BLOCKED，不得自行建立）、`i18n/request.ts` 是否已設 `timeZone`（已設時確認 `HistoryRecordCard` 不讀它、卡片時間與 CSV 仍用裝置時區）、`app/[locale]/matchmaker/page.tsx` 的 `buildExportScene` 呼叫處、`nextjs-pickball/CLAUDE.md` 多語系段；與 design 不符處先改 delta 與 design；
  ④ 以 python 重算 design 盤點表本棒檔案的行數，行數漂移只更新表格；
  `DO_NOT_TRACK=1 openspec validate i18n-matchmaker-data --strict` exit 0 後 commit（`docs(openspec):`），對齊結果記入 design.md Open Questions 第 9 點
- [x] 1.3 驗收（指令）：Context7 查證 next-intl 4.16.3（`resolve-library-id` → `query-docs`），結論記入 design.md Open Questions 第 10 點：
  ① `createTranslator` 的簡單參數 `{n}` 不加千分位、`plural` 的 `#` 依語系格式化（propose 時以 node 實測：`歷史 12345 筆`、`12,345 records`）；
  ② client 元件的 `useLocale()` 與 server page 的 `getTranslations`（搭配 `setRequestLocale`）用法；
  ③ 以 descriptor 的 key 呼叫 `useTranslations("matchmakerData")` 回傳的 `t` 時的型別寫法（寫一個不 commit 的暫存 `.ts`，以 `tsc --noEmit` 確認 `MessageDescriptor` 的 key 型別能直接傳給 `t`）；
  ④ 確認 design Decision 8 的前提（全域 `timeZone` 會被 client provider 繼承並覆蓋執行環境預設）。
  任一項與 design 不同時停下回報 coordinator，不得自行改設計

## 2. 翻譯檔與 namespace 登記（A 組）

Depends on: §1

- [x] 2.1 RED（TDD）：`nextjs-pickball/i18n/client-namespaces.test.ts`（既有測試變動第 14 項）的 `matchmaker` 期望陣列尾端追加 design Decision 1 的本棒四項（**it 名稱不改**），單檔執行貼出紅燈（`CLIENT_NAMESPACES` 尚未追加）；RED commit 只含該檔的期望值變動
- [x] 2.2 GREEN（TDD）：`messages/zh-TW.json`、`en.json` 新增 `matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`，並在 L5 的 `matchmakerLabels` 追加 `notOnRoster`、`court`（`zh-TW` 值逐字取自盤點表各檔的現行字面量，含全形標點與空白；計數類以 ICU 簡單參數組成、渲染後與現行字串相同；`en` 依 design「英文文案」與術語表，計數用 `plural`；key 深度 ≤ 3）；`i18n/client-namespaces.ts` 追加本棒 namespace 並更新註解（`i18n/message-descriptor.ts` 沿用 L4 版本，不改）；2.1 綠，`messages/messages.test.ts` 綠；commit（`feat:`）
- [x] 2.3 驗收（指令）：兩段型別檢查 exit 0；`messages.test.ts`、`client-namespaces.test.ts`、`pick-messages.test.ts` 單檔綠；`en.json` 不含中日韓字元

> **A 組紀錄（leader）**：RED `e4f0cfc`（只改 `client-namespaces.test.ts` 期望值 4 行，紅燈為 toEqual 差異，Stage 1 以 `git show e4f0cfc:…/client-namespaces.ts` 複驗為真）、GREEN `c1acb2a`、修正 `42fe7a9`（en 三則句尾句點與範圍註解）。四個 namespace 共 112 個葉值，zh 非 ICU 值 94 則逐字出現在 `main` 原始碼、18 則 ICU 值以 `createTranslator` 渲染與原組字結果逐字相同（每個 select／plural 分支皆渲染）。Stage 1（sonnet）APPROVED；Stage 2（opus）第 1 輪 CHANGES_REQUESTED（en 句點一致性），修正後複審 APPROVED。Stage 2 獨立 mutation 22 次：已知缺口——新 namespace 誤加進 `shell` 只有 E2E 守、ICU select 分支名／語法與 zh 標點在 A 組階段無單元守門（分別交 F 組補分支斷言、E 組補中文 regression guard）。新譯名：match scoreboard（場次計分板）、match record（歷史筆數）、repeat-pairing signatures（重複配對簽章）、point-by-point scoring（逐球計分），已列入 Open Questions 待 coordinator 補術語表。

## 3. CSV 詞彙與歷史 CSV（B 組）

Depends on: §2

- [x] 3.1 RED（TDD）：新增 `nextjs-pickball/lib/matchmaker/csv-vocabulary.test.ts`，it「兩個語系的 CSV 詞彙欄位齊全且英文標籤與翻譯檔一致」（斷言照 test-plan）；單檔執行貼出紅燈（模組不存在）
- [x] 3.2 GREEN（TDD）：新增 `lib/matchmaker/csv-vocabulary.ts`、`csv-vocabulary.zh-TW.ts`（儲存格標籤取自 `labels.ts`）、`csv-vocabulary.en.ts`（只含資料、不匯入 next-intl 或 React；比分分隔符 `zh-TW`「：」、`en` en dash「–」（U+2013））；`csv-vocabulary.ts` 檔頭註解寫明「英文比分用 en dash 是 coordinator 裁定：英文檔不得含中日韓字元，且半形 `:` 會被試算表轉成時間、`-` 會被轉成日期」；3.1 綠；commit（`test:` 3.1、`feat:` 3.2 各一）
- [x] 3.3 RED（TDD）：新增 `lib/matchmaker/history-csv.locale.test.ts`，it「英文語系匯出的標題列與對戰方式、雙打組成、勝方欄為英文」；單檔執行貼出紅燈
- [x] 3.4 GREEN（TDD）：`history-csv.ts` 的 `HistoryToCsvOptions` 加必填 `locale`，標題與儲存格取自 `CSV_VOCABULARY[locale]`，移除 `labels.ts` 匯入與 `HISTORY_CSV_HEADERS` 匯出，`SCORE_SEPARATOR` 改取自詞彙並改寫其註解（中文全形冒號、英文 en dash 與上述理由；原註解「不用半形冒號、`-`、`/`」的理由保留並適用兩語系）；新增 `tests/zh-text/csv-vocabulary.ts`（不匯入 next-intl）、`tests/zh-text/history-csv.ts`；`remote-transfer.ts` 的 `buildRemoteHistoryCsv(userId, locale)` 並由 `HistoryCsvSection.tsx` 以 `useLocale()` 傳入兩個匯出路徑（簽章改變，編譯所需）；既有測試第 2 項（`history-csv.test.ts` import）、第 5 項的 `historyToCsv` import、第 9 項③（`toHaveBeenCalledWith("user-b", "zh-TW")`，經 coordinator 核可；舊期望值因簽章改變必然失效，故與實作同一 commit）、第 15、16 項（兩個 E2E 的 import）；3.3 綠、`history-csv.test.ts`、`remote-transfer.test.ts`、`HistoryCsvSection.test.tsx` 全綠（regression guard）；commit（`test:`、`feat:`）
- [x] 3.5 RED（TDD）：新增 `components/matchmaker/HistoryCsvSection.en.test.tsx`，it「英文語系的歷史 CSV 匯出以目前語系產生標題列」；單檔執行貼出紅燈（按鈕仍為中文「匯出 CSV」，找不到「Export CSV」）
- [x] 3.6 GREEN（TDD）：`HistoryCsvSection.tsx` 的標題、說明與按鈕以 `useTranslations("matchmakerData")` 取字（雲端失敗訊息留給 5.2）；3.5 綠、`HistoryCsvSection.test.tsx` 單檔綠；commit（`test:`、`feat:`）
- [x] 3.7 驗收（指令）：兩段型別檢查 exit 0；`playwright test --list tests/e2e/specs/matchmaker-data-transfer.spec.ts tests/e2e/user-data/roster-sync.spec.ts` 數量與 1.1 相同；逐組掃描（`csv-vocabulary.en.ts`、`history-csv.ts`、`HistoryCsvSection.tsx`）

> **B 組紀錄（leader）**：3.1 RED `60329ae`（模組不存在）→ GREEN `d5b4290`；3.3 RED `99f1102`（輸出仍為中文標題）→ GREEN `b4952f9`；3.5 RED `001d00f`（找不到「Export CSV」）→ GREEN `f397571`；補件 `d071b11`（leader 裁定提前做既有測試變動第 5 項的 `buildRemoteHistoryCsv` 部分，design Open Questions 12）。三個 RED 檔在 `<RED>^` 皆不存在（Stage 1 機械複驗）。既有測試變動：第 2、5（`historyToCsv`、`buildRemoteHistoryCsv` import）、9③、15、16 項。3.7：兩段型別 exit 0、`--list` 兩 spec 87 條（同基線）、逐組掃描三檔只剩註解。`hardcodedHan.test.ts` 兩個 it 在 B～F 期間為紅，到 G 組轉綠（Open Questions 13）。Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，獨立 mutation 26 次，唯二仍綠者為 `genderWords` 刪別名（lib 尚未使用，交 C 組由既有 `roster-csv.test.ts` 九種寫法守門）。可選未採：`history-csv.ts` 比分分隔符註解位置、英文輸出 BOM 存在的斷言。

## 4. 名單 CSV 與匯入匯出錯誤碼（C 組）

Depends on: §3

- [x] 4.1 RED（TDD）：新增 `lib/matchmaker/roster-csv.locale.test.ts`，it「英文標題與中英混用的標題皆可解析且忽略大小寫與前後空白」「逐列錯誤原因為翻譯 key，缺少必填欄時帶錯誤碼與語言中立的欄位清單」；單檔執行貼出紅燈
- [x] 4.2 RED（TDD）：新增 `components/matchmaker/RosterCsvImportSection.en.test.tsx`，it「英文語系可匯入中文標題的名單 CSV 並以英文顯示預覽與錯誤」（紅）與「中文語系缺少標題欄時的訊息與核心訊息逐字相同」（加入即綠，標 regression guard）；單檔執行貼出輸出
- [x] 4.3 GREEN（TDD）：`roster-csv.ts` 依 Decision 2、3 改寫（兩語系標題、`column` 為檔案文字、`reason` 為 descriptor、缺欄位帶 `errorCode` 與 `missingFields`、`applyRosterImport` 開發者錯誤改英文、移除 `ROSTER_CSV_HEADERS` 匯出）；`RosterCsvImportSection.tsx` 以 `matchmakerData` 取字、翻譯逐列原因、結構錯誤經 `describeError` 並以目前語系欄名組 `headers`；新增 `tests/zh-text/roster-csv.ts`；既有測試第 1 項；4.1、4.2 綠，`roster-csv.test.ts`、`RosterCsvImportSection.test.tsx`、`remote-transfer.test.ts` 單檔綠；commit（`test:` 4.1、`test:` 4.2、`feat:` 4.3）
  - 附註（coordinator 裁定，design Open Questions 15）：`applyRosterImport` 開發者錯誤改英文屬既有行為的訊息改字，另以一對 commit 完成——先改 `roster-csv.test.ts` 第 651、667 行期望值為英文片段並看紅（`test:`），再改實作至綠（`fix:`）；同批以 `test:` commit 依 Open Questions 14 修正 `remote-transfer.test.ts` 第 294 行 fixture。
- [x] 4.4 RED（TDD）：新增 `lib/matchmaker/backup-error-codes.test.ts`，it「備份解析與寫入的失敗結果帶對應的 transfer 錯誤碼且訊息不變」；同一 commit 依既有測試變動第 12、13 項改 `backup.test.ts`、`transfer-storage.test.ts` 的期望值（coordinator 已核可）；單檔執行貼出紅燈
- [x] 4.5 GREEN（TDD）：`backup.ts`、`transfer-storage.ts` 的失敗結果加 `errorCode`；4.4 三檔綠；`JsonBackupSection.test.tsx` 單檔綠；commit（`test:`、`feat:`）
- [x] 4.6 REFACTOR：`packages/pickball-core/src/matchmaker/transfer-types.ts` 的 `TRANSFER_MESSAGES.missingRosterCsvHeaders` 改為重用 `missingRosterCsvHeadersParams(missing).headers`；核心 `test/matchmaker/transfer-error-codes.test.ts` 與前端 `i18n/core-error-messages.test.ts` 單檔綠（守門）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` exit 0；commit（`refactor:`）
- [x] 4.7 驗收（指令）：兩段型別檢查 exit 0；逐組掃描（`roster-csv.ts`、`RosterCsvImportSection.tsx`、`backup.ts`、`transfer-storage.ts`）

> **C 組紀錄（leader）**：4.1 RED `5e697a7`（英文標題被判缺欄）；4.2 RED `8d6d9ee`（英文畫面、英文 headers 兩 it 紅；「中文語系缺少標題欄時的訊息與核心訊息逐字相同」與另加的「中文語系的預覽人數與逐列錯誤逐字維持原句」加入即綠，屬 **regression guard**，commit 訊息未標，於此補註）→ 4.3 GREEN `ea6b987`；4.4 RED `3c6d9dd`（新測試＋既有第 12、13 項期望值）→ 4.5 GREEN `3948b5f`；4.6 REFACTOR `252ded5`。coordinator 裁定（design Open Questions 14、15）：`321c16f`（remote-transfer.test.ts:294 fixture）、`26356ae` RED（651、667 正規式改英文、鎖兩數字，紅燈為這兩個 it）→ `8383a60` fix（開發者錯誤改英文，`roster-csv.ts` 無漢字）。Stage 1（sonnet）APPROVED。Stage 2（opus）CHANGES_REQUESTED：必修 M1 名單寫入失敗走 `describeError` 無測試鎖住（獨立 mutation 39 次，存活 C16 與 name 欄 `column`）→ `244fb2d`（新增「英文語系寫入本機失敗時以英文顯示錯誤」「英文標題且名稱空白的列，逐列錯誤的欄位為檔案中的英文標題並帶名稱原因 key」，皆 **regression guard**）、`ea76667`（refactor：移除多餘 `as Locale`、更新寫入失敗註解）→ 複審 APPROVED（分開 mutation 兩項皆紅、對照綠）。4.7：兩段型別 exit 0、逐組掃描四檔無殘留。可選未採：`RosterCsvReasonKey` 改由翻譯檔推導（手寫聯集仍受元件 `t()` 型別檢查）、`fail(message, errorCode)` 改單一 key 參數。

## 5. 資料頁（D 組）

Depends on: §4

- [x] 5.1 RED（TDD）：新增 `components/matchmaker/local-import-view.descriptors.test.ts`，it「匯入結果與雲端失敗回傳 matchmakerData 的翻譯 key 與筆數參數」；單檔執行貼出紅燈
- [x] 5.2 GREEN（TDD）：`remote-transfer.ts` 改為 `REMOTE_TRANSFER_DESCRIPTORS`、`message` 型別為 `MessageDescriptor`（`unauthorized` 維持不可列舉）；`local-import-view.ts` 依 Decision 5 回傳 descriptor；`LocalImportResultMessage.tsx` 翻譯 descriptor；`JsonBackupSection`、`LocalDataImportSection`、`RosterCsvImportSection`、`HistoryCsvSection` 改為翻譯 descriptor 後顯示；新增 `tests/zh-text/{remote-transfer,local-import-view}.ts`；既有測試第 5～8 項與第 9 項①②；5.1 綠，`local-import-view.test.ts`、`remote-transfer.test.ts`、`JsonBackupSection.test.tsx`、`LocalDataImportSection.test.tsx`、`HistoryCsvSection.test.tsx`、`RosterCsvImportSection.test.tsx` 單檔全綠（regression guard）；commit（`test:`、`feat:`）
- [x] 5.3 RED（TDD）：新增 `components/matchmaker/JsonBackupSection.en.test.tsx`，it「英文語系還原不合法的 JSON 備份時依錯誤碼顯示英文錯誤」「英文語系的雲端附加確認依筆數使用單複數且按鈕為英文」；單檔執行貼出紅燈
- [x] 5.4 GREEN（TDD）：`JsonBackupSection.tsx` 以 `matchmakerData` 取字，`parseBackup`／`writeBackup` 失敗經 `describeError`；5.3 綠、`JsonBackupSection.test.tsx` 綠；commit（`test:`、`feat:`）
- [x] 5.5 RED（TDD）：新增 `LocalDataImportSection.en.test.tsx`、`LocalImportNotice.en.test.tsx`、`ClearLocalDataSection.en.test.tsx`（皆在 `components/matchmaker/`），it 名稱照 test-plan；單檔執行貼出紅燈
- [x] 5.6 GREEN（TDD）：`LocalDataImportSection`、`LocalImportNotice`、`ClearLocalDataSection`、`ClearLocalDataDialog` 以 `matchmakerData` 取字；5.5 三檔綠、相關既有測試綠；commit（`test:`、`feat:`）
- [x] 5.7 RED（TDD）：新增 `app/[locale]/matchmaker/data/page.en.test.tsx`，it「英文語系的資料頁標題、說明與各區塊標題為英文」；單檔執行貼出紅燈
- [x] 5.8 GREEN（TDD）：`data/page.tsx` 以 `getTranslations("matchmakerData")` 取標題與說明；5.7 綠；commit（`test:`、`feat:`）
- [x] 5.9 驗收（指令）：兩段型別檢查 exit 0；逐組掃描（`remote-transfer.ts`、`local-import-view.ts`、`LocalImportResultMessage.tsx`、`JsonBackupSection.tsx`、`LocalDataImportSection.tsx`、`LocalImportNotice.tsx`、`ClearLocalData{Section,Dialog}.tsx`、`data/page.tsx`）；`grep -rn "next-intl" nextjs-pickball/components/matchmaker/local-import-view.ts nextjs-pickball/lib` 無輸出

> **D 組紀錄（leader）**：5.1 RED `8edf98f0`（`imported.text` 仍為字串）→ 5.2 GREEN `2641ea88`（含 zh-text 與既有測試第 5～8、9①② 項 import 變更，未另拆 test commit；既有測試綠屬 regression guard）；5.3 RED `a1c98e48`——第一個 it 真紅（收到中文 invalidJson），**第二個 it「英文語系的雲端附加確認依筆數使用單複數且按鈕為英文」RED 當下即綠，屬 regression guard**：tasks 5.2 本身要求 `JsonBackupSection` 翻譯 descriptor，附加確認區塊全由 descriptor 驅動，test-plan 該列「實作前紅」因 tasks 排序不可能成立（Stage 1 判定非越界）→ 5.4 GREEN `4bd3e739`；5.5 RED `7362348e`（三檔真紅；另加即綠 guard「匯入結果的 current 參數依核心列舉值決定句尾是否加獨立計分板」）→ 5.6 GREEN `2ade32e6`；5.7 RED `f4732c4f` → 5.8 GREEN `4c64aca0`；`7326d281` refactor（註解）；`8ca191a9` 補強（Implementer 自驗 mutation 缺口，regression guard）。5.9：兩段型別 exit 0、逐組掃描無殘留；tasks 原 grep `-rn "next-intl" … lib` 在 main 即有輸出（註解與既有 keys 測試），改以 `grep -rnE '^import .*next-intl|from "next-intl' nextjs-pickball/lib nextjs-pickball/components/matchmaker/local-import-view.ts` 驗為無輸出，並由新增的 `local-import-view.imports.test.ts` 機械守門。窄螢幕：`FileTextPicker`、`LocalDataImportSection`、`ClearLocalDataDialog` trigger 的 Button 加 `h-auto min-h-9 max-w-full whitespace-normal`，附加確認按鈕列加 `flex-wrap`。Stage 1（sonnet）APPROVED。Stage 2（opus）CHANGES_REQUESTED：必修為英文語系登入分支（雲端選檔按鈕、`jsonCloudImportHint`）無守門（獨立 mutation 38 次）→ `91fe44db`（新增「英文語系登入時的雲端匯入說明與選檔按鈕為英文」「英文語系的雲端附加確認在沒有會新增的參賽者時為英文」、摘要資料可分辨欄位、匯入限制原始碼檢查、`propertyIsEnumerable` 斷言，皆 regression guard）→ 複審（opus）APPROVED（分開 mutation 皆紅）；複審可選「英文摘要單數分支覆蓋回退」由 `df89238d` 補回（en.json 三個 `one` 分支改複數皆紅，leader 確認）。可選未採：descriptor 呼叫端一律帶 `params`（`as const` 下無 params 項目型別無 `.params`；目前皆為無參數 descriptor，hint 有英文測試守住）、`current` 列舉值的型別守門、`JsonBackupSection` 雲端匯出失敗測試（main 既有缺口）。

## 6. 歷史頁與統計頁（E 組）

Depends on: §2

- [x] 6.1 RED（TDD）：新增 `components/matchmaker/HistoryRecordCard.en.test.tsx`，it「英文語系的歷史紀錄卡顯示英文場地、對戰方式、隊名、勝方與日期」（紅）與「中文語系的對戰時間仍為 YYYY/MM/DD HH:mm」（加入即綠，標 regression guard）；單檔執行貼出輸出
- [x] 6.2 GREEN（TDD）：`HistoryRecordCard.tsx` 以 `matchmakerHistory`、`matchmakerLabels` 取字、移除 `labels.ts` 匯入、日期依 Decision 8 改用帶 `useLocale()` 的 `Intl.DateTimeFormat`；6.1 兩個 it 綠；commit（`test:`、`feat:`）
- [x] 6.3 RED（TDD）：新增 `components/matchmaker/HistoryView.en.test.tsx`，it「英文語系的區間篩選、空狀態與損毀提示為英文」（紅）與「伺服器輸出不含依時區格式化的對戰時間」（`renderToString`，加入即綠，標 regression guard；design Decision 8）；單檔執行貼出輸出
- [x] 6.4 GREEN（TDD）：`HistoryRangeFilter`、`EmptyHistory`、`HistoryView`、`RemoteHistoryView` 以 `matchmakerHistory` 取字（損毀提示用 `plural`）；6.3 綠，`HistoryView.test.tsx`、`RemoteHistoryView.test.tsx`、`HistoryModeSwitch.test.tsx` 綠；commit（`test:`、`feat:`）
- [x] 6.5 RED（TDD）：新增 `app/[locale]/matchmaker/history/page.en.test.tsx`，it「英文語系的歷史頁標題與說明為英文」；單檔執行貼出紅燈
- [x] 6.6 GREEN（TDD）：`history/page.tsx` 以 `getTranslations("matchmakerHistory")` 取字；6.5 綠；commit（`test:`、`feat:`）
- [x] 6.7 RED（TDD）：新增 `components/matchmaker/PlayerStatsTable.en.test.tsx`、`LocalStatsContent.en.test.tsx`，it 名稱照 test-plan；單檔執行貼出紅燈
- [x] 6.8 GREEN（TDD）：`PlayerStatsTable`（移除 `labels.ts` 匯入；勝率與強度格式不變）、`LocalStatsContent`、`RemoteStatsContent` 以 `matchmakerStats`、`matchmakerLabels` 取字；6.7 綠，`PlayerStatsTable.test.tsx`（零修改）、`RemoteStatsContent.test.tsx`、`stats/page.test.tsx` 綠；commit（`test:`、`feat:`）
- [x] 6.9 驗收（指令）：兩段型別檢查 exit 0；逐組掃描（本組 9 個產品檔）

> **E 組紀錄（leader）**：6.1 RED `bdf027f0`（找不到「Court 2」；tasks 指定的「中文語系的對戰時間仍為 YYYY/MM/DD HH:mm」與自加「中文語系的對戰方式、組成、隊名、勝方、平手與對戰 ID 逐字不變」加入即綠，**regression guard**）→ 6.2 GREEN `904fe005`；6.3 RED `864beab6`（找不到「History period」；tasks 指定的「伺服器輸出不含依時區格式化的對戰時間」與自加「中文語系的區間篩選、各區間空狀態與損毀提示逐字不變」即綠，**regression guard**）→ 6.4 GREEN `83f4ca2c`（另新增 `RemoteHistoryView.en.test.tsx`，實作後才寫，**regression guard**）；6.5 RED `77ecd17c`（實際「對戰歷史」；A 組交接的「中文語系的歷史頁標題與說明逐字維持原句」即綠，**regression guard**）→ 6.6 GREEN `f182217a`；6.7 RED `043864f0`（另加 `RemoteStatsContent.en.test.tsx`：英文 it 紅、中文 it **regression guard**）→ 6.8 GREEN `f25ba495`；窄螢幕 `3356231e`（歷史卡底列 `gap-2`、比分 `shrink-0`、Match ID `min-w-0 break-all text-right`）。既有測試零修改。Decision 8 偏離：zh-TW 的 ICU 輸出含 U+2009，以正規化維持逐字不變（design Open Questions 17）；統計表格既有 `overflow-x-auto` 容器（Open Questions 18）。6.9：兩段型別 exit 0、逐組掃描只剩 `{/* … */}` 續行。Stage 1（sonnet）APPROVED。Stage 2（opus）CHANGES_REQUESTED：必修為正規化註解理由錯誤（誤稱與 CSV 日期欄有關，design 同步更正 `80693613`；獨立 mutation 31 次）→ `adfa0b4c`（註解更正、日期格式器依語系模組層快取、兩處註解整理、拿掉多餘 `as never`）→ 複審（opus）APPROVED；複審可選「快取汙染」由 `4477ceef` 補「切換語系後對戰時間依各自語系格式化」（**regression guard**；`set` 固定 `"en"` 與 key 固定 `"zh-TW"` 皆紅）。不可由單元測試守的項目：歷史頁漏 `setRequestLocale`（build 路由表守）、Match ID 換行 class（合併前 E2E 375px 守）。

## 7. 匯出圖、列印版與匯出入口（F 組）

Depends on: §2

- [x] 7.1 RED（TDD）：新增 `components/matchmaker/export-scene-text.test.ts`，it「英文語系的匯出標題、場地標示、比分狀態與替代姓名為英文」「中文語系的場地標示與畫布原本繪製的文字相同」；單檔執行貼出紅燈
- [x] 7.2 GREEN（TDD）：依 Decision 7 改 `export-scene.ts`（`ExportSceneText`、`buildExportScene(round, players, text)`、`ExportCourt.label`，移除中文常數與 `labels.ts` 匯入）、新增 `components/matchmaker/export-scene-text.ts`、`tests/zh-text/export-scene.ts`；`app/[locale]/matchmaker/page.tsx` 只改 `buildExportScene` 呼叫處；既有測試第 3 項與第 10、11 項的 fixture；7.1 綠，`export-scene.test.ts`、`ExportActions.test.tsx`、`PrintSheet.test.tsx`、`app/[locale]/matchmaker/page.test.tsx`、`page.errors.test.tsx` 綠；commit（`test:`、`feat:`）
- [x] 7.3 例外層：`lib/matchmaker/scene-canvas.ts` 改畫 `court.label`，兩則 `throw new Error` 訊息改為英文（只給開發者看）；以兩段型別檢查與 8.3 的 E2E 驗收；commit（`feat:`）
- [x] 7.4 RED（TDD）：新增 `components/matchmaker/ExportActions.en.test.tsx`、`PrintSheet.en.test.tsx`，it 名稱照 test-plan；單檔執行貼出紅燈
- [x] 7.5 GREEN（TDD）：`print-guard.ts` 回傳 descriptor、新增 `tests/zh-text/print-guard.ts`、既有測試第 4 項與第 10 項的 import；`ExportActions`、`PrintSheet`（移除 `labels.ts` 匯入）以 `matchmakerExport`、`matchmakerLabels` 取字；7.4 綠，`print-guard.test.ts`、`ExportActions.test.tsx`、`PrintSheet.test.tsx` 綠；commit（`test:`、`feat:`）
- [x] 7.6 驗收（指令）：兩段型別檢查 exit 0；逐組掃描（`export-scene.ts`、`scene-canvas.ts`、`print-guard.ts`、`export-scene-text.ts`、`ExportActions.tsx`、`PrintSheet.tsx`）

> **F 組紀錄（leader）**：7.1 RED `04fc2545`（`./export-scene-text` 不存在；另補 A 組交接：兩語系單打標題、en「Team 2 wins」、每個 select 分支兩語系皆渲染）→ 既有測試第 3、10、11 項 `1c00641b` → 7.2 GREEN `ae39a528`（`export-scene.test.ts` 綠屬 regression guard）；7.3 例外層 `c9fdcd60`（畫 `court.label`、兩則 throw 改英文，由合併前 E2E 驗收）；7.4 RED `0f479a32`（找不到「Export JPG」、h2 為「第 1 場地」）→ 既有測試第 4、10 項 `ad0e26b3` → 7.5 GREEN `69ebc187`（`print-guard.test.ts` 綠屬 regression guard）。`1c00641b`、`ad0e26b3` 匯入 GREEN 才建立的 zh-text 檔，單獨 checkout 時 tsc 紅（過渡 commit，只影響 bisect）。7.6：兩段型別 exit 0、逐組掃描只剩 `PrintSheet.tsx` 的 `{/* … */}` 續行、`playwright test --list tests/e2e/specs/visual-export.spec.ts` 50 條。畫布英文字寬見 design Open Questions 19（標題約 731px／800px，不加 `maxWidth`，由 E2E `measureText` 守門）。Stage 1（sonnet）APPROVED。Stage 2（opus）CHANGES_REQUESTED：必修為 `ExportCourt.label`、`appName` 註解與畫布／列印實際分工不符（獨立 mutation 25 次）→ `0c5e18e8`（註解更正、`format` 以 `satisfies Record<MatchFormat, string>` 窮舉）、`ec145e25`（新增 `ExportActions.zh.test.tsx`「中文語系的停用說明與列印被阻擋提示逐字維持原句」，**regression guard**，補 main 既有的同源比對缺口；`tests/zh-text/print-guard.ts` 改經 `createTranslator`）→ 複審（opus）APPROVED（核心 `MatchFormat` 加值時 tsc 紅）。可選未採：標題 `fillText` 加 `maxWidth`（超出 7.3 範圍，記於 Open Questions 19）。

## 8. 允許清單收窄與 E2E（G 組）

Depends on: §5、§6、§7

- [x] 8.1 RED（TDD）：新增 `nextjs-pickball/i18n/hardcoded-han-matchmaker-data.test.ts`，it「對戰分配區段沒有待本棒移除的允許項目且 CSV 中文詞彙為永久逐檔項目」（`i18n-matchmaker-play` 已建立的 `hardcoded-han-matchmaker.test.ts` 不改）；單檔執行貼出紅燈（待本棒移除的項目仍在）
- [x] 8.2 GREEN（TDD）：`i18n/hardcoded-han-allowlist.ts` 移除全部 `removeIn: "i18n-matchmaker-data"` 的項目（兩個頁面項目＋L5 收窄出的逐檔項目，L5 草案為 24 項，以 1.2 讀到的清單為準；L5 的三個永久項目不動），新增 `nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts`（`removeIn: null`，`reason` 照 design Decision 9）；8.1 綠，`hardcodedHan.test.ts` 全部 it、`hardcoded-han-core.test.ts`、`hardcoded-han-matchmaker.test.ts`（L5）綠（若「原始碼中寫死的漢字都在允許清單內」轉紅，列出的行即漏搬處，回到對應組補搬，不得加回目錄項目）；commit（`test:`、`feat:`）
- [x] 8.3 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，5 條 test 照 test-plan（名稱與 delta 驗收錨點逐字一致；期望值取自 `@/messages/en.json` 或 delta 字面量；本機資料以 `addInitScript` 寫入；停用 JS 的情境獨立 describe；不得 `waitForTimeout`）；tsc exit 0、`playwright test --list tests/e2e/i18n/matchmaker-data.spec.ts` 列出 5 條 `[i18n]`；commit（`test:`）
- [x] 8.4 驗收（指令）：test-plan「指令驗收」的「next-intl 邊界」「`labels.ts` 消費者」兩列；兩段型別檢查 exit 0

> **G 組紀錄（leader）**：8.1 RED `9154e64a`（26 筆 `removeIn: "i18n-matchmaker-data"` 仍在）→ 8.2 GREEN `c212eb61`（移除 26 項：兩個頁面＋`components/matchmaker/` 18＋`lib/matchmaker/` 6；新增 `csv-vocabulary.zh-TW.ts` 永久項目，`reason` 改英文見 design Open Questions 20；`i18n` 18 檔 40 測試全綠，含 `hardcodedHan.test.ts` 兩個 it 轉綠）；8.3 `2b7fa233`（E2E 驗收（合併前 gate），**未執行**；`--list` 本檔 5 條 `[i18n]`、全體 969＝964＋5；畫布寬度以邏輯寬度 `canvas.width / getTransform().a` 比較，因 `scene-canvas.ts` 以 2 倍位圖繪製）；8.4：「`labels.ts` 消費者」只剩 `lib/matchmaker/csv-vocabulary.zh-TW.ts`，「next-intl 邊界」輸出見 design Open Questions 21；兩段型別 exit 0。Stage 1（sonnet）APPROVED。Stage 2（opus）CHANGES_REQUESTED：必修為 E2E 統計頁停用 JS 斷言 `main.locator('[data-sync-status="pending"]')` 必紅（屬性掛在 `<main>` 本身，`locator()` 只搜子孫；以 playwright 函式庫 `setContent` 實測），獨立 mutation 9 次全紅、對照 2 次綠 → `52f41a24`（改為 `page.locator(`main[...]`)`、BOM 以 `charCodeAt(0) === 0xfeff` 明確斷言、上層目錄判斷限定以 `/` 結尾的項目）→ leader 複核 diff 與審查建議逐字相符、`i18n` 全綠、tsc exit 0。可選未採：右緣掃描排除 `visibility:hidden`（兩頁目前無此類元素）。

## 9. 文件（設定層，leader）

Depends on: §8

- [x] 9.1 設定層：`nextjs-pickball/CLAUDE.md`「多語系（i18n）」段：① CSV 詞彙資料模組（匯出必帶語系、匯入接受兩語系、`zh-TW` 檔為永久允許項目）；② 資料頁顯示 `transfer.*` 錯誤一律經 `describeError`；③ `MessageDescriptor`（L4 已寫位置與用法）只補本棒的使用者；④ 歷史 CSV 比分分隔符依語系（中文全形冒號、英文 en dash `–`）與日期格式化只在 client hydration 後執行（不設 `timeZone` 的前提）；⑤ E2E 同步點 `JSON_CLOUD_IMPORT_HINT_TEXT` 的來源改為 `messages/zh-TW.json` 的 `matchmakerData.jsonCloudImportHint`；不重寫其他棒的段落
- [x] 9.2 設定層：`packages/pickball-core/CLAUDE.md`「錯誤碼」段：`transfer.missingRosterCsvHeaders` 的 `headers` 改述為「核心 `message` 以中文欄名與「、」組成；前端以目前語系的欄名自行組 `headers`，不使用核心參數函式的回傳值」
- [x] 9.3 驗收（指令）：兩份文件與 design Decision 2、3、4、5、8、9 一致；commit（`docs:`）

> **§9 紀錄（leader）**：`bf80f030`。`nextjs-pickball/CLAUDE.md`：① 新增「CSV 詞彙」條（資料模組、匯出 `locale` 必填、匯入兩語系聯集、比分分隔符、永久允許項目；Decision 2、9）；② 「核心錯誤訊息」改述 `transfer.*` 一律經 `describeError`、`headers` 由前端組成（Decision 3、4），刪除「仍直接顯示 `message`」的已知例外；③ 「非 React 模組」補本棒的 `MessageDescriptor` 使用者（Decision 5）；④ 新增「日期格式化」條（原生 `Intl`、不設 `timeZone`、只在 hydration 後、U+2009 正規化；Decision 8 與 Open Questions 17）；⑤ E2E 同步點改指 `matchmakerData.jsonCloudImportHint`；另同步 `CLIENT_NAMESPACES.matchmaker` 範圍成員與「`labels.ts` 前端唯一匯入者」。`packages/pickball-core/CLAUDE.md`「錯誤碼」：`headers` 改述照 9.2。逐條與 design Decision 2、3、4、5、8、9 對照一致。

## 10. 指令驗收（leader；10.6 由 coordinator）

Depends on: §2～§9

- [x] 10.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck` 皆 exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` 0 errors、warning 不多於 1.1 基線
- [x] 10.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數＝1.1 基線＋21、後端與核心檔數不變
- [x] 10.3 驗收（指令）：清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`；前端路由表 `/[locale]/matchmaker`（含 data／history／players／stats）兩語系仍為 ●；後端 `wrangler deploy --dry-run` 成功；量 `/matchmaker`、`/en/matchmaker`、`/matchmaker/data` HTML gzip 與 1.1 的差異並記錄（任一超過 3 KB 回報 coordinator，見 design Risks）
- [x] 10.4 驗收（指令）：preview（workerd）curl 矩陣——`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball preview` 起來後逐一 `curl -s -o <檔> -w '%{http_code}'`：
  `/`、`/en`、`/matchmaker`、`/en/matchmaker`、`/matchmaker/history`、`/en/matchmaker/history`、`/matchmaker/stats`、`/en/matchmaker/stats`、`/matchmaker/data`、`/en/matchmaker/data` 皆 200；
  `/matchmaker/history` 含「對戰歷史」、`/en/matchmaker/history` 含「Match history」；`/matchmaker/data` 含「資料匯入匯出」、`/en/matchmaker/data` 含「Data import &amp; export」（HTML 跳脫）與「Full JSON backup」；
  `/en/matchmaker/stats` 含 `data-sync-status="pending"` 與 `en.sync.dataPending` 的值；`/en/matchmaker/history`、`/en/matchmaker/stats` 皆不含 `<time`（SSR 不輸出依時區字串）；`/en` 不含「Full JSON backup」；結果記於本 task 後方。**coordinator 在合併前的最終 HEAD 重跑同一矩陣**（runbook 教訓 13）
- [x] 10.5 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 的既有檔恰為 design「既有測試檔變動清單」（逐檔以 `git diff main -- <檔>` 確認只動授權的行）；`git diff main --stat -- pnpm-lock.yaml '**/package.json' hono-pickball` 無輸出；`git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md packages/pickball-core/src/matchmaker/labels.ts packages/pickball-core/src/api/errors.ts` 無輸出；`messages/en.json` 不含中日韓字元；讀 `nextjs-pickball/i18n/client-namespaces.ts`，範圍數與各範圍成員與 delta Scenario「登記的範圍」逐項相符（閱讀紀錄記於本 task 後方）；`playwright test --list` 總數＝1.1 基線＋5；`DO_NOT_TRACK=1 openspec validate i18n-matchmaker-data --strict` 通過；Final Code Review（opus）；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
> **§10 紀錄（leader，2026-12-05）**：
> - 10.1：`pnpm -r exec tsc --noEmit`、`pickball-core typecheck`、`hono-pickball typecheck` 皆 exit 0；雙鎖 lint 0 errors／3 warnings（＝基線）。
> - 10.2：雙鎖 `pnpm test` 全綠——前端 219 檔／1445 測試、後端 29／240、核心 13／36（後端與核心＝基線）。前端 219＝基線 194＋計畫 21＋審查期新增 4 個 regression guard 檔（`local-import-view.imports.test.ts`（D 組）、`RemoteHistoryView.en.test.tsx`、`RemoteStatsContent.en.test.tsx`（E 組）、`ExportActions.zh.test.tsx`（F 組），各組紀錄已載明）。
> - 10.3：清 `.next` 後雙鎖 `pnpm build` exit 0；前端路由表 `● /[locale]/matchmaker`、`/data`、`/history`、`/players`、`/stats` 兩語系皆 ●，其餘與基線相同；後端 `wrangler deploy --dry-run` 成功。payload（`next start`，HTML gzip 位元組，括號內為與基線差）：`/matchmaker` 11073（+2719）、`/en/matchmaker` 10438（+2690）、`/matchmaker/data` 11700（+2541）、`/en/matchmaker/data` 11105（+2302）、`/matchmaker/history` 10995（+2724）、`/en/matchmaker/history` 10358（+2615）；皆未超過 3 KB（增量來自 `CLIENT_NAMESPACES.matchmaker` 追加四個 namespace，五個子頁共用；接近門檻，後續棒再加 namespace 前宜先量）。
> - 10.4：雙鎖 `pnpm preview`（workerd，`http://localhost:8787`）：十個路徑皆 200；`/matchmaker/history` 含「對戰歷史」、`/en/matchmaker/history` 含「Match history」、`/matchmaker/data` 含「資料匯入匯出」、`/en/matchmaker/data` 含「Data import &amp; export」與「Full JSON backup」、`/en/matchmaker/stats` 含 `data-sync-status="pending"` 與 `en.sync.dataPending`（「Loading data…」）、`/en/matchmaker/history` 與 `/en/matchmaker/stats` 皆不含 `<time`、`/en` 不含「Full JSON backup」，全部符合。註：只 kill 監聽埠的 process 會留下 `opennextjs-cloudflare preview` 與 workerd 子程序，須依 PID 一併結束。
> - 10.5：既有測試 `M` 恰 16 檔＝design 變動清單 16 項，Final Code Review 逐檔對照只動授權的行；`pnpm-lock.yaml`、`**/package.json`、`hono-pickball` 無差異；`openspec/specs`、`openspec/schemas`、`docs`、`i18n-runbook-l1-l9.md`、`labels.ts`、`api/errors.ts` 無差異；`openspec/changes/` 下只有本 change 目錄有變動；`en.json` 無中日韓字元。`client-namespaces.ts` 閱讀紀錄：恰四個範圍——`shell`（`navbar`、`account`、`localFallback`）、`login`（`account`、`login`）、`matchmaker`（`sync`、`errors`、`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`）、`scoreboard`（`sync`、`scoreboard`、`recording`），成員與順序與 delta Scenario「登記的範圍」逐項相符。`playwright test --list` 969＝964＋5（本 spec 5 條 `[i18n]`）。`openspec validate --strict` 通過。Final Code Review（opus）CHANGES_REQUESTED：唯一必修為 `nextjs-pickball/CLAUDE.md` 目錄段仍寫已改名的 `REMOTE_TRANSFER_MESSAGES` → `99dc88f1`（改為 `REMOTE_TRANSFER_DESCRIPTORS`，並依可選 4 註明 `rowError` 的 `{reason}`、`{headers}` 屬清單式參數例外）；leader 確認改法與審查建議一致，程式碼與測試無必修。可選未採：`roster-csv.ts` 約 179 行註解「indexOf 精確比對」措辭（產品檔，留給後續順手）、三個資料區段元件在 setState 當下翻譯 vs `ExportActions` 存 descriptor 的作法不一（行為正確）、`matchmaker-data-transfer.spec.ts` 第 5～6 行註解過時（變動清單第 15 項只授權 import）。

- [x] 10.6 E2E 驗收（合併前 gate）：coordinator 在 verify 收斂後的最新 HEAD 雙鎖跑全瀏覽器 gate（runbook「標準流程」5a），`i18n` project 必須含 `matchmaker-data.spec.ts` 6 條全綠（verify 第 1 輪新增窄螢幕一條，原 5 條）；`matchmaker-data-transfer.spec.ts`、`user-data/{history-sync,local-import,roster-sync}.spec.ts`、`visual-export.spec.ts`、`matchmaker-history.spec.ts`、`player-stats.spec.ts` 全綠（中文介面與 E2E 同步點不變的證明）；結果記於本 task 後方

> **10.6 紀錄（coordinator，2026-12-05）**
> - 全瀏覽器 gate（`eee73792`，verify 第 1 輪修正後）：chromium 173、firefox 160＋13 skipped、mobile-chrome 170＋3 skipped、user-data 49、recording 11、webkit 1／2、mobile-safari 1／2 全綠（`matchmaker-data-transfer.spec.ts`、`user-data/{history-sync,local-import,roster-sync}.spec.ts`、`visual-export.spec.ts`、`matchmaker-history.spec.ts`、`player-stats.spec.ts` 皆在其中且全綠）。
>   - `i18n` 首跑 44 passed／1 failed：「英文語系的歷史頁與統計頁顯示英文且不溢出手機寬度」掃全頁時掃進 Next 開發工具按鈕（open shadow root，`scrollWidth 40 > clientWidth 32`，以 node playwright 對 dev server 實測確認），非產品元件；verify 第 2、3 輪把範圍改為 `header, [data-section-nav], main`（`ee083613`、`a3872e5d`）。
>   - webkit 3／3、mobile-safari 3／3 各 1 失敗：既有 `tour.spec.ts:31` 計時偶發（runbook 後續候選）。
> - 最終 HEAD `b942af74`（gate 後只改 E2E spec 與文件，產品程式碼無變動）：`i18n` 45 passed（含 `matchmaker-data.spec.ts` 6 條）；webkit 3／3 重跑 57 passed；mobile-safari 3／3 重跑 1 failed（同一條 tour）→ 清 `.next` 預熱後再重跑 57 passed；`tour.spec.ts:31` 於 webkit、mobile-safari 各 `--repeat-each=5` 共 10 passed。
> - 最終 HEAD preview（workerd）：通用矩陣 25 列全部 OK；10.4 矩陣十個路徑皆 200、無 `Set-Cookie`，十項內容斷言全符合（含 `/en/matchmaker/stats` 的 `data-sync-status="pending"` 與「Loading data…」、`/en/matchmaker/{history,stats}` 無 `<time`、`/en` 無「Full JSON backup」）。
> - 最終 HEAD：`tsc` exit 0；lint 0 errors／3 warnings；`pnpm test` 前端 219／1446、後端 29／240、核心 13／36。

