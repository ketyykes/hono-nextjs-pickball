<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: live-board-share

## Mode

`subagent-driven`

本 change 共十組實作，**依序**派工（後組依賴前組的匯出），每組一個全新的 Implementer。§8（G 組）只在 design D8 核准方案 A 時派工。

| 組 | tasks | 內容 | 範圍（只可新增或修改這些檔） |
|---|---|---|---|
| A | §2 | 核心契約與投影 | 新增 `packages/pickball-core/src/api/live-board.ts`、`src/matchmaker/live-board.ts`、`test/api/live-board.test.ts`、`test/matchmaker/live-board.test.ts`；修改 `test/module-boundary.test.ts`（只加兩項） |
| B | §3 | 資料表與 migration | 新增 `hono-pickball/test/live-share-schema.test.ts`、`hono-pickball/drizzle/<編號>_matchmaker_live_shares.sql` 與 `drizzle/meta/*`（工具產生）；修改 `hono-pickball/src/db/schema.ts`、`packages/pickball-core/src/api/user-data-tables.ts`（只加一個表名） |
| C | §4 | 分享碼與主持人分享端點 | 新增 `hono-pickball/src/live-board/token.ts`、`src/live-board/share-repository.ts`、`test/live-board-token.test.ts`、`test/matchmaker-live-share.test.ts`；修改 `src/routes/matchmaker.ts`、`test/expected-user-guard.test.ts`（只改 4.1 指定的四處） |
| D | §5 | 公開看板端點 | 新增 `hono-pickball/src/live-board/board-reader.ts`、`src/routes/live-board.ts`、`test/live-board-public.test.ts`；修改 `src/index.ts`（只加掛載一行與註解） |
| E | §6 | 前端看板資料層 | 新增 `nextjs-pickball/lib/live-board/{share-url,board-api,poller}.ts` 與三個測試檔 |
| F | §7 | 看板頁 | 新增 `nextjs-pickball/components/live-board/{LiveBoardView,LiveBoardClient}.tsx`、`LiveBoardView.test.tsx`、`LiveBoardView.en.test.tsx`、`app/[locale]/live/page.tsx`、`app/[locale]/live/metadata.test.ts`、`i18n/client-namespaces-live.test.ts`；修改 `messages/zh-TW.json`、`messages/en.json`（只加 `liveBoard`）、`i18n/client-namespaces.ts`（只加 `live`）、`i18n/page-metadata.ts`（只加 `"liveBoard"`）、`app/[locale]/layout.metadata.test.ts`（只加一列與 import） |
| G | §8 | QR code 相依（D8 核准才派） | 修改 `nextjs-pickball/package.json`、`pnpm-lock.yaml`（只加 `uqr` 0.1.3）；新增 `lib/live-board/qr.ts`、`qr.test.ts` |
| H | §9 | 主持人分享入口 | 新增 `nextjs-pickball/lib/live-board/{share-api,share-cache,expiry}.ts` 與三個測試檔、`components/matchmaker/{LiveShareSection,LiveShareQr}.tsx`、`LiveShareSection.test.tsx`、`LiveShareSection.en.test.tsx`；修改 `app/[locale]/matchmaker/page.tsx`（只加掛載與註解）、`messages/zh-TW.json`、`messages/en.json`（只加 `matchStage.liveShare`） |
| I | §10 | E2E 撰寫（不執行） | 新增 `nextjs-pickball/tests/e2e/specs/live-board.spec.ts`、`tests/e2e/user-data/live-board.spec.ts` |
| J | §11 | 文件 | 修改 `README.md`、`hono-pickball/CLAUDE.md`、`packages/pickball-core/CLAUDE.md`、`nextjs-pickball/CLAUDE.md`（只改 11.1～11.4 指定的字句） |

**派工與審查流程**

- 每組完成後跑 Stage 1 → Stage 2；全部組都過後，Final Code Review 一次看完整個 diff。
- B、C、D 三組的 RED（3.1、4.1、5.1）派給 `hono-test-writer` agent type（`model: "sonnet"`、`effort: "high"`）；GREEN 與 REFACTOR 由一般 Implementer 接手。
- **安全相關組的 Stage 2 外加外露審查**（`opus`、`effort: "high"`，與一般 Stage 2 同一次派工，checklist 見下方「Code-Quality Reviewer」的「外露審查」）：A（白名單與投影）、C（分享碼與主持人端點）、D（公開端點）、F（看板頁與 metadata）、H（分享入口與暫存）。

**角色分工**

- leader：§1（對齊與查證）、§12.1～12.5。
- coordinator：12.6（E2E gate）、12.7（preview）、12.8（verify）、12.9（合併、封存與術語表）。

**硬規則**

- **不用 git worktree**：在主 repo 的 `change/live-board-share` 分支上進行（environment.md）。
- **真紅燈**（design D13）：2.1、3.1、4.1、5.1、6.1、7.1、8.2、9.1 MUST 在 shell 實際看到紅燈，並記下失敗內容。regression guard、設定層、E2E 與文件照實標註，**不得偽造紅燈**。
- **實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。
- **D1 只用 `--local`**：B 組的 `db:migrate:local` 是唯一的 migration 指令；任何角色不得執行 `--remote`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭所有說明：
   - TDD 分層、實作期間不執行 E2E、重負載規則。
   - 標註、範圍、授權改動的既有測試。
2. **test-plan.md**：檔頭（含「測試替身約定」與「指令驗收」表）全文，加上該組對應的表格列：
   - A → live-board「看板輸出只含白名單欄位」「下一輪預估依產生下一輪的實際排序分層」全表。
   - B → backend-database 全表。
   - C → live-board「分享碼的產生與雜湊」「主持人的分享端點」全表；user-data-sync 全表；「後端 API 授權覆蓋表」。
   - D → live-board「公開看板端點」全表；「後端 API 授權覆蓋表」。
   - E → live-board「看板頁的讀取與輪詢」的 unit 列。
   - F → live-board「看板頁的路由與不被索引」「看板頁的唯讀呈現」「看板頁依語系呈現」的 unit 列；i18n 全表。
   - G → live-board「分享連結的前端呼叫與暫存」的 QR 列。
   - H → live-board「分享連結的前端呼叫與暫存」其餘三列；match-stage 的 unit 列。
   - I → 全部 `e2e` 列，以及指令驗收表的 C8、C10。
   - J → dev-workflow 全表與指令驗收 C9。
3. **相關 delta spec 全文**（`openspec/changes/live-board-share/specs/<capability>/spec.md`）：
   - A → live-board 前兩條。
   - B → backend-database 全文。
   - C → live-board「分享碼的產生與雜湊」「主持人的分享端點」；user-data-sync 全文。
   - D → live-board「公開看板端點」「看板輸出只含白名單欄位」。
   - E → live-board「看板頁的讀取與輪詢」。
   - F → live-board「看板頁的路由與不被索引」「看板頁的唯讀呈現」「看板頁依語系呈現」；i18n 全文。
   - G → live-board「分享連結的前端呼叫與暫存」。
   - H → live-board「分享連結的前端呼叫與暫存」；match-stage 全文。
   - I → 七個 E2E Scenario 各自所屬的 Requirement 全文。
   - J → dev-workflow 全文。
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、D13、「既有測試與設定檔變動清單」、Risks 全文。
   - 各組另加：
     - A → D6、D7。
     - B → D2。
     - C → D2、D3、D5。
     - D → D3、D4、D6、D9。
     - E → D3、D10。
     - F → D3、D10、「使用者可見文案」的 `liveBoard` 表、「新增翻譯用語」。
     - G → D8。
     - H → D8、D11、「使用者可見文案」的 `matchStage.liveShare` 表、「新增翻譯用語」。
     - I → D10、D11、「使用者可見文案」。
     - J → D2、D4、D9、D12、Migration Plan。
5. **既有介面**：指定以 Read 讀完的絕對路徑，前綴皆為 `C:/Users/user/Desktop/project/hono-nextjs-pickball/`。
   - A：
     - `packages/pickball-core/src/matchmaker/candidates.ts`、`types.ts`、`round-types.ts`、`allocation-types.ts`（參考，**不可修改**）。
     - `src/matchmaker/round.ts` 第 240～352 行（`createRound` 與結算，**不可修改**）。
     - `src/api/round.ts`、`src/api/versioned.ts` 全檔（schema 寫法）。
     - `test/module-boundary.test.ts` 全檔、`test/api/round.test.ts` 第 1～40 行。
     - `packages/pickball-core/CLAUDE.md`。
   - B：
     - `hono-pickball/src/db/schema.ts` 全檔。
     - `test/d1-schema.test.ts` 全檔、`test/user-data-tables.test.ts` 全檔。
     - `packages/pickball-core/src/api/user-data-tables.ts`。
     - `hono-pickball/CLAUDE.md`。
   - C：
     - `hono-pickball/src/routes/matchmaker.ts` 全檔、`src/matchmaker/round-repository.ts` 全檔、`src/db/client.ts`。
     - `test/expected-user-guard.test.ts` 全檔、`test/helpers/matchmaker-fixtures.ts` 全檔、`test/helpers/session.ts`、`test/scoreboard-current.test.ts` 第 1～80 行。
     - §2 完成後的 `packages/pickball-core/src/api/live-board.ts`。
     - `hono-pickball/CLAUDE.md`。
   - D：
     - `hono-pickball/src/index.ts` 全檔、`src/auth/local-auth.ts`、`src/http/body-limit.ts`、`src/http/invalid-body.ts`。
     - `src/matchmaker/players-repository.ts` 第 1～30 行、`src/matchmaker/round-repository.ts` 全檔。
     - §4 完成後的 `src/live-board/token.ts`、`share-repository.ts`；§2 的兩個核心檔。
     - `test/matchmaker-live-share.test.ts`（§4 產出，參考寫法）。
   - E：
     - `nextjs-pickball/lib/sync/api-client.ts` 全檔、`lib/sync/round-api.test.ts` 第 1～60 行。
     - §2 的 `packages/pickball-core/src/api/live-board.ts`。
     - `nextjs-pickball/i18n/navigation.ts`（只讀，確認 `getPathname`）。
   - F：
     - `nextjs-pickball/app/[locale]/login/page.tsx`、`app/[locale]/layout.tsx`、`app/[locale]/layout.metadata.test.ts`、`app/[locale]/metadata.test.ts` 第 1～60 行。
     - `i18n/client-namespaces.ts`、`i18n/page-metadata.ts`、`i18n/pick-messages.ts`、`i18n/client-namespaces-quiz.test.ts`。
     - `lib/matchmaker/colors.ts`、`components/matchmaker/PlayerCard.en.test.tsx`。
     - §6 的三個 lib 模組。
   - G：
     - 8.1 安裝後的 `nextjs-pickball/node_modules/uqr/dist/index.d.mts`、`node_modules/uqr/package.json`。
   - H：
     - `nextjs-pickball/app/[locale]/matchmaker/page.tsx` 全檔、`page.errors.test.tsx` 全檔。
     - `components/matchmaker/ResetRosterDialog.tsx`、`components/ui/{dialog,alert-dialog,button,input}.tsx`。
     - `hooks/useSession.ts`、`lib/sync/storage-mode.ts`、`lib/sync/api-client.ts`、`lib/matchmaker/transfer-storage.ts`（sessionStorage 寫法）。
     - `messages/zh-TW.json` 與 `en.json` 的 `matchStage` 段。
     - §6、§8 的 lib 模組。
   - I：
     - `nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts` 第 1～80 與 520～545 行、`tests/e2e/helpers/user-data.ts`。
     - `tests/e2e/specs/match-stage.spec.ts` 第 1～80 行（預置名單、`KNOWN_DEV_ONLY_NOISE`）。
     - `tests/e2e/i18n/no-cjk.spec.ts` 第 1～60 行、`tests/cjk.ts`。
     - `playwright.config.ts`（只讀）。
   - J：
     - `README.md` 第 60～160 行、`hono-pickball/CLAUDE.md`、`packages/pickball-core/CLAUDE.md`、`nextjs-pickball/CLAUDE.md` 第 135～150 行。
6. **「不給你」清單**：
   - 其他組的 tasks 與 design 片段、無關的 capability spec。
   - 過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change。
   - `docs/**`、`session-ops-runbook-p1-p7.md`。
   - 缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `C:/Users/user/Desktop/project/hono-nextjs-pickball`，分支 `change/live-board-share`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **本機為 Windows（Git Bash 與 PowerShell）**。
   - subagent 的 shell cwd 每次呼叫都會重設，**每一個指令都以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …` 開頭**，在同一個呼叫內執行。
   - **不得在 repo 外的 cwd 執行 pnpm**：corepack 會換成 pnpm 12.9.1，並以 `ERR_PNPM_BAD_PM_VERSION` 失敗。
   - 單檔測試：`pnpm --filter ./<workspace> test --run <相對該 workspace 的路徑…>`。**`--run` 前不可加 `--`**，否則 vitest 收不到路徑，會跑完整套。

b. **實作期間不執行 E2E**。
   - 任何角色都不跑 `playwright test`；只允許 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list`。
   - 以 E2E 驗收的項目一律標「E2E 驗收（合併前 gate）」。

c. **真紅燈要真的**。
   - 每個 RED task 寫完測試後**先執行、在 shell 看到失敗**再 commit。紀錄寫下失敗訊息摘要與 failed／passed 數（預期見 tasks）。
   - 失敗原因 MUST 是「功能不存在或值不符」，不是語法、mock 設定或拼錯路徑。
   - **不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
   - 早已成立的行為（4.1 的未登入、auth 停用、預期帳號守衛三類；3.2 後的 `user-data-tables`）只能照實標 regression guard。

d. **TDD 三步、逐 task 一個 commit**。
   - 前綴：RED 用 `test:`、GREEN 用 `feat:`、REFACTOR 用 `refactor:`（無壞味道則註記 skipped、不 commit）、相依用 `build:`、文件用 `docs:`；`test:` 與 `feat:` 不得合併成一個 commit。
   - commit 訊息用 Conventional Commits、繁體中文；**不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
   - 註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。

e. **範圍**。
   - 改動 MUST 落在該組「範圍」欄的檔案內，並逐字遵守 design 定稿（D1～D13）與 delta spec。
   - it／test 名稱 MUST 與 delta spec「驗收」逐字一致，不得自行增刪 it。
   - **授權改動的既有測試檔只有三個**：A 組的 `module-boundary.test.ts`、C 組的 `expected-user-guard.test.ts`、F 組的 `layout.metadata.test.ts`，各自只改 tasks 指定處。
   - 其他既有測試若因本組改動轉紅，停下回報 `BLOCKED`，不得改測試遷就。

f. **不改既有排序與元件**：`packages/pickball-core/src/matchmaker/candidates.ts`、`allocation.ts`、`round.ts`，以及 `nextjs-pickball/components/matchmaker/CourtCard.tsx`、`PlayerTile.tsx`、`RestingPanel.tsx` SHALL NOT 修改。若發現非改不可，停下回報 `BLOCKED`。

g. **文案與相依**。
   - 只有 F 組可加 `liveBoard`、只有 H 組可加 `matchStage.liveShare`（值逐字照 design「使用者可見文案」）。
   - 只有 F 組可改 `i18n/client-namespaces.ts` 與 `i18n/page-metadata.ts`。
   - 只有 G 組可改 `package.json` 與 `pnpm-lock.yaml`，且只加 `uqr@0.1.3`（`--save-exact`）。
   - SHALL NOT 改 `wrangler.jsonc`、`middleware.ts`、`playwright.config.ts`、`pnpm-workspace.yaml`、寫死漢字允許清單。
   - 元件與 E2E 的文案一律由 `messages/*.json` 取得，**不寫死任何中文或英文字面量**（test 名稱與註解除外）。

h. **型別**：以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
   - 核心測試另跑 `pnpm --filter ./packages/pickball-core typecheck`；後端測試另跑 `pnpm --filter ./hono-pickball typecheck`。
   - 6.1、7.1、8.2、9.1 的 RED commit 會有前端型別錯誤，其 GREEN MUST 在**同一次派工內**緊接完成，讓 tsc 回到 exit 0。其餘每個 commit 都必須 tsc exit 0。
   - 改動的前端檔 ESLint：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec eslint <檔案…>`，須 0 errors。

i. **重負載指令**（全套單元測試、全套 lint、build、preview、dev server）一次只跑一個、前景執行，不得背景並行；單檔或單目錄 vitest 不算重負載。
   - 後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
   - 清殘留 process 只 kill 路徑含 `hono-nextjs-pickball` 的 PID：先以 `netstat -ano | findstr ":3005 :8787"` 找 PID，再以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑。禁止依名稱整批 kill。

j. **git**：repo 已設定 `core.autocrlf=false`、檔案一律 LF，**不得改 git 設定、不得把檔案存成 CRLF**。禁止 `git worktree add`、切換分支、`git merge`、`git push`、`git commit --amend`、`--no-verify`。

k. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put、`wrangler login`）。只允許 `--local` 與 `--dry-run`；D1 migration 只有 `pnpm --filter ./hono-pickball db:migrate:local`。**不得為了驗證看板而在遠端建立任何資源。**

l. **禁止改動的範圍**。
   - SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`session-ops-runbook-p1-p7.md`，以及範圍外的任何檔案。
   - SHALL NOT 執行 `openspec archive`。
   - 需要時回報 `BLOCKED` 或 `NEEDS_CONTEXT`。

m. **每次呼叫 Agent tool MUST 帶 `model` 與 `effort: "high"`**（使用者 2026-12-10 指示）。
   - Implementer、Spec Reviewer（含 `hono-test-writer`）用 `sonnet`；Code-Quality、外露審查、Final 用 `opus`。
   - **不得使用 `fable`、`haiku`**。

n. **派工期間的停止規則**。
   - 派出 subagent 之後 leader 不可結束回合。
   - 脈絡將盡時，在派下一個角色**之前**乾淨停止：狀態寫進 design.md `## Open Questions` 並 commit 後回報。
   - **不得停在 RED 與 GREEN 之間**：主 repo 的 Stop hook 會擋 tsc 紅燈。

o. **分享碼不得外流到 log 或檔案**：測試與實作都不得 `console.log` 分享碼、雜湊或公開端點的請求 body；測試中的分享碼只存在變數內。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model` 與 `effort: "high"`。

### Implementer

- **default_model**: `sonnet`（`effort: high`）；B、C、D 組的 RED 用 `hono-test-writer` agent type（`sonnet`）。
- **rationale**：行為、檔案位置、it 名稱與預期紅燈都已在 design／test-plan 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku、fable。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）。
  - RED 的紅燈數或失敗原因與 tasks 預期不同。
  - GREEN 後出現 design 未列的 tsc 錯誤，或既有測試轉紅。
  - D 組的 D1 `batch()` 子查詢在 workerd 下行為與預期不同（需判斷是 SQL 還是 drizzle 的問題）。
  - H 組的對話框狀態在 happy-dom 下無法穩定觀察（需判斷是測試寫法還是時序問題）。
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git diff main --stat` 的檔案 ⊆ 該組範圍（外加前組已合法改動的檔案）。
  - [ ] RED 有 shell 紅燈紀錄，失敗原因與 tasks 預期相符；GREEN 後該組新 it 全綠、tsc exit 0。
  - [ ] A：`module-boundary.test.ts` 只多兩行；核心 `typecheck` exit 0；`projectLiveBoard` 只用 `import type` 匯入 `Player`、`Round`。
  - [ ] B：migration 由 `db:generate` 產生且未手改；再跑一次無新檔；`db:migrate:local` exit 0；`user-data-tables` 不改即綠。
  - [ ] C：`hono-pickball` 全套單元測試全綠；`expected-user-guard.test.ts` 的 diff 只有 4.1 指定的四處；C11 為空。
  - [ ] D：`hono-pickball` 全套單元測試全綠；`src/index.ts` 只多一行掛載與註解；C11 為空。
  - [ ] E：`lib/live-board/` 三個模組不匯入 next-intl 與 React。
  - [ ] F：`components/`、`app/`、`messages/`、`i18n/`、`lib/` 測試全綠；新元件不含漢字；`layout.metadata.test.ts` 只多一列與一行 import。
  - [ ] G：lockfile 只多 `uqr`；`pnpm-workspace.yaml` 不變。
  - [ ] H：`page.test.tsx`、`page.errors.test.tsx` 不改即綠；`page.tsx` 只多掛載與註解；C13 為空。
  - [ ] I：`--list` 為 1.1 值 +15 tests／+2 files；兩個 E2E 檔的字串字面量不含中文（C10）。
  - [ ] J：四份文件的 diff 只有 11.1～11.4 指定的字句。
  - [ ] 改動的前端檔 ESLint 0 errors。

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：對照 delta Scenario、test-plan 與範圍，檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試；it／test 名稱與 delta「驗收」逐字相同；斷言內容符合 Scenario 的 GIVEN／WHEN／THEN。
  - [ ] 紅燈紀錄真實、原因正確，沒有 mutation 偽造；regression guard 照實標註。
  - [ ] 沒有做 spec 沒要求的事，例如：
    - 改排序、改 `CourtCard`／`PlayerTile`／`RestingPanel`。
    - 加入 `API_ERROR_CODES`、改 `wrangler.jsonc` 或中間件。
    - 新增 hook 檔、新增其他 namespace。
  - [ ] 公開端點的處理順序與 D4 一致：停用與格式檢查在碰 D1 之前；統一回應只有一種。
  - [ ] 輸出欄位與 D6 的 schema 逐欄一致，沒有多出的欄位。
  - [ ] I 組：E2E 未被執行（只有 `--list`）；文案全取自翻譯檔。
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`（`effort: high`）
- **rationale**：本 change 新增第一條不需登入的資料路徑，外露與濫用面最容易藏在細節裡，最強模型最能抓到：
  - 投影時漏掉的欄位。
  - 子查詢的對象選擇。
  - 標頭在錯誤路徑上遺失。
  - 分享碼進了 log 或 DOM 屬性。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] 改動符合所在檔案既有格式：縮排、引號與分號依該檔（例：`hono-pickball/src/index.ts` 為兩空白、單引號、無分號，`src/routes/matchmaker.ts` 為 tab、雙引號、分號）；純型別用 `import type`。
  - [ ] 沒有 floating promise；錯誤路徑不吞例外、不記錄請求內容。
  - [ ] 前端元件的 effect 清理完整（計時器、事件監聽、在途請求的結果在 unmount 後不 setState）。
- **外露審查**（A、C、D、F、H 組，同一次派工內完成）：
  - [ ] A：投影逐欄建構，沒有 spread 內部物件；`players` 索引表不含 id；`nextUp` 層內順序不依強度分數。
  - [ ] C：分享碼只出現在 POST 回應；資料庫、log、錯誤訊息皆無分享碼；`GET` 不回雜湊；所有查詢只以 `c.var.user.id` 為條件。
  - [ ] D：
    - 停用與格式檢查早退在任何 D1 呼叫之前。
    - 子查詢以雜湊與未過期條件選出唯一對象。
    - 404 body 對所有原因逐字相同。
    - 三個標頭在 200、404、413 轉 404、500 上都存在。
    - 沒有 `createAuth`、`getCookie`。
  - [ ] F：頁面 metadata 為 noindex 與 no-referrer；看板頁不讀 cookie、不送預期帳號標頭；`credentials: "omit"`；分享碼不寫進 DOM 屬性或 storage。
  - [ ] H：暫存只在 sessionStorage、以 userId 與 createdAt 比對；QR 以 React 元素繪製，沒有 `dangerouslySetInnerHTML`；非雲端模式不渲染、載入不發請求；公開範圍說明在建立之前顯示。
- **SHALL NOT**：重新爭論 design 已定的取捨，例如：
  - fragment 放分享碼、硬刪除撤銷、不加 rate limit。
  - 層內依名單順序、`POST /reset` 不撤銷分享、sessionStorage 暫存。

  風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`（`effort: high`）
- **when**：§2～§11 勾完、12.1～12.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git diff main...HEAD --stat` ⊆ proposal Impact 加本 change 的 openspec 目錄。以下無改動：主 spec、schemas、`docs/`、runbook、`wrangler.jsonc`、`middleware.ts`、`playwright.config.ts`、`pnpm-workspace.yaml`、`candidates.ts`、`allocation.ts`、`round.ts`、`CourtCard.tsx`、`PlayerTile.tsx`、`RestingPanel.tsx`，以及三個授權檔以外的既有測試檔。
  - [ ] 三個 workspace 的命名一致：
    - 路徑與表名：`/api/live-board`、`/api/matchmaker/live-share`、`matchmaker_live_shares`。
    - 常數：`LIVE_BOARD_UNAVAILABLE`、`LIVE_BOARD_TOKEN_PATTERN`。
    - 函式：`projectLiveBoard`、`generateShareToken`、`hashShareToken`、`fetchLiveBoard`、`createLiveBoardPoller`。
    - 註解、`CLAUDE.md`、README 與 delta 的描述彼此一致。
  - [ ] 禁用鍵名清單在三層測試中一致（核心、後端、E2E 各自寫死但內容相同）。
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` 為 1.1 值 +15／+2。
  - [ ] delta spec 與實作一致；18 條 delta Requirement 本文 ≤ 500 字；tasks 中的真紅燈、regression guard、設定層、E2E 驗收與不適用 TDD 的標註，與各自紀錄一致。
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus`（仍帶 `effort: high`）重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- **外露審查發現任何未允許欄位、分享碼外流或標頭遺失** → 視為 critical，該組不得進下一組，修正後重審。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、檔案結構、守衛樣本數、`CORE_MODULES` 數或 migration 編號與 design 不符 → 停止回報 coordinator，不得自行改寫 design 或 delta。
  - D8 未裁決 → 不開始 §2。
  - 任何 RED 沒有紅燈，或紅燈數、原因與預期不同 → 停止回報，不得改斷言遷就。
  - 三個授權檔以外的既有測試因改動轉紅 → 停止回報（範圍變更）。
  - 需要改 `wrangler.jsonc`、中間件、排序、既有對戰元件、`API_ERROR_CODES`，或範圍外檔案 → 停止回報（範圍變更）。

## Model selection principle

用能勝任該角色的最弱模型。Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality、外露審查與 Final 用 `opus`；**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model` 與 `effort: "high"`。
