# CLAUDE.md

本檔描述 **hono-pickball workspace**（monorepo 後端）：Hono 4 API on Cloudflare Workers。**所有後端邏輯（含 better-auth、drizzle、D1）都放這裡**，不要寫進前端的 API route。

> ⚠️ 範圍例外：計分板（`/scoreboard`）部分上雲（登入且未綁定場次時以雲端為準，路由見 `src/routes/scoreboard.ts`）；
> matchmaker（對戰分配機）的**參賽者名單在雲端**（`src/routes/matchmaker.ts`，表 `matchmaker_players`），
> **回合、場次分槽與送出比分（含歷史寫入）也在雲端**（表 `matchmaker_round`、`matchmaker_match_slots`、`matchmaker_history`）。
> **歷史有讀取端點**（`GET /api/matchmaker/history`），登入時歷史頁、統計頁與歷史 CSV 皆讀雲端；
> **訪客時期的本機資料可一次匯入雲端**（`POST /api/import`；雲端已有資料時 JSON 備份可改以 `POST /api/import/append` 附加，皆在 `src/routes/import.ts`，見「本機資料匯入 API」）；
> 引擎純邏輯（分配、評分等）在 `@pickball/core`。

以下指令除特別標註外皆假設 cwd 在 `hono-pickball/`；從 repo root 執行請用 `pnpm --filter ./hono-pickball <script>`。

後端可匯入 `@pickball/core`（`workspace:*`；前後端共用的純邏輯與契約，見 [`packages/pickball-core/CLAUDE.md`](../packages/pickball-core/CLAUDE.md)）。`src/**` 已實際匯入（如 `@pickball/core/api/versioned`、`@pickball/core/api/errors`、`@pickball/core/api/user-data-tables`）；匯入不需額外的 wrangler／tsconfig 設定（`test/pickball-core-import.test.ts` 證明 workerd 測試可解析，`wrangler deploy --dry-run` 證明 esbuild 可打包）。

## 常用指令

- `pnpm dev` — `wrangler dev --env local`（http://localhost:8787）；走 `--env local` 才有本機 D1 binding（`DB`）
- `pnpm db:generate` — `drizzle-kit generate`，由 `src/db/schema.ts` 產生 `drizzle/` 下的 migration；commit 前執行必須不產生新檔案（schema 與 migration 不得漂移）
- `pnpm db:migrate:local` — `wrangler d1 migrations apply DB --local --env local`；首次 clone 或 `drizzle/` 變更後執行一次。**任何 script 與 agent 執行的指令都不得帶 `--remote`**；正式 D1 的 migration（`wrangler d1 migrations apply DB --remote`，不帶 `--env`）只由使用者依 root `README.md`「正式站上線步驟」手動執行
- `pnpm db:seed:local` — `node scripts/seed-test-account.ts`（Node 22 內建 type stripping，不需 `tsx`）；把 `.dev.vars` 的 `TEST_ACCOUNT_*` 寫入本機 D1。只讀 `.dev.vars`（以 `parseEnv` 解析，shell 已 export 的同名變數不影響）、只寫本機 D1（`--local --env local`），**不得帶 `--remote`**；重複執行會先刪除同 email 的 user（cascade 刪其 session）再重建。會建立**兩個帳號**：`TEST_ACCOUNT_EMAIL` 與由 `deriveSwitchAccountEmail()` 衍生的換帳號測試用第二帳號（plus addressing、同密碼）。可在 `wrangler dev` 執行中跑，結果立即可見
- `pnpm test` — Vitest（在真正的 workerd runtime 中執行）；單檔用 `pnpm --filter ./hono-pickball test --run test/<檔>.test.ts`（**`--run` 前不可加 `--`**）
- `pnpm typecheck` — `tsc --noEmit` + `tsc --noEmit -p test/tsconfig.json`（**兩段都要**：workspace tsconfig 的 include 不含 test/，root 的 `pnpm typecheck` 與 Stop hook 也都查不到 test/ 的型別）
- `pnpm build` — `tsc --noEmit && wrangler deploy --dry-run`；兩段互補：前者抓型別但抓不到打包錯，後者走真 esbuild 打包並驗證 wrangler.jsonc 但不做型別檢查
- `pnpm run deploy` — `wrangler deploy --minify` 手動部署（注意：`deploy` 與 pnpm 內建指令撞名，必須加 `run`）；**正式部署走 CF Dashboard Workers Builds（Git 整合），平常不手動 deploy**
- `pnpm cf-typegen` — 重新產生 `CloudflareBindings` 型別（`worker-configuration.d.ts`）；改 `wrangler.jsonc` 後 root `.claude/settings.json` 的 PostToolUse hook 會自動重跑，不必手動；此指令讀 `.dev.vars.example`（不是各機的 `.dev.vars`），所以產出不受個人環境影響

## 本機登入準備

首次 clone 或換機器後，依序：

1. `cp .dev.vars.example .dev.vars`，補齊 `ENVIRONMENT`、`BETTER_AUTH_SECRET`、`BETTER_AUTH_URL`（`http://localhost:3005`）、`TEST_ACCOUNT_EMAIL`、`TEST_ACCOUNT_PASSWORD`、`TEST_ACCOUNT_NAME`；`.dev.vars.example` 只放示意值，**真實帳密與 secret 不得寫入任何會 commit 的檔案**。`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET` 為選填，範例檔刻意留空：兩者皆有值才啟用 Google 登入，本機預設留空即只有測試帳號登入，不會出現指向無效 client 的 Google 按鈕
2. `pnpm db:migrate:local`
3. `pnpm db:seed:local`

`ENVIRONMENT` 不是 `"development"` 且 Google 設定不齊全時 auth 整組停用（見「路由約定」），所以缺 `.dev.vars` 的環境無法登入是預期行為。

## wrangler.jsonc 要點

- `name: "hono-pickball"` **必須與 CF Dashboard 的 Worker 名稱一致**，否則 Workers Builds 會失敗
- `compatibility_flags: ["nodejs_compat"]` 已開啟（better-auth / drizzle 依賴 node:crypto 等模組）
- **正式 D1 宣告於 top-level**（`d1_databases` 恰一筆：binding `DB`、`database_name: "hono-pickball"`、真實 `database_id`、`migrations_dir: "drizzle"`）。Workers Builds 執行不帶 `--env` 的 `wrangler deploy`，只讀 top-level；`database_id` 不是機密，可進版控
- **本機 D1 維持在 `env.local`**（binding `DB`、`database_name: "hono-pickball-local"`、`migrations_dir: "drizzle"`，刻意不填 `database_id`，也不得填看似真實的 UUID）。wrangler 的 bindings（`d1_databases`、`services`、`vars`）不會從 top-level 繼承到具名環境，所以 `env.local` 必須自己宣告；`wrangler dev --env local` 與 vitest（`environment: "local"`）因此仍只用本機 D1，不碰正式 D1
- **`DB` 型別為必填**：top-level 宣告後 `wrangler types` 產出必填的 `DB: D1Database`（`GOOGLE_CLIENT_ID`／`GOOGLE_CLIENT_SECRET` 也因出現在範例檔而被產為必填 `string`）。但遠端 binding 可能遺失、測試也會注入 `DB: undefined`，所以讀取端（`getDb` 的參數、`createAuth` 的 `AuthEnv`）刻意收窄為允許 `undefined`／可選並以值檢查；**不得用 `!` 繞過**，一律經 `getDb(env)`
- `env.local` 必須明確 `"name": "hono-pickball"`，否則 dev registry 名稱變 `hono-pickball-local`，前端 service binding 找不到
- ⚠️ CF Dashboard 的 Workers Builds **不得設定 `CLOUDFLARE_ENV` 環境變數，deploy command 也不得帶 `--env`**；否則部署會改讀沒有 `database_id` 的 `env.local`，wrangler 的自動 provisioning 可能在遠端建立新的 D1。此風險 repo 內無法防範，由使用者依 root `README.md`「正式站上線步驟」在 Dashboard 人工確認
- `ENVIRONMENT` 只放 `.dev.vars`（範例見 `.dev.vars.example`，值 `development`），`wrangler.jsonc` 的 top-level 與 `env.local` 皆不設 `vars`；遠端沒有 `.dev.vars`，缺值即代表非開發環境。其型別為必填 `string` 但遠端實際為 `undefined`，讀取時只用 `env.ENVIRONMENT === "development"` 這種等值比較。**`ENVIRONMENT` 絕不以 secret、`vars` 或 Dashboard 變數設於遠端**，設了即在正式站開啟測試帳號登入
- 正式站的 `BETTER_AUTH_SECRET`、`BETTER_AUTH_URL`、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET` 一律以 Worker secret（`wrangler secret put`）設定，不用 `vars`：`GOOGLE_CLIENT_ID` 與 secret 不得進 commit；`BETTER_AUTH_URL` 放 `vars` 雖可進版控，但會破壞「wrangler.jsonc 不存在 `vars`」這個防止有人順手把 `ENVIRONMENT` 也放進去的不變式。`.dev.vars.example` 變更**不會**觸發 cf-typegen 的 hook（hook 只看 `wrangler.(jsonc|json|toml)`），需手動重跑 `pnpm cf-typegen`
- `wrangler secret put`／`list`、`d1 migrations apply --remote` 等遠端操作**只限使用者**依 README 執行；agent 只做 `--local` 與 `--dry-run`

## D1 schema 與 migration SQL 屬設定層

- `src/db/schema.ts` 的資料表宣告與 `drizzle/**` 的 migration SQL 視為**設定層**：宣告式內容沒有分支、SQL 由工具產生，撰寫或修改時**不強制 TDD 紅燈**
- **覆蓋義務**：設定層必須被至少一條在 workerd 中對 D1 實際讀寫的測試覆蓋——每新增一張資料表，同一 change 內須有測試證明該表可經 migration 建立並被寫入讀回；schema 上的每個約束（unique、foreign key、cascade）也須各有測試
- 讀寫這些資料表的 `src/**` 行為邏輯（查詢、驗證、授權）**照常適用 TDD 三步**
- D1 一律經 `src/db/client.ts` 的 `getDb(env)` 取得，缺 `DB` binding 時會拋錯

## 測試慣例

- 測試放 **`test/` 獨立目錄**（與前端「鄰近程式碼」的慣例不同）。理由：(a) 官方 pool 的 tsconfig 分層以 `test/` 為邊界，(b) `src/` 會被 `wrangler deploy` 打包，測試檔不該混入
- `vitest.config.ts` 用 **`cloudflareTest()` plugin 從套件根匯入**；本版（0.16.13）**沒有 `defineWorkersConfig`、也沒有 `./config` subpath**，照抄舊版官方範例會 import 失敗
- **逾時上限在設定層統一放寬**：`vitest.config.ts` 的 `testTimeout` 為 30 秒（vitest 預設 5 秒）。逐路由驗證的 it（如 `test/expected-user-guard.test.ts`）在四核筆電閒置時最慢約 5.3 秒，有其他負載時更慢。不要在個別測試檔以 `vi.setConfig` 或 it 的逾時參數另設，也不要為此拆 it。`hookTimeout` 維持預設：後端測試沒有 `beforeAll`／`beforeEach` 等 hook，`setupFiles` 的 `test/apply-migrations.ts` 以模組匯入執行，不受其約束
- 用 `import { exports } from "cloudflare:workers"` 搭配 `exports.default.fetch()`；**不要用 `cloudflare:test` 的 `SELF` / `env`**——兩者在套件的 `@cloudflare/vitest-pool-workers/types`（`cloudflare-test.d.ts`，經 `test/tsconfig.json` 的 `types` 引入，非本 workspace 的檔案）皆已標 `@deprecated`。需直接存取 binding（如 D1）時，`env` 自 `cloudflare:workers` 匯入
- **D1 夾具**：`vitest.config.ts` 以 `readD1Migrations` 讀 `drizzle/`，經 `miniflare.bindings.TEST_MIGRATIONS` 注入，`wrangler.environment` 設 `"local"` 取得 `DB`，`setupFiles` 的 `test/apply-migrations.ts` 以 `applyD1Migrations` 套用。測試**不得手寫 `CREATE TABLE`**，一律走 migration
- **storage 以測試檔隔離**（本版已無 `isolatedStorage`）：同一測試檔內的 it 共用同一份 D1 資料，測試須自行使用不互相衝突的資料
- `DB` 在型別上為必填（見「wrangler.jsonc 要點」），但測試／setup 仍以 `if (!env.DB) throw ...` 處理、不用 `!`（`test/apply-migrations.ts` 以此在 vitest 設定未帶入 DB binding 時給出明確錯誤，替身情境也可能注入 `DB: undefined`）
- vitest pool 會讀 `.dev.vars`（輸出可見 `Using secrets defined in .dev.vars`），但 `vitest.config.ts` 的 `miniflare.bindings` 注入了 `ENVIRONMENT`、`BETTER_AUTH_SECRET`（假值）、`BETTER_AUTH_URL`，且實測注入值優先於 `.dev.vars`；`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET` 也固定注入空字串，否則在本機設了真 Google 值的開發者跑測試時，auth 啟用與 `signInMethods` 的斷言會隨機器而異；測試結果不依賴 `.dev.vars`（有／無該檔各跑一次，通過數相同）
- **gating／替身情境的例外**：預設走 `exports.default.fetch()`，但要驗證停用（`ENVIRONMENT` 非 `"development"` 且 Google 未設定）或替換 env 時，改用 `app.request(path, init, { ...env, 覆寫 })` 注入 env，因為 `exports` 無法逐次覆寫 binding
- 測試或 curl 呼叫 `POST /api/auth/*` 一律帶 `Origin`（屬於 trustedOrigins）：經前端 proxy 不帶會回 403；直打後端且不帶 cookie 時 better-auth 不檢查 Origin，不帶也會過，但不要依賴這個差異
- 測試檔頂部要 `import "../src/index"`，`src/` 改動時才會自動重跑
- 刻意不開 `globals`：一律顯式 `import { describe, it, expect } from "vitest"`，避免 workerd 全域污染
- ⚠️ 在受限沙箱中跑會噴 `listen EPERM: operation not permitted 127.0.0.1` —— 是 miniflare 需要開 localhost server 被擋，**不是設定錯誤**，放行後重跑即可
- ⚠️ `setCookie` 會對 ISO 字串的 `:` 做 percent-encoding；比對 cookie 值時要先 `decodeURIComponent`

## 路由約定

- 對外 API **一律掛在 `/api/*` 之下**——Next.js 端的 catch-all proxy（`app/api/[[...route]]/route.ts`）只轉發 `/api/*`，掛在其他路徑的端點前端打不到
- **root path（`GET /`）刻意不定義，回 404 是預期行為**，不代表部署失敗。原本的 `Hello Hono!` 樣板已於 change `backend-cleanup-and-tdd-enablement` 移除（驗收：`test/routing.test.ts`）
- **auth 與 session 端點**（better-auth 1.6；登入方式為本機測試帳號 email／password 與 Google；email 註冊停用（`disableSignUp`），Google 首次登入即自動建立帳號、不設允許名單）：
  - **auth 啟用規則**（`src/auth/local-auth.ts`）：拆成兩個述詞——`isLocalAuthEnabled(env)`（`ENVIRONMENT === "development"`，測試帳號登入）與 `isGoogleSignInConfigured(env)`（`GOOGLE_CLIENT_ID` 與 `GOOGLE_CLIENT_SECRET` **皆為非空字串**；只設一半視為未設定，避免 provider 半啟用）；`isAuthEnabled` 為兩者**聯集**，`localAuth` 閘門與 `/api/session` 一律看 `isAuthEnabled`。非 development 且 Google 不齊全 → auth 整組停用，即 fail-closed（忘了設變數預設為關）
  - `/api/auth/*`（GET、POST）— better-auth handler；`GET /api/me` — 回 `{ user: { id, email, name } }`，未登入 401。兩者都掛共用 middleware `localAuth`（gate → `createAuth` → `c.set("auth")`）。**停用時（`isAuthEnabled` 為假）回 404，不建立 auth、不碰 D1**
  - **非 development 時 email 端點不存在**：`createAuth` 此時帶 `disabledPaths: ["/sign-in/email", "/sign-up/email"]`，兩端點回 404（第一道防線，與 auth 停用的回應一致）；`emailAndPassword.enabled` 同時為 `false`（第二道防線，`disabledPaths` 被誤刪時仍以 400 拒絕（實測紀錄，無專屬斷言））。Google 以 `socialProviders.google` 註冊（僅在 `isGoogleSignInConfigured` 時），帶 `prompt: "select_account"`，讓場邊共用裝置換人登入時不會自動沿用上一位的 Google 帳號
  - `GET /api/session` — 狀態探針，**不掛 gate，永遠 200** `{ authEnabled, user, signInMethods }`；`signInMethods` 為 `{ google: isGoogleSignInConfigured, emailPassword: isLocalAuthEnabled }`，停用時 `authEnabled: false`、`user: null`、`signInMethods` 兩者皆 `false`；查詢例外降級為 `user: null`（仍帶 `signInMethods`）並 `console.error`。前端顯示登入入口只看 `authEnabled`，登入頁顯示哪種登入方式只看 `signInMethods`。**SHALL NOT 作為授權依據**；受保護端點一律掛 `localAuth, requireSession`
- **使用者資料 API**（所有使用者資料 feature 一律照此做）：
  - **批次寫入端點一律掛 `src/http/body-limit.ts` 的 `jsonBodyLimit(maxSize)`**，放在 `zValidator` 之前：超過上限回 JSON 413 `PAYLOAD_TOO_LARGE`（hono 內建 `bodyLimit` 預設回純文字、無錯誤碼，所以自訂 `onError`）。單筆端點（如 `PUT /players/:id`）沒有 body 上限
  - 結構：`src/routes/<feature>.ts` sub-app（型別用 `SessionAppEnv`，開頭 `use("*", localAuth, requireSession, requireExpectedUser)`）、`src/<feature>/repository.ts`（D1 讀寫）、在 `src/index.ts` 以 `app.route` 掛載。`localAuth` 位於 `src/auth/local-auth-middleware.ts`
  - **預期帳號守衛**（`src/auth/require-expected-user.ts`）：每個使用者資料請求（所有方法）MUST 帶 `X-Expected-User-Id`（常數 `EXPECTED_USER_ID_HEADER` 在 `@pickball/core/api/headers`），缺少或與 session 的 user id 不符一律回 401 `ACCOUNT_MISMATCH`，防止換帳號後舊分頁把資料寫進新帳號。`test/expected-user-guard.test.ts` 以 `app.routes` 列舉使用者資料路由並與守衛樣本表比對（目前 20 條），**新增端點必須同時補樣本**，漏掛守衛或漏補樣本都會紅。curl 範例：`curl -b cookies.txt -H 'X-Expected-User-Id: <user id>' http://localhost:8787/api/scoreboard`
  - 新表依「使用者資料表慣例」：`user_id` 參照 `user.id` 並 cascade 刪除、`version`、`updated_at`；表名加進 `@pickball/core/api/user-data-tables` 的 `USER_DATA_TABLES`（`test/user-data-tables.test.ts` 會比對實際資料表，漏列即失敗）；migration 一律用 `db:generate` 產生
  - `sync_version_floors` 為版本下限表，不屬任何 feature（`user_id` 為主鍵，每位使用者最多一列），用途見下方「新增或修改使用者資料端點時須遵守」第 6 點
  - 版本化契約（單筆資料）：`GET` 回 `{ data | null, version }`，尚無資料時 `version` 為 0；`PUT { data, version }` 版本不符回 409 `VERSION_CONFLICT`、body 不合法回 400 `INVALID_BODY`、未登入回 401 `UNAUTHORIZED`。共用 schema 在 `@pickball/core/api/versioned`、錯誤碼在 `@pickball/core/api/errors`。多筆資料則各筆帶 `version`，衝突一律 409，前端整份重載
  - sub-app 的 `onError` 要把 JSON 語法錯誤的 `HTTPException(400)` 轉為 `INVALID_BODY`，共用實作為 `src/http/invalid-body.ts` 的 `userDataOnError`（搭配 zValidator 的 `invalidBodyHook`），新 sub-app 直接沿用、不要另寫
  - **授權覆蓋表**：每個端點須有四類測試——未登入 401、他人資料不可見／不可改、帳號停用 404、預期帳號缺少／不符 401（第四類由 `test/expected-user-guard.test.ts` 的列舉 it 統一覆蓋）
- **matchmaker 名單 API**（`src/routes/matchmaker.ts`、`src/matchmaker/players-repository.ts`）：
  - 端點 `/api/matchmaker/*`：`GET /players`；`PUT /players/:id`（per-record version，version 0 為建立，path id 必須等於 `data.id`）；`DELETE /players/:id`（冪等 204；以 2 條的 batch 先提高版本下限再刪除）；`POST /players/import`（`db.batch()` 原子，主鍵衝突 409；body ≤ 1,000,000 位元組、參賽者 ≤ 500 位，超過回 413 `PAYLOAD_TOO_LARGE`；每位參賽者的 id 不可為空字串，空字串回 400）；`POST /reset`（`db.batch()` 共 5 條：第一條提高版本下限，再依序刪除 `matchmaker_players`、`matchmaker_round`、`matchmaker_match_slots`、`matchmaker_history` 四張表）；`POST /new-session`（無 body；`db.batch()` 共 4 條：提高版本下限、刪分槽、刪回合、所有參賽者 `restCount` 歸零且 `version + 1`；回 200 `{ players }`）
  - 掛 `localAuth, requireSession, requireExpectedUser`，錯誤處理用 `userDataOnError`；共用的 `src/http/invalid-body.ts`（`userDataOnError`、`invalidBodyHook`，scoreboard 與 matchmaker 共用）——**凡是使用者資料路由都沿用它，不要各寫一份**
  - 多筆契約要點：複合主鍵 `(user_id, id)`；`sort_order = coalesce(max,-1)+1`；`GET` 依 `sort_order, rowid` 排序；只有主鍵衝突判 409，其他約束違規為 500（`isConstraintError` 只認 `SQLITE_CONSTRAINT_PRIMARYKEY` 與 `UNIQUE constraint failed`，並沿 cause 鏈查找）
- **matchmaker 即時看板分享端點**（同在 `src/routes/matchmaker.ts`；`src/live-board/{share-repository,token}.ts`，表 `matchmaker_live_shares`，契約在 `@pickball/core/api/live-board`）：
  - `GET／POST／DELETE /api/matchmaker/live-share`，皆受預期帳號守衛保護（守衛樣本表已含這三條）。`GET` 回 `{ share }`（`createdAt`、`expiresAt`，沒有或已過期為 `null`）；`POST` 建立或取代本人的分享（單一 upsert，每人至多一列，`user_id` 為主鍵），有效期 12 小時（`LIVE_SHARE_TTL_MS`），回 `{ token, createdAt, expiresAt }`；`DELETE` 撤銷（冪等 204）
  - **只存雜湊**：分享碼為 `crypto.getRandomValues` 產生的 32 bytes、編碼成 43 字元 base64url，資料庫只存其 SHA-256 十六進位（`token_hash`，unique 索引）。**明文只在 `POST` 的回應出現一次**，之後沒有任何端點能取回；取代分享時舊雜湊被覆蓋，舊分享碼立即失效。分享碼不得寫入 log
- **唯一不需登入的資料路由 `POST /api/live-board`**（`src/routes/live-board.ts`、`src/live-board/board-reader.ts`）：
  - 不掛 `localAuth`、`requireSession`、`requireExpectedUser`，不讀 cookie、不建立 auth 實例；授權完全由分享碼的雜湊比對決定。body `{ token }`（上限 `LIVE_BOARD_READ_BODY_LIMIT_BYTES`＝1024 位元組、格式 `LIVE_BOARD_TOKEN_PATTERN`），成功回 `{ board }`，內容由核心 `projectLiveBoard` 以白名單欄位投影（不含強度分數與任何內部欄位）
  - **失敗一律統一 404** `{ "error": "LIVE_BOARD_UNAVAILABLE" }`（auth 停用、body 不合法或過大、分享不存在、已過期、已撤銷皆同），不得因原因不同而有不同狀態碼或 body
  - 成功、404 與 500 皆帶三個回應標頭：`Cache-Control: no-store`、`X-Robots-Tag: noindex`、`Referrer-Policy: no-referrer`；`onError` 只記錯誤本身，不記請求（body 內含分享碼）
  - **不得新增第二條公開路由而不更新守衛測試**：`test/expected-user-guard.test.ts` 的 `NON_USER_DATA_PATHS` 是公開路由的唯一白名單（目前含 `/api/live-board`），不在其中的路由一律被要求通過守衛
- **matchmaker 回合、場次分槽與送出比分 API**（同在 `src/routes/matchmaker.ts`；`src/matchmaker/{round,slots,score}-repository.ts`）：
  - `GET /round` 回 `{ data | null, version }`（尚無回合時 `version` 為 0）；`PUT /round` 帶 `{ data, version }`，回應為寫入後的資料與新版本。PUT 不得改變場次完成狀態（違反回 400 `INVALID_BODY`，且不送 batch）。**判定順序**分三段：
    1. 正向規則（新資料的已完成場次 MUST 已存在於目前回合且內容相同）不論版本，違反回 400。
    2. 反向規則（目前回合的已完成場次若 id 出現在新資料，MUST 不變；不出現則允許）只在讀到的 version 等於請求的 version 時檢查，違反回 400、不送 batch。
    3. 其餘送出帶版本條件的 batch，版本不符回 409 `VERSION_CONFLICT`。

    正向規則先於版本比對，舊回合裝置重排時會先得到 400 而非 409，不要自行對調。反向規則不得移到版本比對之前，否則另一裝置送出比分後，舊裝置的任何操作都會變成 400 且不重新載入。

    寫入為 3 條的 batch：回合寫入 → 提高版本下限 → 刪除孤兒分槽
  - `GET /slots`（清單）、`GET /slots/:matchId`（單筆，不存在回 `{ data: null, version: 0 }`）、`PUT /slots/:matchId`（path 的 `matchId` 必須等於 `data.matchId`，否則 400；版本不符 409）。**`GET /slots` 的 `orderBy`（依 `match_id`）必須保留**：不排序時 `ANALYZE` 後查詢計畫可能改變回傳順序
  - `POST /round/matches/:matchId/score`（body `{ scoreA, scoreB, roundVersion }`）：後端權威，以核心套件純函式計算評分，在**同一個 batch** 內更新四位球員評分、回合完成狀態、寫歷史、刪除該場分槽（刪除之前先提高版本下限）；不合法（`empty-field`、`invalid-number`、`negative-score`、`tie`）回 400；`match-not-found`、`already-completed`、`scoring-failed`、版本條件不成立或同一場次已有歷史回 409。由「多表寫入用整批守衛」保護
  - **錯誤回應慣例**：`{ error }` 的 `error` 是傳輸層類別（`API_ERROR_CODES`：`INVALID_BODY`、`VERSION_CONFLICT` 等），回應**不得含給人讀的文字**。失敗來自核心時（目前只有送出比分）另帶 `code`（核心 `errorCode`，型別 `ApiErrorBody["code"]`＝`CoreErrorCode`，值即前端 `errors` 的 key），如 `{ "error": "INVALID_BODY", "code": "score.emptyField" }`；回合不存在、版本不符、整批守衛失敗、歷史主鍵衝突與 schema 不符等非核心造成的錯誤只回 `{ error }`。錯誤碼一律從核心結果傳過來，後端不另建常數或對照表（`test/matchmaker-score-error-code.test.ts`）
  - `POST /reset` 的 batch 刪除四張表，共 5 條（含第一條提高版本下限，見上方名單 API）
  - **新增或修改使用者資料端點時須遵守**：
    1. **歷史只增不改**：歷史沒有 PUT 更新，只能以 import 式附加寫入；讀取走 `GET /api/matchmaker/history`（見下方「matchmaker 歷史讀取 API」）。前端 `buildRemoteBackupSnapshot()` 的 `history` 取自雲端
    2. **「雲端為空才寫入」用整批守衛**（`POST /api/import` 即如此）；「雲端已有資料」沿用 409 `VERSION_CONFLICT`，不另增錯誤碼，由前端依端點語意顯示文案。寫入的分槽 MUST 屬於同批回合的未完成場次；歷史主鍵使重複的 `matchId` 整批失敗
    3. **守衛 batch 不抽共用包裝**：`guardedBatch` **不是程式碼中的具名函式**；守衛 → 寫入 → 刪守衛與 `try/catch` 分類直接寫在呼叫端（`src/matchmaker/score-repository.ts` 的送出比分函式、`src/import/local-import-repository.ts`）。不抽的理由：匯入為固定 7 條且需取回計分板 `RETURNING` 結果，共用包裝需泛型與額外分類參數，複雜度高於兩處各數行的重複。`errorChainMatches` 在 `src/matchmaker/batch-guard.ts`，未匯出；`isConstraintError` 在 `src/matchmaker/players-repository.ts`，未匯出且自行處理 cause 鏈
    4. **預期帳號守衛**：新 sub-app 開頭 MUST 為 `use("*", localAuth, requireSession, requireExpectedUser)`；掛在既有 sub-app 內的新端點雖自動受守衛保護，守衛樣本表仍 MUST 補一條（`GET /api/matchmaker/history`、`POST /api/import`、`POST /api/import/append` 皆已在表內）
    5. **寫入歷史的規則**：① MUST 寫入 `played_at`（`Date.parse(playedAt)`），否則 `GET /history` 的區間查詢會漏掉；② 以 `asc` 讀回時順序為 `played_at` 加 `rowid`，批次寫入時 MUST 依本機的追加順序插入，同時間的紀錄才會維持原順序；③ 登入時重置不碰本機，本機五個 key 皆可作為匯入來源
    6. **版本下限（防 ABA）**：刪除列後重建同 id 的列若 version 從頭起算，舊裝置手上的舊 version 會誤判為相符。因此：① 新增任何會刪除 `matchmaker_players`／`matchmaker_round`／`matchmaker_match_slots` 之列的寫入，MUST 在同一 batch、刪除之前呼叫 `raiseVersionFloor`；新增建立路徑 MUST 以 `initialVersion` 取初始 version。兩者位於 `src/matchmaker/version-floor.ts`；② 提高下限的選取條件 MUST 與刪除條件相同（`putRound` 以 `orphanSlotCondition` 共用）；③ 沒有列被刪除時不寫入下限列（外層 `WHERE v IS NOT NULL`）；④ `scoreboard_current`、`matchmaker_history`、`sync_batch_guards` 不適用，建立時 version 維持 1；⑤ `POST /api/import` 的守衛條件與重置的 DELETE 都不含 `sync_version_floors`
- **本機資料匯入 API**（`src/routes/import.ts`、`src/import/local-import-repository.ts`，請求／回應契約在 `@pickball/core/api/import`）：
  - `POST /api/import`：獨立 sub-app，開頭 `use("*", localAuth, requireSession, requireExpectedUser)`、`onError(userDataOnError)`、`zValidator` 以 `invalidBodyHook` 回 400；守衛樣本表已含此端點。請求為 `BackupSchema` 擴充 `scoreboard: { current, matches }`，`LocalImportRequestSchema` 拒絕重複參賽者 id／歷史 matchId／分槽 matchId、孤兒分槽、已完成場次的分槽與空匯入
  - **上限（超過回 413 `PAYLOAD_TOO_LARGE`，不送出 batch）**：路由掛 `jsonBodyLimit(IMPORT_BODY_LIMIT_BYTES)`（body 10,000,000 位元組，在 `zValidator` 之前）；repository 第一步以核心 `checkImportLimits` 判定，五段 JSON 參數各 ≤ `IMPORT_SEGMENT_LIMIT_BYTES`（1,900,000）、參賽者 ≤ 500 位，不通過即回 `too-large` 且不呼叫 `db.batch()`。理由：每段 JSON 參數在 D1 是一個字串，D1 單一字串上限為 2,000,000 位元組（1,900,000 保留 5% 餘裕），先在 batch 之前擋下，才不會讓整批在資料庫端失敗
  - **單一 batch、固定 7 條陳述式**：整批守衛（`insertBatchGuard`，條件為 `matchmaker_players`／`matchmaker_round`／`matchmaker_match_slots`／`matchmaker_history` 四張表皆無本人列，**不含** `scoreboard_current`）→ 參賽者 → 回合 → 分槽 → 歷史 → 獨立計分板（`onConflictDoNothing().returning({ userId })`，無回傳列即 `skipped`）→ `releaseBatchGuard`。守衛失敗（`isBatchGuardViolation`）回 409 `VERSION_CONFLICT` 且整份不寫入；其他未預期的錯誤照常 500（整批回滾、零列）
  - **大量插入用 `json_each`，陳述式數量為常數**：每段陣列整個序列化為**一個** JSON 參數，以 `` db.insert(<table>).select(sql`SELECT … FROM json_each(${json}) WHERE true ORDER BY key`) `` 在資料庫內展開（同檔 `selectFromJsonEach`）。不可改成逐筆 `values`（D1 每條陳述式最多 100 個參數，數十筆即失敗，千筆會超過 Free 方案每次呼叫 50 個 query）；不可用 `db.run`／`db.all`（見下方禁止事項）。`ORDER BY key` 讓 `rowid` 依本機追加順序遞增；歷史 `played_at = Date.parse(playedAt)`，歷史讀取 API 的區間查詢與同時間排序因此成立；`WHERE true` 是 drizzle `insert().select()` 搭配 ON CONFLICT 時避免解析歧義的寫法
  - `POST /api/import/append`（同一 sub-app、同一組 middleware 與 `jsonBodyLimit`）：雲端已有資料時把 JSON 備份的參賽者與歷史**附加**到雲端，不碰回合、分槽、獨立計分板與版本下限。請求 `AppendImportRequestSchema`（`{ players, history }`，拒絕重複 id／matchId 與兩段皆空）；`checkAppendLimits` 判定 500 位與三段（參賽者、參賽者對照段 `playerNames`、歷史）各自的位元組上限，回傳的 `segments` 原樣送進 `json_each`
    - **單一 batch、兩條陳述式、無整批守衛**（附加是逐列略過，沒有「全有或全無」的前提，失敗時 batch 本身整批回滾）：① 參賽者——名稱與本人雲端名單任一位完全相同（大小寫、全半形、中間空白不同即為不同人）或 id 已存在者略過，`sort_order` 接在本人最大值之後、依備份順序，`version` 為 `initialVersion`；② 歷史——`(user_id, match_id)` 已存在者略過（`ON CONFLICT DO NOTHING`），`version` 為 1
    - **歷史球員 id 改寫在同一條 SQL 內**：以 `WITH id_map AS MATERIALIZED` 建對應表（對照段中 id 不在本人雲端名單者 → 本人名單中同名、`sort_order` 最小者），再以 `json_set`＋`json_group_array` 改寫 `teamA`／`teamB` 的 `players[].id`，讓附加的比賽算到雲端同名球員（`player-stats` 以 id 為統計鍵）。第二條看得到第一條剛新增的列（同一 batch 依序執行）。**所有子查詢 MUST 帶 `user_id`**，否則會改寫成別人的球員 id
    - 計數取兩條陳述式 `RETURNING` 的列數（不用 `meta.changes`，其在 ON CONFLICT 時語意未定義）；回應 `{ appended: { players: { added, skipped }, history: { added, skipped } } }`
- **matchmaker 歷史讀取 API**（同在 `src/routes/matchmaker.ts`；`src/matchmaker/history-repository.ts`，查詢契約在 `@pickball/core/api/history`）：
  - `GET /api/matchmaker/history?from=&to=&order=`：皆選填的毫秒界線，**`from` 含、`to` 不含**（`played_at >= from AND played_at < to`），同時給兩者時 `from` 不得大於 `to`（相等為合法的空區間，回空 `items`，`total` 仍為全部筆數，因前端 `rangeBounds` 會在週一的「本週」等情況產生 `from === to`）；格式不合（非十進位整數、`from > to`、`order` 不是 `desc`／`asc`）回 400 `INVALID_BODY`。`order` 預設 `desc`（`ORDER BY played_at DESC, rowid ASC`），`asc` 為 `played_at ASC, rowid ASC`；`rowid` 即追加順序，與前端 `filterHistoryByRange` 的穩定排序一致
  - 回應 `{ items: [{ data, version }], total, droppedCount }`：`total` 為本人**全部**筆數（不受界線影響，讓前端分得出「完全沒有歷史」與「此區間沒有」）；`droppedCount` 為本次範圍內被略過的列數
  - **損毀列只略過、不刪除**：`data` 以 sql 片段取原始文字後逐列 `JSON.parse` 再過 `MatchHistoryEntrySchema.safeParse`，語法錯誤（非 JSON 文字）或 schema 不符都略過並計入 `droppedCount`。不可改用 drizzle json mode 直接讀取——單列非 JSON 會讓整個查詢 500。保留原列是為了日後能以新版 schema 救回（與本機的「回寫清理」刻意不同）
  - **後端不計算區間**：Workers 的時區為 UTC，在後端算「今日」「本週」會讓台灣使用者到早上 8 點才換日；區間界線由前端以核心 `rangeBounds(range, now)` 依使用者裝置時區算成毫秒後傳入，後端只比較毫秒，切點只有核心一份實作
  - 歷史只增不改，沒有 PUT；掛在 matchmaker sub-app 內自動受預期帳號守衛保護，守衛樣本表已含 `GET /api/matchmaker/history`
- 現有測試端點：
  - `GET /api/health` — 部署冒煙測試，驗證 Next.js → service binding → Hono 的通路正常
  - `GET /api/cookie-check` — 驗證 Set-Cookie 能經 service binding 原樣穿透回瀏覽器（呼叫兩次即可確認來回都通；better-auth 的 session cookie 依賴此行為，已由 `nextjs-pickball/tests/e2e/specs/auth-proxy.spec.ts` 驗證）

## 多表寫入用整批守衛

D1 沒有互動式 transaction，只有 `db.batch()`：batch 中任一陳述式**失敗**會回滾整批，但**影響 0 列的 UPDATE 不算失敗**，所以光靠 `WHERE version = ?` 擋不住競態。需要多表一致寫入（例：送出比分）時，一律用整批守衛，實作在 `src/matchmaker/batch-guard.ts`：

- **寫法**：batch 的**第一條**為 `insertBatchGuard(db, userId, condition, now)`，即對 `sync_batch_guards` 插入 `version = CASE WHEN <條件> THEN 1 END`；**最後一條**為 `releaseBatchGuard(db, userId)`（DELETE），使守衛表在任何 batch 結束後恆為空。`<條件>` 是在 SQL 內對資料庫**目前**內容做的版本比較（例：回合版本與每位被更新球員的版本）。條件為假 → `CASE` 得 NULL → 違反 `version` 的 NOT NULL → 該陳述式失敗 → D1 回滾整批
- **守衛必須是第一條**：後面的陳述式會把 version 加一，守衛放後面會讀到自己剛寫入的新 version 而失效
- **錯誤分類集中在 `batch-guard.ts`**：`isBatchGuardViolation(error)`（訊息含 `NOT NULL constraint failed: sync_batch_guards.version`，不比對寬泛的 `SQLITE_CONSTRAINT`）與 `isHistoryPrimaryKeyViolation(error)`（限定 `matchmaker_history.`，殘留守衛列或其他表的衝突不得被吞成 409），兩者都沿 cause 鏈逐層檢查；呼叫端 catch 後符合者回 conflict，其餘照常拋出（500）
- **禁止事項**：
  - 不得改用多次 `run()` 加 try/catch 補償：前面的寫入已提交，補償不可靠
  - 守衛 INSERT 不得加 `OR IGNORE`／`OR REPLACE`／`onConflictDoNothing`，否則違反約束的守衛會被靜默略過
  - `sync_batch_guards.version` 不得有 `DEFAULT`，否則 NULL 會被預設值取代而不失敗；`sync_version_floors.version` 同理（NULL 須以 NOT NULL 失敗暴露）
  - **drizzle 0.45.2 的 batch 內不可使用帶參數的 `db.run(sql)`**（`SQLiteRaw` 無 stmt，執行失敗）；一律改用 query builder 搭配 `sql` 片段（`insertBatchGuard` 即如此）
  - 不得在 JS 端先判定再傳常數條件（如 `sql`1``）：先讀後寫之間的競態就沒被消除。batch 前讀到的 version 只能當比較基準，比較本身必須在 SQL 內執行
- 測試：`test/d1-batch-guard.test.ts` 固定兩個平台行為（0 列 UPDATE 不回滾、守衛失敗整批回滾）；repository 層以測試專用的 `afterRead` 鉤子模擬競態

## 依賴注意

- `drizzle-orm` 已被 `src/db/**` 匯入，**不再受下述複審限制**；`drizzle-kit`（devDependencies，CLI 工具本該如此）已由 `db:generate` 使用
- `better-auth`、`@better-auth/drizzle-adapter` 已被 `src/auth/**` 匯入，**不再受下述複審限制**。**不升級到 better-auth 1.7**：其 `account.issuer` 為 breaking schema 變更，升級須另開 change 處理 migration
- `zod`、`@hono/zod-validator` 已被 `src/**` 匯入，**不再受下述複審限制**；`zod` 另由核心套件 `@pickball/core` 引入（同一份版本）
- `date-fns` 在 dependencies，但**仍未被 `src/**` 匯入**，為未來會員／揪團功能預先安裝
- **保留而非移除的理由**：`wrangler deploy --dry-run` 實測產物為 gzip **340.66 KiB**（含 better-auth；未匯入前為 16.91 KiB），離 CF Free plan 的 3 MiB 上限餘裕極大；體積沒有壓力時，移除的收益低於日後重裝的摩擦
- **複審期限：2026-11-12**。屆時若 `date-fns` 仍未被 `src/**` 匯入，開 change 移除（決策 D5）
- `@cloudflare/vitest-pool-workers` 與 `vitest` 不屬上述範圍——已於 change `backend-cleanup-and-tdd-enablement` 實際啟用
