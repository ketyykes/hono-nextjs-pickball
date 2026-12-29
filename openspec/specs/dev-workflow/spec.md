# dev-workflow Specification

## Purpose
定義本專案的開發與交付流程約定，對象是開發者與 coding agent，不是使用者可見的產品行為。內容包含：測試與彙總指令的行為（單檔測試、根層指令涵蓋所有 workspace、後端測試在 workerd runtime 執行）、部署前品質門檻與檢查清單、Cloudflare 部署與正式站上線步驟的記載方式、本機 D1 migration 與測試帳號 seed、E2E 的登入／換帳號／錄影／英文語系夾具、多語系相關的測試替身與開發慣例，以及文件與 agent 資產只有一份來源的分工規則。

## Requirements

### Requirement: 單檔測試指令必須能過濾出單一測試檔

TDD 三步驟的紅燈證據仰賴「只跑目標測試檔」。系統 SHALL 以
`pnpm --filter ./<workspace> test --run <path>` 作為唯一的單檔驗證指令形式。

`--run` 之前 SHALL NOT 出現 `--`：`pnpm --filter ./<workspace> test -- --run <path>` 會讓
vitest 收不到路徑參數而執行完整測試套件，使新寫的失敗測試混入既有通過的測試輸出中，
紅燈證據因此無法辨識。

root `CLAUDE.md`、各 workspace 的 `CLAUDE.md`、以及 `.claude/` 下所有會被 agent
逐字照抄執行的 prompt template SHALL 只出現正確形式；反面示例得保留，但 MUST 明確標示為錯誤寫法。

本指令形式的內文來源 SHALL 為 root `CLAUDE.md`。`openspec/config.yaml` 曾承載此規則，現已只放
`schema` 與 `context` 兩項設定，SHALL NOT 再被任何文件引用為單檔測試指令的來源。

本 Requirement 的驗收條件 SHALL NOT 引用完整測試套件的檔數或測試數。該數字每補一次測試就會變動
（歷程：15 檔 77 測 → 19 檔 93 測 → 28 檔 161 測），寫死它等於讓規格在每次正常的補測後立刻過期。
需要說明對照時，SHALL 以「完整套件的全部測試檔」這類相對表述，或標明為「當時實測」的歷史數值。

#### Scenario: 單檔指令只跑該檔

- **WHEN** 於 repo root 執行 `pnpm --filter ./nextjs-pickball test --run lib/health.test.ts`
- **THEN** 輸出為 `Test Files 1 passed (1)`，而非完整套件的全部測試檔

#### Scenario: 活躍指令範本不含失效寫法

- **WHEN** 執行 `grep -rn "test -- --run" CLAUDE.md nextjs-pickball/CLAUDE.md hono-pickball/CLAUDE.md .claude/` 並排除標示為錯誤寫法的警告行
- **THEN** 命中數為 0

#### Scenario: 歷史紀錄保留原文但標示失效

- **GIVEN** `openspec/changes/archive/**` 與 `docs/superpowers/**` 為歷史紀錄，指令原文不得竄改
- **WHEN** 開啟任一含失效指令的歷史檔
- **THEN** 檔案頁首存在失效註記，說明該寫法已知失效並指向 root `CLAUDE.md` 的正確形式

### Requirement: 部署前品質門檻

系統 SHALL 在 root `README.md` 維護一份「部署前手動檢查清單」作為品質門檻，且該清單 SHALL 依執行成本由低到高排序，使失敗盡早出現。

本專案不使用 CI（無 GitHub Actions、無 branch protection、無 pre-commit hook），
這份手動清單即為唯一的部署前門檻。

清單 SHALL 至少涵蓋：ESLint、所有 workspace 的型別檢查、前端單元測試、核心套件（`packages/pickball-core`）單元測試、後端單元測試、
Playwright E2E、workerd runtime 整合驗證，以及部署順序確認。

#### Scenario: 檢查清單存在且可執行

- **WHEN** 檢查 root `README.md` 的「部署前手動檢查清單」段落
- **THEN** 每個步驟皆為可直接複製執行的指令或明確動作，且指令形式與本 spec 的單檔測試要求一致；核心套件單元測試為其中一步（`pnpm --filter ./packages/pickball-core test --run`）

#### Scenario: 清單順序由快到慢

- **WHEN** 依序閱讀清單步驟
- **THEN** `pnpm lint` 在型別檢查之前、型別檢查在單元測試之前、單元測試在 E2E 之前、E2E 在 `preview` 之前

### Requirement: Cloudflare 部署的 repo 外設定必須被記載

系統 SHALL 在 root `CLAUDE.md` 記載只存在於 CF Dashboard、git 無法追蹤的部署設定，並 SHALL 明示 `wrangler.jsonc` 的 `name` MUST 與 Dashboard 上的 Worker 名稱一致。

需記載的 repo 外設定包含兩個 Worker 各自的 root directory 與 build command。

部署順序 SHALL 記載為「先 hono-pickball，後 nextjs-pickball」，
理由為 service binding 目標必須先存在。

#### Scenario: root CLAUDE.md 記載 Dashboard 側設定

- **WHEN** 檢查 root `CLAUDE.md` 的 Cloudflare Workers 部署架構段落
- **THEN** 存在「CF Dashboard 側設定（不在 repo 內）」小節，說明 root directory / build command 的位置與 `name` 一致性要求

#### Scenario: 部署順序有明確理由

- **WHEN** 檢查部署順序的描述
- **THEN** 除順序本身外，同時說明「binding 目標不存在會部署失敗」的理由

### Requirement: 後端測試在 workerd runtime 中執行

`hono-pickball` 的單元測試 SHALL 在真正的 workerd runtime 中執行，SHALL NOT 使用 node 或 happy-dom 模擬 —— 後端程式碼依賴 Cloudflare Workers 的執行環境語意（`cloudflare:workers` 模組、binding、Request/Response 實作），在模擬環境中通過的測試不足以證明部署後可運作。

測試 MUST 放在 `hono-pickball/test/` 獨立目錄，SHALL NOT 鄰近 `src/`（與前端慣例相反）。理由有二：官方 pool 的 tsconfig 分層以 `test/` 為邊界；且 `src/` 會被 `wrangler deploy` 打包，測試檔不應混入部署產物。

設定 MUST 使用從 `@cloudflare/vitest-pool-workers` 套件根匯入的 `cloudflareTest()` Vite plugin。本版（0.16.13）不存在 `defineWorkersConfig`，`exports` 亦無 `./config` subpath。

測試 MUST 使用 `import { exports } from "cloudflare:workers"` 搭配 `exports.default.fetch()`，SHALL NOT 使用 `cloudflare:test` 模組的 `SELF` 或 `env` —— 兩者在 `@cloudflare/vitest-pool-workers/types` 中皆已標記 `@deprecated`。需要直接存取 binding（例如 D1）時，`env` MUST 自 `cloudflare:workers` 匯入（即上述 deprecated 註記所指定的替代來源）。

唯一的例外：需要以**不同 env** 執行同一請求的測試（例如 `ENVIRONMENT` 缺值、非 development、`DB` 不存在或為替身）MUST 以 `import app from "../src/index"` 後 `app.request(path, init, env)` 傳入覆寫後的 env——`exports.default` 綁定的 env 由 pool 固定，無法逐測試改變。其餘測試仍 MUST 走 `exports.default.fetch()`。測試所需的固定 binding 值（例如 `ENVIRONMENT`、`BETTER_AUTH_SECRET`、`BETTER_AUTH_URL`）MUST 由 `vitest.config.ts` 的 `miniflare.bindings` 注入測試專用值，測試結果 SHALL NOT 依賴開發者本機的 `.dev.vars`。

測試用 D1 MUST 經由 migration 夾具建立：`vitest.config.ts` 於 Node 端以套件根匯出的 `readD1Migrations()` 讀取 `hono-pickball/drizzle/` 的 migration，經 `cloudflareTest()` 的 `miniflare.bindings` 注入為 `TEST_MIGRATIONS`，並以 `wrangler.environment: "local"` 取得 `env.local` 宣告的 `DB`；`test.setupFiles` 指定的 `test/apply-migrations.ts` MUST 以 `cloudflare:test` 的 `applyD1Migrations(env.DB, env.TEST_MIGRATIONS)` 套用。測試 SHALL NOT 以手寫 `CREATE TABLE` 自建資料表——那會讓測試驗證的 schema 與 migration 脫鉤。storage 隔離單位為**測試檔**（本版已移除 `isolatedStorage` 選項），同一測試檔內的 it 共用同一份 D1 資料，測試 MUST 自行使用不互相衝突的資料（例如各自的 email）。

#### Scenario: 後端測試可在 workerd runtime 中取得 worker

- **WHEN** 執行 `pnpm --filter ./hono-pickball test --run test/smoke.test.ts`
- **THEN** 測試通過，且 `exports.default.fetch` 為可呼叫的函式
- **驗收**：`hono-pickball/test/smoke.test.ts`，it 名稱「可在 workerd runtime 中執行並存取 Hono worker」

#### Scenario: 測試檔位於獨立的 test/ 目錄

- **WHEN** 列出 `hono-pickball/` 下的測試檔
- **THEN** 全部位於 `test/` 目錄，`src/` 下不存在任何 `*.test.ts`

#### Scenario: 受限沙箱中的失敗不得被誤判為設定錯誤

- **GIVEN** 執行環境禁止程序監聽 localhost
- **WHEN** 執行後端測試
- **THEN** 會出現 `listen EPERM: operation not permitted 127.0.0.1`（miniflare 需開 localhost server）
- **AND** 此為環境限制而非設定錯誤，處置方式是放行後重跑，SHALL NOT 因此修改 `vitest.config.ts`

#### Scenario: 測試用 D1 已由夾具套用全部 migration

- **WHEN** 任一測試檔開始執行
- **THEN** `env.DB` 的 `d1_migrations` 表記錄的 migration 名稱與 `env.TEST_MIGRATIONS` 的名稱清單完全一致
- **驗收**：`hono-pickball/test/d1-schema.test.ts`，it 名稱「測試用 D1 已套用 TEST_MIGRATIONS 的全部 migration」

#### Scenario: 需要不同 env 的測試以 app.request 注入

- **WHEN** 檢查 `hono-pickball/test/` 中斷言「停用」「缺值」或使用替身 `DB` 的測試
- **THEN** 它們皆以 `app.request(path, init, env)` 傳入覆寫後的 env，未修改 `vitest.config.ts` 的全域 binding
- **驗收**：`hono-pickball/test/auth-gating.test.ts`、`hono-pickball/test/auth-session.test.ts`（Stage 1 Reviewer 逐檔核對）

### Requirement: 根層彙總指令必須涵蓋所有 workspace

root `package.json` 的 `build`、`test`、`typecheck` SHALL 實際涵蓋每一個 workspace，SHALL NOT 因某個 workspace 缺少對應 script 而靜默跳過（`pnpm -r` 對缺少的 script 回傳 exit 0，會讓「全部通過」的假象成立）。

workspace 的範圍以 root `pnpm-workspace.yaml` 為準，目前為三個：`nextjs-pickball`、`hono-pickball`、`packages/pickball-core`。

每個 workspace MUST 提供 `build`、`test`、`typecheck` 三個 script。後端的 `build` MUST 同時包含型別檢查與打包驗證（`tsc --noEmit && wrangler deploy --dry-run`）—— 兩者互補：前者抓型別但抓不到打包錯，後者走真 esbuild 打包並驗證 `wrangler.jsonc` 但不做型別檢查。

後端 `typecheck` MUST 包含 `test/tsconfig.json` 這一段，否則該設定檔會成為沒人執行的死設定（root tsconfig 的 `include` 不含 `test/`）。

核心套件沒有建置產物（`exports` 直接指向 `src/*.ts`，見 `pickball-core` capability），其 `build` MUST 為型別檢查（`tsc --noEmit`），
使 root `pnpm build` 仍能擋下核心套件的型別錯誤；其 `typecheck` MUST 同樣包含 `test/tsconfig.json` 這一段（理由同後端）；
其 `test` MUST 以 vitest 執行 `test/` 下的測試，SHALL NOT 加 `--passWithNoTests`（沒有測試時應失敗而非靜默通過）。

#### Scenario: root test 涵蓋前後端

- **WHEN** 於 repo root 執行 `pnpm test`
- **THEN** 輸出同時出現 `nextjs-pickball test:`、`hono-pickball test:` 與 `packages/pickball-core test:`（或以套件名 `@pickball/core` 標示）三組測試統計

#### Scenario: root build 涵蓋前後端

- **WHEN** 於 repo root 執行 `pnpm build`
- **THEN** 輸出同時出現前端 Next.js 建置、後端 `wrangler deploy --dry-run` 的結果（含 Total Upload / gzip 數字）與核心套件的 `tsc --noEmit`，指令 exit 0

#### Scenario: 後端 typecheck 涵蓋測試檔

- **WHEN** 執行 `pnpm --filter ./hono-pickball typecheck`
- **THEN** 依序執行 `tsc --noEmit` 與 `tsc --noEmit -p test/tsconfig.json`，兩段皆 exit 0

#### Scenario: 核心套件 typecheck 涵蓋測試檔

- **WHEN** 執行 `pnpm --filter ./packages/pickball-core typecheck`
- **THEN** 依序執行 `tsc --noEmit` 與 `tsc --noEmit -p test/tsconfig.json`，兩段皆 exit 0

### Requirement: agent 資產與設計文件只有一份來源

agent 相關資產（`.agents/`、`skills-lock.json`）SHALL 只存在於 repo root，SHALL NOT 在任何 workspace 內複製。設計文件與實作計畫 SHALL 集中於 root `docs/`。

重複的樹會造成兩種具體傷害：改動只落在其中一棵時 agent 讀到的規則取決於它從哪個目錄啟動；以及兩份 `skills-lock.json` 會各自漂移（實測 root 少了 3 個 skill 的鎖定條目、workspace 少了 4 個，而兩邊的 skill **檔案**其實都在 root）。

同一種漂移也適用於規範文件本身，因此 root 層規範的**內文** SHALL 只記載於 root `CLAUDE.md` 一處。repo root SHALL 提供 `AGENTS.md` 作為所有 coding agent 的入口，其內容 MUST 以標準 markdown 相對路徑指向 root `CLAUDE.md`（規範單一來源，含 TDD 三步與紅燈規則）、`openspec/config.yaml`（openspec workflow schema 與 artifact 輸出語言設定）與 `openspec/specs/`（正式規格），且 MUST 明示新規則應寫入 `CLAUDE.md` 而非 `AGENTS.md`。`AGENTS.md` SHALL NOT 重複記載規則內文，SHALL NOT 只放特定框架的版本提醒。

`openspec/config.yaml` SHALL NOT 被任何入口文件描述為 TDD 規則的來源。該檔現只承載 `schema`（workflow schema 變體）與 `context`（artifact 輸出語言）兩項設定；TDD 三步與紅燈規則的內文在 root `CLAUDE.md`，各 workspace 的適用範圍與例外層在該 workspace 的 `CLAUDE.md`。此分工變更後，入口文件與歷史文件的指標 MUST 一併更新——指標指向一個已不含該內容的檔案，比沒有指標更耗讀者時間。

相對地，root `CLAUDE.md` MUST 自足：SHALL NOT 為取得任何規範內文而回指 `AGENTS.md`，避免兩檔互指而都不完整。

入口義務 SHALL NOT 只適用於 repo root。repo 內**每一個含 `CLAUDE.md` 的目錄** MUST 同時提供 `AGENTS.md`，其內容 MUST 以標準 markdown 相對路徑指向同層 `CLAUDE.md`（該層規範的單一來源）與 root `AGENTS.md`（治理入口）。workspace 層的 `AGENTS.md` 同樣 SHALL NOT 重複記載規則內文。

理由：只認 `AGENTS.md` 的 agent（Codex、Cursor 等）從 workspace 目錄啟動時，讀到什麼完全取決於該層有沒有入口。Claude Code 專屬的 `@AGENTS.md` import 語法方向相反（`CLAUDE.md` ← `AGENTS.md`），補不了這個洞。

當某份 `AGENTS.md` 含有第三方工具以註解標記界定的受管區段（例如 Next.js 的 `<!-- BEGIN:nextjs-agent-rules -->` 與 `<!-- END:nextjs-agent-rules -->`），該區段內的內容不計入上述指向義務；專案自訂的指標 MUST 寫在標記**之外**，避免被該工具的更新或 codemod 覆寫。本規格 SHALL NOT 對受管區段內的文字設任何驗收條件。

本義務的判定對象是「含 `CLAUDE.md` 的目錄」。隨第三方 skill 一併引入、位於 `.agents/` 之下的 `AGENTS.md` 不在此列。

`README.md` 描述各層文件角色時 MUST 與上述分工一致：規範內文的來源是 `CLAUDE.md`，`AGENTS.md` 的角色是非 Claude agent 的入口指標，SHALL NOT 把 `AGENTS.md` 描述為規範來源。

#### Scenario: agent 資產不重複

- **WHEN** 執行 `git ls-files "*/.agents/*" "*/skills-lock.json"` 並排除 root 下的路徑
- **THEN** 無任何命中

#### Scenario: skills-lock 為單一份且涵蓋全部 skill

- **WHEN** 檢查 root `skills-lock.json`
- **THEN** 其 `skills` 涵蓋 `.agents/skills/` 下每一個外部 skill；repo 內不存在第二份 lock 檔

#### Scenario: root AGENTS.md 指向規格治理

- **WHEN** 檢查 root `AGENTS.md`
- **THEN** 內容含指向 `./CLAUDE.md`、`./openspec/config.yaml`、`./openspec/specs/` 的相對路徑連結，且每個路徑在檔案系統上實際存在
- **THEN** 內容明示規範單一來源為 `CLAUDE.md`，以及新規則不得寫入 `AGENTS.md`
- **THEN** `openspec/config.yaml` 的角色標示為 workflow schema 與輸出語言設定，未被描述為 TDD 規則來源

#### Scenario: 規則內文不重複於 AGENTS.md

- **WHEN** 對 root `AGENTS.md` 搜尋規則內文特徵字串（`mutation check`、`e5b709c`、`EPERM`、`--run`）
- **THEN** 四者皆無命中
- **THEN** 同樣四個字串在 root `CLAUDE.md` 皆有命中，證明內文已收斂而非遺失

#### Scenario: root CLAUDE.md 自足

- **WHEN** 只讀 root `CLAUDE.md`（不開啟 `AGENTS.md`）
- **THEN** 可取得 openspec change 流程要求、TDD 三步規則、單檔測試指令的正確形式（`--run` 前不可加 `--`）與執行環境注意事項

#### Scenario: 每個含 CLAUDE.md 的目錄都有 AGENTS.md

- **WHEN** 以 `git ls-files "*CLAUDE.md"` 列出所有受版控的 `CLAUDE.md`，對其中每一個目錄檢查同層是否存在 `AGENTS.md`
- **THEN** 無任何目錄缺少 `AGENTS.md`（現況應命中 repo root、`nextjs-pickball/`、`hono-pickball/` 三處）

#### Scenario: workspace 層 AGENTS.md 指向同層 CLAUDE.md 與 root 入口

- **WHEN** 檢查 `nextjs-pickball/AGENTS.md` 與 `hono-pickball/AGENTS.md`
- **THEN** 兩者皆含指向 `./CLAUDE.md` 與 `../AGENTS.md` 的相對路徑連結，且每個路徑在檔案系統上實際存在
- **THEN** 兩者皆含提示：若工具不會自動跟隨連結，須主動讀入
- **THEN** 兩者皆未把 `openspec/config.yaml` 描述為 TDD 規則的寫入處或來源

#### Scenario: 專案指標位於第三方受管區段之外

- **WHEN** 執行 `sed '/BEGIN:nextjs-agent-rules/,/END:nextjs-agent-rules/d' nextjs-pickball/AGENTS.md` 刪除 Next.js 受管區段後，於剩餘內容搜尋 `./CLAUDE.md`
- **THEN** 仍有命中，證明指標段不會隨該區段被覆寫而消失

#### Scenario: 規則內文不重複於 workspace 層 AGENTS.md

- **WHEN** 對 `nextjs-pickball/AGENTS.md` 與 `hono-pickball/AGENTS.md` 搜尋規則內文特徵字串（`mutation check`、`e5b709c`、`EPERM`、`--run`）
- **THEN** 兩檔皆無任何命中

#### Scenario: 第三方 skill 夾帶的 AGENTS.md 不受入口義務約束

- **WHEN** 檢查 `.agents/skills/` 下受版控的 `AGENTS.md`
- **THEN** 其所在目錄不含 `CLAUDE.md`，因此不要求含指向 `./CLAUDE.md` 或 `../AGENTS.md` 的連結

#### Scenario: README 對 AGENTS.md 的角色描述正確

- **WHEN** 檢查 root `README.md` 中描述各 workspace 文件的段落
- **THEN** 規範內文的來源標示為該層 `CLAUDE.md`，`AGENTS.md` 標示為非 Claude agent 的入口指標，未被描述為規範來源

### Requirement: 設計文件與正式規格的分工必須明確

`openspec/specs/` SHALL 為行為的**唯一正式規格**；`docs/` 下的設計文件 SHALL 僅作為設計脈絡與實作計畫的歷史紀錄，SHALL NOT 作為平行的規格來源。

當某份設計文件的內容已被 openspec spec 取代，該檔案頁首 MUST 加註說明並指向對應的 spec。當某份設計文件所描述的工作從未執行，頁首 MUST 標明「未執行」，避免被誤讀為現況。

#### Scenario: 被取代的設計文件有明確標註

- **WHEN** 開啟 `docs/superpowers/` 下任一份內容已被 openspec spec 涵蓋的文件
- **THEN** 檔案頁首存在標註，指向對應的 `openspec/specs/` 路徑

#### Scenario: 未執行的設計文件有明確標註

- **WHEN** 開啟 `docs/superpowers/specs/2026-05-14-multipage-content-deepening-design.md`
- **THEN** 檔案頁首標明本設計未執行，且說明 `openspec/changes/archive/` 內無對應 change

### Requirement: 歸檔前必須確認 task 狀態

change 歸檔前 SHALL 確認 `tasks.md` 的每個 task 皆已勾選或明確標為 skipped。

已歸檔且未達此標準者 SHALL 在檔案頁首加註實際勾選比例並說明「未勾選不代表未實作」，SHALL NOT 事後補勾 —— 那會偽造當時的執行紀錄。

#### Scenario: archived tasks.md 標明勾選比例

- **WHEN** 開啟 `openspec/changes/archive/` 下任一份 `tasks.md`
- **THEN** 頁首存在歸檔紀錄說明，載明該檔實際的已勾選／總數比例

### Requirement: 本機 D1 migration 流程

`hono-pickball/package.json` SHALL 提供：

- `db:generate`：`drizzle-kit generate`，依 `drizzle.config.ts`（`dialect: "sqlite"`、`schema: "./src/db/schema.ts"`、`out: "./drizzle"`，不設 `driver` 與 `dbCredentials`）產生 SQL migration
- `db:migrate:local`：`wrangler d1 migrations apply DB --local --env local`
- `dev`：`wrangler dev --env local`

`env.local` 的 `d1_databases[0].migrations_dir` MUST 為 `drizzle`，使 wrangler 與測試夾具讀取同一份 migration。

`hono-pickball/package.json` 的任何 script 與 agent 執行的任何指令 SHALL NOT 帶 `--remote`。正式 D1 的 migration 只由使用者依 root `README.md`「正式站上線步驟」手動執行（`wrangler d1 migrations apply DB --remote`，讀 top-level 設定、不帶 `--env`）；本機 `db:migrate:local` 維持 `--local --env local`。

`drizzle/` 下的 SQL 與 `meta/` SHALL 與 `src/db/schema.ts` 保持一致：commit 前執行 `db:generate` MUST 不產生新檔案。

#### Scenario: migration 可從零套用到本機 D1

- **GIVEN** 刪除 `hono-pickball/.wrangler/state` 下的本機 D1 資料
- **WHEN** 執行 `pnpm --filter ./hono-pickball db:migrate:local`
- **THEN** exit 0，且 `wrangler d1 execute DB --local --env local --command "SELECT name FROM sqlite_master WHERE type='table'"` 列出 `user`、`session`、`account`、`verification`
- **驗收**：tasks.md §5 的實測紀錄

#### Scenario: schema 與 migration 無漂移

- **WHEN** 在已 commit 的狀態下執行 `pnpm --filter ./hono-pickball db:generate`
- **THEN** drizzle-kit 回報沒有 schema 變更，`git status --porcelain -- hono-pickball/drizzle` 為空
- **驗收**：tasks.md §5 的實測紀錄

#### Scenario: package.json 的 script 不含 --remote

- **WHEN** 檢查 `hono-pickball/package.json` 與 `nextjs-pickball/package.json` 的 `scripts`
- **THEN** 任何 script 字串皆不含 `--remote`
- **驗收**：tasks.md 指令驗收 C10 的實跑紀錄

### Requirement: D1 schema 與 migration SQL 屬設定層

`hono-pickball/src/db/schema.ts` 的資料表宣告與 `hono-pickball/drizzle/**` 的 migration SQL SHALL 視為**設定層**：
撰寫或修改時不強制 TDD 紅燈（宣告式內容沒有分支可言，且 SQL 由工具產生）。

但設定層 MUST 被至少一條在 workerd 中對 D1 實際讀寫的測試覆蓋：每新增一張資料表，同一 change 內
MUST 有測試證明該表可經 migration 建立並被寫入讀回；schema 上的約束（unique、foreign key、cascade）
MUST 各有測試。讀寫這些資料表的 `src/**` 行為邏輯（查詢、驗證、授權）照常適用 TDD 三步。

此規則 MUST 寫入 `hono-pickball/CLAUDE.md`。

#### Scenario: CLAUDE.md 記載設定層例外與其覆蓋義務

- **WHEN** 檢查 `hono-pickball/CLAUDE.md`
- **THEN** 存在段落說明 `src/db/schema.ts` 與 `drizzle/**` 屬設定層免紅燈，且同時寫明「每張表與每個約束須有 D1 讀寫測試覆蓋」

### Requirement: .dev.vars.example 列出本機所需變數且不含真值

`hono-pickball/.dev.vars.example` SHALL 列出本機 `wrangler dev` 所需的每一個變數名稱與用途說明，
值 MUST 為示意值或空值，SHALL NOT 含任何真實密碼或 secret。`.dev.vars` 維持 gitignored。

`ENVIRONMENT` SHALL 只出現在 `.dev.vars`（範例值 `development`），`wrangler.jsonc` 的 top-level 與
`env.local` 皆 SHALL NOT 以 `vars` 設定它——遠端環境沒有 `.dev.vars`，缺值即代表非開發環境。

#### Scenario: 範例檔存在且 wrangler.jsonc 不設 ENVIRONMENT

- **WHEN** 檢查 `hono-pickball/.dev.vars.example` 與 `hono-pickball/wrangler.jsonc`
- **THEN** 前者含 `ENVIRONMENT=development` 一行與說明註解；後者的 top-level 與 `env.local` 皆不存在 `vars` 鍵（註解中提及不算）

### Requirement: 測試帳號 seed 與本機 auth 變數

`hono-pickball/package.json` SHALL 提供 `db:seed:local`：`node scripts/seed-test-account.ts`（Node 22.22 內建 type stripping，
不新增 `tsx` 等相依）。本機建立可登入環境的完整步驟為 `db:migrate:local` → `db:seed:local`，SHALL 記載於 `hono-pickball/CLAUDE.md`。

`hono-pickball/.dev.vars.example` MUST 列出下列變數（示意值，不含真值）與用途說明：
`ENVIRONMENT`、`BETTER_AUTH_SECRET`、`BETTER_AUTH_URL`（本機為 `http://localhost:3005`，前端 origin）、
`TEST_ACCOUNT_EMAIL`、`TEST_ACCOUNT_PASSWORD`、`TEST_ACCOUNT_NAME`、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`。
兩個 Google 變數在範例檔 MUST 為空值，並註明「選填；兩者皆有值才啟用 Google 登入，本機預設留空；值不得寫入任何會 commit 的檔案」——範例檔被原樣複製成 `.dev.vars` 時，本機維持「只有測試帳號登入」，不會出現指向無效 client 的 Google 按鈕。
`hono-pickball/vitest.config.ts` 的 `miniflare.bindings` MUST 注入 `GOOGLE_CLIENT_ID: ""` 與 `GOOGLE_CLIENT_SECRET: ""`：pool 會讀開發者本機的 `.dev.vars`，未注入時，有在本機設定 Google 的開發者跑測試會讓 `exports.default` 的 env 變成「Google 已啟用」，停用與 `signInMethods` 的斷言即隨機器而異。

後端測試注入 env 的方式見 MODIFIED「後端測試在 workerd runtime 中執行」。

#### Scenario: seed 指令可在本機建立可登入的測試帳號

- **GIVEN** `.dev.vars` 含 `ENVIRONMENT=development` 與三個 `TEST_ACCOUNT_*`，已執行 `db:migrate:local`
- **WHEN** 執行 `pnpm --filter ./hono-pickball db:seed:local`，接著以 `pnpm --filter ./hono-pickball dev` 啟動後端並對 `http://localhost:8787/api/auth/sign-in/email` 送出該帳密（帶 `Origin: http://localhost:3005`）
- **THEN** seed exit 0；登入回 200
- **驗收**：tasks.md 指令驗收 C4 的實測紀錄

#### Scenario: 缺少帳密變數時 seed 以非 0 結束

- **GIVEN** `.dev.vars` 缺 `TEST_ACCOUNT_PASSWORD`
- **WHEN** 執行 `pnpm --filter ./hono-pickball db:seed:local`
- **THEN** exit code 非 0，輸出指出缺少 `TEST_ACCOUNT_PASSWORD`，且未呼叫 wrangler
- **驗收**：tasks.md 指令驗收 C5 的實測紀錄

#### Scenario: 後端測試結果不受本機 .dev.vars 影響

- **WHEN** 在 `.dev.vars` 存在（`ENVIRONMENT=development`）與不存在兩種狀態下各跑一次 `pnpm --filter ./hono-pickball test`
- **THEN** 兩次的通過測試數相同且皆全綠
- **驗收**：tasks.md 指令驗收 C6 的實測紀錄

#### Scenario: 範例檔列出空值的 Google 變數且測試注入空值

- **WHEN** 檢查 `hono-pickball/.dev.vars.example` 與 `hono-pickball/vitest.config.ts`
- **THEN** 前者含 `GOOGLE_CLIENT_ID=` 與 `GOOGLE_CLIENT_SECRET=` 兩行（等號後為空）與說明註解；後者的 `miniflare.bindings` 含 `GOOGLE_CLIENT_ID: ""` 與 `GOOGLE_CLIENT_SECRET: ""`
- **驗收**：tasks.md 指令驗收 C10 的實跑紀錄

### Requirement: E2E 登入夾具

`nextjs-pickball/playwright.config.ts` SHALL 設定 `globalSetup: "./tests/e2e/global-setup.ts"`。Playwright 先啟動 `webServer`
再執行 `globalSetup`，因此 setup 內可以呼叫前端 origin。`global-setup.ts` MUST：

1. 以 B2 的 `tests/e2e/helpers/test-account.ts` 讀取測試帳密（`readTestAccount()`，或需要列出缺少的變數名稱時用 `readTestAccountResult()`）；缺帳密時，
   刪除舊的 storage state 檔（若存在）、以 `console.warn` 說明缺少的變數後直接結束，SHALL NOT 讓整個 E2E 失敗——既有訪客 E2E 不依賴登入。
2. 否則呼叫 `ensureTestAccountSeeded()`（本機 migration＋seed），再以 Playwright `request.newContext({ baseURL: "http://localhost:3005" })`
   帶 `Origin: http://localhost:3005` 對 `/api/auth/sign-in/email` 登入，成功後 `storageState({ path: "tests/e2e/.auth/test-account.json" })`。
   登入失敗 MUST throw（帳密齊備卻登不進去是真問題，不得吞掉）。

既有五個瀏覽器 project（`chromium`、`firefox`、`webkit`、`mobile-chrome`、`mobile-safari`）的 `use` SHALL NOT 設定 `storageState`——既有 E2E 一律維持訪客。需要登入態的 spec SHALL 以
`test.use({ storageState: "tests/e2e/.auth/test-account.json" })` 取用；需要「獨立 session」的情境（登入流程、登出）SHALL 以全新 context 走登入頁，
SHALL NOT 對共用 storage state 的 session 執行登出（會讓其他使用該 state 的測試失效）。

需要登入態或測試帳密的 spec 在 storage state 檔不存在時 MUST `test.skip` 並在原因中寫明「需要 hono-pickball/.dev.vars 的 TEST_ACCOUNT_* 與 ENVIRONMENT=development」。
change 的驗收執行時 `.dev.vars` MUST 齊備，skip 不算通過。

`nextjs-pickball/.gitignore` MUST 含 `/tests/e2e/.auth/`（storage state 內含 session token）。

**使用者資料 E2E**（D6；自 `scoreboard-backend` 起）：會讀寫雲端使用者資料的 spec SHALL 放在 `nextjs-pickball/tests/e2e/user-data/`，
並只由第六個 project `user-data` 執行：該 project MUST 設定 `testDir: "./tests/e2e/user-data"`、`workers: 1`、`fullyParallel: false`、
`use: { ...devices["Desktop Chrome"] }`（不在 project 層設定 `storageState`，spec 仍以 `test.use` 取用）。
所有使用者資料 spec 共用同一個測試帳號，`workers: 1` 讓它們在任何執行方式下（含 `pnpm test:e2e` 的預設平行）都不會同時改同一份資料；
既有五個 project 的 `testDir` 沿用 top-level 的 `./tests/e2e/specs`，因此**不需要也 SHALL NOT** 為此修改既有 project 的設定。

`nextjs-pickball/tests/e2e/helpers/user-data.ts` SHALL 匯出 `clearTestAccountUserData()`：以
`process.execPath` 執行 `hono-pickball/node_modules/wrangler/bin/wrangler.js`（參數 `d1 execute DB --local --env local --command <SQL>`，SQL 為單一參數；工作目錄為 `hono-pickball`；不經 pnpm 與 shell）刪除
`@pickball/core/api/user-data-tables` 的 `USER_DATA_TABLES` 中、`user_id` 屬於測試帳號（以 `.dev.vars` 的 email 經子查詢 `SELECT id FROM user WHERE email = ...` 取得）的所有列。
它 SHALL NOT 刪除 `user`、`session`、`account`、`verification` 的任何列——刪 user 會 cascade 刪除 session，讓 globalSetup 存下的 storage state 失效；
SHALL NOT 新增任何 reset API。email 放進 SQL 字串前 MUST 跳脫單引號。每個使用者資料 spec MUST 在 `test.beforeEach` 呼叫它，使每個 test 從空的雲端資料開始。

#### Scenario: 帳密齊備時產生 storage state

- **GIVEN** `.dev.vars` 齊備
- **WHEN** 執行任一 E2E（例：`pnpm --filter ./nextjs-pickball exec playwright test --workers=1 tests/e2e/specs/auth-session.spec.ts`）
- **THEN** `nextjs-pickball/tests/e2e/.auth/test-account.json` 存在且含一個名稱以 `better-auth.session_token` 結尾的 cookie；`git status --porcelain` 不列出該檔
- **驗收**：tasks.md 指令驗收 C3 的實測紀錄

#### Scenario: 缺帳密時既有 E2E 照常執行、登入 spec 明確 skip

- **GIVEN** 暫時移除 `.dev.vars`
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --workers=1 tests/e2e/specs/api-health.spec.ts tests/e2e/specs/auth-session.spec.ts`
- **THEN** `api-health.spec.ts` 照常通過；`auth-session.spec.ts` 全數 skipped 且 skip 原因含「TEST_ACCOUNT_」；指令 exit 0
- **驗收**：tasks.md 指令驗收 C4 的實測紀錄

#### Scenario: 既有 project 維持訪客

- **WHEN** 檢查 `nextjs-pickball/playwright.config.ts`
- **THEN** 既有五個瀏覽器 project 的 `use` 皆不含 `storageState`、皆未設定 `testDir`，top-level `use` 亦不含 `storageState`；`user-data` project 的 `use` 亦不含 `storageState`
- **驗收**：tasks.md 指令驗收 C5（閱讀紀錄）

#### Scenario: 使用者資料 spec 只在 user-data project 執行

- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --list`
- **THEN** `tests/e2e/user-data/` 下的 test 只出現在 `[user-data]`；`[user-data]` 沒有 `tests/e2e/specs/` 下的 test；既有五個 project 的 test 數與本 change 前相同（另加本 change 新增的訪客 spec）
- **驗收**：tasks.md 指令驗收的 `--list` 紀錄

#### Scenario: 清空使用者資料不影響登入態

- **GIVEN** `.dev.vars` 齊備、storage state 已由 globalSetup 產生，測試帳號已有雲端計分板資料
- **WHEN** 呼叫 `clearTestAccountUserData()` 後以 storage state 開啟 `/scoreboard`
- **THEN** 計分板為初始比分（雲端資料已清空）且 `data-sync-status` 為 `synced`（session 仍有效，未退回本機模式）
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「清空使用者資料後仍為登入態且雲端為初始比分」

### Requirement: 換帳號 E2E 夾具

本 Requirement 補充「E2E 登入夾具」：

- `nextjs-pickball/tests/e2e/helpers/test-account.ts` SHALL 以與 `deriveSwitchAccountEmail` **相同的規則**（前端與後端不共用 src，各寫一份）提供衍生第二帳號的帳密，
  並提供「在既有 context 內以第二帳號登入」的 helper：以 `context.request` 帶 `Origin: http://localhost:3005` 呼叫 `/api/auth/sign-in/email`，覆寫同一 origin 的 session cookie。
  登入不會撤銷原 session（better-auth 未啟用 multi-session），因此不違反「SHALL NOT 對共用 storage state 的 session 執行登出」。以衍生帳密登入失敗 MUST throw（seed 與 helper 的規則漂移時立即現形），SHALL NOT `test.skip`。
- 第二帳號由 globalSetup 既有的 `ensureTestAccountSeeded()` 一併建立；SHALL NOT 新增 spec 自行 seed 的路徑，也 SHALL NOT 為第二帳號另存 storage state。
- `nextjs-pickball/tests/e2e/helpers/user-data.ts` 的 `clearTestAccountUserData()` MUST 刪除 `USER_DATA_TABLES` 中 `user_id` 屬於測試帳號**或其衍生的第二帳號**的所有列
  （子查詢 `SELECT id FROM user WHERE email IN (...)`，兩個 email 皆跳脫單引號）；仍 SHALL NOT 刪除 `user`、`session`、`account`、`verification` 的任何列。
- 同檔 SHALL 匯出 `expectedUserHeaders(request)`：以傳入的 Playwright `APIRequestContext` 呼叫 `GET /api/session` 取得目前 user id，回傳 `{ "X-Expected-User-Id": <id> }`；
  取不到 user 時 MUST throw。spec 以 `page.request`／`context.request` 直接呼叫使用者資料 API 時 MUST 帶上它（否則依 `user-data-sync`「使用者資料請求的預期帳號守衛」回 401）。

#### Scenario: 換帳號夾具：清空使用者資料涵蓋衍生帳號

- **GIVEN** 測試帳號與其衍生的第二帳號都已有雲端資料（由前一個 test 留下）
- **WHEN** `beforeEach` 呼叫 `clearTestAccountUserData()` 後，以第二帳號讀取雲端計分板
- **THEN** 為 `{ data: null, version: 0 }`；測試帳號的 storage state 仍可使用（頁面 `data-sync-status` 可達 `synced`）
- **驗收**：`nextjs-pickball/tests/e2e/user-data/account-switch.spec.ts`，test「另一分頁換成帳號 B 後，本分頁的計分不會寫入 B 且改以 B 的資料重新載入」以「切換後 B 讀到初始計分板」為前置斷言

#### Scenario: 換帳號夾具：既有 spec 直接呼叫 API 時帶預期帳號標頭

- **GIVEN** 後端已掛預期帳號守衛
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --workers=1 --project=user-data`
- **THEN** `roster-sync.spec.ts` 與 `round-sync.spec.ts` 中以 `page.request` 直接呼叫使用者資料 API 的 test 全數通過（皆帶 `expectedUserHeaders()`），整個 project 0 failed、0 skipped
- **驗收**：tasks.md 指令驗收 C4 的實跑紀錄

### Requirement: 後端 binding 型別由 wrangler types 產生且 DB 為必填

`hono-pickball/src/index.ts` 的 Hono 實例 SHALL 宣告為 `new Hono<{ Bindings: CloudflareBindings }>()`，使 `c.env` 具備由 `wrangler types` 產生的型別。

`CloudflareBindings` 為 `worker-configuration.d.ts` 宣告的全域介面，SHALL NOT 額外 import。改動 `wrangler.jsonc` 後 MUST 重跑 `pnpm cf-typegen`（root `.claude/settings.json` 已有 PostToolUse hook 自動觸發）。

`cf-typegen` MUST 以 `--env-file .dev.vars.example` 產生型別：預設行為會讀取各機器自己的 `.dev.vars`（gitignored），使 commit 進版控的 `worker-configuration.d.ts` 隨開發者本機內容漂移。

`DB` 同時宣告於 top-level（正式 D1）與 `env.local`（本機 D1，見 `backend-database`「正式 D1 宣告於 top-level，本機 D1 維持於 env.local」），`wrangler types` 因此產生**必填**的 `DB: D1Database`。但遠端 binding 可能遺失、停用與替身情境的測試會注入 `DB: undefined`，所以讀取 `DB` 的函式參數（`getDb` 與 `createAuth` 的 `AuthEnv`）MUST 收窄為允許 `undefined`，並在讀取時以值檢查；程式碼 SHALL NOT 以非空斷言（`!`）繞過，一律經 `getDb(env)` 取得實例。`.dev.vars.example` 列出的 `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET` 會被產為必填 `string`，但遠端可能缺值，`AuthEnv` 同樣 MUST 收窄為可選。

此為型別層要求，SHALL NOT 以單元測試驗收 —— 泛型化與型別產生不改變 runtime 行為，用 `@ts-expect-error` 湊出的「型別測試」是空測試。驗收方式為 `typecheck` exit 0 與檢查產出檔內容。

#### Scenario: Hono 實例帶入 CloudflareBindings

- **WHEN** 檢查 `hono-pickball/src/index.ts` 的 Hono 建構
- **THEN** 為 `new Hono<{ Bindings: CloudflareBindings }>()`，且檔案未 import `CloudflareBindings`

#### Scenario: 型別檢查通過

- **WHEN** 執行 `pnpm --filter ./hono-pickball typecheck`
- **THEN** exit 0

#### Scenario: 產出的型別含必填的 DB 與 Google 變數且可重現

- **WHEN** 在已 commit 的狀態下執行 `pnpm --filter ./hono-pickball cf-typegen`（script 帶 `--env-file .dev.vars.example`，不讀各機的 `.dev.vars`）
- **THEN** `git diff --exit-code -- hono-pickball/worker-configuration.d.ts` 無差異，且該檔的 `__BaseEnv_CloudflareBindings` 含 `DB: D1Database`、`GOOGLE_CLIENT_ID: string`、`GOOGLE_CLIENT_SECRET: string`，不含 `DB?:`
- **驗收**：tasks.md 指令驗收 C7 的實測紀錄

### Requirement: 正式站上線步驟與遠端設定由使用者手動執行並記載於 README

root `README.md` SHALL 有「正式站上線步驟」一節，列出可直接複製執行的指令與每步的驗收方式，至少涵蓋：

1. `wrangler login` 後以 `wrangler secret put` 設定 hono-pickball 的四個 secret：`BETTER_AUTH_SECRET`（以 `openssl rand -base64 32` 產生）、`BETTER_AUTH_URL`（正式前端 origin `https://nextjs-pickball.wedsatcoming.workers.dev`）、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`；
   並以 `wrangler secret list` 確認恰有這四個名稱。`ENVIRONMENT` SHALL NOT 以 secret、`vars` 或 Dashboard 變數設定於遠端（設定即會在正式站開啟測試帳號登入）。
2. `wrangler d1 migrations apply DB --remote`（於 `hono-pickball/` 執行，不帶 `--env`），並以 `wrangler d1 migrations list DB --remote` 確認無待套用的 migration。
3. CF Dashboard 確認：兩個 Worker 的 build／deploy command 不帶 `--env`、未設定 `CLOUDFLARE_ENV`、未設定 `ENVIRONMENT` 變數；root directory 分別為 `hono-pickball`、`nextjs-pickball`，且該 root directory 下 `pnpm install` 能解析 `packages/pickball-core`（`workspace:*`）。
4. push 時機與部署順序（先 hono-pickball、後 nextjs-pickball）由使用者決定並在 Dashboard 確認兩個 build 皆成功。
5. 部署後以 `curl` 驗收：`/api/session` 回 `authEnabled: true` 與 `signInMethods: { google: true, emailPassword: false }`；`POST /api/auth/sign-in/email` 與 `POST /api/auth/sign-up/email` 回 404；`GET /api/auth/callback/google` 回 3xx；再以瀏覽器實際走一次 Google 登入、重整仍登入、登出。
6. Google OAuth 同意畫面為「測試中」時只有測試使用者能登入；是否發布由使用者決定。
7. 回滾方式：Dashboard 回滾至前一個部署，或 revert 後 push。

「部署前手動檢查清單」的第 8 步 MUST 同時指向「正式站上線步驟」（首次上線與日後改動 secrets／D1 時適用）。
root `CLAUDE.md` 的「CF Dashboard 側設定」MUST 列出四個 secret 的名稱（不含值）與「不得設定 `CLOUDFLARE_ENV`、`--env`、遠端 `ENVIRONMENT`」。

coding agent SHALL NOT 執行任何遠端 Cloudflare 操作（`wrangler deploy`、`wrangler d1 create`、任何 `--remote`、`wrangler secret put`、`git push`）；只允許 `--local` 與 `--dry-run`。
OAuth client secret、Google client id 與測試帳密 SHALL NOT 出現在任何 commit 中。

#### Scenario: README 記載正式站上線步驟

- **WHEN** 檢查 root `README.md`
- **THEN** 存在「正式站上線步驟」一節，且依序含 `wrangler secret put BETTER_AUTH_SECRET`、`wrangler secret put BETTER_AUTH_URL`、`wrangler secret put GOOGLE_CLIENT_ID`、`wrangler secret put GOOGLE_CLIENT_SECRET`、`wrangler secret list`、`wrangler d1 migrations apply DB --remote`、`CLOUDFLARE_ENV`、`/api/session`、`/api/auth/sign-in/email` 等字串；「部署前手動檢查清單」第 8 步提及該節
- **驗收**：tasks.md 指令驗收 C10 的實跑紀錄

#### Scenario: root CLAUDE.md 記載 secrets 與禁止的 Dashboard 設定

- **WHEN** 檢查 root `CLAUDE.md` 的「CF Dashboard 側設定（不在 repo 內）」小節
- **THEN** 含 `BETTER_AUTH_SECRET`、`BETTER_AUTH_URL`、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET` 四個名稱與 `CLOUDFLARE_ENV`，且不含任何 secret 值
- **驗收**：tasks.md 指令驗收 C10 的實跑紀錄

#### Scenario: commit 不含 OAuth 憑證

- **WHEN** 對本 change 的全部 commit 執行 `git log -p main..HEAD`
- **THEN** 輸出不含 `apps.googleusercontent.com` 與 `GOCSPX-`，且 `.dev.vars.example` 的 Google 變數為空值
- **驗收**：tasks.md 指令驗收 C8 的實跑紀錄

### Requirement: 錄影 E2E 以假攝影機 project 執行

需要相機與麥克風的 E2E spec SHALL 放在 `nextjs-pickball/tests/e2e/recording/`，並只由第七個 Playwright project `recording` 執行。該 project 在 `nextjs-pickball/playwright.config.ts` MUST 設定為：

- `name: "recording"`、`testDir: "./tests/e2e/recording"`
- `use` 為 `{ ...devices["Desktop Chrome"] }`，另加 `permissions: ["camera", "microphone"]` 與 `launchOptions.args` 的 `--use-fake-device-for-media-stream`、`--use-fake-ui-for-media-stream`（Chromium 以合成畫面與音訊取代真實裝置，並自動同意權限）
- SHALL NOT 設定 `storageState`：錄影 spec 一律以訪客執行，不讀寫雲端使用者資料

既有五個瀏覽器 project 與 `user-data` project 的設定 SHALL NOT 為此修改：它們的 `testDir` 為 top-level 的 `./tests/e2e/specs` 或 `./tests/e2e/user-data`，本來就不會執行 `tests/e2e/recording/`。理由：假裝置旗標只有 Chromium 認得，Firefox 與 WebKit 的 Playwright 版本沒有等價的可靠設定；把錄影 spec 放進五個 project 再逐一 `test.skip`，會讓旗標混進不認得它的瀏覽器。

iPhone Safari 的實際錄影行為（錄出 mp4、存到「照片」、Wake Lock、背景中斷、長時間錄影的記憶體）SHALL NOT 以 Playwright 的 `webkit` 或 `mobile-safari` project 代替驗證——兩者不是 iOS Safari；這些項目由使用者以真機手動確認，不列為合併前的必要條件。

#### Scenario: 錄影 spec 只在 recording project 執行

- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --list`
- **THEN** `tests/e2e/recording/` 下的 test 只出現在 `[recording]`；`[recording]` 沒有 `tests/e2e/specs/` 或 `tests/e2e/user-data/` 下的 test；既有五個瀏覽器 project 與 `user-data` 的 test 數與本 change 前相同
- **驗收**：tasks.md 指令驗收的 `--list` 紀錄

#### Scenario: 既有 project 設定不變且 recording project 不帶登入態

- **WHEN** 檢查 `nextjs-pickball/playwright.config.ts` 相對於本 change 前的差異
- **THEN** 只新增 `recording` project；既有六個 project 的設定逐字未變；`recording` project 的 `use` 不含 `storageState`
- **驗收**：tasks.md 指令驗收的 diff 閱讀紀錄

### Requirement: 站內導覽 API 一律經 @/i18n/navigation

前端原始碼 SHALL NOT 直接匯入 `next/link`，也 SHALL NOT 從 `next/navigation` 匯入 `useRouter`、`usePathname`、`redirect`、`permanentRedirect`；一律改用 `nextjs-pickball/i18n/navigation.ts` 的同名 API。`notFound`、`useSearchParams`、`useParams` 等與語系無關者不在此限。規則 MUST 由 `nextjs-pickball/eslint.config.mjs` 的 `no-restricted-imports`（`error`）強制，訊息指出改用 `@/i18n/navigation`；只豁免測試檔（`**/*.test.ts(x)`）與 `nextjs-pickball/tests/**`。唯一例外：`ReloadOnPathnameChange.tsx` 的 `usePathname`，MUST 以行內 disable 註解寫明理由。

#### Scenario: 直接匯入 next/link 會被 lint 擋下

- **WHEN** 以 ESLint 檢查一段內容為 `import Link from "next/link";` 的原始碼（以 `--stdin --stdin-filename components/Probe.tsx` 餵入）
- **THEN** 回報 1 個 `no-restricted-imports` error，訊息含 `@/i18n/navigation`；改成 `import { notFound } from "next/navigation";` 則 0 error
- **驗收**：tasks.md 指令驗收 C12 紀錄

#### Scenario: 產品原始碼沒有直接匯入

- **WHEN** 在 `nextjs-pickball/{app,components,hooks,lib}` 的非測試檔中搜尋 `from "next/link"` 與從 `next/navigation` 匯入 `useRouter`／`usePathname`／`redirect`
- **THEN** 唯一命中為 `components/layout/ReloadOnPathnameChange.tsx` 的 `usePathname`，其上一行為帶理由的 `eslint-disable-next-line no-restricted-imports`；`pnpm --filter ./nextjs-pickball lint` 為 0 error
- **驗收**：tasks.md 指令驗收 C3 紀錄（`i18n-launch`）

### Requirement: 單元測試的翻譯替身

`nextjs-pickball/tests/setup.ts` MUST 全域 `vi.mock("next-intl")`：以 `importOriginal()` 取得原模組，`useTranslations`、`useLocale`、`useFormatter`、`useMessages` 改由原模組的 `createTranslator`／`createFormatter` 搭配真實的 `messages/<語系>.json` 實作，`NextIntlClientProvider` 換成透明外框，其餘沿用原模組。語系預設 `zh-TW`；`nextjs-pickball/tests/i18n-mock.ts` 匯出 `setTestLocale(locale)`，`afterEach` 自動還原。`tests/i18n-mock.ts` SHALL NOT 匯入 `"next-intl"`（會循環等待使 vitest 卡住），所需函式由 mock factory 傳入。

#### Scenario: 未指定語系時以 zh-TW 文案渲染

- **GIVEN** 一個以 `useTranslations("notFound")` 渲染 `title` 的測試元件，且測試未呼叫 `setTestLocale`
- **WHEN** 渲染該元件
- **THEN** 畫面文字等於 `messages/zh-TW.json` 的 `notFound.title`；`useLocale()` 回傳 `zh-TW`
- **驗收**：`nextjs-pickball/tests/i18n-mock.test.tsx`，it 名稱「未指定語系時 useTranslations 以 zh-TW 文案渲染」

#### Scenario: setTestLocale 切換語系並於測試後還原

- **GIVEN** 第一個測試呼叫 `setTestLocale("en")` 後渲染同一元件
- **WHEN** 第二個測試未呼叫 `setTestLocale` 再渲染一次
- **THEN** 第一個測試的文字等於 `messages/en.json` 的 `notFound.title`、`useLocale()` 為 `en`；第二個測試回到 zh-TW 文案
- **驗收**：`nextjs-pickball/tests/i18n-mock.test.tsx`，it 名稱「setTestLocale 切換為 en 後以英文文案渲染」與「下一個測試自動還原為 zh-TW」

### Requirement: 導覽 API 的測試替身

`nextjs-pickball/tests/setup.ts` MUST 全域 `vi.mock("@/i18n/navigation")`，把 `Link`、`usePathname`、`useRouter`、`redirect` 轉接回 `next/link`／`next/navigation`，讓既有測試對 `next/navigation` 的 `vi.mock` 照樣生效；`getPathname` 依 `routing` 設定計算網址（優先沿用原模組；L1 因原模組無法在部分 mock 下載入而採 design 的備案自行計算，見 design Open Questions「B 組實作紀錄」）。需要驗證真實 next-intl 導覽行為的測試（如 `nextjs-pickball/i18n/navigation.test.tsx`）MUST 在檔內以 `vi.unmock` 解除替身。

#### Scenario: 既有元件測試零修改

- **WHEN** 元件改用 `useTranslations` 與 `@/i18n/navigation` 後執行前端全套單元測試
- **THEN** 全綠，且相對 `main` 的既有測試檔變動只限 design.md「既有測試檔變動清單」列出者
- **驗收**：tasks.md 指令驗收 C3、C9 紀錄

#### Scenario: 替身下的 getPathname 依語系計算網址

- **GIVEN** 測試語系為 `en`
- **WHEN** 以 `{ href: "/login", locale: "en" }` 與 `{ href: "/", locale: "zh-TW" }` 呼叫替身下的 `getPathname`
- **THEN** 依序回傳 `/en/login` 與 `/`
- **驗收**：`nextjs-pickball/tests/i18n-mock.test.tsx`，it 名稱「替身下的 getPathname 依語系計算網址」

### Requirement: 英文 E2E 以 i18n project 執行

語系路由與英文介面的 E2E spec SHALL 放在 `nextjs-pickball/tests/e2e/i18n/`，只由第八個 Playwright project 執行：`name: "i18n"`、`testDir: "./tests/e2e/i18n"`、`use: { ...devices["Desktop Chrome"] }`，SHALL NOT 設定 `storageState`。既有七個 project 與 `webServer` 設定 SHALL NOT 修改。理由：英文版驗的是語系路由與翻譯是否接上，與瀏覽器引擎無關，放進五個瀏覽器 project 會讓測試數乘以五。需要假攝影機的英文情境放在既有 `tests/e2e/recording/`，需要登入態的放在 `tests/e2e/user-data/`；涉及 navbar 版面與切換鈕導覽（瀏覽器引擎相關）的中文頁情境放在 `tests/e2e/specs/`。

#### Scenario: 英文 spec 只在 i18n project 執行

- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --list`
- **THEN** `tests/e2e/i18n/` 下的 test 只出現在 `[i18n]`；`[i18n]` 沒有其他目錄的 test；change `i18n-launch` 相對於其開工前，chromium、firefox、webkit、mobile-chrome、mobile-safari 各只多出 `navbar-locale-switcher.spec.ts` 的 test，recording 只多出 `i18n-locale-switch.spec.ts`，user-data 只多出 `locale-switch.spec.ts`
- **驗收**：tasks.md 指令驗收 C4 紀錄（`i18n-launch`）

#### Scenario: 既有 project 設定不變

- **WHEN** 檢查 `nextjs-pickball/playwright.config.ts` 相對於本 change 前的差異
- **THEN** 無任何差異
- **驗收**：tasks.md 指令驗收 C5 紀錄（`i18n-launch`）

### Requirement: server 端翻譯 API 的測試替身

`nextjs-pickball/tests/setup.ts` MUST 全域 `vi.mock("next-intl/server")`：`getTranslations` 接受 `namespace` 字串或 `{ locale, namespace }` 兩種呼叫方式，以真實 `createTranslator` 與 `messages/<語系>.json` 實作（未指定 `locale` 時用目前測試語系）；`getLocale` 回傳目前測試語系；`getMessages` 回傳該語系的翻譯；`setRequestLocale` 不做事；其餘沿用原模組。工廠函式放在 `nextjs-pickball/tests/i18n-mock.ts`，該檔仍 SHALL NOT 匯入 `"next-intl"`，`createTranslator` 由 setup 的 factory 傳入。

#### Scenario: server 替身依語系回傳翻譯

- **WHEN** 呼叫 `getTranslations({ locale: "en", namespace: "notFound" })` 與 `getTranslations("notFound")`（測試語系為預設），並在 `setTestLocale("en")` 後呼叫 `getLocale()`
- **THEN** 前兩者的 `t("title")` 依序等於 `en.json` 與 `zh-TW.json` 的 `notFound.title`；`getLocale()` 回傳 `en`
- **驗收**：`nextjs-pickball/tests/i18n-server-mock.test.ts`，it 名稱「server 替身的 getTranslations 依指定語系回傳翻譯」與「server 替身的 getLocale 回傳目前的測試語系」

### Requirement: 翻譯替身遇缺少的翻譯即失敗

單元測試的翻譯替身（`useTranslations` 與 server 替身的 `getTranslations`）MUST 以 `onError` 把 next-intl 回報的錯誤直接丟出：缺少 key（`MISSING_MESSAGE`）與缺少 ICU 參數（`FORMATTING_ERROR`）時測試立即失敗，SHALL NOT 只印 console 後以 key 路徑代替文案。`t.has` 不受影響。

#### Scenario: 缺少 key 或參數時丟錯

- **WHEN** 以替身的 `useTranslations("notFound")` 取得的 `t` 呼叫不存在的 key；以 `getTranslations("health")` 取得的 `t` 呼叫 `t("service")` 而不傳 `service` 參數
- **THEN** 兩次呼叫都丟出錯誤；`t.has("title")` 為 `true`、`t.has("noSuchKey")` 為 `false` 且不丟錯
- **驗收**：`nextjs-pickball/tests/i18n-server-mock.test.ts`，it 名稱「替身的翻譯函式在缺少 key 或 ICU 參數時丟出錯誤」

### Requirement: 既有測試的中文比對來源

非 React 模組改為回傳翻譯 key 後，既有測試（單元與 E2E）原本自該模組匯入的中文常數 MUST 改自 `nextjs-pickball/tests/zh-text/<模組檔名>.ts` 匯入（撞名時放在以領域命名的子目錄）：該檔以**同名**匯出、值讀自 `messages/zh-TW.json`（需要時經該模組的 key 函式對應），讓既有測試只改匯入來源、斷言不變。`tests/zh-text/**` 只供測試使用，產品程式碼 SHALL NOT 匯入。本 change 的第一個檔案為 `tests/zh-text/sync-status.ts`（`syncStatusMessage`、`DATA_PENDING_MESSAGE`、`LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE`）。

#### Scenario: 中文對照常數與搬移前逐字相同

- **WHEN** 執行 `nextjs-pickball/lib/sync/sync-status.test.ts`（中文常數改自 `tests/zh-text/sync-status.ts` 匯入）
- **THEN** 八種狀態的中文文案、「正在載入資料…」、「先用這台裝置的資料」與本機提示全文皆與搬移前逐字相同
- **驗收**：`nextjs-pickball/lib/sync/sync-status.test.ts`，it 名稱「local、synced、saving 不顯示提示，其餘狀態各有固定文案」與「unavailable 取代內容，按鈕與本機提示文案為固定值」

#### Scenario: 產品程式碼不匯入中文對照檔

- **WHEN** 在 `nextjs-pickball/{app,components,hooks,lib,i18n,data}` 的非測試檔搜尋 `tests/zh-text`
- **THEN** 沒有任何命中
- **驗收**：tasks.md 指令驗收 C12 紀錄

### Requirement: 部署前檢查清單涵蓋英文版

root `README.md`「部署前手動檢查清單」第 7 步（`preview`）SHALL 寫明要確認 `/` 與 `/en` 皆回 200；第 8 步 SHALL 在部署順序之外寫明 push 後的確認：`nextjs-pickball` 的 deploy log 出現 `Populating Workers static assets...`，且正式站 `/` 與 `/en` 皆回 200。理由：兩語系首頁都是預先產生的頁面，`/` 經中間件改寫到 `/zh-TW`、`/en` 不改寫直接對應，各驗一條路徑（中間件沒生效時只有 `/` 404）；部署若沒經 OpenNext 填入靜態資產快取，兩語系的預產頁全部 404，而 CF Dashboard 的 deploy 設定在本機驗不出來。清單仍為八步，順序不變。

#### Scenario: 檢查清單寫明兩個語系的確認

- **WHEN** 閱讀 root `README.md` 的「部署前手動檢查清單」
- **THEN** 第 7 步含「`/`、`/en` 皆 200」；第 8 步含 `Populating Workers static assets...` 與正式站 `/`、`/en` 200 的確認；步驟數仍為 8
- **驗收**：tasks.md 指令驗收 C7 紀錄

### Requirement: 多語系的開發慣例記載於 CLAUDE.md

root `CLAUDE.md` SHALL 有一節「新增使用者可見文案」：文案進 `nextjs-pickball/messages/zh-TW.json` 與 `en.json` 的同一個 key、元件以 next-intl 取用、單元測試以翻譯替身（`setTestLocale`）、E2E 以匯入 `messages/*.json` 取文案、不得新增 `hardcoded-han-allowlist.ts` 項目、英文用語依術語表（寫明位置：`docs/i18n-runbook-l1-l9.md`「術語表」）；結構圖 SHALL 列出 `nextjs-pickball/messages/`、`nextjs-pickball/i18n/`、`nextjs-pickball/middleware.ts`。`nextjs-pickball/CLAUDE.md` 的多語系段 SHALL 反映上線後狀態：`/en` 可被索引、語系切換鈕、允許清單最終狀態、`ReloadOnPathnameChange` 的導覽 API 例外、各頁 metadata 不得回傳 `openGraph`。

#### Scenario: CLAUDE.md 記載上線後的多語系慣例

- **WHEN** 閱讀 root `CLAUDE.md` 與 `nextjs-pickball/CLAUDE.md`
- **THEN** root 有「新增使用者可見文案」一節且含上述五點；結構圖含三個路徑；`nextjs-pickball/CLAUDE.md` 不再出現「上線前」「noindex」對 `/en` 的描述，且含上述五項上線後狀態
- **驗收**：tasks.md 指令驗收 C8 紀錄

### Requirement: E2E 測試的等待上限須涵蓋實際負載

下列在正常負載（load < 20）的合併前 gate 跨多次重現、與產品行為無關的 E2E 計時假失敗，SHALL 只在該 test、該斷言或該請求層級處理，不改全域設定：

- 單一 test 依序導覽多個頁面、整組執行時實測接近 Playwright 預設 30 秒上限者，SHALL 在 test 開頭以 `test.setTimeout` 自訂上限（`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts` 的各頁 metadata test 為 240 秒）。
- 實測曾因冷編譯超過 5 秒預設而失敗的網址斷言 SHALL 帶明確逾時（`nextjs-pickball/tests/e2e/specs/tour.spec.ts` 首頁 CTA 導向 `/tour` 為 15 秒）。
- `expectedUserHeaders()` 的 `GET /api/session` SHALL 帶 `maxRetries: 1`：只對 `ECONNRESET` 重試一次；其他錯誤與非 2xx 回應照常失敗，SHALL NOT 另寫重試迴圈。

#### Scenario: 多頁 metadata test 在整組 i18n project 執行下通過

- **GIVEN** 已預熱的 dev server
- **WHEN** coordinator 於合併前 gate 以 `--project=i18n` 整組連跑兩次
- **THEN** 兩次皆全數通過，test「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」沒有逾時
- **驗收**：tasks.md 合併前 gate 紀錄

#### Scenario: 首頁 CTA 導向 /tour 在 WebKit 分片執行下通過

- **GIVEN** 已預熱的 dev server
- **WHEN** coordinator 於合併前 gate 以 `--project=webkit --shard=3/3` 連跑兩次
- **THEN** 兩次皆全數通過，test「首頁有 CTA 並能導向 /tour」沒有在網址斷言逾時
- **驗收**：tasks.md 合併前 gate 紀錄

#### Scenario: session 請求只對 ECONNRESET 重試

- **WHEN** 檢查 `nextjs-pickball/tests/e2e/helpers/user-data.ts` 的 `expectedUserHeaders()`
- **THEN** `request.get("/api/session")` 帶 `maxRetries: 1`，函式內沒有其他 try／catch 或重試迴圈，非 2xx 與無 user 仍 throw；合併前 gate 的 user-data project 全數通過
- **驗收**：tasks.md 指令驗收與合併前 gate 紀錄

### Requirement: 單元測試不依賴作業系統的路徑分隔符

測試以 `node:path` 組出的路徑（`join`、`relative`、`resolve` 等的回傳值），若要與字串字面量、以 `/` 分隔的前綴或 regex 比對，SHALL 先把分隔符正規化為 `/` 再比對；SHALL NOT 改把期望值寫成依平台組出的路徑。只用來讀檔、或只出現在失敗訊息中的路徑不在此限。

`nextjs-pickball/components/guide/client-data-imports.test.ts` 列出的掃描檔路徑與換算後的匯入路徑 SHALL 以 `/` 分隔，使「目錄列例外」的比對與「以相對路徑匯入指南資料模組」的判定，在 Windows 與 macOS 上結果相同。

#### Scenario: 指南資料匯入守門在 Windows 上通過

- **GIVEN** Windows 開發機，repo 以 LF 取出
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball test --run components/guide/client-data-imports.test.ts`
- **THEN** 測試通過，違規清單恰為 `components/guide/TocBar.tsx` 匯入 `@/data/guide/tocItems` 與 `@/data/guide/tocItems.en` 兩筆
- **驗收**：`nextjs-pickball/components/guide/client-data-imports.test.ts`，it 名稱「client 元件不匯入指南資料模組（目錄列除外）」

#### Scenario: 路徑換算結果以正斜線分隔

- **WHEN** 檢查 `nextjs-pickball/components/guide/client-data-imports.test.ts` 列出掃描檔與換算相對路徑匯入的兩處
- **THEN** 兩處的回傳值在 Windows 上也不含 `\`；相對路徑指向指南資料目錄時，以 `data/guide/` 前綴判定為違規
- **驗收**：程式碼審查（Stage 1、Stage 2 逐行核對）

#### Scenario: 前端單元測試在 Windows 上全數通過

- **GIVEN** Windows 開發機，repo 以 LF 取出
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball test --run`
- **THEN** 0 failed，測試檔數與測試數與修改前相同
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 後端測試的逾時上限須涵蓋較慢的開發機

`hono-pickball/vitest.config.ts` 的 `test.testTimeout` SHALL 為 30 秒（`30_000`）。理由：在 workerd 中逐路由驗證的 it，在四核筆電（i5-8300H）閒置時最慢約 5.3 秒，有其他負載時更慢；vitest 預設的 5 秒會造成與產品行為無關的逾時失敗。

逾時上限 SHALL 只在設定層設定一次：
- `hono-pickball/test/**` SHALL NOT 以 `vi.setConfig` 或 it 的逾時參數另設上限。
- SHALL NOT 為了縮短耗時而拆分或改名既有 it。

`hookTimeout` 維持 vitest 預設。後端測試沒有 `beforeAll`、`beforeEach`、`afterAll`、`afterEach`；`setupFiles` 指定的 `test/apply-migrations.ts` 是以模組匯入執行，不受 `hookTimeout` 約束。

#### Scenario: 後端單元測試在較慢的開發機上連跑兩次全數通過

- **GIVEN** Windows 開發機（i5-8300H 四核），本 repo 沒有其他重負載指令同時執行
- **WHEN** 以 `pnpm test:api --run --reporter=verbose` 前景連跑兩次；若某次因 pool 啟動失敗（如 `bad port`）使測試檔整檔未執行，該次不計入，照實記錄後補跑；未計入的那一次，已執行的測試仍須 0 failed、沒有 `Test timed out`
- **THEN** 計入的兩次皆 29 個測試檔全數執行、0 failed，沒有任何 it 因逾時失敗，測試檔數與測試數與修改前相同
- **驗收**：tasks.md 指令驗收紀錄（記錄每一次的 Duration 與最慢 it 的耗時，含未計入的那一次）

#### Scenario: 逾時上限只在設定層設定一次

- **WHEN** 執行 `git grep -n -E "testTimeout|hookTimeout|setConfig" -- hono-pickball/vitest.config.ts hono-pickball/test`
- **THEN** 恰一筆命中，為 `hono-pickball/vitest.config.ts` 的 `testTimeout: 30_000`；`hono-pickball/test/` 沒有任何命中
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 核心套件測試的逾時上限與後端一致

`packages/pickball-core/vitest.config.ts` 的 `test.testTimeout` SHALL 為 30 秒（`30_000`），與後端相同。理由：`test/module-boundary.test.ts` 在單一 it 內逐一動態匯入全部核心模組；2026-12-10 在四核筆電（i5-8300H）外部負載 100% 時，該 it 耗時 9615 ms，超過 vitest 預設的 5 秒而逾時失敗，與產品行為無關。

逾時上限 SHALL 只在設定層設定一次：
- `packages/pickball-core/test/**` SHALL NOT 以 `vi.setConfig` 或 it 的逾時參數另設上限。
- SHALL NOT 為了縮短耗時而拆分或改名既有 it。

#### Scenario: 核心套件單元測試全數通過

- **GIVEN** Windows 開發機（i5-8300H 四核）
- **WHEN** 執行 `pnpm --filter ./packages/pickball-core test --run`
- **THEN** 13 個測試檔、36 個測試全數通過，0 failed，沒有任何 it 因逾時失敗
- **驗收**：tasks.md 指令驗收紀錄（記錄最慢 it 的耗時與當下 CPU 負載）

#### Scenario: 核心套件的逾時上限只在設定層設定一次

- **WHEN** 執行 `git grep -n -E "testTimeout|hookTimeout|setConfig" -- packages/pickball-core/vitest.config.ts packages/pickball-core/test`
- **THEN** 恰一筆命中，為 `packages/pickball-core/vitest.config.ts` 的 `testTimeout: 30_000`；`packages/pickball-core/test/` 沒有任何命中
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: repo 內的文字檔一律以 LF 取出

repo root SHALL 有 `.gitattributes`，以 `* text=auto eol=lf` 讓 git 判定為文字的檔案，不論作業系統與 `core.autocrlf` 設定，都以 LF 取出、以 LF 存入 index。圖片與字型副檔名 SHALL 標為 `binary`。

讀原始碼的守門測試（剝註解、逐行比對等）因此只需處理 LF，SHALL NOT 各自改寫成容忍 CRLF。加入 `.gitattributes` SHALL NOT 改動 index 內任何既有檔案的內容。

#### Scenario: 新的 Windows clone 以 LF 取出

- **GIVEN** clone 時 `core.autocrlf=true`（Git for Windows 系統層的安裝預設）
- **WHEN** 以 `git clone -c core.autocrlf=true` 把含 `.gitattributes` 的分支 clone 到 repo 外的暫存目錄
- **THEN** 該 clone 的 `git ls-files --eol` 沒有任何 `w/crlf`
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 既有的 CRLF 工作樹重新取出一次後改為 LF

- **GIVEN** 在加入 `.gitattributes` 之前以 `core.autocrlf=true` 取出的 clone，工作樹有 `w/crlf` 的檔案
- **WHEN** 切到含 `.gitattributes` 的 commit，在工作樹乾淨時執行 `git rm -r --cached -q .` 與 `git reset --hard`
- **THEN** 該 clone 的 `git ls-files --eol` 沒有任何 `w/crlf`
- **驗收**：tasks.md 指令驗收紀錄（只在 repo 外的暫存 clone 執行）

#### Scenario: 加入 .gitattributes 不改動既有檔案

- **WHEN** 加入 `.gitattributes` 後執行 `git add --renormalize .`
- **THEN** `git status --porcelain` 除了 `.gitattributes` 本身沒有任何變動
- **AND** `git ls-files --eol` 中不是 `i/lf w/lf` 的項目與加入前相同
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: Windows 開發環境的注意事項記載於 CLAUDE.md

root `CLAUDE.md`「執行環境注意」SHALL 記載 Windows 開發機的下列注意事項，且只寫已驗證的事實：
- 換行由 `.gitattributes` 固定為 LF，並附既有 CRLF 工作樹的一次性重新取出步驟。
- pnpm 指令須在 repo 內執行。
- 後端測試在較慢機器上的耗時，以及它與 `testTimeout` 的關係。
- 以 `node:path` 組出的路徑在比對前須正規化分隔符。
- 後端測試偶發 `bad port` 錯誤的成因、判斷方式與處置。
- 測試工具以子程序執行 pnpm 在 Windows 上的限制與替代作法。

`hono-pickball/CLAUDE.md`「測試慣例」SHALL 記載 `testTimeout` 的取值與理由、不在個別測試檔另設逾時的規則，以及 `hookTimeout` 維持預設的理由。`packages/pickball-core/CLAUDE.md`「測試」SHALL 記載 `testTimeout` 為 30 秒，以及不在個別測試檔另設逾時的規則。

#### Scenario: CLAUDE.md 記載 Windows 注意事項與後端逾時規則

- **WHEN** 閱讀 root `CLAUDE.md`「執行環境注意」、`hono-pickball/CLAUDE.md`「測試慣例」與 `packages/pickball-core/CLAUDE.md`「測試」
- **THEN** 第一份有上述六點；第二份有 `testTimeout` 30 秒的理由、不得逐檔另設逾時的規則與 `hookTimeout` 維持預設的理由；第三份有 `testTimeout` 30 秒與不得逐檔另設逾時的規則
- **驗收**：Stage 1 Reviewer 逐點核對，並以 `git grep -n "testTimeout" -- CLAUDE.md hono-pickball/CLAUDE.md packages/pickball-core/CLAUDE.md` 確認三檔皆有命中

### Requirement: 測試工具啟動子程序的方式須可在 Windows 執行

seed 腳本與 E2E helper 以子程序執行 wrangler 或 Node 腳本時，SHALL 以 `execFileSync(process.execPath, [<JS 進入點>, ...參數])` 啟動，工作目錄為 `hono-pickball`，SQL 與路徑只放在參數陣列。SHALL NOT 以 `pnpm` 為執行檔名（Windows 不經 shell 只找 `.exe`，Volta 的 shim 又會把自身目錄從子程序 PATH 移除），也 SHALL NOT 用 `shell: true` 或 `execSync`。

適用 `hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/test-account.ts`（參數同 `package.json` 的 `db:migrate:local`、`db:seed:local`）與 `nextjs-pickball/tests/e2e/helpers/user-data.ts`。

#### Scenario: E2E 的 globalSetup 在 Windows 上完成 migration 與 seed

- **GIVEN** Windows 開發機，`hono-pickball/.dev.vars` 齊備，前後端 dev server 已在 `:3005`／`:8787` 執行
- **WHEN** 執行 `PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=chromium --reporter=line tests/e2e/specs/api-health.spec.ts`
- **THEN** globalSetup 完成，沒有 `spawnSync … ENOENT`，指令 exit 0
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 清空測試帳號資料的 helper 在 Windows 上可執行

- **GIVEN** 同上
- **WHEN** 執行 `PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=user-data --reporter=line tests/e2e/user-data/scoreboard-sync.spec.ts -g "清空使用者資料後仍為登入態且雲端為初始比分"`
- **THEN** 該 test passed（`beforeEach` 與 test 本體各呼叫一次 `clearTestAccountUserData()`），指令 exit 0
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 子程序不經 pnpm 與 shell 啟動

- **WHEN** 執行 `git grep -n -E '"pnpm"|shell:|execSync\(' -- hono-pickball/scripts nextjs-pickball/tests/e2e/helpers`
- **THEN** 沒有任何命中；三個檔案內每一個 `execFileSync` 的第一個參數皆為 `process.execPath`，wrangler 的進入點為 `hono-pickball/node_modules/wrangler/bin/wrangler.js`
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: Windows 上執行 E2E 的注意事項記載於 CLAUDE.md

root `CLAUDE.md`「執行環境注意」的「Windows 開發機」條目 SHALL 有一點「E2E」，只寫已驗證的事實，記載下列五項：
- 四核機器上 Playwright 預設 workers（邏輯核心數的一半）太多而大量逾時，以 `--workers=2` 執行。
- Playwright 附的 Windows 版 WebKit 在 client 端換頁時 renderer crash：列出在 `webkit`、`mobile-safari` 兩個 project 為已知失敗的 5 個測試，註明不是產品錯誤、macOS 不受影響、不得為此改產品或測試。
- 請求不存在的網址後 `next dev` 持續吃 CPU（註明是否只發生在 Windows 尚未驗證），所以請求不存在網址的測試排到最後以 `--workers=1` 跑，跑過後下一輪前先重啟 dev server，強制結束後重啟前清 `.next`。
- 非互動執行設 `PLAYWRIGHT_HTML_OPEN=never`。
- globalSetup 的 seed 偶發 `fetch failed`，重跑即可。

#### Scenario: CLAUDE.md 記載 Windows 上執行 E2E 的注意事項

- **WHEN** 閱讀 root `CLAUDE.md`「執行環境注意」的「Windows 開發機」條目
- **THEN** 有「E2E」一點，含上述五項；WebKit 的 5 個已知失敗以檔名與行號列出
- **驗收**：Reviewer 逐項核對，並以 `git grep -n -E "workers=2|mobile-safari|PLAYWRIGHT_HTML_OPEN=never|\.next" -- CLAUDE.md` 確認四個字樣皆有命中

### Requirement: pnpm preflight 依部署前檢查清單的順序執行檢查

root `package.json` SHALL 提供 `preflight` script，執行 root `scripts/preflight.mjs`（Node 腳本，不用 shell script，Windows 與 macOS 皆可執行）。腳本依 README「部署前手動檢查清單」的編號依序執行：預設 SHALL 只執行第 1～5 步；帶 `--full` 時 SHALL 執行第 1～7 步。每一步執行的指令 SHALL 與 README 該步的指令逐字相同。第 8 步 SHALL 維持人工，腳本不執行。

`--help`、`-h` SHALL 印出用法並以 0 結束。其他選項或任何位置參數 SHALL 印出錯誤與用法、不執行任何步驟並以 2 結束。腳本 SHALL NOT 提供跳過步驟或只跑部分步驟的選項。

#### Scenario: 預設只執行清單第 1～5 步

- **WHEN** 不帶參數執行 `pnpm preflight`
- **THEN** 步驟依序為第 1～5 步：`pnpm lint`、`pnpm -r exec tsc --noEmit`、`pnpm --filter ./nextjs-pickball test --run`、`pnpm --filter ./packages/pickball-core test --run`、`pnpm test:api --run`
- **驗收**：`scripts/preflight-steps.test.mjs`，it「未帶參數時為預設模式」「預設模式依序為清單第 1～5 步」

#### Scenario: 帶 --full 時執行清單第 1～7 步

- **WHEN** 執行 `pnpm preflight --full`
- **THEN** 步驟依序為第 1～7 步，第 6 步為 `pnpm test:e2e`，第 7 步為 `pnpm --filter ./nextjs-pickball preview` 且以 preview 步驟的方式確認
- **驗收**：`scripts/preflight-steps.test.mjs`，it「--full 開啟完整模式」「完整模式依序為清單第 1～7 步且第 7 步為 preview」

#### Scenario: 腳本的步驟與 README 清單逐字一致

- **WHEN** 取出 root `README.md`「部署前手動檢查清單」程式碼區塊中標有 `# N.` 的每一行指令
- **THEN** 其編號與指令和完整模式的步驟逐一相同，數量為 7
- **驗收**：`scripts/preflight-steps.test.mjs`，it「步驟指令與 README 部署前手動檢查清單逐字一致」

#### Scenario: --help 印出用法且不執行任何步驟

- **WHEN** 參數為 `--help` 或 `-h`
- **THEN** 解析結果為顯示用法；於 repo root 執行 `pnpm preflight --help` 只印出用法，不執行任何步驟，結束碼為 0
- **驗收**：`scripts/preflight-steps.test.mjs`，it「--help 與 -h 要求顯示用法」；tasks.md 指令驗收紀錄

#### Scenario: 未知參數不執行任何步驟

- **WHEN** 參數含 `--full`、`--help`、`-h` 以外的選項，或含任何位置參數
- **THEN** 解析結果為錯誤；於 repo root 執行 `pnpm preflight --bogus` 印出錯誤與用法，不執行任何步驟，結束碼為 2
- **驗收**：`scripts/preflight-steps.test.mjs`，it「未知選項或多餘參數回傳錯誤」；tasks.md 指令驗收紀錄

### Requirement: pnpm preflight 第一個失敗即停止並印出摘要

腳本 SHALL 一次只執行一步：開始前印出編號、名稱與指令，子程序的輸出 SHALL 直接串流到終端機，結束後印出結果與耗時。任一步結束碼非 0 或無法啟動時 SHALL 立即停止，其後步驟不執行。

結束時 SHALL 印出摘要：每一步的狀態（通過、失敗、中斷、未執行）與耗時、失敗或中斷的步驟、總耗時。結束碼：全部通過為 0，有步驟失敗為 1，以 Ctrl+C 中斷為 130；中斷時 SHALL 等目前的子程序結束後再印摘要。腳本 SHALL NOT 設定 `CI` 環境變數（它會改變 Playwright 是否重用既有 server）。

#### Scenario: 全部通過時以 0 結束

- **WHEN** 每一步的執行結果皆為成功
- **THEN** 每一步的狀態為通過且記錄耗時，結束碼為 0
- **驗收**：`scripts/preflight-run.test.mjs`，it「全部通過時每步記錄耗時且結束碼為 0」

#### Scenario: 第一個失敗即停止

- **WHEN** 第 3 步的結束碼非 0
- **THEN** 第 4、5 步不被執行、狀態為未執行，結束碼為 1
- **驗收**：`scripts/preflight-run.test.mjs`，it「第一個失敗即停止，其後步驟記為未執行」

#### Scenario: 無法啟動的步驟記為失敗

- **WHEN** 執行某一步時無法啟動子程序（執行函式拋出錯誤）
- **THEN** 該步狀態為失敗並附錯誤訊息，其後步驟不執行，結束碼為 1
- **驗收**：`scripts/preflight-run.test.mjs`，it「執行器拋錯時該步記為失敗並停止」

#### Scenario: 以 Ctrl+C 中斷時以 130 結束

- **WHEN** 某一步執行期間被使用者中斷
- **THEN** 該步狀態為中斷，其後步驟不執行，結束碼為 130
- **驗收**：`scripts/preflight-run.test.mjs`，it「中斷時停止並以 130 結束」

#### Scenario: 摘要列出各步狀態、耗時與總耗時

- **WHEN** 依執行結果產生摘要
- **THEN** 摘要逐步列出編號、名稱、狀態與耗時，標出失敗或中斷的步驟並列出總耗時；耗時未滿一分鐘以秒表示（如 `12.3s`），一分鐘以上以分與秒表示（如 `4m 05s`）
- **驗收**：`scripts/preflight-run.test.mjs`，it「摘要列出各步狀態與耗時、失敗步驟與總耗時」「耗時未滿一分鐘顯示秒數，一分鐘以上顯示分與秒」

#### Scenario: 子程序的非 0 結束碼判定為失敗

- **WHEN** 以 `scripts/preflight-process.mjs` 匯出的 `runCommand` 實際執行 `exit 3`
- **THEN** 回傳結果為失敗且結束碼為 3（Windows 與其他平台皆同）
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 預設模式在開發機上實跑通過

- **GIVEN** 沒有其他重負載指令同時執行
- **WHEN** 於 repo root 執行 `pnpm preflight`
- **THEN** 第 1～5 步依序通過，摘要列出五步的耗時與總耗時，結束碼為 0
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: pnpm preflight 的 preview 步驟確認兩語系首頁屬於本專案

第 7 步 SHALL 由腳本啟動該步指令，從其輸出取得 `Ready on <網址>` 的實際網址（不假設埠號），再以不跟隨轉址的請求取得 `/` 與 `/en`。兩者 SHALL 皆回 200，且本文 SHALL 含該語系 `nextjs-pickball/messages/<語系>.json` 的 `site.metaTitle`（HTML 跳脫後比對）；不含時視為打到別的服務，判定失敗。等待就緒逾時或子程序先結束，皆判定失敗。

不論成敗，腳本 SHALL 結束自己啟動的那個 process 及其子程序（Windows 以 `taskkill /T` 指定 PID，其他平台結束其 process group），並確認該網址不再回應。SHALL NOT 以名稱或埠號尋找並結束任何 process。

#### Scenario: 從 preview 輸出取得實際網址

- **WHEN** preview 的輸出含 `Ready on http://localhost:8788`（可能夾帶 ANSI 色碼）
- **THEN** 取得的網址為 `http://localhost:8788`；輸出不含 `Ready on` 時取得結果為無
- **驗收**：`scripts/preflight-preview.test.mjs`，it「從 preview 輸出取出 Ready on 網址並忽略色碼」「輸出沒有 Ready on 時回傳 null」

#### Scenario: 200 且含該語系網站標題時通過

- **WHEN** `/` 回 200 且本文含 `zh-TW.json` 的 `site.metaTitle`，`/en` 回 200 且本文含 `en.json` 的 `site.metaTitle`
- **THEN** 兩者皆判定通過；標題含 `&`、`<`、`>`、`"`、`'` 時以 HTML 跳脫後的字串比對
- **驗收**：`scripts/preflight-preview.test.mjs`，it「200 且含該語系網站標題時通過」「網站標題以 HTML 跳脫後比對」

#### Scenario: 本文不含本專案標題時判定失敗

- **WHEN** 回應為 200，但本文不含該語系的 `site.metaTitle`
- **THEN** 判定失敗，原因指出回應不屬於本專案
- **驗收**：`scripts/preflight-preview.test.mjs`，it「200 但不含該語系網站標題時判定不是本專案」

#### Scenario: 非 200 時判定失敗

- **WHEN** 回應狀態碼不是 200（含 3xx 轉址）
- **THEN** 判定失敗，原因含路徑與實際狀態碼
- **驗收**：`scripts/preflight-preview.test.mjs`，it「非 200 時失敗並附狀態碼」

#### Scenario: 完整模式結束後不留下 preview 程序

- **WHEN** coordinator 於合併前執行 `pnpm preflight --full` 並結束
- **THEN** 第 7 步印出的網址已不再回應，`netstat -ano` 在該埠沒有 LISTENING，腳本印出的 preview PID 已不存在
- **驗收**：tasks.md 合併前 gate 紀錄

### Requirement: root 工具腳本的純邏輯以 node:test 測試且不新增相依

`scripts/preflight-lib.mjs` SHALL 收納不碰子程序、網路、檔案與訊號的邏輯：參數解析、步驟清單、README 清單解析、執行編排、摘要與耗時格式、preview 網址與回應判定。執行編排 SHALL 以注入的執行函式與時鐘運作。實際啟動子程序、發請求、讀檔與處理訊號只放在 `scripts/preflight.mjs` 與 `scripts/preflight-process.mjs`。

純邏輯 SHALL 以 Node 內建 `node:test` 測試，測試檔為 `scripts/*.test.mjs`，由 root `test:scripts` script 執行。SHALL NOT 為此新增相依、workspace 或 tsconfig；root `test` 維持 `pnpm -r test`。

#### Scenario: pnpm test:scripts 執行全部工具腳本測試

- **WHEN** 於 repo root 執行 `pnpm test:scripts`
- **THEN** `scripts/` 下三個測試檔皆被執行，`# fail 0`，結束碼為 0
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 純邏輯模組不碰子程序、網路、檔案與訊號

- **WHEN** 執行 `git grep -n -E "node:child_process|node:fs|fetch\(|process\.(on|once|exit|kill|stdout|stderr)" -- scripts/preflight-lib.mjs`
- **THEN** 沒有任何命中
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 不新增相依

- **WHEN** 以 `git diff main -- pnpm-lock.yaml pnpm-workspace.yaml package.json '**/package.json'` 檢查本 change 的分支
- **THEN** lockfile、workspace 設定與各 workspace 的 `package.json` 沒有變動；root `package.json` 只在 `scripts` 多出 `preflight` 與 `test:scripts` 兩行
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 部署前手動檢查清單保留並記載與 pnpm preflight 的對應

README「部署前手動檢查清單」SHALL 保留八步與各步指令，另加一行說明：`pnpm preflight` 依序執行第 1～5 步、`pnpm preflight --full` 執行第 1～7 步、第 8 步仍須人工、腳本是輔助而清單仍是部署關卡。root `CLAUDE.md`「常用指令」表 SHALL 列出 `pnpm preflight`（含 `--full`）與 `pnpm test:scripts`。

本專案仍不使用 CI：SHALL NOT 為 preflight 新增 CI 設定、git hook，或任何會自動觸發它的 script（如 `prepare`、`prepush`）。

#### Scenario: README 保留八步並說明腳本對應

- **WHEN** 以 `git diff main -- README.md` 檢查本 change 的分支
- **THEN** 新增的只有「部署前手動檢查清單」內說明腳本對應的一行文字（與其後一個空行），含 `pnpm preflight` 與 `--full`；沒有刪除或修改任何既有行，程式碼區塊的七行指令與第 8 步原文不變
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: root CLAUDE.md 常用指令表列出新指令

- **WHEN** 閱讀 root `CLAUDE.md`「常用指令」表
- **THEN** 有 `pnpm preflight` 與 `pnpm test:scripts` 兩列，前者寫明預設第 1～5 步、`--full` 第 1～7 步、第一個失敗即停
- **驗收**：tasks.md 指令驗收紀錄（`git diff main -- CLAUDE.md` 只有這兩列）

#### Scenario: 沒有新增 CI 設定或自動觸發的 hook

- **WHEN** 檢查 repo root
- **THEN** `.github/` 與 `.husky/` 不存在，`git config core.hooksPath` 沒有值；root `package.json` 的 `scripts` 恰為既有 10 個加上 `preflight`、`test:scripts`，沒有 `prepare` 或其他生命週期 script
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 看板分享的遠端 migration 與公開端點驗收記載於 README

root `README.md`「正式站上線步驟」第 2 步的驗收 SHALL 更新為列出到含 `matchmaker_live_shares` 的那一個 migration（propose 時預期為 `0005`），並 SHALL 新增部署後的公開看板端點驗收：以 `curl` 對正式站 `POST /api/live-board` 送出格式正確但不存在的分享碼，MUST 回 404、body 為 `{"error":"LIVE_BOARD_UNAVAILABLE"}` 且帶 `cache-control: no-store`；回 500 代表遠端 migration 未套用。遠端 migration 只由使用者手動執行，coding agent SHALL NOT 執行；本 change SHALL NOT 新增任何 CF 側設定（無 rate limit binding、無 WAF 規則）。

#### Scenario: README 記載看板分享的遠端步驟

- **WHEN** 檢查 root `README.md` 的「正式站上線步驟」
- **THEN** 第 2 步的驗收列出到含 `matchmaker_live_shares` 的 migration 編號；另有一步含 `POST`、`/api/live-board`、`LIVE_BOARD_UNAVAILABLE`、`no-store` 與「回 500 代表遠端 migration 未套用」的說明；`git diff main -- hono-pickball/wrangler.jsonc` 為空
- **驗收**：tasks.md 指令驗收 C9 紀錄

### Requirement: 帶雜湊的建置檔以長效快取回應

`nextjs-pickball/public/_headers` SHALL 對 `/_next/static/*` 設定 `Cache-Control: public,max-age=31536000,immutable`，使回訪時不必逐檔重新驗證。長效快取 SHALL NOT 套用到其他路徑：`public/` 的檔案（如 `icon.svg`）檔名不帶雜湊，內容更新後網址不變；HTML 與 API 由 Worker 產生。

規則 SHALL 寫在 `_headers`，不寫在 `next.config.ts` 的 `headers`：Workers 靜態資源在 Worker 之前回應，後者不會套用。dev server 與 E2E 不經過 Workers 靜態資源，實際標頭 MUST 以 `preview` 確認。`nextjs-pickball/CLAUDE.md` 的部署節 SHALL 記載此規則與確認方式。

#### Scenario: 帶雜湊的建置檔設為一年不變

- **WHEN** 讀取 `nextjs-pickball/public/_headers`
- **THEN** `/_next/static/*` 的 `Cache-Control` 為 `public,max-age=31536000,immutable`
- **驗收**：`nextjs-pickball/static-asset-headers.test.ts`，it 名稱「帶雜湊的建置檔設為快取一年且不重新驗證」

#### Scenario: 長效快取不套用到其他路徑

- **WHEN** 列出 `nextjs-pickball/public/_headers` 中所有設定 `Cache-Control` 的規則（不論值為何）
- **THEN** 只有 `/_next/static/*` 一條，值為 `public,max-age=31536000,immutable`
- **驗收**：`nextjs-pickball/static-asset-headers.test.ts`，it 名稱「長效快取只套用到 /_next/static/ 的檔案」

#### Scenario: preview 下只有帶雜湊的檔案為長效快取

- **GIVEN** 已執行 `pnpm --filter ./nextjs-pickball preview`
- **WHEN** 以 `curl` 請求首頁引用的 CSS、JS、woff2，以及 `/icon.svg`、`/`、`/en` 與不存在的 `/_next/static/chunks/does-not-exist.js`
- **THEN** 前三類皆為 200 且 `Cache-Control` 為 `public,max-age=31536000,immutable`；其餘四個的 `Cache-Control` 都不含 `immutable`，且不存在的檔案不是 200；每一個請求都取得 HTTP 狀態行
- **驗收**：tasks.md 指令驗收 C2 紀錄

#### Scenario: CLAUDE.md 記載快取規則與確認方式

- **WHEN** 閱讀 `nextjs-pickball/CLAUDE.md` 的「Cloudflare Workers 部署（OpenNext）」
- **THEN** 有一條寫明 `public/_headers` 只對 `/_next/static/*` 設長效快取、不得擴及 `public/` 其他檔案，並附以 `curl` 在 `preview` 確認的方式
- **驗收**：tasks.md 指令驗收 C4 紀錄

### Requirement: 建置與開發不連線到字型服務

`nextjs-pickball` 的建置與 dev server SHALL NOT 連線到 `fonts.googleapis.com`、`fonts.gstatic.com` 或其他字型服務；字型檔 SHALL 由 `dependencies` 內釘住確切版本的 npm 套件提供，隨 `pnpm install` 取得，或 commit 在 repo 內（目前為 `app/site-fonts/`）；產生後者的腳本 SHALL 只由人手動執行，SHALL NOT 加入建置或 dev 流程。原因：push 即自動部署，建置時即時下載約 110 個字型檔，任一次失敗都會讓部署失敗。`nextjs-pickball/CLAUDE.md` SHALL 記載新增與升級字型的方式。

#### Scenario: 前端程式碼不從 Google 載入字型

- **WHEN** 掃描 `nextjs-pickball` 的 `app`、`components`、`hooks`、`i18n`、`lib` 下非測試的 `.ts`、`.tsx`、`.css`
- **THEN** 沒有檔案出現 `next/font/google`、`fonts.googleapis.com` 或 `fonts.gstatic.com`
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「前端程式碼不從 Google 載入字型」

#### Scenario: 封鎖對外連線後仍能建置

- **GIVEN** 已執行 `pnpm install`、`nextjs-pickball/.next` 已清除，且執行環境只允許連線到 localhost
- **WHEN** 執行 OpenNext build
- **THEN** 建置成功
- **驗收**：tasks.md 指令驗收 C1 紀錄

#### Scenario: 封鎖對外連線後仍能啟動 dev server

- **GIVEN** 與前一個 Scenario 相同的環境
- **WHEN** 啟動 `next dev` 並依序請求 `/`、`/en` 與不存在的網址
- **THEN** 依序回應 200、200、404
- **驗收**：tasks.md 指令驗收 C1 紀錄

#### Scenario: CLAUDE.md 記載字型的來源與升級方式

- **WHEN** 閱讀 `nextjs-pickball/CLAUDE.md` 的「專案規範提醒」
- **THEN** 說明字型由套件提供、不用 `next/font/google` 的原因、CSS 變數與後備字型的位置，升級套件後要確認的項目，以及 repo 內字型的產生方式
- **驗收**：tasks.md 指令驗收 C4 紀錄

### Requirement: 使用 asChild 的元件須宣告為 client 元件

`nextjs-pickball/app/` 與 `nextjs-pickball/components/` 內使用 `asChild` 的檔案 SHALL 以 `"use client"` 開頭。server 端的站內 `Link` 被 `asChild` 包住時，頁面在 React 接管時偶爾會整頁落到錯誤頁，偶發的錯誤無法靠執行測試穩定抓到，因此直接限制寫法。

#### Scenario: 檢查所有使用 asChild 的檔案

- **WHEN** 讀取 `app/` 與 `components/` 下所有非測試的 `.tsx` 檔並去掉註解
- **THEN** 使用 `asChild` 的檔案不少於 15 個，且全部以 `"use client"` 開頭
- **驗收**：`nextjs-pickball/app/server-as-child.test.ts`，it 名稱「使用 asChild 的檔案都宣告為 client 元件」
