# Tasks: core-error-codes

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔測試（免鎖；**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）：
> - 核心：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test --run test/<路徑>`
> - 後端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run test/<檔>`（沙箱噴 `listen EPERM 127.0.0.1` 是 miniflare 被擋，放行後重跑）
> - 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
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
> RED 若因匯入尚不存在的符號而成為型別錯誤，主 repo 的 Stop hook 會擋：**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時三段型別檢查（§8.1 前三項）MUST exit 0。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`設定層`（文件、設定；TDD 例外層，以指令驗收）；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。
> 中文訊息逐字不變：核心 `message`、`TRANSFER_MESSAGES` 與 `zh-TW.json` 的 `errors.*` 值以 `git show main:<原檔>` 的字面量為準。英文值以 design「英文文案」表逐字為準。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」的 2 項（`hono-pickball/test/matchmaker-score.test.ts` 的一個 `toEqual` 期望值；`nextjs-pickball/lib/matchmaker/round.test.ts`（coordinator 2026-12-05 核可，apply 期追加）的第 1791 行鍵集合比對期望值）。**其他既有測試檔零修改，既有 it／test 的名稱一律不得修改**。
> **授權改動的主 spec**：無（delta 在 archive 時同步）。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/core-error-codes`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、三段型別檢查、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（各 project 數量）；
  清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，記錄前端路由表；回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 驗收（指令）：對齊 L2 合併後的 `main`（coordinator 裁定 L2 先合併；若 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log main --oneline` 找不到 L2 的合併與封存 commit，停下回報 coordinator，不得開工）：
  ① 讀 L2 封存後的主 spec `openspec/specs/i18n/spec.md`：「client 元件只收到所需的 namespace」（L2 MODIFIED）、「非 React 模組以翻譯 key 回傳使用者文案」（L2 ADDED）、「寫死漢字的允許清單只減不增」；本 change 的 `specs/i18n/spec.md` 兩條 MODIFIED **以當時主 spec 原文為底重寫**——「client 元件只收到所需的 namespace」只把 `matchmaker` 範圍改為（`sync`、`errors`）並在原有 Scenario 之後保留本棒兩個 Scenario，「寫死漢字的允許清單只減不增」只做涵蓋範圍判定與核心逐檔兩處增修；以 python 逐段比對確認除上述增修外與主 spec 逐字相同，並量兩條 MODIFIED 的本文字數（openspec 建議 ≤ 500；「client 元件只收到所需的 namespace」propose 時為 503，超過時回報 coordinator 裁定，不得自行改寫 L2 的句子）；
  ② 依 design「與 L2 重疊的檔案」表逐列核對 `nextjs-pickball/i18n/client-namespaces.ts`（`matchmaker` 應為 `["sync"]`）、`app/[locale]/matchmaker/layout.tsx`（應已有傳 `CLIENT_NAMESPACES.matchmaker` 的巢狀 provider，包住 `MatchmakerTabs` 與 `children`）、`messages/*.json`、`i18n/hardcoded-han-allowlist.ts`、`nextjs-pickball/CLAUDE.md` 多語系段；與表不符處先改 delta 與 design，與 coordinator 裁定（`matchmaker = ["sync", "errors"]`、本棒不建 provider）衝突時停下回報；
  ③ 以 python 重算 design 盤點表的行號（`grep -n` 每個訊息常數），行號漂移只更新表格、訊息字面量必須相同；
  `DO_NOT_TRACK=1 openspec validate core-error-codes --strict` exit 0 後 commit（`docs(openspec):`），對齊結果記入 design.md Open Questions 第 6 點
- [x] 1.3 驗收（指令）：Context7 查證 next-intl 4.16.3（`resolve-library-id` → `query-docs`），結論記入 design.md Open Questions 第 5 點：
  ① `t.has(key)` 與 `t(key, values)` 在 `useTranslations("errors")` 與 `createTranslator({ locale, messages, namespace: "errors" })` 下的型別；寫一個不 commit 的暫存 `.ts` 以 `tsc --noEmit` 確認 `ErrorsTranslator` 的寫法能同時接受兩者，且以 `CoreErrorCode` 聯集為 key 時編譯通過；
  ② ICU `{format, select, singles {…} doubles {…} other {{format}}}` 與 `{required, plural, one {# player} other {# players}}` 在 `createTranslator` 下的渲染；
  ③ `createTranslator` 查不到 key 時的 `onError`／`getMessageFallback` 行為（`describeError` 以 `t.has` 先判斷，不依賴 fallback）。
  任一項與 design 不同時停下回報 coordinator，不得自行改設計（matchmaker 的巢狀 provider 由 L2 建立並驗證靜態產出，本棒不查）

## 2. 核心錯誤碼（pickball-core）

Depends on: §1

- [x] 2.1 RED（TDD）：新增 `packages/pickball-core/test/api/core-error-codes.test.ts`，it「核心錯誤碼目錄為 28 個不重複的點分隔錯誤碼」（斷言照 test-plan；28 個值逐字照 design 盤點表；以相對路徑 `../../src/api/errors` 匯入）；單檔執行貼出紅燈（匯入的 `CORE_ERROR_CODES` 不存在）
- [x] 2.2 GREEN（TDD）：`packages/pickball-core/src/api/errors.ts` 新增 `CORE_ERROR_CODES`（`as const` 唯讀陣列，依 round／score／swap／transfer 分段並各以一行繁中註解說明領域）、`CoreErrorCode`、`CoreErrorParams`；`ApiErrorBody` 加 `readonly code?: CoreErrorCode`；`API_ERROR_CODES` 不動；2.1 綠、既有 `test/api/errors.test.ts` 綠；commit（`test:` 2.1、`feat:` 2.2 各一）
- [x] 2.3 RED（TDD）：新增 `packages/pickball-core/test/matchmaker/round-error-codes.test.ts`，兩個 it：「回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變」（23 列表格驅動：觸發方式、期望 `code`、`errorCode`、`message` 字面量；`message` 以字面量寫死，不得引用核心常數）、「人數不足的錯誤帶對戰方式與所需人數參數」；單檔執行貼出紅燈（`errorCode` 為 `undefined`）
- [x] 2.4 GREEN（TDD）：`packages/pickball-core/src/matchmaker/round.ts` 八個失敗結果介面加 `readonly errorCode?: CoreErrorCode`、`readonly errorParams?: CoreErrorParams`；23 條失敗路徑填入 design 盤點表的錯誤碼，`round.insufficientPlayers` 填 `{ format, required }`；既有 `code`、`message`、各 `*_FAILURE_CODE` 常數與訊息常數**不改**；2.3 綠；前端既有 `lib/matchmaker/round.test.ts`、`hooks/useRoundStore.test.tsx`、`hooks/useRemoteRoundStore.test.tsx` 單檔綠（零修改）；commit（`test:`、`feat:`）
- [x] 2.5 RED（TDD）：新增 `packages/pickball-core/test/matchmaker/transfer-error-codes.test.ts`，it「每則匯入匯出訊息都對應一個 transfer 錯誤碼」「缺少 CSV 標題欄的參數為以頓號連接的欄位名稱」；單檔執行貼出紅燈（`TRANSFER_ERROR_CODE`、`missingRosterCsvHeadersParams` 不存在）（Stage 2 後追加 `TRANSFER_ERROR_CODE` 字面量完整比對，屬 regression guard，加入即綠）
- [x] 2.6 GREEN（TDD）：`packages/pickball-core/src/matchmaker/transfer-types.ts` 新增 `TRANSFER_ERROR_CODE`（`satisfies Record<keyof typeof TRANSFER_MESSAGES, CoreErrorCode>`）與 `missingRosterCsvHeadersParams(missing)`；`TRANSFER_MESSAGES` 不改；2.5 綠；前端既有 `lib/matchmaker/{backup,transfer-storage,roster-csv}.test.ts` 單檔綠（零修改）；commit（`test:`、`feat:`）
- [x] 2.7 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck`（含 `test/` 型別）與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 皆 exit 0；雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test` 全綠（10→13 檔）；`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- packages/pickball-core/test/module-boundary.test.ts` 無輸出


> **A 組紀錄（leader）**：Implementer（sonnet）完成 2.1～2.3、2.5、2.6 後於 2.4 BLOCKED（`round.test.ts:1791` 鍵集合比對），coordinator 2026-12-05 核可為既有測試變動第 2 項後續做：`57d2283`（test，改該行；round.ts 未套用時單檔紅）、`b790150`（2.4 feat）、`75a19c6`（2.7）。紅燈複驗：`5349c68`、`11136a8`、`147378d` 三個 RED 皆經 Stage 1 在 `git archive` 副本實跑為真紅。
> 2.7：核心 13 檔／36 測試綠；三段型別檢查 exit 0；`module-boundary.test.ts` 無 diff。
> Stage 1（sonnet）APPROVED；Stage 2（opus）首輪 CHANGES_REQUESTED 1 項（`TRANSFER_ERROR_CODE` 對應錯置不會轉紅，M23 存活）→ 修正 `122aec2`（字面量完整比對，regression guard）→ 複審 APPROVED（獨立 mutation 共 27＋3 項，除修正前的 M23 外全部如預期；逐分支盤點 23 條字面量失敗路徑全有表格列）。Stage 2 可選建議留給 Final：`ApiErrorBody.error` 未加 `readonly` 而 `code` 有。REFACTOR：無壞味道，skipped。
## 3. 後端回應帶錯誤碼（user-data-sync）

Depends on: §2

- [x] 3.1 RED（TDD）：（可派 `hono-test-writer`，MUST 帶 `model: "sonnet"`）
  ① 修改既有 `hono-pickball/test/matchmaker-score.test.ts` it「送出比分的格式錯誤回 400、場次不存在或已完成回 409，且皆不寫入」的 `expect(bodies).toEqual(…)` **一處**為 `{ error, code }`（六個 `code` 依序照 `user-data-sync` delta）——這是 design「既有測試檔變動清單」第 1 項（coordinator 2026-12-05 核可；第 2 項 `round.test.ts` 屬 A 組，已完成），it 名稱、其他斷言、其他 it 不得改動；
  ② 新增 `hono-pickball/test/matchmaker-score-error-code.test.ts`，it「評分失敗時 409 回應帶 score.scoringFailed」與「版本不符與 schema 不符的錯誤回應不帶 code」（從 `test/helpers/{matchmaker-fixtures,session}.ts` 匯入既有匯出：`seedAndSignIn`、`makeMatch`、`makeRound`、`seedRound`、`request`、`rowsOf`、`userIdOf`；`makePlayer`、`seedPlayers`、`snapshot` 是 `matchmaker-score.test.ts` 的私有函式，需要時在新檔內寫最小版本，**不得**為了共用而改動 `test/helpers/**` 或 `matchmaker-score.test.ts` 的其他部分）；
  兩檔單檔執行：①與「評分失敗」貼出紅燈（body 沒有 `code`）；「不帶 code」為 **regression guard**（實作前即綠，誠實標註）
- [x] 3.2 GREEN（TDD）：`hono-pickball/src/matchmaker/score-repository.ts` 的 `SubmitScoreOutcome` 改為 `{ kind: "invalid"; code?: CoreErrorCode } | { kind: "conflict"; code?: CoreErrorCode } | …`（`code` 可選，見 design「後端回應的 `code`」），核心失敗時帶 `result.errorCode`；回合不存在、版本不符、整批守衛、主鍵衝突不帶；`hono-pickball/src/routes/matchmaker.ts` 依 outcome 回 `{ error, code }` 或 `{ error }`，型別標為 `ApiErrorBody`；400／409 判斷不變；3.1 綠、`matchmaker-score.test.ts` 全檔綠；commit（`test:` 3.1、`feat:` 3.2 各一）
- [x] 3.3 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck`（含 `test/` 型別）exit 0；雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test` 全綠（28→29 檔）；`grep -rnP '[\x{4e00}-\x{9fff}]' hono-pickball/src` 的結果與 `main` 相同（未新增中文）


> **B 組紀錄（leader）**：Implementer（sonnet）`9b8ce4f`（3.1 RED：既有 `matchmaker-score.test.ts` 一處 `toEqual`＋新檔；「評分失敗」與既有 it 為真紅，「不帶 code」為 regression guard）、`ff665fd`（3.2 GREEN）、`6c97d3a`（3.3）。後端全套 29 檔／240 測試綠；三段型別檢查 exit 0。
> 3.3 的中文 grep：`hono-pickball/src` 含漢字行 201 → 203，`git diff main -- hono-pickball/src` 新增的含漢字行全為註解（3 行，取代 1 行舊註解），沒有中文進入回應、throw 或 log；leader 以「未新增會進入回應或 log 的中文」判定符合（註解依規定須為繁中）。
> Stage 1（sonnet）APPROVED（RED 在 archive 副本實跑為真紅；既有測試只動授權的一處）。Stage 2（opus）APPROVED（獨立 mutation 17 項；`code: undefined` 經 `c.json` 序列化後對外不可觀測，已實證）。可選建議未採（留給 Final／verify 判斷）：「回合不存在」與「整批守衛／主鍵衝突」不帶 `code` 只有狀態碼或 `kind` 斷言（M2b、M3 存活，test-plan 未要求）；route 兩段三元式可簡化；`score-repository.ts` 註解列舉不帶 code 的情況漏了「回合不存在」。REFACTOR：skipped。
## 4. errors 翻譯與單一入口（i18n）

Depends on: §2

- [x] 4.1 RED（TDD）：新增 `nextjs-pickball/i18n/core-error-messages.test.ts`，三個 it 照 test-plan（樣本由核心純函式產生，`round.insufficientPlayers` 單打與雙打各一則，以 `@pickball/core/...` 匯入；翻譯函式以 `createTranslator` 建立，**不經全域替身**；先斷言樣本錯誤碼集合等於 `CORE_ERROR_CODES`；`CJK_PATTERN` 從既有 `tests/cjk.ts` 匯入）；
  此 it 需要 `describeError`，故同時新增 `nextjs-pickball/i18n/describe-error.test.ts` 的四個 it（照 test-plan）；兩檔單檔執行貼出紅燈（`errors` namespace 與 `describe-error` 模組不存在）
- [x] 4.2 GREEN（TDD）：
  ① 新增 `nextjs-pickball/i18n/describe-error.ts`：`DescribableError`、`ErrorsTranslator`（寫法依 1.3 結論）、`describeError(t, error)`（有 `errorCode` 且 `t.has(errorCode)` → `t(errorCode, errorParams)`；否則 `message`），檔頭繁中註解說明「為什麼退回 message」；
  ② `messages/zh-TW.json` 與 `messages/en.json` 新增 `errors` namespace（28 個 key，依 round／score／swap／transfer 分組）：`zh-TW` 值為核心訊息逐字搬移（`round.insufficientPlayers` 依 design 改寫為 ICU `select`，渲染後須與原句逐字相同）、`en` 值照 design「英文文案」表逐字；
  4.1 兩檔綠、既有 `messages/messages.test.ts`（key 一致、ICU 參數一致、en 無中日韓字元）綠；tsc exit 0；commit（`test:` 4.1、`feat:` 4.2 各一）
- [x] 4.3 REFACTOR：檢查 `describe-error.ts` 與兩支測試有無重複的翻譯函式建立邏輯；無壞味道註記 skipped（skipped：`describe-error.ts` 不建立翻譯函式；兩支測試的 `createTranslator` 各一行且語系與訊息來源不同，抽 helper 反而更難讀）


> **C 組紀錄（leader）**：Implementer（sonnet）`2f853d4`（4.1 RED：兩檔因 `./describe-error` 模組不存在而匯入失敗，Stage 1 在 archive 副本實跑確認為真紅）、`31f9d5f`（4.2 GREEN）、`0d16373`（4.3 skipped）。三檔 13 測試綠；`hardcodedHan`、`emojiFree` 綠；三段型別檢查 exit 0。
> Stage 1（sonnet）APPROVED（zh-TW 28 值與 main 核心字面量機械比對逐字相同、含 ICU 渲染；en 與 design 表逐字相同、譯名符合術語表、無 CJK）。Stage 2（opus）APPROVED（獨立 mutation 18 項＋對照組；存活 2 項經判定：en 兩個 key 值對調屬人工審英文範圍〔單元測試寫死英文全文等於第二份對照表〕；plural 只剩 `other` 在 `required` 只會是 2／4 下為等價變異）。可選建議未採：`toSample` 錯誤訊息未帶樣本索引。
## 5. 對戰頁接線與 client namespace（round-lifecycle、i18n）

Depends on: §4

- [x] 5.1 RED（TDD）：新增 `nextjs-pickball/i18n/client-namespaces.test.ts`，it「matchmaker 範圍恰為 sync 與 errors，其他範圍不含 errors」（`CLIENT_NAMESPACES.matchmaker` `toEqual(["sync", "errors"])`；走訪其餘範圍皆不含 `"errors"`）；單檔執行貼出紅燈（L2 合併後 `matchmaker` 為 `["sync"]`，斷言失敗而非型別錯誤）
- [x] 5.2 GREEN（TDD）：`nextjs-pickball/i18n/client-namespaces.ts` 的 `matchmaker` 由 `["sync"]` 改為 `["sync", "errors"]`（維持 `as const satisfies Record<string, readonly Namespace[]>`；不抽常數、不改其他範圍）；`app/[locale]/matchmaker/layout.tsx` **不改**（L2 的巢狀 provider 已傳 `CLIENT_NAMESPACES.matchmaker`）；5.1 綠、既有 `i18n/pick-messages.test.ts` 與 `messages/messages.test.ts`（登記表 namespace 存在）綠；tsc exit 0；commit（`test:`、`feat:`）
- [x] 5.3 RED（TDD）：新增 `nextjs-pickball/app/[locale]/matchmaker/page.errors.test.tsx`，四個 it 照 test-plan：
  `vi.mock("@/hooks/useRoundStore")` 回傳以真實核心函式產生的失敗結果；`RoundControls`／`EmptyStage`／`MatchStage` 以 `vi.mock` 換成只呼叫 `onGenerate`／`onReset`／`onSubmitScore`／`onSwapPlayer` 並把 `submitError.message`、`swapError.message` 輸出到 `data-testid` 元素的替身（替身按鈕以 `data-testid` 定位，**不依賴中文按鈕文字**）；其餘依賴的 mock 方式沿用既有 `page.test.tsx`（以 L2 合併後的版本為準）；英文 it 呼叫 `setTestLocale("en")`；
  單檔執行：兩個英文 it 貼出紅燈（顯示中文）；「中文語系下四種失敗訊息…」「沒有錯誤碼的失敗…」為 **regression guard**（實作前即綠，誠實標註）
- [x] 5.4 GREEN（TDD）：`app/[locale]/matchmaker/page.tsx` 取 `const tErrors = useTranslations("errors")`，`handleGenerate`、`handleReset`、`handleSubmitScore`、`handleSwapPlayer` 的 `result.message` 改為 `describeError(tErrors, result)`；state 型別與子元件 props 不變；5.3 綠、既有 `page.test.tsx` 綠（零修改）；tsc exit 0；commit（`test:`、`feat:`）
- [x] 5.5 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/core-errors.spec.ts`，兩個 test 名稱逐字照 test-plan：
  「英文對戰頁送出空白比分顯示英文錯誤，中文對戰頁不變」以 `page.addInitScript` 寫入本機名單（2 位）與回合（1 場單打未完成；種資料格式沿用 `tests/e2e/specs/match-stage.spec.ts` 等既有 spec 的寫法），以 `[data-testid="court-<id>-score-entry"]` 與其中的 `button[type=submit]` 操作，不依賴按鈕文字；
  「errors 翻譯只序列化進對戰分配區段的頁面」以 `request.get()` 取 HTML，期望字串從 `messages/en.json` 讀取；
  **SHALL NOT 用 `waitForTimeout`**；只做 tsc 與 `playwright test --list tests/e2e/i18n/core-errors.spec.ts`（列出 2 條，`i18n` project），**不執行**；commit（`test:`）


> **D 組紀錄（leader）**：Implementer（sonnet）`6dc7fc3`（5.1 RED，斷言失敗）、`4b2d7b2`（5.2）、`5f033f8`（5.3 RED：兩個英文 it 真紅；「中文語系下四種失敗訊息…」「沒有錯誤碼的失敗…」為 regression guard）、`cac67b5`（5.4）、`85123da`（5.5，E2E 驗收〔合併前 gate〕，只做 tsc 與 `--list`，未執行）、`19a290c`（Stage 2 必修修正）。既有 `page.test.tsx` 零修改且綠；三段型別檢查 exit 0。
> Stage 1（sonnet）APPROVED（兩個 RED commit 在副本實跑為真紅；`client-namespaces.ts` 註解拆兩條判定在「同步更新該行上方註解」範圍內）。Stage 2（opus）首輪 CHANGES_REQUESTED：E2E 以 `toPass()` 包住點擊並附「hydration 前點擊會原生送出」註解，但回合在 `useEffect` 才讀入、SSR 無比分輸入區，該機制不存在且 `toPass()` 偏離 repo 慣例 → `19a290c` 改為直接點擊並移除註解（種子改為 test 開頭註冊一次）→ 複審 APPROVED。獨立 mutation 19 項＋對照組：「成功時也設錯誤」單元測試未擋、由 tsc（TS2345）擋下，判定可接受。
> 可選建議未採：`app/[locale]/matchmaker/layout.tsx` 第 14 行註解只寫 sync、未提 errors（D 組禁改該檔，留給 Final／L5）。REFACTOR：skipped。
## 6. 允許清單收窄（i18n）

Depends on: §2

- [x] 6.1 RED（TDD）：新增 `nextjs-pickball/i18n/hardcoded-han-core.test.ts`，it「核心套件的允許項目為 9 個逐檔永久項目且沒有待 core-error-codes 移除的項目」；單檔執行貼出紅燈（兩個目錄項目仍在）
- [x] 6.2 GREEN（TDD）：`nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 刪除 `packages/pickball-core/src/api/`、`packages/pickball-core/src/matchmaker/` 兩項，先單檔跑既有 `i18n/hardcodedHan.test.ts` 確認轉紅且列出的檔案恰為 design 的 9 個（核對盤點用，貼出輸出）；再加入 design 表列的 9 個 `removeIn: null` 逐檔項目（`reason` 逐字照 design），並把陣列上方「只減不增：…不得新增或放寬」的註解改為涵蓋範圍的說法；6.1 綠、`hardcodedHan.test.ts` 綠（零修改）；commit（`test:` 6.1、`feat:` 6.2 各一）；REFACTOR skipped（無壞味道）


> **E 組紀錄（leader）**：Implementer（sonnet）`e1ca252`（6.1 RED：兩個目錄項目仍在，真紅）、`e079e88`（6.2 GREEN；中間步驟刪除目錄項目後 `hardcodedHan.test.ts` 列出的檔案恰為 design 的 9 個、共 64 行）、`e4c6084`（Stage 2 建議採納的 regression guard：篩選納入「涵蓋核心 src 的上層目錄項目」，改前加 `packages/pickball-core/`／`packages/` 存活、改後轉紅；現行資料改前改後皆綠，非 TDD 紅燈）。`hardcodedHan.test.ts` 零修改。
> Stage 1（sonnet）APPROVED（reason 九條機械比對逐字一致）。Stage 2（opus）APPROVED（獨立 mutation 18 項＋對照組；唯一存活為上層目錄項目，已由 `e4c6084` 補上）。未處理：一般性的上層目錄漏洞（例如加入 `nextjs-pickball/` 目錄項目兩支測試仍綠）屬 L1 守門既有設計，不在本 change 範圍，列入回報給 coordinator 評估。
## 7. 文件（設定層，leader）

Depends on: §2、§3、§4、§5、§6

- [x] 7.1 設定層：`packages/pickball-core/CLAUDE.md` 新增「錯誤碼」段：命名規則 `<領域>.<原因>`、錯誤碼即 `errors` 的 key、新增使用者可見失敗 MUST 同步加 `CORE_ERROR_CODES`／兩份翻譯／`round-error-codes.test.ts` 表格、參數只放語言中立的值、開發者訊息不配碼、`labels.ts` 為 zh-TW 參考值且不新增標籤
- [x] 7.2 設定層：`hono-pickball/CLAUDE.md` 補錯誤回應慣例：`{ error }` 為傳輸層類別、核心失敗另帶 `code`、回應不得含給人讀的文字
- [x] 7.3 設定層：`nextjs-pickball/CLAUDE.md`「多語系（i18n）」段新增一條：顯示核心錯誤一律經 `@/i18n/describe-error` 的 `describeError`；`errors` 只登記在 `CLIENT_NAMESPACES.matchmaker`（L4～L6 在其他範圍的 client 元件顯示核心錯誤時，再把 `errors` 加進該範圍，並以 delta MODIFIED「client 元件只收到所需的 namespace」同步範圍內容與 `client-namespaces.test.ts` 的期望）；與 L2 寫入的 `CLIENT_NAMESPACES` 跨棒注意銜接，不重寫 L2 的段落
- [x] 7.4 驗收（指令）：三份文件與 design 的 Decision 一致；commit（`docs:`）（leader 逐條對照 Decision「錯誤碼命名」「新增 errorCode／errorParams」「錯誤碼目錄放在 api/errors.ts」「參數只放語言中立的值」「只給開發者看的訊息不配碼」「labels.ts 的處置」「單一入口」「errors 追加進 matchmaker 範圍」「後端回應的 code」「允許清單收窄」；`nextjs-pickball/CLAUDE.md` 另把 L2 段落中 `matchmaker` 範圍的事實由 `sync` 同步為 `sync`、`errors`，「清單只減不增」補上涵蓋範圍判定，其餘 L2 文字未改）

## 8. 指令驗收（leader；8.6 由 coordinator）

Depends on: §2～§7

- [x] 8.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` 皆 exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` 0 errors、warning 不多於 1.1 基線
- [x] 8.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；檔數＝1.1 基線＋前端 5、後端 1、核心 3
- [x] 8.3 驗收（指令）：清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`；前端路由表 `/[locale]/matchmaker`（含 data／history／players／stats）兩個語系仍為 ●（與 1.1 相同；`errors` 進入 L2 的 provider 後不得退化）；後端 `wrangler deploy --dry-run` 成功
- [x] 8.4 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 的既有檔只有 `hono-pickball/test/matchmaker-score.test.ts`（diff 只有一個 `toEqual` 期望值）與 `nextjs-pickball/lib/matchmaker/round.test.ts`（diff 只有第 1791 行的鍵集合期望值）；`git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出；`git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md` 無輸出；`messages/en.json` 不含中日韓字元
- [x] 8.5 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list tests/e2e/i18n/core-errors.spec.ts` 列出 2 條；`DO_NOT_TRACK=1 openspec validate core-error-codes --strict` 通過；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
> **§8 實測紀錄（leader，2026-12-05，HEAD＝`182cc39` 之上）**：
> - 8.1：`pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0；雙鎖 `lint` 0 errors／3 warnings（＝1.1 基線）。
> - 8.2：雙鎖 `pnpm test` 全綠：前端 166 檔／1326 測試（基線 161＋5）、後端 29 檔／240 測試（28＋1）、核心 13 檔／36 測試（10＋3）；後端未遇 `listen EPERM`。
> - 8.3：清 `.next` 後雙鎖 `pnpm build` exit 0；路由表與 1.1 相同：● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`（含 data／history／players／stats）、`/[locale]/quiz`、`/[locale]/tour` 皆兩語系；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、Proxy；後端 `wrangler deploy --dry-run` 成功（gzip 409.84 KiB）。
> - 8.4：既有測試檔變動只有 `hono-pickball/test/matchmaker-score.test.ts`（一個 `toEqual` 期望值）與 `nextjs-pickball/lib/matchmaker/round.test.ts`（第 1791 行鍵集合）；其餘 10 個測試檔皆為新增；`pnpm-lock.yaml`／`package.json`、`openspec/specs`、`openspec/schemas`、`docs`、runbook 對 main 無差異；`en.json` 無中日韓字元。
> - 8.5：`playwright test --list tests/e2e/i18n/core-errors.spec.ts` 列出 2 條（`[i18n]`）；`openspec validate core-error-codes --strict` 通過；勾選 32／33（未勾者僅 8.6，屬 coordinator），每個已勾的 TDD／驗收 task 皆有對應 commit（見各組紀錄）。

> **Final Code Review（opus）**：APPROVED，無必修。checklist 四項皆通過（命名、欄位、`describeError` 用法三端與三份 CLAUDE.md 一致；後端與前端產品碼無 `score.*` 等錯誤碼字面量；diff ⊆ Impact、禁改路徑無變動；測試檔數前端 +5、後端 +1、核心 +3，既有測試只動 2 處）。各組留下的可選建議判定：`ApiErrorBody.error` 的 readonly、`join("、")` 重複（留 L6）、params 測試縮窄（前面已有斷言，不會略過）、後端非核心錯誤無 `code` 斷言、`layout.tsx` 註解（留 L5）、`toSample` 索引，皆不修。採納兩項順手修：`score-repository.ts` 註解補「回合不存在」（只改註解）、`packages/pickball-core/CLAUDE.md` 的「新增失敗須同步」清單補齊並寫明守門範圍（只漏核心表格不會轉紅）。修後 hono typecheck exit 0。

- [x] 8.6 E2E 驗收（合併前 gate）：coordinator 在 verify 收斂後的最新 HEAD 雙鎖跑全瀏覽器 gate（runbook「標準流程」5a），`i18n` project 必須含 `core-errors.spec.ts` 兩條全綠；結果記於本 task 後方
  - 結果（coordinator，2026-12-05，雙鎖，HEAD `a7c7f68`）：chromium 173、firefox 160＋13 skipped、mobile-chrome 170＋3 skipped、user-data 49、recording 9、i18n 26（含本棒 2 條）、webkit-1／2 53／50、mobile-safari-1／2 53／50，皆 0 failed。webkit-3、mobile-safari-3 首跑與整份重跑各 1 failed，皆為既有測試 `tests/e2e/specs/tour.spec.ts:31`「首頁有 CTA 並能導向 /tour」（`toHaveURL` 5 秒內未變）；在乾淨狀態（清 `.next`、`.open-next`）整份重跑兩者皆 57 passed。
  - 判定為既有的 dev 模式計時問題、與本棒無關：該測試緊接 `site-not-found.spec.ts` 時，首次站內導覽到 `/tour` 要冷編譯 RSC（量測約 2.5 秒，含頁面載入 3.8～6.2 秒），貼近 5 秒預設逾時；本分支與 `main` 同條件量測耗時相同（2.57 秒 vs 2.57 秒）；本棒前端改動不涉首頁、`/tour`、404 頁；L1 gate 曾以同順序失敗。已記入 runbook 後續候選。
