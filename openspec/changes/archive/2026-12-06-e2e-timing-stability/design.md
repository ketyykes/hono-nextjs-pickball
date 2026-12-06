# Design: e2e-timing-stability

## Context

雙語系批次（L1～L9、S1）的合併前 gate 反覆遇到三個計時假失敗，來源與量測記錄於 root `followup-runbook-f1-f4.md`「F1」、`docs/i18n-runbook-l1-l9.md` L9 節與 `openspec/changes/archive/2026-12-06-i18n-launch/tasks.md`、`2026-12-06-i18n-acceptance-fixes/tasks.md` 3.5。propose 時（分支 `change/e2e-timing-stability`，起點 `main@af56c897`）重新核對現況：

| 項目 | 位置（`af56c897` 實測） | 現況 |
|---|---|---|
| T1 多頁 metadata | `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts:56` test「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」 | 迴圈 5 組、每組 `/en/*` 與中文頁各 1 次，共 10 次 `page.goto`；無 `test.setTimeout`。單獨跑 4～5 秒；整組 i18n project 跑時 28～32 秒（`archive/2026-12-06-i18n-acceptance-fixes/tasks.md` 3.5：main 31.8 秒失敗、該分支 28.7 秒通過；L8 3.4 秒 → L9 19.5 秒），撞 30 秒預設上限；`main` 同樣失敗 |
| T2 CTA 導向 `/tour` | `nextjs-pickball/tests/e2e/specs/tour.spec.ts:31` test「首頁有 CTA 並能導向 /tour」，斷言在第 38 行 `await expect(page).toHaveURL(/\/tour$/);` | dev 模式首次站內導覽到 `/tour` 需冷編譯（約 2.5 秒，含頁面載入 3.8～6.2 秒），貼近 `expect` 5 秒預設。失敗點即此網址斷言（`archive/2026-12-05-core-error-codes/tasks.md` 第 148 行：「`toHaveURL` 5 秒內未變」）；`docs/i18n-runbook-l1-l9.md` 第 1133、1141、1149、1166 行為 WebKit／mobile-safari shard 3、第 1187 行為 mobile-safari、第 1125 行首見於 chromium，問題不限 WebKit；gate 依 runbook 以 webkit shard 3/3 驗收。`--list` 確認此 test 落在 `--project=webkit --shard=3/3` 與 `--project=mobile-safari --shard=3/3` |
| T3 session 請求 `ECONNRESET` | runbook 記為 `history-sync.spec.ts:54` `seedCloudPlayers`；實際發出請求的是 `nextjs-pickball/tests/e2e/helpers/user-data.ts:51` `expectedUserHeaders()` 的 `await request.get("/api/session")`，由 `history-sync.spec.ts:59` 呼叫 | L9 gate 首跑 2 條、重跑 1 條在此收到 `read ECONNRESET`（未進入斷言），每次落在不同測試；預熱後未重現。證據只有 L9 一次 gate 的兩次執行（`archive/2026-12-06-i18n-launch/tasks.md` 第 197 行），load 未記錄；依 runbook F1 列入。`expectedUserHeaders()` 另被 `local-import`、`account-switch`、`locale-switch`、`roster-sync`、`round-sync` 五個 user-data spec 使用（user-data 共 7 個 spec，`scoreboard-sync.spec.ts` 不使用） |

下文引用的單條秒數（17.3、7.2 秒等）取自 propose 時讀取的 `nextjs-pickball/test-results/results.json`（startTime `2026-12-06T09:12:20Z` 的 i18n project 執行，82 passed），該檔其後已被 `playwright test --list` 覆寫（json reporter 在 `--list` 也會寫檔），無法再複核，僅供參考。

約束：三項都只改測試基礎設施，產品零變動；實作期間不跑 E2E（使用者指示），只能以 `playwright test --list` 與 tsc 做載入檢查，實際效果由 coordinator 合併前 gate 驗收。Playwright 版本 `@playwright/test` 1.60.0。

## Goals

- 合併前 gate 不再因 T1～T3 出現假失敗：i18n project 整組連跑兩次、webkit shard 3/3 連跑兩次皆全過，全瀏覽器 gate 全綠
- 修法逐項採用最小改動，沿用 repo 既有寫法（`seo.spec.ts` 的 `test.setTimeout(120_000)`、各 spec 的 15 秒逾時常數值）

## Non-Goals

- 不追查 dev server 長序列後變慢的根因，也不研究 Next dev server 的 keep-alive 行為（runbook 列為「可順便、非必要」）
- 不改 `playwright.config.ts`（不調全域 `timeout`、`expect.timeout`、`retries`）
- 不為沒有實測逾時紀錄的 test 預先加上限（盤點與排除理由見 Decision「同模式盤點」）
- 不改任何 test 名稱、斷言內容或導覽順序；不改產品程式碼
- 不跑 preview（workerd）矩陣：產品程式碼與建置設定零變動，preview 驗不到 E2E 測試檔的改動

## Decisions

### Decision: T1 以 `test.setTimeout(120_000)` 自訂該 test 上限

**Choice**：在 `metadata.spec.ts` 該 test 的第一行加 `test.setTimeout(120_000);`。

**Rationale**：只放寬這一條「單一 test 多頁導覽」的總時長，不影響其他 test；與 `seo.spec.ts:42`、`:63` 兩條同性質 test 的寫法與數值一致。比照 `seo.spec.ts` **不加註解**（T2 同）：原因已記在本 design 與 delta spec，數值本身即自明。實測 28～32 秒，120 秒留足整組負載的餘裕，又不會讓真正卡死的情況拖太久。

**Alternatives considered**：
- `test.slow()`（預設上限乘三＝90 秒）：效果相近，但 repo 內沒有先例，與 `seo.spec.ts` 不一致
- 拆成 5 條 test 或改 `test.describe.configure({ timeout })`：會改 test 名稱與數量，超出最小改動
- 調高 `playwright.config.ts` 全域 `timeout`：會掩蓋其他 test 的真逾時

### Decision: T2 以 `toHaveURL` 帶 `{ timeout: 15_000 }`

**Choice**：第 38 行改為 `await expect(page).toHaveURL(/\/tour$/, { timeout: 15_000 });`，其他行不動。

**Rationale**：失敗點就是這個網址斷言；`toHaveURL` 本身是會重試的 web-first assertion，直接放寬其等待時間最直接，一行完成。15 秒與 repo 既有 `SESSION_TIMEOUT = 15_000`、`i18n/tour.spec.ts` `waitForTourHydrated` 的 `{ timeout: 15_000 }` 一致，涵蓋實測最長 6.2 秒的兩倍以上。

**Alternatives considered**：
- 先 `page.waitForURL(/\/tour$/)` 再斷言：多一行；`waitForURL` 預設等 `load` 事件，語意比網址斷言多，且仍需另給逾時才不受 navigation timeout 設定影響
- 抽成檔案層常數：本檔只有一處使用，常數沒有重用價值；如 Stage 2 認為數值需具名，以檔內常數處理亦可接受

第 40 行「`[data-stage-id="court-size"]` 可見」維持預設 5 秒：網址斷言通過時頁面已完成導覽，歷次失敗都不在此行（見 Risks）。

### Decision: T3 使用 Playwright 內建 `maxRetries: 1`，不自寫 helper

**Choice**：`expectedUserHeaders()` 內改為 `await request.get("/api/session", { maxRetries: 1 })`，不新增函式、不新增 try／catch。

**Rationale**：Playwright（v1.46 起）的 `APIRequestContext` 各方法支援 `maxRetries`，官方文件寫明「Currently only `ECONNRESET` error is retried. Does not retry based on HTTP response codes」；本機 1.60.0 原始碼（`playwright-core/lib/coreBundle.js` 的 `_sendRequestWithRetries`）為：非 `ECONNRESET`（`e.code !== "ECONNRESET"`）直接拋出原錯誤、`ECONNRESET` 等 250 毫秒後重試、超過次數拋 `Failed after N attempt(s): …`。這正是 runbook 要求的「只重試這個錯誤碼、重試一次」，零自訂邏輯。`GET /api/session` 是唯讀請求，重試無副作用。修在 helper 而非 `seedCloudPlayers`：發出請求的是 helper，六個 user-data spec 共用，一處修正全部受惠。

**可測性判斷（為何不寫單元測試）**：前端 `vitest.config.ts` 的 `exclude` 含 `**/e2e/**`，`tests/e2e/helpers/` 下的檔案不在 Vitest 範圍；`tests/**` 也是 `nextjs-pickball/CLAUDE.md` TDD 例外層。若要走真紅燈，得把重試邏輯搬到 `tests/e2e/` 以外並自行實作「判斷錯誤碼＋重試」，等於重寫 Playwright 已內建、已有上游測試的行為，再為它寫測試——程式碼與測試都比一個選項多，且仍無法驗證真實連線重設。故不寫單元測試，標 regression guard／E2E 驗收（合併前 gate），以程式碼審查確認選項存在。

**Alternatives considered**：
- 自寫 `retryOnEconnreset(fn)` 小 helper 放 `tests/helpers/` 並以 Vitest 測：可走紅燈，但重造內建功能；且測試端收到的錯誤不帶 `code`，只能比對訊息字串，複雜度與脆弱度都較高
- 直接在 `seedCloudPlayers` 內 try／catch：只修一個 spec，其他五個 spec 的同一呼叫仍會偶發
- 對所有 `page.request` 呼叫加 `maxRetries`：PUT／POST 非冪等，重試可能造成重複寫入；也無實測紀錄

### Decision: 同模式盤點（單一 test 多次導覽而無 `test.setTimeout`）

以 python 掃描 `nextjs-pickball/tests/e2e/**/*.spec.ts`：test 區段內 `.goto(` ≥ 3 次，或 `goto` 位於 `for` 迴圈內，再逐一人工檢視（掃描為粗篩，少數命中實際只有 2 次導覽）。行號一律指 **test 宣告行**。

已有自訂上限（不需處理）：`i18n/seo.spec.ts:41`、`:62`；`i18n/navbar.spec.ts:88`；`i18n/locale-switcher.spec.ts:252`；`specs/navbar-locale-switcher.spec.ts:35`；`specs/navbar-account-entry.spec.ts:187`。

排除的共同理由：**表內各 test 在歷次 gate 紀錄（`docs/` 各 runbook、各封存 tasks.md）中沒有任何逾時紀錄，更沒有在正常負載（load < 20）下跨多次 gate 重現**；為未發生的問題預先放寬上限會掩蓋日後的真逾時。秒數取自上述 `results.json`（僅 i18n project，前 30 名以外者小於 1.4 秒）。

| 處置 | 位置 | 導覽型態與佐證 |
|---|---|---|
| **列入（T1）** | `i18n/metadata.spec.ts:56` | 10 個不同網址；唯一有逾時紀錄者，28.7～31.8 秒 |
| 排除 | `i18n/matchmaker-data.spec.ts:206` | 3 個不同網址（停用 JS）；17.3 秒，列觀察項（Open Questions） |
| 排除 | `i18n/routing.spec.ts:165` | 2 組 × 同一 404 網址 3 次＋整頁導覽；7.2 秒 |
| 排除 | `i18n/navbar.spec.ts:46` | 2 個網址各載入 2 次；3.0 秒 |
| 排除 | `i18n/scoreboard.spec.ts:208`、`:271`、`:289` | 同一網址多 viewport 重複載入；3.5、2.7、1.6 秒 |
| 排除 | `i18n/guide.spec.ts:215`、`:263`；`i18n/matchmaker-play.spec.ts:171`、`:239`；`i18n/matchmaker-data.spec.ts:230`、`:286`、`:325`；`i18n/routing.spec.ts:135`；`i18n/locale-switcher.spec.ts:325`；`i18n/sync.spec.ts:17` | 2～3 次導覽或同一網址多寬度重複載入；皆 ≤ 2.4 秒 |
| 排除 | `recording/scoreboard-recording.spec.ts:116`、`recording/i18n-scoreboard-recording.spec.ts:56` | 同一網址 2 viewport × 多情境重複載入（最多約 12 次），重複網址不再冷編譯 |
| 排除 | `specs/data-pending.spec.ts:134`、`:297` | 5、7 個網址（後者停用 JS，只看 SSR） |
| 排除 | `specs/scoreboard.spec.ts:97`；`specs/scoreboard-binding.spec.ts:180`、`:233`、`:297`、`:326`；`specs/navbar-account-entry.spec.ts:116` | 同一網址多 viewport／多分支重複載入 |
| 排除 | `specs/matchmaker-data-transfer.spec.ts:163`、`:469` | 2～3 個網址 |
| 排除 | `user-data/local-import.spec.ts:242`、`:357`、`:394`、`:456`；`user-data/roster-sync.spec.ts:179`、`:198`、`:251` | 2～5 次導覽；user-data project 單 worker 執行 |

另 `i18n/tour.spec.ts:298` test 內第 303 行有同型的 `toHaveURL(/\/en\/tour$/)`（預設 5 秒）：無失敗紀錄（3.6 秒），排除並列觀察項。repo 內另有約 60 處未帶逾時的 `toHaveURL`（多在 `specs/match-stage.spec.ts`、`specs/scoreboard-binding.spec.ts`）。其中部分曾出現逾時，但只在高負載或早期 webkit 系 gate、單獨重跑即過，未在正常負載的 gate 跨多次重現（例如 `archive/2026-11-29-add-scoreboard-recording/tasks.md` 第 178 行 load 約 26 時 `guide-skills`、`match-stage` 的 5 秒逾時；`archive/2026-11-01-history-filter-retention/tasks.md` 第 89 行 load 170～296 的無效執行），不在範圍。delta 因此限定為「正常負載下跨多次 gate 重現」的三項，第二點限定為「實測曾因冷編譯失敗者」。

### Decision: delta 以 ADDED 新增一條 Requirement

**Choice**：`dev-workflow` ADDED「E2E 測試的等待上限須涵蓋實際負載」（本文 496 字，以 openspec parser 量測）。

**Rationale**：最接近的既有 Requirement 是「換帳號 E2E 夾具」（定義 `expectedUserHeaders()`），但它本文已超過 500 字，MODIFIED 需貼完整原文，會在 change 的 strict 驗證新增 WARNING；且 T1、T2 與它無關。其他既有 Requirement（「部署前品質門檻」「E2E 登入夾具」「英文 E2E 以 i18n project 執行」）都不涵蓋逾時。ADDED 一條集中描述三項，語意完整且不動既有條文。

**Alternatives considered**：
- MODIFIED「換帳號 E2E 夾具」加一句重試說明＋ADDED 另一條管逾時：兩處描述、且帶入既有超長 WARNING
- 不寫 delta：openspec 至少需一個 delta

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 |
|---|---|---|
| `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts` | 第 56 行 test 內第一行新增 `test.setTimeout(120_000);`（+1 行） | T1：整組執行撞 30 秒預設上限 |
| `nextjs-pickball/tests/e2e/specs/tour.spec.ts` | 第 38 行 `toHaveURL` 加第二參數 `{ timeout: 15_000 }`（1 行替換） | T2：冷編譯貼近 5 秒預設，多個 change 的 gate 偶發失敗（多為 WebKit 系 shard 3，chromium 亦曾發生） |
| `nextjs-pickball/tests/e2e/helpers/user-data.ts` | 第 51 行 `request.get("/api/session")` 加第二參數 `{ maxRetries: 1 }`（1 行替換）；JSDoc 如需補一句重試原因可一併加 | T3：偶發 `ECONNRESET`，只重試這個錯誤碼一次 |

三檔皆不改 test 名稱、斷言、匯入與其他行。

## Context7 查證（propose 階段）

以 Context7（`/websites/playwright_dev`）查證，並對照本機 `@playwright/test` 1.60.0 型別與原始碼：

- `test.setTimeout(timeout)`：在 test 內呼叫改變**目前 test** 的上限，0 表示不限；預設 test 上限 30,000 毫秒（文件 Timeouts 表與範例 `test.setTimeout(120_000)`）
- `expect(page).toHaveURL(url, { timeout })`：`timeout` 為該斷言的重試時間，預設取 `TestConfig.expect.timeout`（5,000 毫秒）；本機型別 `playwright/types/test.d.ts` 確認有此選項
- `page.waitForURL(url, { timeout, waitUntil })`：`waitUntil` 預設 `load`；`timeout` 預設值受 navigation timeout 設定影響
- `APIRequestContext.get(url, { maxRetries })`：v1.46 起；「Currently only `ECONNRESET` error is retried. Does not retry based on HTTP response codes」，預設 0。網路層錯誤以 throw 呈現；`e.code === "ECONNRESET"` 只在 Playwright server 端的 `_sendRequestWithRetries` 判斷得到，傳回測試碼的 `Error` 經 `serializeError`／`parseError` 只剩 `message`、`stack`、`name`（訊息形如 `apiRequestContext.get: read ECONNRESET`），測試端若自寫重試只能比對訊息字串。HTTP 非 2xx 不 throw（除非 `failOnStatusCode`）。本機 `_sendRequestWithRetries` 首次退避 250 毫秒、每次加倍；重試成功時不留任何輸出，只有最終失敗的 Call log 會出現 `Received ECONNRESET, will retry after …`

apply §1 重新查一次，確認與此一致。

## Risks / Trade-offs

- [Risk] 放寬上限會延後真正卡死時的失敗回報 → Mitigation：只放寬單一 test 與單一斷言，數值與 repo 既有先例一致；全域設定不動
- [Risk] T1 的負載持續上升（L8 3.4 秒 → L9 19.5 秒 → 28～32 秒），日後連 120 秒也不夠 → Mitigation：合併前 gate 記錄該 test 實際秒數；根因調查留在 Non-Goals，如有需要另開 change
- [Risk] T2 修好網址斷言後，第 40 行 stage 容器可見性在冷編譯下也貼近 5 秒 → Mitigation：歷次失敗都在網址斷言；gate 若在第 40 行失敗，記入 Open Questions 交 coordinator 決定是否擴大範圍，不在 apply 期間自行加
- [Risk] `ECONNRESET` 兩次都發生仍會失敗（訊息變為 `Failed after 2 attempt(s): …`） → Mitigation：runbook 要求只重試一次；連續重設代表環境問題，應該讓 gate 看到
- [Risk] 三項皆無法在實作期間驗證 → Mitigation：以 tsc、`playwright test --list` 做載入檢查；實際效果由 coordinator 合併前 gate（含指定的兩組連跑兩次）驗收

## Open Questions

- 觀察項（不在本 change 範圍）：`i18n/matchmaker-data.spec.ts:206` 最近一次 17.3 秒、`i18n/tour.spec.ts:298` test 內第 303 行同型 `toHaveURL` 預設逾時。合併前 gate 若其中任一出現逾時，coordinator 決定擴大本 change 或另開。

- apply §1.2 對齊與查證結果（2026-12-06，leader）：**全部與 design 一致，無需改寫修法或 delta**。
  ① `git diff af56c897 main -- nextjs-pickball/tests nextjs-pickball/playwright.config.ts` 無輸出（`main` 仍為 `af56c897`）；
  ② `metadata.spec.ts:56` 為該 test 且檔內無 `setTimeout`、`tour.spec.ts:38` 為 `await expect(page).toHaveURL(/\/tour$/);`、`helpers/user-data.ts:51` 為 `const response = await request.get("/api/session");`；`playwright.config.ts` 未設 test／expect／navigation 逾時（僅 webServer 120 秒），預設 30 秒與 5 秒成立；
  ③ `--list --project=webkit --shard=3/3` 與 `--project=mobile-safari --shard=3/3` 皆含 `tour.spec.ts:31`（各 58 tests in 6 files）；
  ④ Context7（`/websites/playwright_dev`，無 1.60.0 索引，取現行文件）：(a) `test.setTimeout` 在 test 內呼叫改變該 test 上限、0 為不限，預設 test 上限 30,000 毫秒，範例即 `test.setTimeout(120_000)`；(b) page assertion 的 `timeout` 為「Time to retry the assertion for in milliseconds. Defaults to `timeout` in `TestConfig.expect`」，expect 預設 5,000 毫秒；本機 `playwright/types/test.d.ts` 的 `toHaveURL` 有 `timeout?: number`；(c) `page.waitForURL` 的 `waitUntil` 預設 `load`，`timeout` 預設受 `navigationTimeout`／`setDefaultNavigationTimeout` 影響——不採用的取捨理由仍成立；(d) `APIRequestContext.get` 的 `maxRetries`（v1.46 起）「Currently only `ECONNRESET` error is retried. Does not retry based on HTTP response codes」，預設 0；未設 `failOnStatusCode` 時所有狀態碼皆回傳 response 物件、不 throw。本機 `@playwright/test` 1.60.0，`playwright-core/types/types.d.ts` 的 `get(` 選項含 `maxRetries?: number`；`coreBundle.js` 的 `_sendRequestWithRetries` 與上文「Context7 查證」所述一致（非 `ECONNRESET` 直接拋原錯誤、250 毫秒起倍增退避、超過次數拋 `Failed after N attempt(s)`）

## Verify 處置紀錄

### 第 1 輪（0／0／2）

- S1（SUGGESTION）proposal Impact 寫 `user-data.ts`「1 行」、overview 與 environment 寫「三個測試檔各一行」，實際 `user-data.ts` 為 +2／−1（多一行 JSDoc）→ **已修正**：三處補記 JSDoc 一行。
- S2（SUGGESTION）test-plan 與 tasks 3.5 ④ 把 `Failed after 2 attempt(s)` 解讀為「連續兩次重設」；依 Playwright 1.60.0 `_sendRequestWithRetries`，最後一次嘗試不論錯誤種類都包成此訊息 → **已修正**：改為「首次 ECONNRESET 後重試仍失敗，照實記錄冒號後的第二次錯誤」。
