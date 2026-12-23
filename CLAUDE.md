# CLAUDE.md（repo root）

匹克球指南專案的 pnpm monorepo。本檔只描述 root 層慣例，workspace 細節見各自的 CLAUDE.md。

## 結構

```
hono-nextjs-pickball/     ← repo 與 root package 名稱
├─ nextjs-pickball/   ← 前端：Next.js 16 + React 19，經 OpenNext 部署為 Cloudflare Worker
│   ├─ messages/      ← 翻譯檔 `zh-TW.json`、`en.json`（key 的唯一定義在 `zh-TW.json`）
│   ├─ i18n/          ← next-intl 語系設定、導覽 API、語系切換與寫死漢字守門
│   └─ middleware.ts  ← next-intl 中間件（`/en/*` 語系路由、hreflang `Link` 標頭）
├─ hono-pickball/     ← 後端：Hono API on Cloudflare Workers，所有後端邏輯都放這裡
├─ packages/pickball-core/ ← 前後端共用的純邏輯核心套件 `@pickball/core`（零瀏覽器 API、無建置產物）；細節見其 CLAUDE.md
│                       被搬入的 18 個模組，其既有單元測試刻意留在 `nextjs-pickball/lib/{scoreboard,matchmaker}/*.test.ts` 原位
│                       （既有 spec 的驗收錨點以測試檔路徑定位），不是漏搬
├─ openspec/          ← OpenSpec 規格與變更；schemas/ 為 GENERATED 檔案（見「OpenSpec 慣例」）
├─ docs/              ← 設計文件歷史紀錄（superpowers/、prd.md、六份已完成的執行手冊 matchmaker-runbook-m3-m9.md／
│                       matchmaker-runbook-m10-m15.md／backend-scoring-runbook-b1-b9.md／i18n-runbook-l1-l9.md／
│                       followup-runbook-f1-f4.md／scoring-mode-runbook-c1-c3.md）；已被 openspec 取代者於頁首標註。
│                       i18n-runbook-l1-l9.md 的「術語表」一節仍為現行英文用語來源（見「新增使用者可見文案」第 5 點）
│                       prd.md 為「對戰分配機」PRD（M1～M9 已完成並 archive，2026-09-03 歸檔至此）：
│                       commit / tasks 中的 4.2、5.1～5.6 等數字編號指該檔章節；
│                       M 編號（M1 等）則指 milestone 或 tasks 內的修正項次，
│                       定義在 openspec change 文件，不在該檔
├─ README.md          ← 含「部署前手動檢查清單」——本專案無 CI，這是唯一部署關卡
├─ .claude/           ← settings.json（hooks，見下）、agents/（四個 project subagent 定義）、
│                       agent-memory/（各 agent 長期記憶，**唯一來源**；workspace 內若長出
│                       `.claude/agent-memory/` 複本請直接刪除——複本會各自演化，
│                       過時結論會被當成事實引用）
├─ .agents/           ← agent 相關設定（唯一來源，不在 workspace 內複製）
├─ AGENTS.md          ← 非 Claude agent 的入口；**只放指標不放內容**，規則以本檔為準
└─ skills-lock.json   ← 外部 skill 的版本鎖定（root 單一份）
```

> 文件分工：`openspec/specs/` 是**正式規格**；`docs/`（superpowers/ 與歸檔後的 prd.md）
> 是歷史紀錄。任何行為變更以 openspec change 為準，不要在 `docs/` 下新增平行規格。

## 不可省略的規則

本節是所有 coding agent（不限 Claude Code）的行為約束，root `AGENTS.md` 以引用方式指向這裡；
要改規則只改本檔，不要在 `AGENTS.md` 內另寫一份。

**任何行為變更都先走 openspec change 流程**，不要直接改 `openspec/specs/` 下的主 spec。
流程仍為 propose → 產出 artifacts → 實作（apply）→ verify → archive，但 artifact 清單與
apply 規範由 `openspec/config.yaml` 指定的 schema 定義（目前為 `tdd-subagent-worktree`，
詳見 `openspec/schemas/tdd-subagent-worktree/schema.yaml`：含 test-plan、execution-plan、
environment 等 artifact，apply 階段強制 git worktree 隔離與 subagent 派工）。
歷史上主 spec 曾被直接編輯（commit `e5b709c`、`c7f4f7e`、`ea7955d`），
導致 `changes/archive/` 無法用來重建主 spec —— 不要再製造這種情況。

**行為邏輯一律 TDD 三步**：① 先寫失敗測試並在 shell 實際看到紅燈 ② 最小實作至綠
③ refactor（無壞味道註記 skipped）。適用範圍與例外層記載於
`nextjs-pickball/CLAUDE.md` 的 TDD 節（前端）；後端為 `hono-pickball/src/**` 的行為邏輯。
單檔測試指令見下方「常用指令」。

**紅燈要是真的**。若某項行為早已實作，先寫測試會直接綠燈 —— 那是 regression guard 不是 TDD，
請在 tasks.md 誠實標註，**不要用 mutation check（改斷言看紅再改回）偽造紅燈**。

## 新增使用者可見文案

細節與規則見 [`nextjs-pickball/CLAUDE.md`](./nextjs-pickball/CLAUDE.md)「多語系（i18n）」。

1. 文案放進 `nextjs-pickball/messages/zh-TW.json` 與 `en.json` 的**同一個 key**，兩檔 key 集合與 ICU 參數須一致
2. 元件以 next-intl 取用（`useTranslations`／`getTranslations`），不在元件內寫死中文或英文；client 元件用到的 namespace 須登記在 `nextjs-pickball/i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`（漏列時單元測試抓不到，只有 `i18n` project 的 E2E 會出現 `MISSING_MESSAGE`）
3. 單元測試以翻譯替身取文案（要測英文用 `setTestLocale("en")`）；E2E 以匯入 `messages/*.json` 取文案，不寫死字面量
4. 不得新增 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 的項目（清單只減不增，最終狀態由 `hardcoded-han-final.test.ts` 釘住）
5. 英文用語依術語表（`docs/i18n-runbook-l1-l9.md` 的「術語表」節；runbook 已歸檔，但術語表仍是現行用語的唯一來源，是 `docs/` 中唯一可追加的段落）。表內沒有的新術語，先在該 change design 的「新增翻譯用語」列出，合併時追加到術語表

## 環境

- Node `22.22.2`：root 與 workspace 各有 `.node-version`，**以 root 為準**
- pnpm `10.17.0`（root `package.json` 的 `packageManager`）
- `pnpm-workspace.yaml` 的 `onlyBuiltDependencies: esbuild, workerd` 不可移除，否則 wrangler dev 與 OpenNext build 會失敗

## 常用指令（在 root 執行）

| 指令 | 行為 |
|---|---|
| `pnpm dev` | 並行啟動前端（:3005）與後端（:8787），dev registry 自動接通 service binding |
| `pnpm dev:web` | 只啟動 Next.js dev server |
| `pnpm dev:api` | 只啟動 wrangler dev |
| `pnpm build` | `pnpm -r build`，三個 workspace 都真的建置（後端為 `tsc --noEmit && wrangler deploy --dry-run`；核心套件無產物，build 即 `tsc --noEmit`） |
| `pnpm lint` | 跑 nextjs-pickball ESLint |
| `pnpm typecheck` | `pnpm -r exec tsc --noEmit`（核心套件只跑 `src` 這一段，不含其 `test/tsconfig.json`；要含測試檔用 `pnpm --filter ./packages/pickball-core typecheck`） |
| `pnpm test` | `pnpm -r test`：前端 Vitest（happy-dom）+ 後端 Vitest（workerd runtime）+ 核心套件 Vitest（node 環境） |
| `pnpm test:web` / `pnpm test:api` | 只跑單一 workspace 的單元測試 |
| `pnpm test:e2e` | 跑 nextjs-pickball Playwright E2E（webServer 會自動帶起前後端兩個 server） |
| `pnpm preflight` | 依序執行 `README.md`「部署前手動檢查清單」第 1～5 步（指令與清單逐字相同），第一個失敗即停，最後印出各步耗時與摘要；`--full` 再加第 6 步 E2E 與第 7 步 preview（自動啟動，確認 `/`、`/en` 皆 200 且屬於本專案後關閉）。第 8 步仍為人工 |
| `pnpm test:scripts` | 以 Node 內建 `node:test` 跑 root `scripts/*.test.mjs`（preflight 的純邏輯；不在 `pnpm test` 範圍內） |

要在 root 執行特定 workspace 的任意 script，慣例為 `pnpm --filter ./<workspace> <script>`，例如 `pnpm --filter ./nextjs-pickball preview`。

執行單一測試檔用 `pnpm --filter ./<workspace> test --run <path>`。**`--run` 前不可加 `--`** —— `test -- --run <path>` 會讓 vitest 收不到路徑而跑完整套，TDD 的紅燈證據會被既有綠燈淹沒。

## Hooks（`.claude/settings.json` 已自動強制的規則）

- **逐檔 ESLint**（PostToolUse on Write|Edit）：編輯前端檔後自動 lint 該檔，錯誤以 exit 2 擋下
  —— 編輯被擋時先讀 lint 輸出，不是工具故障。因 repo 路徑含 `nextjs-pickball` 字樣，
  編輯 hono-pickball 檔案也會觸發一次空跑（輸出 "File ignored"，無害；後端本來就沒裝 eslint）。
  matcher 不含 MultiEdit。
- **wrangler → cf-typegen**（PostToolUse）：改任一 workspace 的 `wrangler.(jsonc|json|toml)`
  後自動重跑該 workspace 的 `pnpm cf-typegen`，不必手動跑。
- **Stop → tsc**（Stop）：session 停止時跑 `.claude/hooks/stop-typecheck.sh`，
  對**所有 git worktree**（主 repo ＋ 所有 linked worktree）各跑一次 `pnpm -r exec tsc --noEmit`。
  分級處置：**主 worktree 失敗以 exit 2 擋下**；**linked worktree 失敗只以 systemMessage 提示、不擋**。
  linked worktree 不擋是刻意的——前端 tsconfig 的 include 為 `**/*.ts`，測試檔全在範圍內，
  而 TDD 的 RED（測試 import 尚不存在的模組）本身就是型別錯誤且會單獨 commit；
  在 worktree 擋下等於逼 agent 跳過或偽造紅燈。理由全文見該腳本開頭註解。
  ⚠️ 三個限制：① 此指令**不含 `hono-pickball/test/**` 與 `packages/pickball-core/test/**` 的型別**（兩者都只在各自
  workspace `pnpm typecheck` 的第二段；核心的用 `pnpm --filter ./packages/pickball-core typecheck`）—— Stop hook 綠燈不代表後端或核心套件測試檔型別無誤。
  ② linked worktree 只提示不擋，**綠燈不代表 worktree 型別無誤**，合併前仍須自行實跑。
  ③ 提示走 `systemMessage`，只顯示在終端機，**不會進入 Claude 的 context**。
  **不要改回 settings.json 內的一行 `pnpm -r exec tsc --noEmit`**——`pnpm -r` 的範圍由
  cwd 的 `pnpm-workspace.yaml` 決定（只含三個相對路徑的 workspace：`nextjs-pickball`、`hono-pickball`、`packages/pickball-core`），當 session 開在主 repo、
  實作卻在 linked worktree 內進行時（本專案 openspec apply 的常態），它檢查的是沒被改動的主 repo。

## Cloudflare Workers 部署架構

- 兩個 Worker：`nextjs-pickball`（OpenNext adapter `@opennextjs/cloudflare`）與 `hono-pickball`（wrangler）
- 前端 `wrangler.jsonc` 宣告 service binding `HONO_API → hono-pickball`；`/api/*` 由 Next.js catch-all route 原樣轉發給 Hono，瀏覽器視角為 same-origin
- 部署走 CF Dashboard Workers Builds（Git 整合），兩個 Worker 連同一個 repo、各設 root directory
- **部署順序必須先 hono-pickball 後 nextjs-pickball**，否則 binding 目標不存在會部署失敗
- 整合驗證用 `pnpm --filter ./nextjs-pickball preview`（workerd runtime）

### CF Dashboard 側設定（不在 repo 內）

以下設定只存在於 CF Dashboard，git 無法追蹤，改動時需人工同步：

- 每個 Worker 的 **root directory** 與 **build command**：Dashboard → 該 Worker → Settings → Builds
- `wrangler.jsonc` 的 `name` **必須與 Dashboard 上的 Worker 名稱一致**，否則會部署到錯的 Worker
- 新增 `build` script 到某個 workspace 時要留意：Workers Builds 可能因此改用不同的 build command
- `hono-pickball` 的四個 **Worker secret**：`BETTER_AUTH_SECRET`、`BETTER_AUTH_URL`、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`（只記名稱，值不得寫入任何檔案或 commit）。由使用者以 `wrangler secret put` 設定，`wrangler secret list` 應恰為這四個名稱；缺 Google 任一值時 auth 整組停用（看起來像什麼都沒變）。步驟與驗收見 [`README.md`](./README.md)「正式站上線步驟」
- **不得設定 `CLOUDFLARE_ENV` 環境變數，build／deploy command 也不得帶 `--env`**：否則部署改讀沒有 `database_id` 的 `env.local`，wrangler 可能在遠端自動建立新的 D1
- **遠端不得設定 `ENVIRONMENT`**（secret、`vars`、Dashboard 變數皆不可）：設了 `development` 會在正式站開啟測試帳號登入

### 部署前檢查

本專案不使用 CI，改以 root `README.md` 的「部署前手動檢查清單」八步把關
（lint → tsc → 前端 unit → 核心套件 unit → 後端 unit → e2e → preview → 部署順序）。推送前請實際跑過。

## OpenSpec 慣例

- `openspec/` 位於 repo root；openspec CLI 與 Claude Code session **一律從 repo root 執行**，建議帶 `DO_NOT_TRACK=1`
- `openspec/config.yaml` 只有兩項設定：`schema`（選定 workflow schema 變體，目前為 `tdd-subagent-worktree`）
  與 `context`（注入所有 artifact 的產出指示，本專案用它要求繁體中文輸出）。
  **TDD 規則內文不在此檔** —— 三步與紅燈規則在本檔，各 workspace 的適用範圍與例外層在該 workspace 的 `CLAUDE.md`
- `openspec/schemas/**` 為 **GENERATED 檔案，不可手改**：來源是 repo 外的
  `openspec-custom-schemas` 專案（改 `src/` 後以 `node src/build.mjs` 重建）；手改會在下次重建時被覆寫
- `openspec/specs/` 是各 capability 的正式規格；主 spec 不可直接編輯，見上方「不可省略的規則」
- 前端補充見 [`nextjs-pickball/CLAUDE.md`](./nextjs-pickball/CLAUDE.md)

## 執行環境注意

- 前端 dev server 在 **:3005**（不是 3000），後端在 **:8787**
- 後端測試跑在真正的 workerd runtime；在受限沙箱中會噴 `listen EPERM 127.0.0.1`，
  那是 miniflare 需要開 localhost server 被擋，**不是設定錯誤**，放行後重跑即可
- E2E 的 `webServer` 有兩組，會自動先起後端再起前端；service binding 需兩者同時運行才通
- **service binding 失敗（`Worker "hono-pickball" not found`）時，先找有沒有重複的 dev server**。
  `playwright.config.ts` 的 `reuseExistingServer: !process.env.CI` 會重用既有 server，
  但多次中斷的 session 容易留下**多組** `wrangler dev` 互搶 `:8787`，
  此時後端在「有 process」的情況下其實已經壞掉（`curl :8787/api/health` 完全無回應）。
  診斷順序是 `lsof -i :3005 -i :8787` 與 `ps aux | grep -E "wrangler|workerd|next"`
  找出**所有**殘留 process 全數 kill，確認 port 釋放後再起單一組。
  **不要把 `~/.wrangler/registry` 目錄不存在當成根因** —— wrangler 4.99 不靠該路徑做本機服務發現，
  後端單獨啟動且回應正常時它依然不存在（2026-08-17 實測，曾據此誤判）。
- macOS 的 BSD `uniq` 在預設 locale 下會把**內容不同的中文標題誤判為重複**。稽核 spec／文件
  有無重複條目時**不要用 `sort | uniq -d`**（實測它同時謊報主 spec 的某個 Requirement 與某個
  Scenario 重複，但兩者 `grep -c` 皆為 1），改用 `LC_ALL=C sort | LC_ALL=C uniq -d`，
  或直接逐標題計數：
  ```bash
  python3 -c "
  import collections,sys
  lines=open(sys.argv[1],encoding='utf-8').read().splitlines()
  c=collections.Counter(l for l in lines if l.startswith(('### Requirement:','#### Scenario:')))
  print([(k,v) for k,v in c.items() if v>1] or '無重複')
  " openspec/specs/<capability>/spec.md
  ```
- **Windows 開發機**（Git Bash＋PowerShell）：
  - **換行一律 LF**：root `.gitattributes`（`* text=auto eol=lf`）讓文字檔不論 `core.autocrlf` 都以 LF 取出，讀原始碼的守門測試（剝註解、逐行比對）依賴這點。Git for Windows 的系統層預設為 `core.autocrlf=true`，在加入 `.gitattributes` 之前取出的 clone 工作樹可能仍是 CRLF，須在工作樹乾淨時重新取出一次：`git rm -r --cached -q .` 後 `git reset --hard`（會丟棄未 commit 的改動）；完成後 `git ls-files --eol` 不應出現 `w/crlf`
  - **pnpm 指令一律在 repo 內執行**：在 repo 外的 cwd 執行 `pnpm --dir …`，corepack 會改用 pnpm 12.9.1 並以 `ERR_PNPM_BAD_PM_VERSION` 失敗
  - **後端測試較慢**：在四核筆電（i5-8300H）上整套約 6 分鐘，逐路由驗證的單一 it 可超過 5 秒，所以 `hono-pickball/vitest.config.ts` 的 `testTimeout` 為 30 秒；核心套件的模組邊界測試在外部負載下也曾超過 5 秒，`packages/pickball-core/vitest.config.ts` 同為 30 秒。重負載指令一次只跑一個，同時跑會讓逾時增加而誤判
  - **路徑分隔符**：測試以 `node:path` 組出的路徑若要與字面量或 `/` 前綴比對，先以 `split(sep).join("/")` 正規化（Windows 以 `\` 分隔）
  - **後端測試偶發 `bad port`**：Windows 的 TCP 動態埠範圍可能含低埠號（本機 `netsh int ipv4 show dynamicport tcp` 為 1024～15000），其中有 undici 依 Fetch 規範封鎖的埠（如 6000、6665～6669、10080）；workerd 分到這類埠時，pool 會報 `Failed to start cloudflare-pool worker … fetch failed … bad port`，該測試檔整檔沒跑、其餘全過，不是逾時。重跑即可，不要因此改測試或逾時設定
  - **子程序不要以 `pnpm` 為執行檔啟動**：不經 shell 的 `execFileSync("pnpm", …)` 在 Windows 上只會找 `pnpm.exe`（fnm／corepack 只有 `pnpm.CMD`），Volta 的 `pnpm.exe` 又會把自己的目錄從子程序的 PATH 移除，下一層再呼叫就 `spawnSync pnpm ENOENT`。腳本與 E2E helper 一律以 `execFileSync(process.execPath, [<JS 進入點>, …參數])` 執行（wrangler 為 `hono-pickball/node_modules/wrangler/bin/wrangler.js`）；不要改用 `shell: true` 或 `execSync`，Node 只把參數以空白串接後交給 shell、不會跳脫，SQL 與路徑會被 shell 解析
  - **E2E**（Playwright）：
    - **以 `--workers=2` 執行**：預設 workers 為邏輯核心數的一半（i5-8300H 為 4），四核機器還要同時跑 Turbopack dev server 與 wrangler dev，firefox 會大量逾時，recording、mobile-chrome 也有少數逾時；實測 firefox 整段 96 failed → `--workers=2` 時 0 failed，耗時反而由 24m44s 減為 12m00s。這類逾時降 workers 重跑即過（mobile-chrome 的 4 個以 `--workers=1` 重跑通過）
    - **WebKit 已知失敗 10 個**（Playwright 1.60.0 的結果；升級到 1.66.1 後尚未在 Windows 重測）：當時附的 Windows 版 WebKit 在 client 端換頁（`experimental.viewTransition` 的換頁過場）時 renderer 會 crash，`nextjs-pickball/tests/e2e/specs/` 的 `match-stage.spec.ts:168`、`route-view-transition.spec.ts:38`／`:49`／`:79`、`tour.spec.ts:78`（行號以 2026-12-10 為準）這 5 個測試在 `webkit`、`mobile-safari` 兩個 project 為已知失敗：點擊後 `toHaveURL` 逾時，以 `--workers=1` 重跑仍失敗（mobile-safari 的 `tour.spec.ts:78` 偶爾通過）。mobile-chrome 在 `route-view-transition.spec.ts` 的同類逾時降 workers 即過，屬上一項的負載。不是產品錯誤，macOS 不受影響；不要為了讓它們通過而改產品或測試
    - **請求過不存在的網址後 `next dev` 會持續吃 CPU**：第一次回應不存在的網址（編譯 `nextjs-pickball/app/global-not-found.tsx`）後，即使沒有請求也佔用約一半以上的 CPU、記憶體持續增加，之後的測試會逾時。macOS 也會發生：`next dev` 會反覆重寫 404 頁的 chunk（實測 30 秒 169 次，檔案大小有時為 0），瀏覽器讀到一半就以 `ERR_CONTENT_LENGTH_MISMATCH`、`ChunkLoadError` 顯示「This page couldn’t load」。404 相關測試因此失敗時先看 log 有沒有 `ChunkLoadError`，有就重跑該批；正式建置的 chunk 是固定檔案，沒有這個問題。請求不存在網址的測試排到最後、以 `--workers=1` 跑：各瀏覽器 project 的「全站 404 頁」，以及 `i18n` 中名稱符合 `404 頁|關閉 JavaScript 時切換鈕仍指向|/en/no-such-page` 的 8 個（先以 `--grep-invert` 排除，最後再以 `--grep` 單獨跑）。跑過這些測試後，下一輪前先重啟 dev server（`reuseExistingServer` 會重用仍在吃 CPU 的那一個）；強制結束 dev server 後 `nextjs-pickball/.next` 快取可能損壞，重啟前先刪除 `nextjs-pickball/.next`
    - **非互動執行設 `PLAYWRIGHT_HTML_OPEN=never`**：有失敗時 HTML reporter 會開報告並等待
    - **globalSetup 的 seed 偶發 `fetch failed`**：`wrangler d1 execute DB --local …` 偶爾以 `fetch failed` 結束、0 個測試執行（約 20 次 globalSetup 出現 1 次），重跑即可

## Workspace 細節

- 前端：[`nextjs-pickball/CLAUDE.md`](./nextjs-pickball/CLAUDE.md)
- 後端：[`hono-pickball/CLAUDE.md`](./hono-pickball/CLAUDE.md)
- 核心套件：[`packages/pickball-core/CLAUDE.md`](./packages/pickball-core/CLAUDE.md)
