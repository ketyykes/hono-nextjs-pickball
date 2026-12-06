@AGENTS.md

# CLAUDE.md

本檔描述 **nextjs-pickball workspace**（monorepo 前端）。以下指令除特別標註外皆假設 cwd 在 `nextjs-pickball/`；從 repo root 執行請用 `pnpm --filter ./nextjs-pickball <script>`。

## 環境

- Node 版本固定為 `.node-version` 的 `22.22.2`；repo root 與本 workspace 各有一份，**以 root 為準**
- 套件管理工具為 pnpm；lockfile 只在 repo root（本 workspace 沒有自己的 `pnpm-lock.yaml`）

## 常用指令

- `pnpm dev` — Next.js dev server（**http://localhost:3005**，埠號由 `next dev --port 3005` 固定）
- `pnpm build` / `pnpm start` — 正式建置／執行建置產物
- `pnpm lint` — ESLint（編輯檔案時 root hook 也會逐檔自動跑，見 root CLAUDE.md「Hooks」）
- `pnpm test` — Vitest watch 模式；`pnpm test:ui` 開 UI 介面、`pnpm test:coverage` 產生 v8 覆蓋率
- `pnpm test:e2e` — Playwright E2E（八個 project，見「測試架構」）
- 執行單一測試檔：`pnpm test --run hooks/useScrollSpy.test.ts`（**`--run` 前不可加 `--`**，否則 vitest 收不到路徑會跑完整套）
- 以關鍵字過濾測試：`pnpm test -t "應回傳目前可視 section 的 id"`

## 架構總覽

Next.js 16 App Router + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui。**已是多路由、雙語系應用**（中文網址不帶前綴、英文帶 `/en`，見「多語系（i18n）」）。以下路由的檔案皆在 `app/[locale]/` 下（例如 `/matchmaker` 對應 `app/[locale]/matchmaker/page.tsx`）：

- `/` — 匹克球指南（Hero、TocBar、Part 01/02/03、Conclusion；Part 03 為擊球術語、好習慣、實力分級，資料在 `data/guide/{shotTerms,playHabits,skillLevels}.ts`。`/matchmaker/players` 新增參賽者表單的「實力分級表」連結指向 `/#levels`（英文語系為 `/en#levels`，經 `@/i18n/navigation` 的 `Link` 補前綴），快速帶入按鈕的級別名稱須與 `skillLevels` 同分數的分類名稱一致，由 `PlayerForm.test.tsx` 守住）
- `/quiz`、`/scoreboard`、`/tour`、`/health` — 測驗、單場 side-out 計分板、導覽動畫、健康檢查。`/scoreboard` **登入時以雲端為準**（經後端 API 同步，見「目錄約定」的 `lib/sync/`）：未綁定場次走計分板雲端同步，綁定場次（`?match=`）走雲端場次分槽（`useRemoteMatchSlotStore`）；訪客仍走 LocalStorage
  - `/scoreboard` **錄影**（scoreboard-recording capability）：ActionBar 的「錄影」開啟可拖曳、可收合的相機預覽懸浮框（`components/scoreboard/recording/RecordingPanel.tsx`），一般與專注模式皆可用。錄影狀態放在模組層級 store（`lib/scoreboard/recording/session-store.ts`，單一實例由 `browser-deps.ts` 的 `getRecordingSession()` 延遲建立），離開計分板不會遺失；影片與比分字幕（SRT，由 `captions.ts` 依比分時間軸產生）**只存在使用者裝置**，不上傳、不經雲端同步（`network-free.test.ts` 守住）。離開保護：錄影中或影片未存檔時，站內連結經 `useLeaveConfirm` 先確認、`beforeunload` 由 store 註冊，離開計分板或切到背景則停止錄影並保留成果
- `/matchmaker` — 對戰頁（場次舞台：本輪設定、場地色塊網格、比分輸入與送出、休息名單）。**全站 navbar 的 matchmaker 入口指向這裡**，SHALL NOT 同時掛第二條指向名單頁的連結。
  本頁另提供**匯出 JPG 與列印 PDF**：兩者共用
  `lib/matchmaker/export-scene.ts` 的同一份 `ExportScene`，JPG 走 `lib/matchmaker/scene-canvas.ts`
  的 canvas 手繪（**零外部套件**），PDF 走瀏覽器列印流程（`window.print()` + `app/globals.css`
  的 `@media print` 區塊 + `components/matchmaker/PrintSheet.tsx` 列印版）
  各場地色塊的「進入計分板」入口導向 `/scoreboard?match=<matchId>` 時，兩隊名稱行會顯示該隊球員姓名與雙色漸層色塊；獨立開啟 `/scoreboard`（無 `match` 參數）維持「我方」／「對方」純文字
- `/matchmaker/players` — 參賽者名單。**不在全站 navbar**，由 matchmaker 區段導覽抵達。navbar 的「對戰分配」在 `/matchmaker/*` 子頁亦標示 active（`aria-current="page"`），判定在 `lib/navActive.ts`
- `/matchmaker/history`、`/matchmaker/data` — 歷史賽果與資料匯入匯出，同樣不在全站 navbar
  - `/matchmaker/history` 登入態：`app/[locale]/matchmaker/history/page.tsx` 為 server component，由 client 小元件 `HistoryModeSwitch` 依 `resolveStorageMode` 擇一渲染；remote 掛 `RemoteHistoryView`（經 `useRemoteHistory` 讀雲端），其餘為 `HistoryView`（本機）；例外是儲存模式 `pending`（session 尚未確認）時只渲染等待中容器（`data-sync-status` 為 `pending`，session 無法確認時為 `unavailable` 並顯示失敗提示與「先用這台裝置的資料」按鈕），兩個歷史元件都不掛載。區間界線由前端以核心 `rangeBounds` 計算後傳給後端，後端不推算區間。雲端歷史 loading／load-failed 時保留區間篩選，只把紀錄區塊換成 `SyncStatusNotice`（且不顯示損毀提示），篩選器不卸載、焦點不遺失；失敗後改選區間即重新載入
  - `/matchmaker/data` 登入態差異：JSON 匯出的 players 與 currentRound 取自雲端（`GET /api/matchmaker/round`），history 取自雲端（`GET /api/matchmaker/history?order=asc`）；JSON 還原改為「從 JSON 備份匯入到雲端」（見下方「本機資料匯入雲端」），本機覆寫式還原只在訪客時渲染；參賽者 CSV 匯入以雲端名單計算後一次 `POST` import；歷史 CSV 登入時改讀雲端（`buildRemoteHistoryCsv`）；清除本機資料兩種模式相同（只清本機）
  - **本機資料匯入雲端**：登入後把訪客時期留在本機的五個 key（名單、回合、歷史、`scoreboard:matches:v1` 中屬於回合未完成場次的分槽、`scoreboard:current:v1`）一次 `POST /api/import`。
    - 入口：資料頁的 `LocalDataImportSection`（錨點 `#local-import`；本機無資料顯示「本機沒有可匯入的資料」且無按鈕、超過單次上限顯示 oversize 說明）；參賽者頁在名單 `synced` 且為空、本機有可匯入資料時顯示 `LocalImportNotice`（連到該錨點）；兩者只在雲端模式渲染，訪客 DOM 不變
    - JSON 還原在登入時的語意：`JsonBackupSection` 雲端分支選檔 → `parseBackup` → `backupToImportRequest`（計分板段為空）→ `POST /api/import`；雲端為空時整份匯入。回 409（雲端已有資料）時改走**附加**：`fetchAppendPreview` 以選檔當下的帳號讀雲端名單、`previewAppendPlayers` 算出「會新增／視為同一人」名單（規則 MUST 與後端 `appendLocalBackup` 逐字一致，前後端以同一組 fixture 各自測試），顯示附加確認與四條說明，使用者按「附加到雲端」才以按下當下的帳號 `appendBackupToCloud`（`POST /api/import/append`，回合不送）。每次選檔先清除前次狀態，晚到的舊結果以選檔序號丟棄。不寫入本機、不 reload
    - E2E 同步點：`tests/e2e/user-data/{local-import,history-sync,roster-sync}.spec.ts` 的 `JSON_CLOUD_IMPORT_HINT_TEXT` 必須與 `messages/zh-TW.json` 的 `matchmakerData.jsonCloudImportHint` 逐字相同
    - **使用者定案**：匯入成功後**保留**本機資料（不寫入、不清除任何本機 key）；雲端四張對戰分配機表任一已有本人資料即 409、整份不寫入（不覆寫；「匯入本機資料到雲端」區塊不合併，要以本機取代須先「重置名單」；JSON 備份入口則可確認後附加，見上一條）；雲端已有獨立計分板時略過該段並標 `skipped`；重複匯入被守衛拒絕，不產生重複歷史
    - 一次性雲端操作：以點擊當下 `useSession()` 的 user id 呼叫、`null` 時不送出，`unauthorized` 時 `refresh()`；兩個入口的文案 key 與結果轉換集中在 `components/matchmaker/local-import-view.ts`（`LOCAL_IMPORT_MESSAGES`、`describeImportOutcome`，回傳 `matchmakerData` namespace 的 `MessageDescriptor`，由元件翻譯），結果呈現共用 `LocalImportResultMessage`
  - `/matchmaker/players` 的「重置名單」在登入時呼叫 `POST /api/matchmaker/reset`，成功後不清除任何本機 key（本機資料是訪客時期的資料，留作匯入來源）；雲端的名單、回合、分槽與歷史由後端 reset batch 一併刪除
- `/matchmaker/stats` — 球員統計與排行榜，同樣不在全站 navbar。
  統計頁入口：`app/[locale]/matchmaker/stats/page.tsx` 依 `resolveStorageMode` 擇一渲染，登入時為 `RemoteStatsContent`（經 `useRemoteHistory` 讀雲端歷史），訪客與 session 載入中為 `LocalStatsContent`（本機內容；`pending` 時同樣掛它，由它依選擇器回報的顯示狀態顯示等待中提示；`pending` 有兩種來源：儲存模式未定〔等 session 確認，選擇器不交出本機資料；其中 session 無法確認時顯示狀態為 `unavailable`，見儲存三態條目〕與本機資料讀入前）；兩者共用下列計算與呈現元件。雲端歷史 loading／load-failed 時保留標題與區間篩選，只把排行榜區塊換成 `SyncStatusNotice`，焦點不遺失；失敗後改選區間即重新載入。名單 loading／load-failed 時仍整段以提示取代（不顯示標題與篩選器）。
  統計計算為 `lib/matchmaker/player-stats.ts` 的純函式 `computePlayerStats(history, players)`
  （球員範圍為「目前名單」與「歷史紀錄」的**聯集**，回傳已排序完成），呈現層為
  `components/matchmaker/PlayerStatsTable.tsx`（九欄）。區間篩選與空狀態**重用歷史頁的既有元件**
  （`HistoryRangeFilter`／`EmptyHistory`），SHALL NOT 另寫第二套。
  ⚠️ 本頁比照對戰頁形態直接持有 `useRosterStore`／`useRoundStore`，因此**載入時會經由兩個 store
  的 write effect 把三個 storage key 重新序列化回寫**（兩個 store 既有的 hydration pattern，非本頁引入）；
  頁面本身零 store setter 呼叫
- 上述**五頁**共用 `app/[locale]/matchmaker/layout.tsx` 的區段導覽（「對戰／參賽者／歷史／資料／統計」；分頁清單與 active 判定在 `lib/matchmaker/section-nav.ts`，不寫在元件內）。
  **列印時整條區段導覽會被 `@media print` 隱藏**，新增分頁不需要另加 CSS 規則
- `/login` — 登入頁（`LoginForm`；已登入時顯示「登出」按鈕）。**顯示哪種登入方式只看 `/api/session` 的 `signInMethods`**：`google` 為真顯示「使用 Google 登入」按鈕、`emailPassword` 為真顯示測試帳號表單，兩者皆真時按鈕在上、表單在下，兩者皆假顯示「此環境未開放登入」；快照不含 `signInMethods`（舊後端）時視為 `{ google: false, emailPassword: true }`。正式站只有 Google，本機預設只有測試帳號（`.dev.vars` 填了 Google 才多出按鈕）。Google 登入由 `lib/auth/session-client.ts` 的 `startGoogleSignIn(navigate?, redirects?)` 發起：POST `/api/auth/sign-in/social`（`provider: "google"`、`callbackURL`、`errorCallbackURL`；`redirects` 省略時預設 `/`、`/login`）。導回網址由呼叫端依語系計算——`LoginForm` 以 `useLocale()`＋`getPathname` 算出（英文為 `/en`、`/en/login`）後傳入，`lib/` 不讀語系；**只接受 `https:` 的回應 `url`** 才整頁導向（防止回應被竄改成 `javascript:` 等協定），絕不 throw、失敗回 `{ ok: false }`；`navigate` 參數只為單元測試替換導向。登入入口（navbar 的 `AccountEntry`）是否出現仍只看 `authEnabled`。**不在 navbar 的 `NAV_LINKS`**，由 navbar 的帳號圖示（`AccountEntry`）進入。帳號入口在所有寬度顯示（窄螢幕的空間由 `NAV_ITEM_BASE` 的連結內距與 navbar 容器間距讓出），載入中與 auth 停用時以隱形佔位元素保留寬度，回應前後導航連結位置不變
- 未匹配路由 — 由 `app/global-not-found.tsx`（`experimental.globalNotFound`）依語系渲染 `app/[locale]/not-found.tsx` 的內容，HTTP 404、含「回首頁」「前往對戰分配」（英文語系為英文）；`/api/*` 不經此頁（仍由 proxy 轉發後端）
- `app/api/[[...route]]/route.ts` — service binding proxy，把 `/api/*` 原樣轉發給 hono-pickball（瀏覽器視角 same-origin）。**不要在前端另寫 API route，後端邏輯一律放 hono-pickball**。轉發時 **`redirect: "manual"` 為必要**：binding 的 `fetch(url, init)` 預設跟隨轉址，後端的 3xx（OAuth callback 的轉址）會在 proxy 內被吞掉，瀏覽器收不到轉址與 callback 回應上的 `Set-Cookie`，登入就不會成立。實測 `next dev` 下 miniflare 的 service binding 同樣會跟隨轉址（加之前 GET `/api/auth/callback/google` 得 200 而非 3xx），所以本機與正式環境都需要這個設定

matchmaker 的儲存依登入態分流（引擎的分配、評分等純邏輯仍在前端或核心套件，是刻意決策，不是待搬的後端邏輯）：
- 儲存模式為三態（`resolveStorageMode`）：`local`（訪客、auth 停用，以及 hydration 後無上次登入提示的 session 載入中）全走 LocalStorage；`remote`（已登入）走雲端；`pending`（資料來源未定）一律不顯示也不操作資料。儲存模式為 `pending` 涵蓋伺服器輸出（無從得知提示）、hydration 前、session 載入中且帶上次登入提示；另有「本機資料讀入前」——此時儲存模式仍是 `local`，只是**顯示狀態**（`DataStatus`）為 `pending`（由 `lib/sync/sync-status.ts` 的 `localDataStatus(hydrated)` 判定，讀入後為 `local`）。兩種 `pending` 畫面統一顯示「正在載入資料…」（翻譯 key `sync.dataPending`，由 `SyncStatusNotice` 的 `pending` 呈現），不畫空狀態或預設值。
  **session 無法確認**（有上次登入提示，而 `/api/session` 請求失敗或帶提示等待逾時 10 秒）時，儲存模式仍為 `pending`，顯示狀態為 `unavailable`（由 `pendingDataStatus(snapshot)` 判定，使用端不自行讀快照欄位）：以 `load-failed` 的失敗文案（`syncStatusMessageKey("load-failed")` 回傳的 `sync.loadFailed`）加按鈕「先用這台裝置的資料」（`sync.localFallbackAction`）取代內容，不再自動退回本機。按下後呼叫 `chooseLocalFallback()` 進入本機備援（儲存模式 `local`），root layout 的 `LocalFallbackBanner` 常駐顯示 `localFallback.notice`；重新整理會再次連線雲端，但連上後本機資料沒有匯出入口，所以重新整理前須先到「資料」頁匯出 JSON 備份（`localFallback.notice` 即此提醒），連線後再選擇備份檔匯入雲端。無提示時請求失敗仍為 auth 停用的 `ready`（`local`）
- 登入後**參賽者名單**以雲端為準（`/api/matchmaker/*`，選擇器 `useRosterStore` 依 `resolveStorageMode` 切換）
- 登入後**回合與場次分槽**以雲端為準（`useRoundStore` 選擇器切 `useRemoteRoundStore`；計分板帶 `?match=` 時 `useScoreboardStore` 切 `useRemoteMatchSlotStore`）；**送出比分由後端權威**（`POST /api/matchmaker/round/matches/:matchId/score`，評分、回合完成狀態、歷史、刪除分槽在同一個 batch，前端不逐人 PUT 評分）
- 登入後**歷史讀取**以雲端為準（歷史頁、統計頁、歷史 CSV、JSON 匯出的 history 皆讀 `GET /api/matchmaker/history`）；區間界線由前端以核心 `rangeBounds(range, now)` 以使用者裝置時區算成毫秒（`from` 含、`to` 不含）後傳給後端，後端不計算區間（Workers 為 UTC，在後端算「今日」會讓台灣使用者到早上 8 點才換日）。歷史由 `useRemoteHistory` 讀取，`useRemoteRoundStore` 的 `history` 恆為空陣列（該 hook 不讀歷史，畫面一律由 `useRemoteHistory` 取得）；雲端略過的損毀列由 `droppedCount` 提示，不刪除
- 雲端模式下使用者操作不會改動本機 `matchmaker:roster:v1`（該 key 保留訪客時期名單，作為本機資料匯入雲端的來源）；但選擇器仍會掛載本機 hook（hooks 不可條件式呼叫），mount 時依既有逐筆降級規則讀取並寫回同一份名單
- 登入態 JSON 還原為「從 JSON 備份匯入到雲端」（見上方「本機資料匯入雲端」）；`buildRemoteBackupSnapshot()` 的 `history` 取自雲端
- **匯入歷史的約束**：① 匯入的歷史 MUST 寫入 `played_at`（`Date.parse(playedAt)`），否則歷史的區間查詢會漏掉；② 匯入的歷史以 `asc` 讀回時順序為 `played_at` 加插入順序，匯入時 MUST 依本機的追加順序插入，同時間的紀錄才會維持原順序；③ 登入時重置不碰本機，本機五個 key 皆保留，都可作為匯入來源

### shadcn/ui

- 設定檔 `components.json`（style: `new-york`、baseColor: `slate`、iconLibrary: `lucide`、`rsc: true`）
- `components/ui/` 由 shadcn CLI 管理，**不自行修改結構**；新增元件用 `pnpm dlx shadcn@latest add <component>`（**必須在 `nextjs-pickball/` 內執行**，`components.json` 在此）
- `lib/utils.ts` 的 `cn()` 是 `clsx` + `tailwind-merge` 組合工具

### 路徑別名

`@/*` 對應 workspace 根（不使用 `src/`）。於 `tsconfig.json` 與 `vitest.config.ts` **兩處同步設定**。

### 測試架構

- **單元測試（Vitest + happy-dom）**，鄰近程式碼以 `*.test.ts(x)` 放置，使用 `@testing-library/react`
  - `globals: true` **只在執行期成立**：`tsconfig.json` 的 `types` 為 `["react/canary"]`，**不含 `vitest/globals`**，因此 `describe`／`it`／`expect`／`vi`／`beforeEach` 一律**必須顯式 `import ... from "vitest"`**（既有測試檔全數如此）。省略 import 時 vitest 跑得過但 `tsc --noEmit` 會失敗，root Stop hook 會擋下
  - 全域 setup `tests/setup.ts` 每個測試後自動 `cleanup()`；include `**/*.{test,spec}.{ts,tsx}`，排除 `**/e2e/**`、`.next`
  - 語系切換相關的單元測試：`i18n/locale-switch.test.ts`（目標網址）、`i18n/hardcoded-han-final.test.ts`（允許清單最終狀態）、`i18n/hreflang.test.ts`（中間件的 hreflang `Link` 標頭）、`components/layout/LocaleSwitcher.test.tsx`、`components/layout/SiteNavbar.locale-switcher.test.tsx`（切換鈕在 navbar 的位置、窄螢幕連結零間距與品牌名 md／lg 斷點）、`components/layout/ReloadOnPathnameChange.locale.test.tsx`（跨語系 pathname 變化）、`components/scoreboard/Scoreboard.locale-switch.test.tsx`（錄影保護下的跨語系導覽）、`app/[locale]/layout.metadata.test.ts`（layout 的 `og:locale`、不設 robots、各頁 `generateMetadata` 不回傳 `openGraph`）
- **E2E（Playwright，`tests/e2e/specs/`）**：Chromium、Firefox、WebKit、Mobile Chrome、Mobile Safari 五個 project，另有 `user-data`、`recording`、`i18n` 三個專用 project（見下）
  - `webServer` 有**兩組**：先起 hono-pickball（:8787），再起 Next.js（:3005）。service binding 需前後端同時運行，缺一則 `/api/*` 相關 E2E 必失敗
  - `baseURL: http://localhost:3005`、`testIdAttribute: data-testid`
  - **E2E 登入夾具**：`playwright.config.ts` 的 `globalSetup`（`tests/e2e/global-setup.ts`）在 webServer 啟動後執行 migrate＋seed，再以 API 登入並存成 `tests/e2e/.auth/test-account.json`（已 gitignore）。**seed 只在 globalSetup 做，spec 不得自行 seed**：seed 會刪除同 email 的 user 並 cascade 刪除 session，使已存的 storage state 失效
    - 需要登入態的 spec 以 `test.use({ storageState })` 取用；登入／登出流程用新 context，**不得對共用 state 登出**
    - 缺 `hono-pickball/.dev.vars` 的 `TEST_ACCOUNT_*` 或 `ENVIRONMENT=development` 時，globalSetup 會刪除舊 state 並 warn，auth spec 整檔 skip
    - state 路徑與 skip 原因的單一來源是 `tests/e2e/helpers/storage-state.ts`
  - **`user-data` project**（第六個，Desktop Chrome、`testDir` 為 `tests/e2e/user-data/`、單 worker）：使用者資料（雲端同步）spec 只放 `tests/e2e/user-data/`，既有五個 project 維持訪客且不設 `storageState`；spec 以 `test.use({ storageState })` 取用登入態，`beforeEach` 呼叫 `tests/e2e/helpers/user-data.ts` 的 `clearTestAccountUserData()` 清空測試帳號的雲端資料（依 `USER_DATA_TABLES` 逐表刪除，含第二帳號）。spec 直接打 API 時用同檔的 `expectedUserHeaders()` 帶預期帳號標頭；換帳號 spec 為 `tests/e2e/user-data/account-switch.spec.ts`，使用 seed 衍生的第二帳號。驗收迴圈要多跑一次 `--project=user-data`（名單同步 spec 為 `tests/e2e/user-data/roster-sync.spec.ts`，回合與分槽同步 spec 為 `tests/e2e/user-data/round-sync.spec.ts`；訪客守護為 `tests/e2e/specs/matchmaker-local-mode.spec.ts`）
  - **`recording` project**（第七個，Desktop Chrome、`testDir` 為 `tests/e2e/recording/`、Chromium 假攝影機與麥克風旗標、不設 `storageState`）：錄影 E2E 只放這裡，假裝置旗標不能帶進其他瀏覽器；驗收迴圈要多跑一次 `--project=recording`
  - **`i18n` project**（第八個，Desktop Chrome、`testDir` 為 `tests/e2e/i18n/`、不設 `storageState`）：語系路由與英文介面的 E2E 只放這裡，既有五個瀏覽器 project 維持中文；驗收迴圈要多跑一次 `--project=i18n`

### 目錄約定

以下路徑皆相對 `nextjs-pickball/`：

- `app/` — `[locale]/`（各路由進入點與 `layout.tsx`，見「架構總覽」）、`site-document.tsx`、`global-not-found.tsx`、`fonts.ts`、`globals.css`、`api/`（不在 `[locale]` 下）
- `components/` — 依功能分子目錄：`ui/`（shadcn）、`auth/`（`LoginForm`）、`guide/`（指南區塊，共用小元件在 `guide/shared/`）、`layout/`（`SiteNavbar`、`AccountEntry`、`LocaleSwitcher`、`navItemStyles`——SiteNavbar 連結、AccountEntry 與 LocaleSwitcher 共用內距與配色）、`matchmaker/`（歷史與統計的雲端／本機分支元件：`HistoryModeSwitch`、`RemoteHistoryView`、`RemoteStatsContent`、`LocalStatsContent`）、`quiz/`、`scoreboard/`（`scoreboard/recording/` 為錄影懸浮框、離開確認框與 Blob 下載樣板 `downloadBlob.ts`）、`sync/`（`SyncStatusNotice`，同步狀態單行提示；`unavailable` 時另附「先用這台裝置的資料」按鈕，按鈕在 `role="status"` 之外；`LocalFallbackBanner`，本機備援期間常駐的固定定位提示，掛在 `app/site-document.tsx`）、`tour/`
  - `guide/` 的 client／server 分界：段落（`*Section`）、`Conclusion`、`CourtDiagram`、`shared/{BrandCard,MythRow,PriceStars}` 為 **server component**（以 `useTranslations("guide")`／`useLocale()` 同步取翻譯與資料，`guide` namespace 因此不必送到前端）；`Hero`、`HeroTourCta`（檔內沒有 `"use client"`，但只被 `Hero` 匯入，實際在 client 端執行，翻譯取 `home`）、`TocBar`、`PartDivider`、`shared/{Section,ComparisonTable,HighlightBox,TipCard}` 為 **client component**（`Hero`、`TocBar`、`PartDivider`、`Section` 需要 motion 或捲動監聽，其餘沿用既有的 `"use client"`）。server 段落傳給 client 外框的 props 只能是字串、數字、字串陣列與 React 元素（含 `t.rich` 的結果與 server 元件的渲染結果，例如 `<CourtDiagram />`、`<PriceStars />`），不得傳函式或元件參照（例如 `ComponentType`）；以陣列傳遞的 React 元素每個都要帶穩定 key（取自資料內的識別值，不用 index）；傳給 `ComparisonTable` 的 rows 由 `components/guide/comparison-table-keys.test.tsx` 檢查每個元素儲存格都帶 key；不得為了取翻譯而加 `"use client"`。`HeroTourCta` 的行為由 **tour-experience** capability 規範，不屬 pickleball-guide-page
- `hooks/` — 依 capability 分組。跨 capability 歸屬清單的**單一來源**是 `openspec/specs/pickleball-guide-page/spec.md` 的「互動行為由三支 hooks 提供且各有 smoke test」Requirement——**任何** capability 新增 hook 時，其 change 須一併更新該清單（歷史上曾漏更新導致規格失真）：
  - pickleball-guide-page：`useScrollShadow`、`useScrollSpy`、`useScrolledPast`
  - quiz：`useQuiz`；player-roster：`useRosterStore`；round-lifecycle：`useRoundStore`、`useRoundTimer`
  - scoreboard：`useScoreboardStore`、`useFullscreen`、`useOrientation`、`useFocusMode`
  - tour-experience：`useEnterAnimationProgress`、`useReducedMotion`
  - scoreboard-recording：`useRecordingSession`（訂閱錄影 store、錄影中依比分變化記錄字幕、切到背景停止、螢幕常亮、卸載時以微任務確認真的卸載才停止，避開 Strict Mode 雙掛載）、`useLeaveConfirm`（document 捕獲階段攔截站內連結，判定交給 `lib/scoreboard/recording/navigation-guard.ts`）、`useDraggablePosition`（Pointer Events 拖曳，邊界交給 `drag-bounds.ts`）
  - auth：`useSession`（回傳含 `hydrated`：伺服器快照為 false、hydration 後為 true，供 `resolveStorageMode` 判斷）
  - matchmaker 歷史雲端讀取：`useRemoteHistory`（歸 match-history 清單；唯讀，收 `enabled`、`userId`、`range`、`onUnauthorized`，依 `rangeBounds` 算界線並帶 `expectedUserId` 請求，換帳號即換世代、以擁有者標記擋前一帳號的資料；回傳 `items`、`total`、`droppedCount`、`syncStatus`）。使用端為 `RemoteHistoryView`、`RemoteStatsContent`；`HistoryModeSwitch` 與統計頁入口負責本機與雲端擇一
  - scoreboard 雲端同步：`useRemoteScoreboardStore`（歸 scoreboard 清單；由 `useScoreboardStore` 這個**選擇器 hook** 依 `resolveStorageMode` 在本機與雲端實作間切換，本機 hook 不改動；新增雲端 feature 比照此慣例，並同步更新上述主 spec 清單）
    - **帳號世代（四支雲端 hook 共通）**：hook 收 `userId` option，主 effect 依賴含 `userId`；一個世代內所有請求（載入、儲存、重試、重置、衝突重載）都帶該世代的 `expectedUserId`，換帳號即丟棄舊世代的待送變更並重新載入；以 reducer 保存的擁有者標記（`owner`）與 `userId` 不同時，render 期就不回傳前一帳號的資料、操作不送出；`userId` 為 `null` 時不發任何請求。一次性雲端操作（`CourtCard` 建立分槽、JSON 備份、CSV 匯入、本機資料匯入與雲端 JSON 匯入）以觸發當下 `useSession()` 的 user id 呼叫，未授權時 `refresh()`
    - 雲端 hook 實作要點：`HYDRATE`（載入雲端資料）不寫回；`createLatestWinsSaver` 於 effect 內建立；`Scoreboard.tsx` 在 `isContentBlocked`（`pending`、`unavailable`、`loading`、`load-failed`）時取代畫面，`data-sync-status` 屬性只在非 local 模式渲染
  - matchmaker 回合與場次分槽雲端同步：`useRemoteRoundStore`（歸 round-lifecycle 清單；由 `useRoundStore` 選擇器切換，本機實作 `useLocalRoundStore`）、`useRemoteMatchSlotStore`（歸 scoreboard 清單；由 `useScoreboardStore` 選擇器在帶 `matchId` 時切換）
    - `useRemoteRoundStore` 實作要點：回合變更走命令佇列（單一在途），送出時以最新已確認回合重新套用命令，不送算好的舊快照；送出比分走 `POST …/score`，不逐人 PUT 評分；回合 409 整份重載（回合與分槽）並呼叫 `reloadRemotePlayers`，401 交給 session refresh；全部分槽由本 hook 一併載入並以 `remoteMatchSlots` 回傳（雲端模式有值，本機為 `null`）
    - `useRemoteMatchSlotStore` 實作要點：分槽不存在代表場次已失效（`bindingStatus` 為 `missing`），此時不寫入
    - 對戰頁雲端模式：回填與鎖定判定以 `remoteMatchSlots` 為來源、不呼叫 `clearMatchSlots`（後端送出比分的 batch 已刪除分槽）；名單就緒（`isRosterReady`）前不回填，effect 依賴陣列含 `remoteMatchSlots` 與 `isRosterReady`；`CourtCard` 經 `remoteNavigate` 先 await 分槽 `PUT`（version 0），結果為 ok 或 conflict 才導向 `/scoreboard?match=<id>`，其他結果顯示錯誤
  - matchmaker 名單雲端同步：`useRemoteRosterStore`（歸 player-roster 清單；由 `useRosterStore` 選擇器切換，本機實作 `useLocalRosterStore`）
    - 雲端 hook 實作要點：每位參賽者一個最新優先佇列、任一 409 整份重載、401 交給 session refresh；loading、load-failed、重載中、重置中都不送出也不改名單
    - 對戰、參賽者、統計三頁在 `isContentBlocked(status)`（`pending`、`unavailable`、`loading`、`load-failed`）時以 `SyncStatusNotice` 取代內容，`data-sync-status` 只在非 local 時輸出
- `lib/` — `utils.ts`（cn）、`health.ts`、`navHeight.ts`、`navActive.ts`（navbar 連結 active 判定）；`auth/`（session-client：`fetchSession` 請求失敗（非 200、形狀不符、網路錯誤）回 `null`，不再當成 auth 停用；session-store：依提示把 `null` 轉為無法確認或 auth 停用的 ready，並提供 `chooseLocalFallback`（只在無法確認時有效，切為本機備援）；session-hint：只存布林的「上次確認為已登入」提示）、`matchmaker/`（名單、儲存、匯出入、計時等留在前端的模組，如 roster、storage、round-storage、round-timer、csv、scene-canvas）、`scoreboard/`（storage、storage-keys、match-slots、radio-navigation；`recording/` 為錄影模組：support、quality、quality-storage、mime-type、captions、file-name、save-video、navigation-guard、drag-bounds 等純函式，session-store，以及例外層 browser-deps）、`sync/`（雲端同步共用基礎：`storage-mode` 的 `resolveStorageMode`（回傳 `local`／`remote`／`pending` 三態）與 `pendingDataStatus`（儲存模式 `pending` 時回 `pending` 或 `unavailable`）、`api-client` 的 `requestJson`、`latest-wins-saver` 的 `createLatestWinsSaver`、`sync-status` 的 `SyncStatus`、`DataStatus`（`SyncStatus` 加 `pending`、`unavailable`）、`localDataStatus`（本機資料讀入前為 `pending`）、`isContentBlocked`、`syncStatusMessageKey`（回傳 `sync` namespace 的翻譯 key 或 `null`，不回傳文案；等待中、按鈕、本機提示的文案是 `sync.dataPending`、`sync.localFallbackAction`、`localFallback.notice`，由元件以 `useTranslations` 取得））
  - `lib/sync/api-client.ts` 的 `requestJson`：**必填 `expectedUserId`**，每個請求帶 `X-Expected-User-Id`；只用呼叫端給的值、不讀 session store，401（含 `ACCOUNT_MISMATCH`）分類為 `unauthorized`。API 包裝（`roster-api`、`round-api`、`remote-transfer`）一律以 `expectedUserId` 為第一參數
  - `lib/sync/roster-api.ts`：名單 API 薄包裝，一律經 `requestJson`
  - `lib/sync/round-api.ts`：回合、場次分槽、送出比分的路徑字串與回應 schema 的唯一來源，一律經 `requestJson`，hook 不自行拼路徑
  - `lib/sync/history-api.ts`：歷史路徑字串與回應 schema 的唯一來源（`fetchRemoteHistory(expectedUserId, { from, to, order })`），一律經 `requestJson`，hook 與 `remote-transfer` 不自行拼路徑
  - `lib/sync/local-import.ts`：`/api/import` 路徑字串的唯一來源，一律經 `requestJson`。`buildLocalImportPayload()` 只經既有 reader 讀本機五個 key（分槽只讀回合未完成場次、歷史依 `matchId` 去重並回報略過筆數、以核心 `checkImportLimits` 判定 `oversize`：五段包裝後各 ≤ 1,900,000 位元組、參賽者 ≤ 500 位，與後端同一份判定），本模組不寫入本機（reader 遇損毀資料的既有清理除外）；`importLocalData(expectedUserId, payload)` 分類為 `imported`／`cloud-not-empty`（409）／`too-large`（413）／`unauthorized`（401）／`failed`；`backupToImportRequest()`、`hasImportableLocalData()`（oversize 時仍為 true，由資料頁顯示說明）
  - `lib/sync/round-command-queue.ts`：回合命令佇列（無 React 相依，由 `useRemoteRoundStore` 持有），單一在途、先進先出
  - `lib/matchmaker/remote-transfer.ts`：資料頁雲端分支（備份快照與歷史 CSV 的歷史皆經 `fetchRemoteHistory({ order: "asc" })` 取自雲端），413 → `importTooLarge` 文案，含 `importRemoteRoster`、`buildRemoteBackupSnapshot`、`buildRemoteHistoryCsv(userId, locale)`、`REMOTE_TRANSFER_DESCRIPTORS`（失敗回傳 `matchmakerData` 的 `MessageDescriptor`，由元件翻譯）
  - **18 個純邏輯模組已移至核心套件 `@pickball/core`**（`scoreboard/{types,rules,reducer}`、`matchmaker/{types,allocation-types,allocation,candidates,duplication,pairing,rating-math,rating-types,rating,labels,round-types,round,history,history-range,transfer-types}`），這裡的舊路徑已不存在，且不留 re-export 轉址殼；一律從 `@pickball/core/<area>/<module>` 匯入。**它們的單元測試刻意留在 `lib/{scoreboard,matchmaker}/*.test.ts` 原位**（主 spec 以測試檔路徑為驗收錨點），不是漏搬。`next.config.ts` 以 `transpilePackages: ["@pickball/core"]` 讓 Next 轉譯該套件的 `.ts` 原始碼。新增純邏輯模組是否放核心套件，見 [`packages/pickball-core/CLAUDE.md`](../packages/pickball-core/CLAUDE.md)
  - **瀏覽器 I/O 擺放慣例**（repo 級慣例）：`localStorage` 讀寫放 `lib/`（如 `matchmaker/round-storage.ts`、`scoreboard/storage.ts`）；`Blob`／`<a download>`／`File.text()` 等下載與選檔樣板放**元件層**（如 `components/matchmaker/downloadTextFile.ts`、`FileTextPicker.tsx`）。唯一例外：`lib/matchmaker/scene-canvas.ts`——canvas 繪製與 Blob 下載不可分割，理由見下方 TDD 例外清單與該檔檔頭
- `i18n/` — 語系設定與守門，模組清單見「多語系（i18n）」；語系切換相關：`locale-switch.ts`（`switchTargetLocale`、`localeSwitchHref`，目標網址的唯一計算處）、`locale-names.ts`（`LOCALE_NATIVE_NAMES`，切換鈕上的語言名稱，允許清單的永久項目）、`seo.ts`（`openGraphFor`，只由 `app/[locale]/layout.tsx` 使用）；`messages/{zh-TW,en}.json` 為翻譯檔
- `data/` — `guide/`、`quiz/`、`tour/` 純 TS 資料檔（`quiz/` 有中英兩個題庫模組 `questions.ts`／`questions.en.ts`，由 `question-bank.ts` 依語系選取）

### 多語系（i18n）

使用 next-intl（`middleware.ts` 的 `createMiddleware(routing)`）。語系設定的**唯一來源**是 `i18n/routing.ts`：`zh-TW`（預設、網址不帶前綴，`/zh-TW/*` 轉址到無前綴）與 `en`（`/en/*`）；不依瀏覽器語言轉址、不寫語系 cookie（`localeDetection: false`、`localeCookie: false`）。matcher 排除 `api`、`_next`、`_vercel` 與帶副檔名的路徑。

- **目錄**：`i18n/`（`routing`、`request`〔不讀 cookie／header，否則頁面退化為動態〕、`navigation`、`html-lang`、`seo`、`page-metadata`、`locale-path`、`locale-switch`、`locale-names`、`pick-messages`、`client-namespaces`、`icu-arguments`、`hardcoded-han-allowlist`）；`messages/{zh-TW,en}.json`，`zh-TW.json` 是 key 的唯一定義（`global.d.ts` 以 `AppConfig` 宣告型別），頂層 key 為 namespace、各層 camelCase、深度 ≤ 3，兩檔 key 集合與 ICU 參數須一致（`messages/messages.test.ts` 守住）。中文值搬進翻譯檔時須與原字面量逐字相同
- **文件外殼**：`app/site-document.tsx` 是 `<html lang>`、`<body>`、`SiteNavbar`、`LocalFallbackBanner`、`ViewTransition`、`NextIntlClientProvider` 的唯一外殼；`app/[locale]/layout.tsx`（`generateStaticParams`、`dynamicParams = false`、`hasLocale`、`setRequestLocale`、依語系的 `metadata`〔title、description、`openGraph` 的 `og:locale`；兩個語系都不設 robots、可被索引〕；`dynamicParams = false` **不可移除**：帶副檔名的網址如 `/foo.txt` 不經中間件、會以 `foo.txt` 成為 `[locale]`，沒有它就進 layout 才 `notFound()`，root layout 之上沒有 not-found boundary，SSR 會退化成 `__next_error__` 錯誤外殼）與 `app/global-not-found.tsx`（未匹配路由的 404，以 `getLocale()` 取語系）都只是包它的薄層。`global-not-found.tsx` 另掛 `components/layout/ReloadOnPathnameChange`：Next 16.2.9 從 global-not-found 做 soft navigation 時畫面會停在 404（新樹沿用舊 404 樹的 root layout 標記而不觸發整頁載入），它在 pathname 改變時整頁重新載入，**不是多餘元件，不可移除**（根因見 change `i18n-routing-foundation` 的 design）。它是全專案**唯一**以行內 lint 例外（`eslint-disable-next-line no-restricted-imports`）直接匯入 `next/navigation` 的 `usePathname` 之處：`@/i18n/navigation` 的 `usePathname` 會去掉語系前綴，`/en/x` 與 `/x` 因此相同，從 404 以 client 端導覽跨語系離開時不會觸發重新載入（語系切換鈕是原生 `<a>` 整頁載入，不經此元件；這是為任何跨語系 soft navigation 預留的防線）；要比對含前綴的實際網址只能用原始 API。新增第二處例外前先確認真的無法用 `@/i18n/navigation`
- **語系切換鈕**：`components/layout/LocaleSwitcher.tsx`，位置在 `SiteNavbar` 帳號入口之後、`<nav>` 之外（`<nav>` 內只放五個導覽連結），帶 `data-locale-switcher`，文字在 `lg` 以下為 `sr-only`。它是**原生 `<a>` 整頁載入、不攔截點擊**（不用 next-intl 的 `Link`／`useRouter`、不加 `aria-label`）：next-intl 的 `Link` 帶 `locale` prop 時一律加前綴（目標是預設語系時也會是 `/zh-TW/...`），錄影保護下確認離開後，`Scoreboard` 以 `splitLocalePrefix` 拆前綴時認不得 `/zh-TW`，會導向錯誤網址；原生 `<a>` 同樣由 `useLeaveConfirm` 在 capture 階段攔下，確認後走 `Scoreboard` 既有的跨語系分支。語言名稱（`繁體中文`、`English`，各以該語言書寫、不翻譯）只來自 `i18n/locale-names.ts`，`LocaleSwitcher.tsx` 本身不含漢字；目標網址只由 `i18n/locale-switch.ts` 的 `localeSwitchHref` 計算（拆前綴用 `locale-path.ts` 的 `splitLocalePrefix`）。渲染時只算路徑（SSR 與 hydration 一致），查詢字串與錨點在 pointerdown／focus／keydown／mouseenter 時才以 `window.location` 補上，不得改成 mount 時讀取。鈕上的「繁體中文」在 `<header>` 內，英文 E2E 的中日韓字元掃描須先排除 header（例外：`tests/e2e/i18n/no-cjk.spec.ts`、`tests/e2e/i18n/navbar.spec.ts` 與 `components/layout/SiteNavbar.en.test.tsx` 只移除 `[data-locale-switcher]`，讓 navbar 與帳號入口仍受檢）
- **靜態產出**：`app/[locale]/` 下每個 server page／layout 都要接 `params` 並呼叫 `setRequestLocale(locale)`。漏寫在 build 路由表**可能看不出來**（layout 與 page 共用 next-intl 的 request cache 而互相遮蔽；L1 實測於不使用 next-intl server API 的頁面），只能逐檔審查
- **client namespace**：client 元件只收到所需的 namespace——在 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES` 登記範圍，由 server 端以 `pickMessages(messages, CLIENT_NAMESPACES.<範圍>)` 傳給 `NextIntlClientProvider`；目前範圍為 `shell`（`navbar`、`account`、`localFallback`，由 `app/site-document.tsx` 傳）、`login`（`account`、`login`）、`matchmaker`（`sync`、`errors`、`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`，`app/[locale]/matchmaker/layout.tsx` 包住分頁列與五個子頁；兩個 page 都是 client component，無法自包 provider，所以五頁共用這一包。後續追加 namespace 時以 delta MODIFIED 同步主 spec Scenario「登記的範圍」與 `client-namespaces.test.ts` 的期望值，該 it 名稱不寫數量、不再改名）、`scoreboard`（`sync`、`scoreboard`、`recording`，`app/[locale]/scoreboard/page.tsx` 傳；計分板與錄影元件都在這一頁，`scoreboard` namespace 的 `metaTitle`／`metaDescription` 因此也送到前端，屬刻意接受）、`home`（`home`，`app/[locale]/page.tsx` 傳，給 `Hero`、`HeroTourCta`、`TocBar`）、`tour`（`tour`，`app/[locale]/tour/page.tsx` 包住 `TourShell`）、`quiz`（`quiz`，`app/[locale]/quiz/page.tsx` 包住 `QuizClient`；頁首與 metadata 用的 `heading`／`intro`／`metaTitle`／`metaDescription` 因此也送到前端，量小、刻意接受）；只在 server 用的 namespace（`site`、`notFound`、`health`，以及首頁指南散文 `guide`——段落皆為 server component，**`guide` 不得登記**，否則整份長篇散文會序列化進頁面 HTML，由 `i18n/client-namespaces-guide-tour.test.ts` 守住）不登記。頁面的 client 部分需要翻譯時，由該頁的 server `page.tsx`／區段 `layout.tsx` 以巢狀 `NextIntlClientProvider` 包住；巢狀 provider 的 `messages` 是**整包取代、不合併**上層，所以範圍陣列必須列出該範圍 client 元件用到的**所有** namespace（含共用的），漏列時 console 會報 `MISSING_MESSAGE`。**單元測試抓不到漏列**（替身的 provider 是透明外框），只能靠 `i18n` project 的 E2E。新增範圍時逐項列出 namespace，不展開其他範圍、不建立共用常數；**matchmaker 子頁若再包一層 provider，範圍陣列 MUST 含 `sync`、`errors`**，否則子頁的同步提示或對戰頁的核心錯誤會缺字
- **key 命名與 metadata**：頁面 `<title>` 一律用 key `metaTitle`、description 用 `metaDescription`。頁面 metadata 一律寫 `generateMetadata({ params })`，經 `i18n/page-metadata.ts` 的 `pageMetadata(locale, namespace, extra?)` 取該 namespace 的 `metaTitle` 與（有的話）`metaDescription`；新增頁面時把 namespace 加進該檔的 `PageNamespace` 聯集。`locale` 型別是 `Locale`（`params: Promise<{ locale: Locale }>`），傳 `string` 會 TS2769。`extra` 只接受 `robots`（`login`、`health` 傳 `{ index: false, follow: false }`）；公開頁**不得在回傳物件放 `robots` 或任何值為 `undefined` 的欄位**——metadata 是淺層合併，`description: undefined` 會把 layout 的 description 蓋成空值；`openGraph`（`og:locale`）只能由 layout 提供（`i18n/seo.ts` 的 `openGraphFor`），頁面回傳會整個蓋掉。`app/[locale]/not-found.tsx` 的 `generateMetadata` 同樣收得到 `params`。不得以 `import zhTW from "@/messages/zh-TW.json"` 取靜態值，尤其不得出現在 client component（會把整份翻譯檔打進前端）。同步 server component 用 `useTranslations`，async 用 `getTranslations`
- **非 React 模組不碰 next-intl**：`lib/**`、`hooks/**` 的純函式與 `@pickball/core` 不得匯入 next-intl（含型別），也不得以值匯入翻譯檔；改為回傳翻譯 key，由元件層 `useTranslations` 翻譯。範本是 `lib/sync/sync-status.ts`：key 型別以 `import type zhTW from "@/messages/zh-TW.json"` 推導（`keyof (typeof zhTW)["sync"]`，只在編譯期存在），以 `Record<狀態, Key | null>` 查表回傳；元件端 `t(key)`。需要插值時回傳 `@/i18n/message-descriptor` 的 `MessageDescriptor<K>`（`{ key, params? }`，`params` 的值只有字串與數字），元件端 `t(d.key, d.params)`（範例 `lib/scoreboard/recording/captions.ts`；對戰分配資料區段的 `lib/matchmaker/remote-transfer.ts`、`print-guard.ts`、`roster-csv.ts` 的列錯誤 `reason` 與 `components/matchmaker/local-import-view.ts` 同此作法）。數字參數不加 `number` 格式（避免千分位改變輸出）；不要把已翻譯的字串當參數拼句，整句各自成為一個 key（例外：清單式格式而非語法拼句者，如名單 CSV 列錯誤 `matchmakerData.rosterCsv.rowError` 的 `{reason}` 與缺欄錯誤的 `{headers}`，由元件先翻譯片段再帶入）。對應的單元測試以原始碼檢查守住「只以型別匯入翻譯檔、不匯入 next-intl」（範例 `lib/sync/sync-status.keys.test.ts`）
- **固定語系的整段輸出**：要整段以同一語系產出的內容（例如錄影的 SRT 字幕）在**開始時鎖定翻譯函式**，之後每一筆都用鎖定的那個（範例 `hooks/useRecordingSession.ts` 在 `start()` 把最新的 `t` 存進 ref）；不要每筆即時讀當下的 `t`
- **儲存下來的文字**：會寫進 localStorage 或資料結構的值不存翻譯後的文案，改存語系中立的佔位值、**顯示時才翻譯**（範例 `lib/scoreboard/missing-player.ts`：`MISSING_PLAYER_NAME` 沿用既有中文佔位值以相容舊資料，元件以 `isMissingPlayerName` 判斷後顯示翻譯）
- **開發者訊息**：`console.warn`／`console.error` 等只給開發者看的訊息不翻譯；允許清單已是最終狀態、不得新增項目，所以新寫的開發者訊息用英文（或只寫在既有逐檔永久項目的檔案內），不得為此新增清單項目或使用目錄項目
- **既有測試的中文比對值**：中文常數從 `lib/<領域>/<模組>.ts` 移走時，建立 `tests/zh-text/<模組>.ts`，以**與舊匯出同名**的方式提供中文值，值一律讀自 `messages/zh-TW.json`（不得寫字面值），既有測試只把 import 來源改過去、斷言不動——這樣既有斷言同時守住「翻譯檔的中文與搬移前逐字相同」。範例 `tests/zh-text/sync-status.ts`（`syncStatusMessage`、`DATA_PENDING_MESSAGE`、`LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE`）。檔名撞名時放在對應子目錄。產品程式碼不得匯入 `tests/zh-text/**`
- **導覽**：`Link`、`useRouter`、`usePathname`、`redirect`、`permanentRedirect`、`getPathname` 一律從 `@/i18n/navigation` 匯入（會保留目前語系）；直接匯入 `next/link` 或 `next/navigation` 的這些 API 會被 ESLint `no-restricted-imports` 擋下（測試檔與 `tests/**` 除外；`notFound` 等其他 API 不限）。從 DOM 取得的站內網址先以 `i18n/locale-path.ts` 的 `splitLocalePrefix` 拆出語系再導覽，不自行處理 `/en` 前綴；寫死站內路徑的原生 `<a>` 改用 `Link`
- **server component 內不要用 `Button asChild` 包 `@/i18n/navigation` 的 `Link`**，要把按鈕抽成 client 元件（範例 `components/layout/NotFoundActions.tsx`，文字由 server 端取翻譯後以 props 傳入）：server 端的 next-intl `Link` 取語系時會 suspend，被 Radix Slot 包住時，頁面文件載入後的 hydration 偶發 `Slot failed to slot onto its children`（404 頁修正前實測直接開啟 6/12、站內導覽 5/12；站內導覽到 global-not-found 一律整頁載入，沒有 soft navigation）；client 端 `Link` 以 `useLocale` 同步取語系，不會 suspend
- **單元測試替身**：`tests/setup.ts` 全域 mock `next-intl`（以真實翻譯檔渲染，預設 `zh-TW`）與 `@/i18n/navigation`（轉接回 `next/link`／`next/navigation`，既有對 `next/navigation` 的 mock 仍有效）；要測英文用 `tests/i18n-mock.ts` 的 `setTestLocale("en")`，每個測試後自動還原。`tests/i18n-mock.ts` **不得匯入 `"next-intl"`**（會循環）。`next-intl/server` 也被全域替換（`getTranslations({ locale, namespace })`／`getTranslations(namespace)`、`getLocale`、`getMessages`、`setRequestLocale` 為 no-op），所以 `generateMetadata` 可在單元測試直接 `await generateMetadata({ params: Promise.resolve({ locale: "en" }) })`。client 與 server 替身的翻譯函式都帶 `onError` 直接丟錯：**缺 key 或缺 ICU 參數時測試轉紅**（`t.has` 不受影響），不要為了讓測試過而移除；tsc 抓不到 ICU 參數缺漏，這是唯一的守門。替身的已知落差：`setTestLocale("en")` 下替身的 `Link`／`useRouter().push` **不會補 `/en` 前綴**（只有 `getPathname` 依語系計算），要驗證前綴須在檔內 `vi.unmock("@/i18n/navigation")`（範例 `i18n/navigation.test.tsx`）或改用 E2E。`vitest.config.ts` 的 `server.deps.inline: ["next-intl"]` 不可移除
- **核心錯誤訊息**：顯示核心失敗結果（`round.ts` 的回合操作、轉移錯誤等）一律經 `@/i18n/describe-error` 的 `describeError(t, error)`，`t` 為 `useTranslations("errors")`（型別 `ErrorsTranslator`）：有 `errorCode` 且翻譯檔查得到時用當前語系文案，否則退回失敗結果自帶的 `message`。不要直接顯示 `result.message`，也不要自行 `t(result.errorCode)`。`errors` 目前只登記在 `CLIENT_NAMESPACES.matchmaker`，對戰頁（`app/[locale]/matchmaker/page.tsx` 的四個回合操作）已接線；資料頁的轉移錯誤（`transfer.*`）同樣一律經 `describeError`：`parseBackup`、`writeBackup`、`writeRosterPlayers` 的失敗帶可列舉的 `errorCode`，`JsonBackupSection`、`RosterCsvImportSection` 以 `describeError` 顯示；`transfer.missingRosterCsvHeaders` 的 `headers` 由 `RosterCsvImportSection` 以目前語系 CSV 詞彙的欄名與 `matchmakerData.rosterCsv.headerSeparator` 組成，不用核心 `missingRosterCsvHeadersParams` 的回傳值；其他範圍的 client 元件要顯示核心錯誤時，再把 `errors` 加進該範圍，並以 delta MODIFIED「client 元件只收到所需的 namespace」同步範圍內容與 `i18n/client-namespaces.test.ts` 的期望。錯誤碼規則見 [`../packages/pickball-core/CLAUDE.md`](../packages/pickball-core/CLAUDE.md)「錯誤碼」
- **hooks 自組的失敗**：hooks（如 `useRoundStore`、`useRemoteRoundStore`）自己組出、沒有核心 `errorCode` 的失敗，回傳 `{ ok: false, code, messageKey }`（`messageKey` 為 `roundStore` namespace 的 key，不帶 `message`）；型別以 `lib/matchmaker/round-store-failure.ts` 的同名型別別名放寬回傳聯集。頁面以 `"messageKey" in result` 分流：有就 `useTranslations("roundStore")` 翻譯，否則交給 `describeError(tErrors, result)`。新增 hooks 失敗時沿用此範式，不要在 hooks 內放文案
- **對戰分配共用標籤**：隊名、對戰方式、組成、平手、性別等前端顯示一律取 `matchmakerLabels` namespace（例：`team.teamA`、`format.singles`、`gender.male`、`playerSummary`），不匯入核心的 `labels.ts`（它保留中文參考值供核心與 spec 使用；前端唯一的匯入者是 `lib/matchmaker/csv-vocabulary.zh-TW.ts`，作為中文 CSV 儲存格文字的來源）。需要依列舉值切換的句子用 ICU `select` 並傳**列舉值**（如 `{team, select, teamA {…} other {…}}`、`{gender, select, …}`），**不要把已翻譯的字串當參數傳入**；中文 regression guard 必須逐一渲染每個 select／plural 分支
- **CSV 詞彙**：名單與歷史 CSV 的欄名、性別寫法、儲存格文字與分隔符放在資料模組 `lib/matchmaker/csv-vocabulary.ts`（`CSV_VOCABULARY: Record<Locale, CsvVocabulary>`，內容在同目錄 `csv-vocabulary.{zh-TW,en}.ts`），不放翻譯檔——匯入要在任何介面語系辨識兩套標題，lib 不得以值匯入翻譯檔。**匯出必帶語系**：`historyToCsv(entries, { locale })`、`buildRemoteHistoryCsv(userId, locale)` 的 `locale` 必填，元件以 `useLocale()` 傳入；**匯入接受兩語系**：`parseRosterCsv(text)` 不接語系，每欄以 trim＋小寫比對所有語系的欄名，性別寫法為兩語系聯集。歷史 CSV 的比分分隔符依語系：中文全形「：」（與變更前逐字相同）、英文 en dash `–`（U+2013；半形 `:` 與 `-` 會被試算表轉成時間或日期）；英文詞彙不得含中日韓字元（`csv-vocabulary.test.ts` 守住）。`csv-vocabulary.zh-TW.ts` 是允許清單的逐檔永久項目（中文 CSV 是檔案格式而非介面文案）；詞彙模組不匯入 next-intl，E2E 可直接匯入
- **日期格式化**：對戰時間以帶 locale 的原生 `Intl.DateTimeFormat`（裝置時區、不設 `timeZone`、`hourCycle: "h23"`）格式化，不用 `useFormatter`（不設全域 `timeZone` 會有 `ENVIRONMENT_FALLBACK` 警告，設了又與 CSV 的裝置時區不一致）。前提是**只在 client hydration 後執行**：寫在 client 元件 `HistoryRecordCard` 內，該卡片只在資料就緒後渲染，SSR 不輸出 `<time>`；不得移到 server component、`generateMetadata` 或 SSR 會執行的路徑。ICU 的 `zh-TW` 日期在年月日與時間之間輸出 U+2009（細空格），元件以正規化換成一般空格，維持與變更前相同的「YYYY/MM/DD HH:mm」
- **數值參數**：強度分數等要顯示兩位小數的值，一律先 `toFixed(2)` 成字串再傳給 ICU（以數字傳入會依數字格式化，`3.00` 變成 `3`）；要走 plural 的計數則傳數字
- **英文資料模組**：`data/guide/*.ts` 中文模組留在原地，英文版放同目錄 `<模組>.en.ts`，匯出名加 `En` 後綴（範例 `data/guide/skillLevels.en.ts` 的 `skillLevelsEn`），只以 `import type` 取中文模組的型別、逐筆結構與識別欄位與中文版相同（`skillLevels` 由 `skillLevels.en.test.ts`、其餘九組由 `data/guide/bilingual.test.ts` 守住；新增資料欄位或模組 MUST 同步兩語系並更新 `bilingual.test.ts` 的模組清單——它也會檢查目錄內所有 `*.en.ts` 都已納入）。server 端一律經 `data/guide/guide-data.ts` 的 `getGuideData(locale)` 選取（同一物件參照、不複製）；**client 元件不得以值匯入 `@/data/guide/`**（會把資料打進 bundle），唯一例外是 `TocBar` 匯入兩語系 `tocItems`，由 `components/guide/client-data-imports.test.ts` 守住。測驗題庫照同一套寫法：中文 `data/quiz/questions.ts` 的 `QUESTION_BANK` 原地不動，英文為同目錄 `questions.en.ts` 的 `QUESTION_BANK_EN`（常數是 SCREAMING_SNAKE_CASE，後綴寫成 `_EN`），逐題結構由 `data/quiz/questions.en.test.ts` 守住；server 端以 `data/quiz/question-bank.ts` 的 `getQuestionBank(locale)` 選取，經 props 傳給 client（`QuizClient` → `QuizShell` → `useQuiz(bank)`），client 模組對 `data/quiz/` 只能 `import type`，由 `components/quiz/question-bank-imports.test.ts` 守住；`questions.ts` 是允許清單的逐檔永久項目（`i18n/hardcoded-han-quiz.test.ts` 守住測驗範圍只剩這一項）。英文資料模組與元件原始碼不得出現金額或幣別字樣（`NT$` 只放翻譯檔的台灣市場段標題，`data/guide/priceStars.test.ts`、`messages/tw-market-label.test.ts` 守住）。`PlayerForm` 快速帶入按鈕的名稱（`players.form.preset*`）須與同語系實力分級表同分數的 `name` 一致，兩語系各由 `PlayerForm.test.tsx`、`PlayerForm.en.test.tsx` 綁住
- **rich text**：翻譯值內的強調一律用標籤、由元件以 `t.rich(key, { strong })` 等 handler 渲染（指南段落共用 `components/guide/shared/rich-text.tsx` 的 `strong`；強調色用 `<accent>`，handler 照原 JSX 的 className 寫）。原本 JSX 的 `<br />` 處拆成兩個 key、`<br />` 留在 JSX；值不得含字面 `<`，撇號不得緊接在 `{`、`}`、`<` 前（ICU 會當跳脫）。同一個 key 兩語系的標籤集合必須相同（`messages/rich-tags.test.ts` 守住）
- **選擇器不綁會翻譯的文字**：CSS（含 `@media print`）與產品程式碼不得以會隨語系變動的 `aria-label` 等文字當選擇器，需要穩定掛鉤時加語系中立的 `data-*` 屬性（範例：區段導覽的 `data-section-nav="matchmaker"`，`app/globals.css` 列印時以它隱藏）。英文 E2E 以 role 加翻譯檔的值定位，不寫死字面量；既有中文 E2E（`tests/e2e/specs/**`）以中文 `aria-label` 定位者只在中文頁成立，英文頁不可沿用
- **寫死漢字守門**：`i18n/hardcodedHan.test.ts` 掃描產品原始碼的字串、樣板字串、JSX 文字與屬性（註解不算）；允許清單 `i18n/hardcoded-han-allowlist.ts` **只減不增**（以涵蓋範圍判定：把目錄項目換成其範圍內的逐檔項目屬於收窄；核心套件的 9 個檔為逐檔永久項目）——清單內已無漢字的項目會被判為過期。**最終狀態**：只剩逐檔永久項目（`removeIn: null`，無目錄項目），由 `i18n/hardcoded-han-final.test.ts` 以完整清單比對釘住——新增、移除或改名任一項都會轉紅；**新文案一律進翻譯檔，不得為了過關而新增清單項目**；合法收窄（某檔已無漢字）時，同步從 `i18n/hardcoded-han-final.test.ts` 的 `FINAL_PATHS` 刪除該路徑。清單內的 `reason` 用英文（`i18n/` 本身也在掃描範圍）
- **`.next` 清除**：搬移或新增路由檔後、切換到路由結構不同的分支後（例如 `app/[locale]/` 搬移前後）、每次 build／preview 前，先停 dev server 再 `rm -rf .next`；dev server panic（`AppPageLoaderTree no longer exists`）或 E2E 大量「waiting for navigation」逾時，先懷疑漏清

### TDD（spec-driven）

`openspec/` 在 repo root，openspec CLI 一律從 repo root 執行；規格內引用本 workspace 的檔案路徑須帶 `nextjs-pickball/` 前綴。本 workspace 的 TDD 適用範圍與例外層（原 `openspec/config.yaml` 所載；該檔現在只放 `schema` 與 `context` 兩項設定，不含規則內文）：

- `app/**`、`components/**`、`hooks/**`、`lib/**`、`data/**` 下的行為邏輯模組採 TDD：先寫失敗測試 → 實作至綠 → refactor（三步規則與紅燈要求見 root CLAUDE.md）
- 例外（不強制 TDD，鼓勵補 smoke / E2E）：純樣式檔（`*.css`）、型別檔（`*.d.ts`）、入口與配置（`app/**/page.tsx`、`app/**/layout.tsx`、`app/[locale]/not-found.tsx`、`app/global-not-found.tsx`、`app/site-document.tsx`、`middleware.ts`、各種 `*.config.*`、`wrangler.jsonc`、`components.json`、`tsconfig.json`）、API proxy route、Playwright E2E 與測試基礎建設（`tests/**`）、`lib/matchmaker/scene-canvas.ts`（canvas 繪製與下載：所有決策都已在 `ExportScene` 內定死，本檔零分支、happy-dom 無 2D context，改以 `tests/e2e/specs/visual-export.spec.ts` 驗收，理由見該檔檔頭）、`lib/scoreboard/recording/browser-deps.ts`（把真實 `getUserMedia`、`MediaRecorder`、`window` 事件、`performance.now`、計時器包成 store 的 deps；happy-dom 沒有這些 API，邏輯都在以假 deps 做 TDD 的 `session-store.ts`，本檔只做轉接，以 `tests/e2e/recording/` 驗收，理由見該檔檔頭）
- **純呈現型元件不強制單元 TDD**（以 Playwright E2E 驗收）；行為邏輯下放 `hooks/`、`lib/` 再對其做 TDD
- 規格情境用 Given/When/Then 撰寫，行為邏輯情境須可直接對應到 Vitest test case

## Cloudflare Workers 部署（OpenNext）

本 workspace 經 `@opennextjs/cloudflare` 建置為 Cloudflare Worker（名稱 `nextjs-pickball`），正式部署走 CF Dashboard Workers Builds。

- `open-next.config.ts` — incrementalCache 使用 Workers 靜態資源（唯讀）並啟用快取攔截（`enableCacheInterception`）
  - 快取由 `preview` / `deploy` / `upload` 填入，`next build` 不會填；不支援 revalidate / ISR（需要時改用 R2）
  - `app/[locale]/layout.tsx` 的 `dynamicParams = false` 依賴此設定：拿掉它，OpenNext 下所有預產頁都會 404
  - 只有 `pnpm preview`（workerd）驗得到；dev server 與 E2E 抓不到這類問題
  - push 後必查：CF Dashboard 上 `nextjs-pickball` 的 deploy log 須出現「Populating Workers static assets...」，且正式站 `/`、`/en` 皆回 200（沒填入快取時所有預產頁會 404）
- `wrangler.jsonc` — `main` 指向 `.open-next/worker.js`，宣告 service binding `HONO_API → hono-pickball`
- `cloudflare-env.d.ts` — `cf-typegen` 產物（`CloudflareEnv` 介面）；改 `wrangler.jsonc` 後 root hook 會自動重跑，不必手動
- `types/cloudflare-fetcher.d.ts` — 最小 `Fetcher` 宣告；`cf-typegen` 以 `--include-runtime=false` 產生，因 workers runtime 型別會與 DOM lib 衝突（HTMLRewriter 的 `Element` 會污染全域）
- `.open-next/` — build 產物，已 .gitignore
- Scripts：`pnpm preview`（本機 workerd 預覽，整合驗證用）、`pnpm run deploy`（手動部署；`deploy` 與 pnpm 內建指令撞名**必須加 `run`**；正式環境走 Workers Builds，平常不手動）、`pnpm upload`（僅上傳新版本不切流量）、`pnpm cf-typegen`

## 專案規範提醒

- 所有註解與說明使用繁體中文（台灣用語）；程式碼命名使用英文
- TypeScript `strict`、`verbatimModuleSyntax` 皆開啟——匯入純型別時需使用 `import type`
- 使用 window / IntersectionObserver / useState 的元件務必標 `"use client"`；純靜態內容可留在 server component
- 新增字型時於 `app/fonts.ts` 透過 `next/font/google` 載入，並在 `app/globals.css` 的 `@theme inline` 註冊對應 `--font-*` 變數才能被 Tailwind `font-*` utility class 取用
