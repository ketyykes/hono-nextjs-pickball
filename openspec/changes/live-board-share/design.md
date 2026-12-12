# Design: live-board-share

## Context

propose 時 `main` HEAD 為 `8b244fc9`（「docs: runbook 記錄 P5 propose、模擬結果與定案規則」）。下表行號皆以此為準；P0、P5 合併後由 apply 1.2 重新核對。

| # | 現況 | 位置 |
|---|---|---|
| 1 | 所有使用者資料 sub-app 以 `use("*", localAuth, requireSession, requireExpectedUser)` 保護；沒有任何不需登入的資料讀取路徑 | `hono-pickball/src/routes/matchmaker.ts:29-31` |
| 2 | `localAuth` 在 `isAuthEnabled` 為假時回 404，否則**每個請求**都 `createAuth(c.env)`（better-auth 初始化，CPU 成本高） | `hono-pickball/src/auth/local-auth-middleware.ts` |
| 3 | `isAuthEnabled(env)`＝`ENVIRONMENT === "development"` 或 Google id 與 secret 皆非空 | `hono-pickball/src/auth/local-auth.ts:25` |
| 4 | 路由掛載：`/api/scoreboard`、`/api/matchmaker`、`/api/import` | `hono-pickball/src/index.ts:55-57` |
| 5 | 守衛測試以 `app.routes` 列舉，除 `NON_USER_DATA_PATHS` 五條外皆為使用者資料路由，樣本 16 條（P5 合併後 17） | `hono-pickball/test/expected-user-guard.test.ts:29`、`:137`、`:245` |
| 6 | `USER_DATA_TABLES` 7 張表；後端測試雙向比對 `sqlite_master` 並檢查 `user_id`／`version`／`updated_at` 與 FK cascade | `packages/pickball-core/src/api/user-data-tables.ts`、`hono-pickball/test/user-data-tables.test.ts:32` |
| 7 | `USER_DATA_TABLES` 的其他使用者：E2E 清空（`clearTestAccountUserData`）、三個後端測試以它做快照 | `nextjs-pickball/tests/e2e/helpers/user-data.ts:15`、`expected-user-guard.test.ts:174`、`local-import.test.ts:126`、`local-import-append.test.ts:126` |
| 8 | 匯入的「帳號是否已有資料」只檢查四張對戰分配機表，不讀 `USER_DATA_TABLES` | `hono-pickball/src/import/local-import-repository.ts:56-59` |
| 9 | `POST /reset` 只刪四張對戰分配機表；版本下限只涵蓋三張可重建的版本化表 | `hono-pickball/src/matchmaker/players-repository.ts:137-150`、`openspec/specs/user-data-sync/spec.md:906-918` |
| 10 | `API_ERROR_CODES` 恰為五個鍵，由核心測試與 user-data-sync 主 spec 鎖定 | `packages/pickball-core/src/api/errors.ts`、`test/api/errors.test.ts` |
| 11 | 候選排序：休息次數遞減 → 強度分數遞減 → 穩定；`countPlaying` 決定出場人數 | `packages/pickball-core/src/matchmaker/candidates.ts:17-58` |
| 12 | `createRound` 先以目前休息次數選人，才回傳「上一輪休息者 +1」的結算（晚一輪） | `packages/pickball-core/src/matchmaker/round.ts:247-352` |
| 13 | `CORE_MODULES` 26 項（P5 合併後 27） | `packages/pickball-core/test/module-boundary.test.ts:9-36` |
| 14 | `CLIENT_NAMESPACES` 七個範圍；巢狀 provider 範例為登入頁 | `nextjs-pickball/i18n/client-namespaces.ts`、`app/[locale]/login/page.tsx` |
| 15 | `pageMetadata(locale, namespace, extra)` 的 `extra` 只收 `robots`；`PageNamespace` 為 11 個值的聯集 | `nextjs-pickball/i18n/page-metadata.ts:6-35` |
| 16 | `PAGE_GENERATORS` 11 筆，供「各頁不覆蓋 Open Graph」 | `nextjs-pickball/app/[locale]/layout.metadata.test.ts:29-41` |
| 17 | 中間件 matcher `"/((?!api|_next|_vercel|.*\\..*).*)"`，`/live` 已被涵蓋；`[locale]` layout 為 `dynamicParams=false` 加 `generateStaticParams` | `nextjs-pickball/middleware.ts`、`app/[locale]/layout.tsx` |
| 18 | 語系切換鈕保留 `search` 與 `hash` | `nextjs-pickball/components/layout/LocaleSwitcher.tsx:39-40` |
| 19 | 對戰頁的匯出區包在 `data-print="hide"` 的 div 內；頁面不直接呼叫 `useSession`；三個頁面測試都 mock `useSession` 並以 `fetch` 替身依序回應 | `app/[locale]/matchmaker/page.tsx:262-265`、`page.test.tsx:8`、`page.errors.test.tsx:81` |
| 20 | `resolveStorageMode(session)` 為前端「本機或雲端」的唯一判斷 | `nextjs-pickball/lib/sync/storage-mode.ts:14` |
| 21 | 既有對戰元件帶強度分數與操作：`PlayerTile` 顯示 `rating.toFixed(2)` 與觸頂／觸底標示；`CourtCard` 有比分輸入、換人、計分板入口與 `useSession`；`RestingPanel` 顯示「休息 N 次」 | `nextjs-pickball/components/matchmaker/` |
| 22 | `hooks/` 的檔案清單由 `hooks/hooksInventory.test.ts` 對照 pickleball-guide-page 主 spec，新增 hook 檔需改主 spec | `nextjs-pickball/hooks/hooksInventory.test.ts` |
| 23 | 後端 `wrangler.jsonc` 開啟 `observability`，請求 URL 會進 Worker log；無任何 rate limit 設定 | `hono-pickball/wrangler.jsonc:9-11` |
| 24 | Next.js 的 `/api/*` catch-all 以原標頭轉發給 Hono，並把回應標頭原樣帶回 | `nextjs-pickball/app/api/[[...route]]/route.ts` |
| 25 | README「正式站上線步驟」第 2 步驗收寫「首次上線 apply 列出 `0000`～`0004`」 | `README.md:106-117` |

Cloudflare 方面（propose 時查官方文件）：

- Workers Free 為**全帳號**每日 100,000 個請求、每請求 10 ms CPU。
- D1 Free 每日 5,000,000 rows read、100,000 rows written，2026-09-01 起超量即查詢失敗。
- service binding 呼叫不另計請求（計費上同一個請求）。
- Rate Limiting binding（`ratelimits`，wrangler ≥ 4.36，本 repo 為 4.99.0）為各據點各自計數的近似值；WAF rate limiting 規則屬 zone，`*.workers.dev` 無法使用。

## Goals

- 主持人（雲端模式）建立一個 12 小時有效、可撤銷的分享連結，球員不登入即可在手機看到本輪對戰。
- 公開輸出只含 D2 允許的欄位；以三層測試（核心投影、HTTP 回應、E2E）證明強度分數不外露。
- 下一輪預估忠實反映 `createRound` 的實際選人，含「休息次數晚一輪結算」的時序。
- 無效請求一律同一種回應；每次讀取的成本有上限且不建立 auth 實例。
- 看板頁維持靜態產出、不被索引；訪客的對戰頁 DOM 不變。

## Non-Goals

- Durable Objects、WebSocket、SSE 推播（列後續候選）。
- 訪客（LocalStorage）分享。
- 遮蔽姓名或可選欄位（D2 已定顯示姓名與色塊）。
- 修正「休息次數晚一輪結算」（列後續候選；本 change 只照實預估）。
- Rate limit binding、WAF 規則、CF 方案變更（D9，列決策項目）。
- 一位主持人同時多個分享連結、指定期限、分享歷史紀錄。

## Decisions

### Decision D1：一個 change，不拆前後端

採單一 change `live-board-share`。

- 前後端之間唯一的介面是核心套件的 `@pickball/core/api/live-board`，由 §2 第一組完成；之後各組依序派工，不會互相阻擋。
- E2E 驗收（建立 → 看見 → 更新 → 撤銷）需要前後端同時存在；拆開後 api change 沒有端到端驗收，ui change 又要重寫一次前置條件。
- 拆成兩個 change 會讓八份 artifact、verify 與封存都做兩次，而部署順序（先後端）本來就由 README 與部署流程保證。

替代方案：拆成 `live-board-share-api`（核心契約＋後端）與 `live-board-share-ui`（前端），以核心 schema 為契約。不採用，理由如上；若 coordinator 因機器負載要分兩批 apply，可在 §5 與 §6 之間切開（§1～§5 為後端，§6 之後為前端），不需改 artifact。

### Decision D2：資料模型 `matchmaker_live_shares`

| 欄位 | 型別 | 說明 |
|---|---|---|
| `user_id` | text PK，FK → `user.id` on delete cascade | 每位使用者至多一列 |
| `token_hash` | text not null unique | 分享碼的 SHA-256 小寫十六進位；unique 索引供公開端點查詢 |
| `version` | integer not null | 第一次建立為 1，每次建立加 1；只為符合使用者資料表慣例與除錯，不做樂觀鎖 |
| `created_at` | integer（`timestamp_ms`）not null | 本次建立時間 |
| `expires_at` | integer（`timestamp_ms`）not null | `created_at` + 12 小時 |
| `updated_at` | integer（`timestamp_ms`）not null | 同 `created_at` |

- **建立**：單一 `INSERT … ON CONFLICT(user_id) DO UPDATE` 換掉雜湊與時間並 `version + 1`；舊分享碼的雜湊不再存在，立即失效。
- **撤銷**：直接刪除該列（硬刪除）。對外行為與「標記撤銷時間」完全相同（都回統一 404），但不留下死資料，也不需要額外條件。
- **過期列**：留到下次建立、撤銷或刪除使用者時才消失。每位使用者至多一列，總量上限等於使用者數，不需要排程清理。
- **列入 `USER_DATA_TABLES`**：它是每位使用者的資料，E2E 清空測試帳號時必須一併清掉，否則前一個 spec 的分享會殘留。因此表必須有 `version` 與 `updated_at`（雙向比對與欄位慣例測試的要求）。連帶影響：
  - E2E 的 `clearTestAccountUserData` 自動多清這張表，不需改 helper。
  - `expected-user-guard`、`local-import`、`local-import-append` 三個測試以 `USER_DATA_TABLES` 做快照，新表在後兩者為空陣列，不需改。守衛測試要讓帳號預先有分享，見 D5。
  - 匯入的「帳號已有資料」判斷不讀此表（Context 8），已分享的帳號仍可匯入。
  - `POST /reset` **不撤銷**分享：重置是清空對戰資料，看板會顯示沒有回合、名單為空；要停止分享請按停止分享。
  - 版本下限只涵蓋三張可重建的版本化表（Context 9）；分享表不做樂觀鎖，不適用。
- **migration**：`pnpm --filter ./hono-pickball db:generate --name matchmaker_live_shares`，預期產生 `drizzle/0005_matchmaker_live_shares.sql`（若其他 change 先加了 migration，以實際編號為準，README 與驗收跟著改）。本機只跑 `db:migrate:local`；遠端由使用者依 README 執行。

替代方案：

- 保留 `revoked_at` 軟撤銷：多一個欄位與條件，沒有對外差異。不採用。
- 一位主持人多個連結（例如每個場館一個）：需要列表 UI 與上限。D2 沒有要求，不採用。
- 不列入 `USER_DATA_TABLES`、改把表加進測試的排除清單：E2E 不會清掉它，且要改兩個既有測試與主 spec 的規則。不採用。

### Decision D3：分享碼與傳遞方式

- **產生**：`crypto.getRandomValues(new Uint8Array(32))`，base64url 無 padding，43 字元（256 bits）。
- **儲存**：只存 `crypto.subtle.digest("SHA-256")` 的十六進位雜湊；分享碼只出現在建立的回應中一次。
- **比對**：以雜湊對 unique 索引做等值查詢。不需要常數時間比較：攻擊者能控制的只有「分享碼的雜湊」，從查詢時間學到的頂多是雜湊前綴，無法反推出可用的分享碼；JS 端也不比較任何秘密字串。
- **看板頁網址把分享碼放在 fragment**：`/live#<分享碼>`、`/en/live#<分享碼>`。
  - fragment 不送到伺服器、不出現在 Referer、不進 Worker log（Context 23 的 `observability` 會記 URL）。
  - 頁面因此可以是單一靜態頁（●），不需要 `[token]` 動態段、`dynamicParams` 或每次請求的 SSR CPU，也不必動中間件。
  - 語系切換鈕保留 hash（Context 18），切語系後分享碼仍在。
- **公開 API 把分享碼放在 body**：`POST /api/live-board`、`{ "token": "..." }`，不進 URL、query 或標頭，所以不進 log。
- **其他防護**：看板頁 `<meta name="referrer" content="no-referrer">` 與 noindex；API 回應帶 `Referrer-Policy: no-referrer`、`X-Robots-Tag: noindex`、`Cache-Control: no-store`。
- **剩餘風險**：分享碼會留在瀏覽器歷史、網址列與 QR code 中，拿到的人都能看；以 12 小時失效與可撤銷限制影響範圍。

替代方案：

- runbook 原寫的 `/[locale]/live/[token]` path 段：分享碼會進 log 與 Referer，且頁面要改為動態或 `dynamicParams`。不採用。
- query `?t=`：同樣進 log 與 Referer。不採用。
- GET API：分享碼必須放 URL。不採用。

### Decision D4：公開端點與停用閘門

`hono-pickball/src/routes/live-board.ts` 匯出 `liveBoardRoutes`，以 `app.route("/api/live-board", liveBoardRoutes)` 掛載，只有 `.post("/")`（`app.routes` 中的路徑為 `/api/live-board`，Hono 4.12 的 `mergePath` 對子路徑 `/` 不加斜線）。

處理順序：

1. sub-app 的第一個 middleware 在 `await next()` 之後替回應加上三個標頭（`Cache-Control: no-store`、`X-Robots-Tag: noindex`、`Referrer-Policy: no-referrer`），涵蓋 404 與 500。
2. `isAuthEnabled(c.env)` 為假 → 統一回應，不觸碰 D1。
3. body 上限 1 KiB（`hono/body-limit`，`onError` 回統一回應）；以 `c.req.text()` 加 `JSON.parse` 自行解析，任何失敗、缺 `token`、不符 `LIVE_BOARD_TOKEN_PATTERN` → 統一回應，不觸碰 D1。
4. 雜湊後以一個 `db.batch()` 執行三個查詢（分享、回合、名單；後兩者以 `WHERE user_id = (SELECT user_id FROM matchmaker_live_shares WHERE token_hash = ? AND expires_at > ?)` 取得對象），一次往返。
5. 分享不存在或已過期 → 統一回應；否則以核心 schema 解析資料列後 `projectLiveBoard`，回 `200 { board }`。
6. 例外由 sub-app 的 `onError` 記 `console.error(err)`（不含請求內容）後回 500。

統一回應為 `404 { "error": "LIVE_BOARD_UNAVAILABLE" }`，錯誤碼定義在 `@pickball/core/api/live-board`，**不加入 `API_ERROR_CODES`**：後者是使用者資料 API 的傳輸層錯誤類別，被核心測試與主 spec 鎖定為恰五個，加碼要改兩處既有規則，而這個碼只屬於公開端點。

不掛 `localAuth` 的理由：它每個請求都建立 auth 實例（Context 2）；看板每 10 秒一次、可能數十個裝置同時輪詢，這段 CPU 是白花的，且在 Free 方案 10 ms 上限下風險最高。改為直接呼叫同一個 `isAuthEnabled`，停用時行為與其他端點一致（404、不碰 D1）。

不需要 `auth` delta：公開端點不建立 auth、不讀 session 或 cookie，`auth` capability 的規則沒有改變。「公開端點是使用者資料路由的唯一例外」寫在 `user-data-sync` 的 ADDED Requirement；主 spec 中「守衛範圍為五條以外的每一條路由」「本 change 時為 13 條」的舊敘述，比照 P5 由後續 ADDED Requirement 補充（見 Open Questions 4）。

### Decision D5：主持人的分享端點

掛在既有 matchmaker sub-app（沿用三道守衛與 `userDataOnError`），表名也因此用 `matchmaker_` 前綴：

| 方法與路徑 | body | 成功回應 | 其他 |
|---|---|---|---|
| `GET /api/matchmaker/live-share` | 無 | `200 { share: { createdAt, expiresAt } \| null }` | 過期視為 `null`；不回分享碼或雜湊 |
| `POST /api/matchmaker/live-share` | 無 | `200 { token, createdAt, expiresAt }` | 建立或取代；分享碼只在此出現 |
| `DELETE /api/matchmaker/live-share` | 無 | `204` | 沒有分享時亦 204 |

時間皆為 ISO 8601 字串（與核心其他 `createdAt` 一致）。三條都是使用者資料路由：守衛樣本表補三筆，`setupAccounts` 讓 A、B 各先有一列分享，使「被放行就會改變或回傳資料」成立（POST 會換雜湊、DELETE 會刪列、GET 會回時間），列舉數 17 → 20。

### Decision D6：輸出 schema（白名單）

定義在 `packages/pickball-core/src/api/live-board.ts`，每個物件都是 `z.strictObject`：

```ts
LiveBoardResponse = { board: LiveBoard }
LiveBoard = {
  expiresAt: string                                   // ISO
  players: { name: string | null; colorFrom: string | null; colorTo: string | null }[]
  round: null | {
    roundNumber: number
    matches: {                                        // 依 courtNumber 遞增
      courtNumber: number
      status: "pending" | "completed"                 // scoring 視為 pending
      teams: [number[], number[]]                     // players 的索引
      score: { teamA: number; teamB: number } | null  // 只有 completed 有值
      winner: "teamA" | "teamB" | "draw" | null
    }[]
    resting: number[]
  }
  nextUp: { players: number[]; outlook: "play" | "partial" | "rest" | "unknown" }[]
}
```

`players` 的組成：名單中「出場中」或「出現在本輪」的參賽者依名單順序排列；本輪引用但已不在名單者附加在末端，姓名與顏色為 `null`（畫面顯示「已離開名單」）。暫停出場且不在本輪者不輸出。

明確排除的欄位與理由：

| 排除 | 理由 |
|---|---|
| `rating`、隊伍 `rating`、`playerRatings`、強度變動與觸頂／觸底 | D2：任何形式的強度分數都不顯示 |
| `restCount` 數值 | 下一輪預估只輸出分層，避免外露個人休息統計 |
| 參賽者 `id` | 改用看板內序號；id 是主持人資料庫的鍵，沒有必要外露 |
| `gender`、`doublesComposition` | 雙打組成（混雙／男雙／女雙）會推出性別 |
| `gamesPlayed`、`isActive`、`createdAt`、`completedAt` | 看板用不到；出賽數屬個人統計 |
| `format`、`targetScore`、`scoringMode`、`timer`、`seenSignatures` | 看板用不到；`format` 可由隊伍人數得知 |
| `userId`、email、主持人姓名、場次 `id` | 不外露主持人帳號；場次 id 用不到 |

防護測試共三層，各自以**測試檔內寫死的**禁用鍵名清單（不從實作匯入）做遞迴掃描：

1. 核心：`projectLiveBoard` 的輸出（鍵名與數值）。
2. 後端：實際 HTTP 回應 body。
3. E2E：看板頁 HTML 與攔截到的 API 回應文字。

強度分數在三層測試中都取互不相同的非整數，數值掃描才不會被序號或比分誤判。

### Decision D7：下一輪預估

`createRound` 先以**目前**休息次數排序選人，然後才把上一輪的休息者加 1（Context 12）。目前回合為第 N 輪時，第 N 輪的休息者尚未被加 1；產生第 N+1 輪時，排序用的正是現在存著的休息次數。因此預估直接用 `sortCandidates` 的第一鍵（目前休息次數），就與實際選人一致，包含晚一輪的時序。

輸出形式：

- **分層**：只取出場中的參賽者，依休息次數由多到少分層（同次數同層，dense rank）。
- **層內依名單順序**：實際排序在同一層內依強度分數遞減；若照實輸出完整順序，等於公布強度排名。改用名單順序，代價是 `partial` 層看不出誰會上。
- **標示**：以本輪的對戰方式與場地數算 `countPlaying(出場中人數, format, courtCount)`，由上而下分配：整層放得下為 `play`，放不下但還有名額為 `partial`，名額用完為 `rest`；沒有回合或名額為 0 為 `unknown`。
- **畫面一律標示為預估**：主持人改設定、暫停或新增參賽者、開新球聚（P5）都會改變結果。
- **在後端計算**：前端拿不到休息次數，自然也無法自己算。
- **一致性測試**：以 `createRound` 實跑對照（Scenario「預估與 createRound 實際選人一致」）。日後若修正晚一輪結算，此測試會轉紅，提醒一起改預估。

替代方案：

- 完整順位：會透露強度排名。不採用。
- 只列前 N 名：N 與場地數綁定，而且同樣要決定同層內的順序。不採用。
- 前端計算：需要外露休息次數。不採用。

### Decision D8：QR code（決策項目，待使用者核准）

| 方案 | 內容 | 評估 |
|---|---|---|
| A. 加相依 `uqr@0.1.3` | MIT（衍生自 Project Nayuki 的 QR 實作，作者 antfu／pi0，unjs）；零 runtime 相依；`sideEffects: false`、ESM；`dist/index.mjs` 27.5 KB、gzip 7.8 KB；沒有 install／postinstall script，`pnpm-workspace.yaml` 的 `onlyBuiltDependencies` 不受影響；API 為 `encode(text, { ecc, border }) → { size, data: boolean[][] }` | **建議**。只在對戰頁的分享對話框載入；由 `lib/live-board/qr.ts` 包一層，元件以 `<svg><rect/></svg>` 自行繪製，不用 `renderSVG` 字串與 `dangerouslySetInnerHTML` |
| B. 自寫編碼器 | Reed-Solomon、版本選擇、遮罩評分約 400～600 行 | 錯一個位元就掃不出來，單元測試只能驗結構、驗不了可掃性；維護成本遠高於 A。不建議 |
| C. 只給連結 | 複製與系統分享 | 現場要逐一傳訊息，失去 QR「投影或舉手機給大家掃」的主要價值 |
| D. `qrcode@1.5.4` | 依賴 `pngjs`、`yargs`、`dijkstrajs` | 相依多、含 CLI。不採用 |
| E. `lean-qr@2.7.4` | MIT、零相依、68.8 KB unpacked | 可行，但 API 以 class／canvas 為主；與 A 擇一，A 較單純 |

版本資訊為 propose 時以 `pnpm view` 查 registry，並下載 0.1.3 tarball 讀過 `index.d.mts`（未安裝進 repo）。apply 8.1 安裝後 MUST 以 `node_modules/uqr/dist/index.d.mts` 重新確認 API。

- 核准 A：§8 依序執行，以 `--save-exact` 安裝。
- 選 C：coordinator 在 apply 前刪除 §8、`qr.test.ts` 列與 QR 相關斷言，並修改 delta「分享連結的前端呼叫與暫存」最後一個 Scenario 與「建立分享前顯示公開範圍說明」中的 QR 字樣。

### Decision D9：防濫用與負載

**現有機制**：repo 內沒有任何 rate limit（`wrangler.jsonc` 無 `ratelimits`，程式內無計數）。

**方案比較**：

| 方案 | 保護對象 | 限制 |
|---|---|---|
| Rate Limiting binding（後端 `wrangler.jsonc` top-level 與 `env.local` 各加一段，以 `CF-Connecting-IP` 為 key，例：每 60 秒 30 次） | D1 讀取與後端 CPU | 被擋的請求仍計入 Workers 請求配額；各據點各自計數、只是近似值；要改 `wrangler.jsonc` 並在 Dashboard 確認 |
| WAF rate limiting 規則 | 請求配額 | `*.workers.dev` 不屬 zone，無法使用 |
| 不加（本 change 採用） | — | 見下方剩餘風險 |

**本 change 不加 binding**，理由：

- 分享碼 256 bits，無法猜中。
- 無效請求在碰 D1 前就回統一 404（格式不符、auth 停用）。
- 有效請求是一次 `batch` 往返、讀取列數有上限（≈ 名單人數 + 4），且不建立 auth。
- binding 擋不住最稀缺的資源（全帳號的請求配額）。

binding 列為決策項目（Open Questions 2），若採用需另一個 change 改 `wrangler.jsonc` 與 README。

**負載估算**（假設 Workers Free；40 位球員各一支手機、球聚 3 小時、頁面全程可見）：

| 項目 | 數值 |
|---|---|
| 每支手機每小時請求 | 3600 ÷ 10 = 360 |
| 單場球聚的看板請求 | 40 × 360 × 3 = **43,200** |
| 佔全帳號每日 100,000 請求 | **約 43%**（service binding 不另計；若實際另計則加倍為 86,400） |
| 每次讀取的 D1 rows read | 分享查詢 1 ＋ 兩次子查詢各 1 ＋ 回合 1 ＋ 名單約 24 ≈ 28 |
| 單場球聚的 D1 rows read | 43,200 × 28 ≈ **1.21M**（約每日 5M 的 24%） |
| 分享碼外洩、被灌滿全帳號請求配額時 | 100,000 × 28 = 2.8M rows，仍低於 D1 上限；先耗盡的是請求配額 |

- 實際上手機鎖屏或切走時輪詢暫停，數字會低很多；但一天兩場大型球聚加上一般瀏覽，仍可能碰到 Free 方案的全帳號上限（全站 1027 錯誤直到 UTC 0 點）。這是 D3 選擇 10 秒的已知代價，列 Open Questions 3。
- **ETag／304 不值得**：仍要讀 D1 才能算 ETag，省不到請求或 rows；頻寬不計費。
- **剩餘風險**：分享碼外洩時，對方能以高頻請求耗盡全帳號請求配額（這個風險本來就存在於 `/api/session`、`/api/health` 等公開端點）；處置是撤銷分享，或日後加 binding／升級方案。

### Decision D10：看板頁

- **路由**：`app/[locale]/live/page.tsx`，server component。
  - `setRequestLocale`、`generateMetadata`；以巢狀 `NextIntlClientProvider` 傳 `pickMessages(messages, CLIENT_NAMESPACES.live)`。
  - 渲染 client 容器 `LiveBoardClient`。
  - 不讀 `searchParams`、cookie 或 header，維持 ●；既有 `generateStaticParams` 已涵蓋兩個語系。
- **metadata**：`{ ...(await pageMetadata(locale, "liveBoard", { robots: { index: false, follow: false } })), referrer: "no-referrer" }`。不改 `pageMetadata` 的 `extra` 型別，只在 `PageNamespace` 加 `"liveBoard"`。
- **不列入 navbar**（`NAV_LINKS` 不變）；本專案沒有 sitemap。中間件 matcher 已涵蓋 `/live`，**不改 `middleware.ts`**。
- **頁面外殼**：沿用全站 `SiteDocument`（navbar 與語系切換）。
  - 未登入的球員只會有 navbar 的 `AccountEntry` 送出一次 `/api/session`，顯示「登入」入口。
  - 看板本身不看 session、不送預期帳號標頭，也沒有同步提示。
- **容器 `components/live-board/LiveBoardClient.tsx`**：
  - mount 時讀 `window.location.hash` 並監聽 `hashchange`。
  - 以 `lib/live-board/poller.ts` 的輪詢器搭配 `document.visibilityState` 與 `visibilitychange` 驅動。
  - 把狀態交給純呈現元件 `LiveBoardView`。
  - 輪詢邏輯不放在 `hooks/`（Context 22，新增 hook 檔要改主 spec）。
- **狀態**：
  - `invalid`：沒有或格式不符的分享碼，不發請求，畫面同 `unavailable`。
  - `loading`、`ready(board, updatedAt)`。
  - `retrying(lastBoard)`：失敗但保留上次內容。
  - `unavailable`：停止輪詢。
- **輪詢**：
  - 10 秒一次。
  - 頁面隱藏時清掉計時器，恢復可見時立即讀取。
  - 失敗間隔 20／40／60 秒（上限 60），成功即回 10 秒。
  - `unavailable` 停止。
  - 同一時間最多一個請求在途，前一個未完成不排下一個。
- **元件**：新寫唯讀元件，不重用 `CourtCard`／`PlayerTile`／`RestingPanel`（Context 21，三者帶強度分數或操作）。
  - 色塊沿用 `lib/matchmaker/colors.ts` 的 `pickTextColor(colorFrom, colorTo)` 決定文字顏色。
  - 姓名為 `null` 時用中性灰底。
- **文案**：namespace `liveBoard`，新增 client 範圍 `live: ["liveBoard"]`。

替代方案：

- `[token]` 動態路由：見 D3。不採用。
- 放進 matchmaker 區段：會帶入整個 matchmaker provider 與同步提示，看板也不屬於主持人的操作區。不採用。

### Decision D11：主持人的分享入口

- **位置**：`components/matchmaker/LiveShareSection.tsx` 掛在對戰頁匯出區之後。
  - 元件自行以 `useSession()` 加 `resolveStorageMode` 判斷；不是 `remote` 時回傳 `null`，訪客與 auth 停用時 DOM 不變。
  - 顯示時外層帶 `data-print="hide"`，按鈕在手機斷點 `min-h-11`。
- **頁面載入不發請求**：開啟對話框才 `GET`。
  - 三個既有頁面測試都以依序回應的 `fetch` 替身 mock 名單與回合（Context 19）；載入時多一個請求會打亂它們。
  - 也省掉每次開對戰頁的一次請求。
- **對話框狀態**：
  1. 讀取中。
  2. 未分享：公開範圍說明＋「建立分享連結」。
  3. 已分享且有暫存：連結（唯讀輸入框）、複製、QR code、「有效至 HH:mm（約剩 N 小時 M 分）」、重新產生、停止分享。剩餘時間在對話框開啟期間每 60 秒更新。
  4. 已分享但無暫存：`hiddenLink` 說明＋重新產生、停止分享。
  5. 失敗：`failed`＋重試。
- **重新產生**：會讓舊連結失效。按鈕旁以 `regenerateNote` 說明，按下即執行，不再另開確認框；建立分享前已看過公開範圍說明。
- **停止分享**：以 `AlertDialog` 再確認。
- **暫存**：伺服器不保存分享碼，重新整理後無法取回。
  - 以 sessionStorage `matchmaker:live-share:v1` 暫存 `{ userId, token, createdAt, expiresAt }`。
  - 只有目前使用者 id 與 `GET` 回報的 `createdAt` 都相符才重顯。
  - 撤銷或查無分享時清除。
  - sessionStorage 隨分頁關閉消失，不跨分頁、不跨帳號。
- **請求**：`lib/live-board/share-api.ts` 以既有 `requestJson` 帶 `expectedUserId`，取點擊當下 `useSession()` 的使用者 id（一次性操作，與其他雲端操作相同）。
- **QR**：`components/matchmaker/LiveShareQr.tsx` 以 `qrMatrix(url)` 畫 `<svg>`，帶 `role="img"` 與 `aria-label`（`qrLabel`）。
- **文案**：`matchStage.liveShare.*`，已在 `matchmaker` 範圍內，`CLIENT_NAMESPACES.matchmaker` 不變。關閉鈕沿用 `ui`。

替代方案：

- localStorage 暫存：跨分頁持久，共用電腦上分享碼留得更久。不採用。
- 以 HMAC 從 secret 衍生分享碼，使伺服器能重算：要新增 Worker secret 與 README 步驟，撤銷後重算還要換 nonce。不採用。
- 完全不重顯：主持人每次重新整理都得重新產生，會讓已發出的連結失效。不採用。

### Decision D12：部署順序與過渡狀態

先 hono-pickball、後 nextjs-pickball（root `CLAUDE.md`）。遠端 migration 由使用者在 push 前依 README 執行。

| 狀態 | 結果 | 可見且無害 |
|---|---|---|
| 後端新、migration 未套用 | 分享端點與公開端點查詢失敗回 500；其他端點不碰新表 | 主持人對話框顯示失敗與重試；看板顯示重試提示。README curl 驗收會回 500 |
| migration 已套用、後端舊 | 新表無人使用 | 是 |
| 後端新、前端舊 | 新端點無人呼叫 | 是 |
| 前端新、後端舊 | `/api/matchmaker/live-share` 404 → 對話框顯示失敗；`/api/live-board` 404 → 看板顯示連結無法使用 | 是，不寫入任何資料 |

回滾：Dashboard 回滾或 revert。新表留在 D1 無害，D1 migration 只進不退，不需要 down migration。

### Decision D13：TDD 分層

- **真紅燈**：2.1、3.1、4.1、5.1、6.1、7.1、8.2、9.1。
  - 3.1：新表不存在，查詢失敗。
  - 4.1：守衛測試的列舉數（17）與樣本（20）不符；主持人端點的成功路徑與他人資料情境回 404。未登入、auth 停用與預期帳號不符三類因 sub-app 的 `use("*")` 先於路由比對，路由不存在時也已成立，照實標 regression guard。
  - 其餘為模組不存在或值不符。
- **帶型別錯誤的 RED**：6.1、7.1、8.2、9.1（前端測試匯入不存在的模組或 key），MUST 與其 GREEN 在同一次派工內完成，因為主 repo 的 Stop hook 會擋 tsc 紅燈。核心與後端測試的型別不在 Stop hook 範圍，但同樣以單檔 vitest 的失敗為紅燈證據。
- **設定層**：`hono-pickball/src/db/schema.ts` 與 `drizzle/**`（dev-workflow「D1 schema 與 migration SQL 屬設定層」），以 3.1 的 D1 讀寫測試覆蓋每張表與每個約束。
- **regression guard**：`user-data-tables.test.ts` 兩個 it 在 3.2 後不改即綠。
- **不適用 TDD**：
  - `app/[locale]/live/page.tsx`（頁面層例外）、`LiveBoardClient.tsx`（容器接線，以 E2E 驗收）、`package.json`／lockfile、文件。
  - `layout.metadata.test.ts` 的 `PAGE_GENERATORS` 加一列（擴充既有 guard）。
- **E2E 驗收（合併前 gate）**：§10 兩個檔，實作期間不執行。
- **SHALL NOT 以 mutation 偽造紅燈。**

## 使用者可見文案

`liveBoard`（新 namespace，看板頁）：

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 即時看板 \| 匹克球指南 | Live Board \| Pickleball Guide |
| `heading` | 即時看板 | Live Board |
| `intro` | 本頁每 10 秒自動更新，不需登入。 | This page refreshes every 10 seconds. No sign-in needed. |
| `loading` | 正在載入看板… | Loading the board… |
| `roundTitle` | 第 {roundNumber} 輪 | Round {roundNumber} |
| `courtTitle` | 第 {number} 場地 | Court {number} |
| `teamA` | 第一隊 | Team 1 |
| `teamB` | 第二隊 | Team 2 |
| `inProgress` | 進行中 | In progress |
| `completed` | 已完成 | Completed |
| `win` | 勝 | Win |
| `draw` | 平手 | Draw |
| `leftRoster` | 已離開名單 | Left the roster |
| `restingTitle` | 本輪休息 | Resting this round |
| `restingNone` | 本輪全員出場 | Everyone is playing this round |
| `noRound` | 主持人尚未產生本輪對戰 | The host hasn't generated a round yet |
| `nextUp.title` | 下一輪預估 | Next-round estimate |
| `nextUp.note` | 依目前休息次數推估；主持人調整設定、暫停或新增參賽者後可能改變。 | Estimated from current rest counts. It may change if the host edits settings or adds players or sits them out. |
| `nextUp.play` | 優先上場 | Up next |
| `nextUp.partial` | 可能上場 | May play |
| `nextUp.rest` | 可能繼續休息 | Likely resting |
| `nextUp.unknown` | 主持人產生本輪對戰後才能預估 | Available after the host generates a round |
| `updatedAt` | 更新於 {time} | Updated at {time} |
| `retrying` | 暫時無法更新，稍後自動重試 | Can't refresh right now. Retrying automatically. |
| `unavailableTitle` | 這個看板連結無法使用 | This board link isn't available |
| `unavailableBody` | 連結可能已過期、主持人已停止分享，或網址不完整。請向主持人索取新的連結。 | The link may have expired, the host may have stopped sharing, or the address may be incomplete. Ask the host for a new link. |

`matchStage.liveShare`（主持人端，沿用 `matchmaker` 範圍）：

| key | zh-TW | en |
|---|---|---|
| `trigger` | 分享即時看板 | Share live board |
| `title` | 分享即時看板 | Share live board |
| `description` | 球員用手機開啟連結即可看到本輪對戰，不需登入。 | Players can open the link on their phones to see this round. No sign-in needed. |
| `privacyTitle` | 建立前請確認 | Before you create a link |
| `privacyBody` | 任何拿到連結的人都能看到參賽者姓名、色塊、本輪對戰、休息名單、下一輪預估與已完成場次的比分，但看不到強度分數。連結 12 小時後自動失效，你也可以隨時停止分享。 | Anyone with the link can see player names and colors, this round's matches, the resting list, the next-round estimate, and scores of completed matches, but not ratings. The link expires after 12 hours, and you can stop sharing at any time. |
| `create` | 建立分享連結 | Create link |
| `loading` | 正在讀取分享狀態… | Checking sharing status… |
| `linkLabel` | 看板連結 | Board link |
| `copy` | 複製連結 | Copy link |
| `copied` | 已複製 | Copied |
| `copyFailed` | 無法複製，請長按連結自行複製 | Couldn't copy. Press and hold the link to copy it. |
| `qrLabel` | 看板連結的 QR code | QR code for the board link |
| `expiresAt` | 有效至 {time}（約剩 {hours} 小時 {minutes} 分） | Valid until {time} (about {hours} h {minutes} min left) |
| `hiddenLink` | 已有分享連結，有效至 {time}。連結只顯示在建立它的分頁；要在這裡顯示，請重新產生（舊連結會失效）。 | A link is active until {time}. It's only shown in the tab that created it. To show it here, generate a new one (the old link will stop working). |
| `regenerate` | 重新產生連結 | Generate new link |
| `regenerateNote` | 重新產生後，舊連結會立即失效。 | The old link will stop working right away. |
| `stop` | 停止分享 | Stop sharing |
| `stopTitle` | 停止分享即時看板？ | Stop sharing the live board? |
| `stopBody` | 停止後，所有拿到連結的人都會看到連結已失效。 | Everyone with the link will see that it no longer works. |
| `cancel` | 取消 | Cancel |
| `failed` | 無法完成，請稍後再試 | Something went wrong. Please try again later. |
| `retry` | 重試 | Try again |

規則：

- 兩檔 key 集合與 ICU 參數一致：`roundNumber`、`number`、`time`、`hours`、`minutes`。
- 元件與 E2E 不寫死任何字面量。
- 不新增 `hardcoded-han-allowlist.ts` 項目。

### 新增翻譯用語

| 中文 | 英文 | 備註 |
|---|---|---|
| 即時看板 | live board | 頁面標題 Live Board |
| 分享即時看板 | Share live board | 按鈕 |
| 看板連結／分享連結 | board link／link | |
| 停止分享 | Stop sharing | |
| 下一輪預估 | next-round estimate | |
| 優先上場／可能上場／可能繼續休息 | Up next／May play／Likely resting | 預估分層標籤 |
| QR code | QR code | 兩語系皆寫 QR code |

合併時（tasks 12.9）追加到 `docs/i18n-runbook-l1-l9.md`「術語表」。既有用語沿用：回合＝round、場地＝court、休息＝resting、第一隊／第二隊＝Team 1／Team 2、已離開名單＝Left the roster、強度分數＝rating。

## 既有測試與設定檔變動清單

授權改動的既有測試（其他既有測試若轉紅，停下回報）：

| 檔案 | 改動 | 理由 |
|---|---|---|
| `packages/pickball-core/test/module-boundary.test.ts` | `CORE_MODULES` 加 `"api/live-board"`、`"matchmaker/live-board"` 兩行 | 新核心模組必須登記 |
| `hono-pickball/test/expected-user-guard.test.ts` | 補三個樣本；`setupAccounts` 為 A、B 各插一列分享；`NON_USER_DATA_PATHS` 加 `/api/live-board`；`toHaveLength(17)` 改 20 | D5；公開端點是唯一例外（D4） |
| `nextjs-pickball/app/[locale]/layout.metadata.test.ts` | import 看板頁 `generateMetadata`，`PAGE_GENERATORS` 加 `["live", …]` | 讓「各頁不覆蓋 Open Graph」涵蓋新頁 |

不改但會跟著變的既有測試（不改即綠，列 regression guard）：

- `hono-pickball/test/user-data-tables.test.ts`、`local-import.test.ts`、`local-import-append.test.ts`。
- `nextjs-pickball/messages/messages.test.ts`（key 一致與 namespace 存在）。
- `i18n/client-namespaces*.test.ts`（`matchmaker` 範圍不變）。
- `i18n/hardcoded*.test.ts`。
- 三個對戰頁頁面測試（載入不發新請求，且 `useSession` 已被 mock）。

設定檔：

| 檔案 | 是否改動 | 理由 |
|---|---|---|
| `hono-pickball/wrangler.jsonc`、`nextjs-pickball/wrangler.jsonc` | 不改 | 不加 rate limit binding（D9）；D1 binding 已存在 |
| `nextjs-pickball/middleware.ts` | 不改 | matcher 已涵蓋 `/live`，分享碼在 fragment |
| `nextjs-pickball/playwright.config.ts` | 不改 | 新 E2E 放進既有 `specs/` 與 `user-data/` 目錄 |
| `pnpm-workspace.yaml` | 不改 | `uqr` 無 install script |
| `nextjs-pickball/package.json`、`pnpm-lock.yaml` | 僅 D8 核准時改 | 加 `uqr` 0.1.3（exact） |
| `hono-pickball/drizzle/**` | 新增（工具產生） | D2 |

## 測試數估計

propose 時未重跑全套測試；基線由 apply 1.1 實測，以下為相對增量：

| 範圍 | 新檔 | 新 it／test |
|---|---|---|
| 核心單元 | +2 | +9（`live-board.test.ts` 8、`api/live-board.test.ts` 1） |
| 後端單元 | +4 | +19（schema 4、token 2、主持人端點 7、公開端點 6） |
| 前端單元 | +13 | +19（`lib/live-board` 7 檔 8 個、`LiveBoardView` 兩檔 4 個、`LiveShareSection` 兩檔 5 個、metadata 1、namespace 1） |
| E2E `--list` | +2 | +15（`specs/` 2 個 test × 5 個瀏覽器 project＝10、`user-data/` 5 個） |

D8 選 C 時前端為 +12 檔／+18 個。

## Risks / Trade-offs

| 風險 | 處置 |
|---|---|
| 分享碼外洩（截圖、轉傳） | 12 小時失效、可撤銷、重新產生即換碼；看板不含強度分數與帳號資訊 |
| 外洩後被高頻請求耗盡全帳號 Workers 配額 | 撤銷分享；決策項目 2（binding）與 3（輪詢間隔或升級方案）；每次讀取成本有上限 |
| 單場大型球聚佔每日配額約 43% | 頁面隱藏時暫停；Open Questions 3 |
| 遠端 migration 未套用就部署 | 只影響新功能（500，可見）；README curl 驗收會抓到 |
| 投影新增欄位時漏改白名單 | strict schema 擋多出的鍵；三層遞迴掃描測試 |
| 預估與實際選人不一致（例如日後改排序） | 以 `createRound` 對照的一致性測試 |
| Next.js 轉發層改寫 `Cache-Control` | 12.7 preview 以 curl 檢查經 preview 網址（前端 worker）轉發後的回應標頭；不符時停下回報 |
| 主持人在多個分頁操作 | 每次開啟對話框都重新 `GET`；暫存以 `createdAt` 比對，不會顯示已失效的連結 |
| 對戰頁原有測試被新元件干擾 | 載入時不發請求；元件只在 `remote` 模式渲染 |

## Migration Plan

1. apply：本機 `db:generate` 產生 migration；`db:migrate:local` 套用；後端測試由 vitest-pool-workers 自動套用。
2. 合併後由使用者依 README「正式站上線步驟」第 2 步，在 push 前執行 `wrangler d1 migrations apply DB --remote` 與 `list`。
3. push 後確認先 hono-pickball、後 nextjs-pickball 皆成功，執行新增的 `POST /api/live-board` curl 驗收（404 加 `LIVE_BOARD_UNAVAILABLE` 加 `no-store`）。
4. 回滾見 D12：程式碼回滾即可，新表保留。

## Open Questions

> **coordinator 裁定（2026-12-10）**：第 1 點採方案 A（`uqr@0.1.3`，`--save-exact`）；runbook 的 P7 範圍本來就含 QR code，「整批完成判準」只限制 P1～P6 不得有新相依。第 2 點本 change 不加 rate limit，接受所列剩餘風險，binding 列入 runbook「後續候選」。第 3 點維持 10 秒（使用者 D3 定案），估算數字記入 runbook。第 4 點採 ADDED，主 spec 舊敘述的整理列入「後續候選」。第 5 點以 apply 1.2 實際產生的編號為準。第 6 點 `POST /reset` 不撤銷分享。第 7 點看板頁沿用全站外殼。第 1～3、6、7 點為使用者未逐項指定的判斷，已向使用者說明；使用者在 apply 前改判時由 coordinator 先修 artifact。

依重要性排序，需 coordinator 或使用者裁決：

1. **QR code 相依（D8）**：建議核准 `uqr@0.1.3`（方案 A）。拒絕則改採 C（只給連結），apply 前需依 D8 修改 artifact。**apply 開始前必須裁決。**
2. **Rate limit（D9）**：建議本 change 不加；接受「外洩分享碼可耗盡全帳號請求配額」的剩餘風險，以撤銷處置。若要加 binding，另開 change 改 `wrangler.jsonc`（兩段）、cf-typegen 與 README。
3. **輪詢間隔與方案**：10 秒在 Free 方案下，單場 40 人 3 小時約佔每日全帳號配額 43%。可選：維持 10 秒（D3 定案）、改 15 秒（約 29%）、或升級 Workers Paid。建議維持 10 秒並在 runbook 記錄估算。
4. **守衛範圍的主 spec 舊敘述**：`user-data-sync`「使用者資料請求的預期帳號守衛」本文仍寫「五條以外每一條」「13 條」。本 change 比照 P5 以 ADDED Requirement 補充，而不 MODIFIED（該 Requirement 本文 1,721 字，超過 500 字上限）。是否另開文件整理 change 統一更新，由 coordinator 決定。
5. **migration 編號**：預期 `0005`。若 P6 或其他 change 先加了 migration，apply 以產生結果為準，README 與 delta 的「`0005`」字樣在 1.2 一併校正。
6. **`POST /reset` 不撤銷分享**（D2）：若使用者希望「重置＝停止分享」，需在 apply 前改 D2 並補一條 Scenario。
7. **看板頁的 navbar**：沿用全站外殼，未登入的球員會看到「登入」入口與全站導覽。若希望看板頁只有內容（例如投影用），需另開 change 處理外殼。

## Verify 處置紀錄

- 第 1 輪：0 CRITICAL；W1（測試數與檔案清單過期）、W2（12 個追加 it 未登記）、W3（剩餘時間規格於 RED 後修正）、W4（E2E 缺禁用鍵名清單）、W5（RED 證據未入 repo）、W6（文件 commit 未逐 task 拆開）。處置：W1～W3、W5、W6 已回填於 tasks.md「apply 紀錄」與 test-plan；W4 以 `957c3edf` 補 E2E 鍵名掃描。SUGGESTION：`NextUpSection` 文案列後續候選；`role="status"` 重複已修（`bff2cd80`）。

## Stage 2 後的決議（coordinator）

- 看板的 `resting` 與每隊成員索引依名單順序遞增排列，不保留回合內依強度排序的先後（Stage 2 S1：原順序可反推強度排名）。場地序（第 1 場地通常為強度最高的一組）是實體指派，無法隱藏，列為**已接受的剩餘風險**。
- 公開端點對每一列做嚴格 parse，一列損壞會讓該主持人整個看板回 500（Stage 2 S3）。取捨：寧可不輸出未驗證的內容；補測試釘住「500 仍帶三個標頭且 body 不含分享碼」。不改為略過壞列。
- 看板「更新於」改以 `Intl.DateTimeFormat(locale)` 不帶 timeZone 格式化（Stage 2 M1），否則靜態產出會用伺服器時區。
