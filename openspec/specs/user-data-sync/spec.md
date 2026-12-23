# user-data-sync Specification

## Purpose
定義登入使用者的資料如何在瀏覽器與後端 D1 之間同步：使用者資料 API 的路由、授權與停用閘門，單筆與多筆資料的版本化讀寫契約，資料表的命名與欄位慣例，後端多表寫入的 batch 與整批守衛，以及批次端點的筆數與 body 上限。前端部分包含依 session 選擇本機或雲端儲存、請求結果分類、最新優先的儲存與自動重試、同步狀態提示、資料來源確定前的等待畫面，以及 session 無法確認時的阻擋與本機備援。本 capability 也定義以登入帳號為界的保護（預期帳號守衛、跨分頁換帳號時不寫入），以及本機資料匯入雲端的 API。各資料種類自身的欄位與業務規則由所屬 capability 規範。

## Requirements

### Requirement: 使用者資料 API 的路由、授權與停用閘門

所有讀寫使用者資料的後端端點 SHALL 掛在 `/api/<feature>/...` 之下，以 `hono-pickball/src/routes/<feature>.ts` 的 Hono sub-app 實作，
並以 `app.route("/api/<feature>", <sub-app>)` 掛載。sub-app MUST 以 `use("*", localAuth, requireSession, requireExpectedUser)` 保護其下所有路由：

- `localAuth` SHALL 位於 `hono-pickball/src/auth/local-auth-middleware.ts`，是 `/api/auth/*`、`/api/me` 與所有使用者資料 API **共用的唯一**停用閘門：
  `isAuthEnabled(env)`（`auth`「Google 登入只在 client id 與 secret 皆有值時啟用」：`ENVIRONMENT === "development"` 或 Google 設定齊全）為假時 MUST 回 `404`，且 SHALL NOT 建立 auth 實例、SHALL NOT 觸碰 D1（未設定 Google 的遠端部署與 G1 之前的正式站行為相同）。正式站以 Google 啟用 auth 後，使用者資料 API 與本機同樣經 `requireSession`／`requireExpectedUser` 授權。
- `requireSession` 無有效 session 時 MUST 回 `401 { "error": "UNAUTHORIZED" }`。
- `requireExpectedUser` SHALL 位於 `hono-pickball/src/auth/require-expected-user.ts`，規則見「使用者資料請求的預期帳號守衛」。它只掛在使用者資料 sub-app；
  `requireSession` 本身 SHALL NOT 檢查預期帳號（`GET /api/me` 沿用 `localAuth, requireSession` 而不要求標頭）。
- 端點 MUST 只以 `c.var.user.id` 決定讀寫哪一位使用者的資料；SHALL NOT 從 path、query、body 或 header 接受使用者 id 作為讀寫對象。
  預期帳號標頭只用於**比對**：相符時照常以 `c.var.user.id` 讀寫，不符時整個請求被拒，因此不構成「接受使用者 id」。

其他 capability 中「sub-app 以 `localAuth`＋`requireSession` 保護」之類的敘述（例：`round-lifecycle`「回合與送出比分的雲端 API」），一律以本 Requirement 的完整 middleware 鏈為準。

Hono 型別參數 SHALL 分為兩層：`AuthAppEnv`（`Variables` 只有 `auth`）與 `SessionAppEnv`（再加 `user`、`session`）。
`requireSession` MUST 以 `createMiddleware<SessionAppEnv>` 宣告，使未經 `requireSession` 的 handler 讀取 `c.var.user` 成為型別錯誤
（B2 時兩者為同一型別，漏掛 middleware 不會被 tsc 發現）。

每個使用者資料端點 MUST 在 `hono-pickball/test/` 各有至少一個測試涵蓋四類情境：**未登入回 401**、**存取他人資料被拒**（以另一位使用者的 cookie 讀不到、改不到本人資料）、
**auth 停用回 404**（以 `app.request(path, init, { ...env, ENVIRONMENT: undefined, DB: undefined })` 注入，證明不觸碰 D1；`vitest.config.ts` 注入的 Google 變數為空字串，此 env 因此為停用）、
**預期帳號缺少或不符回 401 `ACCOUNT_MISMATCH` 且資料不變**（由「使用者資料請求的預期帳號守衛」的列舉測試涵蓋，新增端點時補上該測試的樣本請求即可）。
各 change 的 test-plan.md MUST 附「後端 API 授權覆蓋表」逐端點列出這四類測試的 it 名稱。
後端測試以 cookie 送出的成功路徑請求 MUST 同時帶上該 cookie 所屬使用者的 `X-Expected-User-Id`（由 `hono-pickball/test/helpers/` 的請求 helper 集中處理）。

#### Scenario: auth 停用時使用者資料 API 回 404 且不觸碰 D1

- **GIVEN** env 不含 `ENVIRONMENT` 也不含 `DB`，且未設定 Google
- **WHEN** 分別呼叫 `GET /api/scoreboard/current` 與 `PUT /api/scoreboard/current`（合法 body）
- **THEN** 兩者皆回 404（而非 500）
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「auth 停用且無 DB binding 時 GET 與 PUT /api/scoreboard/current 皆回 404」

#### Scenario: 未登入呼叫使用者資料 API 回 401

- **GIVEN** 本機登入啟用
- **WHEN** 不帶 cookie 分別呼叫 `GET` 與 `PUT /api/scoreboard/current`
- **THEN** 兩者皆回 401，body 為 `{ "error": "UNAUTHORIZED" }`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「未登入呼叫 GET 與 PUT /api/scoreboard/current 皆回 401」

#### Scenario: 只能存取本人的資料

- **GIVEN** 使用者 A 已寫入計分板（比分 5:3），使用者 B 已登入
- **WHEN** B 的 cookie 呼叫 `GET /api/scoreboard/current`，再以 `version: 0` 呼叫 `PUT`
- **THEN** B 的 GET 回 `{ data: null, version: 0 }`；B 的 PUT 成功建立 B 自己的資料；之後以 A 的 cookie GET 仍回比分 5:3 與原 version
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「B 的 cookie 讀不到 A 的計分板且寫入不影響 A」

#### Scenario: 未經 requireSession 的 handler 讀取 user 為型別錯誤

- **GIVEN** `hono-pickball/test/auth-env-types.test.ts` 內以 `new Hono<AuthAppEnv>()` 宣告、未掛 `requireSession` 的 handler，在讀取 `c.var.user` 的那一行上方標註 `// @ts-expect-error`
- **WHEN** 執行 `pnpm --filter ./hono-pickball typecheck`
- **THEN** exit 0（該行確實是型別錯誤）；同檔另一個以 `SessionAppEnv` 經 `requireSession` 的 handler 讀取 `c.var.user.id` 無型別錯誤
- **驗收**：tasks.md 中該 RED／GREEN 的 typecheck 實跑紀錄（RED 時為「Unused '@ts-expect-error' directive」）

#### Scenario: 非 development 且 Google 設定齊全時使用者資料 API 改由 session 授權

- **GIVEN** env 的 `ENVIRONMENT` 缺值，`GOOGLE_CLIENT_ID` 與 `GOOGLE_CLIENT_SECRET` 皆為非空字串，`DB` 為測試用 D1
- **WHEN** 不帶 cookie 分別呼叫 `GET /api/scoreboard/current` 與 `GET /api/matchmaker/players`
- **THEN** 兩者皆回 401，body 為 `{ "error": "UNAUTHORIZED" }`（閘門放行、由 `requireSession` 拒絕，而非 404）
- **驗收**：`hono-pickball/test/auth-google.test.ts`，it 名稱「非 development 且 Google 設定齊全時使用者資料 API 未登入回 401」

### Requirement: 版本化讀寫契約

每位使用者單筆的資料（本 change：計分板目前比賽；之後的 change 沿用於其他單筆資料）SHALL 以版本化契約讀寫（D3）：

- `GET` MUST 回 `200 { "data": <T> | null, "version": <非負整數> }`；尚無資料時 MUST 回 `{ "data": null, "version": 0 }`，SHALL NOT 回 404
  （瀏覽器會把 4xx 記為 console 錯誤，與 `/api/session` 永遠 200 同理）。
- `PUT` 的 body MUST 為 `{ "data": <T>, "version": <非負整數> }`，`version` 為呼叫端最後一次讀到或寫成的版本：
  - `version` 為 0 且尚無資料 → 建立，回 `200 { data, version: <初始版本> }`。初始版本為 1；資料表屬於「刪除後重建的使用者資料版本不得重複」所列的可重建版本化表（例：`matchmaker_round`）時，
    初始版本為該使用者的版本下限加一（從未刪除過該類資料的使用者下限為 0，初始版本仍為 1），且下限 MUST 在建立的同一條陳述式內以子查詢讀取；
  - `version` 等於目前版本 → 更新，回 `200 { data, version: 目前版本 + 1 }`；
  - 其他情況（含「已有資料卻送 0」「尚無資料卻送 n > 0」）→ `409 { "error": "VERSION_CONFLICT" }`，資料 MUST 不變。
- 版本比對與寫入 MUST 是單一條件式 SQL（`INSERT ... ON CONFLICT DO NOTHING RETURNING` 或 `UPDATE ... WHERE user_id = ? AND version = ? RETURNING`），
  以「回傳列數為 0」判定衝突；SHALL NOT 先讀再寫（兩次呼叫之間會被其他裝置插隊）。
- body 不是 JSON、`Content-Type` 不是 JSON、或不符 schema → `400 { "error": "INVALID_BODY" }`；`data` MUST 以 `@pickball/core` 的共用 schema 驗證，
  寫入與回傳的是**驗證後的輸出**（含 schema 補上的預設值）。

契約的 zod schema 與錯誤碼 SHALL 放在核心套件：`@pickball/core/api/versioned`（`versionedEnvelopeSchema(dataSchema)`、`versionedWriteSchema(dataSchema)`）
與 `@pickball/core/api/errors`（`API_ERROR_CODES`：`UNAUTHORIZED`、`VERSION_CONFLICT`、`INVALID_BODY`）。前端解析回應與後端驗證請求 MUST 用同一份。

#### Scenario: 尚無資料時 GET 回 data null 與 version 0

- **GIVEN** 已登入、從未寫入
- **WHEN** `GET /api/scoreboard/current`
- **THEN** status 200，body 為 `{ "data": null, "version": 0 }`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「尚無資料時 GET 回 data null 與 version 0」

#### Scenario: 以 version 0 首次寫入

- **GIVEN** 已登入、從未寫入
- **WHEN** 以 `{ data: <合法且 matchId 為 null 的 ScoreboardState>, version: 0 }` 呼叫 `PUT`
- **THEN** status 200，`version` 為 1；接著 GET 取回相同 `data` 與 `version: 1`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「以 version 0 首次寫入成功並回 version 1」

#### Scenario: 以目前版本更新

- **GIVEN** 目前版本為 1
- **WHEN** 以 `version: 1` 與新的比分呼叫 `PUT`
- **THEN** status 200，`version` 為 2；GET 取回新的比分
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「以目前 version 寫入成功並遞增 version，GET 取回相同資料」

#### Scenario: 版本不符時回 409 且資料不變

- **GIVEN** 目前版本為 2
- **WHEN** 分別以 `version: 1`、`version: 3` 呼叫 `PUT`
- **THEN** 兩者皆回 409 與 `{ "error": "VERSION_CONFLICT" }`；GET 仍回版本 2 的資料
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「version 不符時回 409 VERSION_CONFLICT 且資料不變」

#### Scenario: 已有資料時以 version 0 寫入回 409

- **GIVEN** 已有資料（版本 1）
- **WHEN** 以 `version: 0` 呼叫 `PUT`
- **THEN** 回 409；資料與版本不變
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「已有資料時以 version 0 寫入回 409」

#### Scenario: body 不合法時回 400

- **WHEN** 分別以「`data` 缺必要欄位」「`version` 為 -1」「`version` 為 1.5」「`Content-Type: text/plain` 的合法 JSON 字串」呼叫 `PUT`
- **THEN** 皆回 400 與 `{ "error": "INVALID_BODY" }`，且不建立任何資料
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「body 不符 schema 或 content-type 非 JSON 時回 400 INVALID_BODY」

#### Scenario: 共用契約 schema 的邊界

- **WHEN** 以 `versionedEnvelopeSchema(z.object({ n: z.number() }))` 與 `versionedWriteSchema(...)` 解析各種輸入
- **THEN** envelope 接受 `data: null` 與非負整數 `version`、拒絕負數與小數 `version`；write 拒絕 `data: null`、負數與小數 `version`
- **驗收**：`packages/pickball-core/test/api/versioned.test.ts`，it 名稱「versionedEnvelopeSchema 接受 data null 與非負整數 version」與「versionedWriteSchema 拒絕 null data 與負數或非整數 version」

### Requirement: 使用者資料表的命名與欄位慣例

存放使用者資料的 D1 表 SHALL 遵循：

- 表名 `<feature>_<entity>`，snake_case（例：`scoreboard_current`；B6 起 `matchmaker_players` 等）；欄位 snake_case。
- MUST 有 `user_id text not null`，以 foreign key 參照 `user(id)` 並 `on delete cascade`；單筆資料以 `user_id` 為主鍵，多筆資料以 `(user_id, <id>)` 為複合主鍵。
- MUST 有 `version integer not null` 與 `updated_at integer not null`（drizzle `timestamp_ms`）。
- 以 JSON 快照保存的資料存於 `data text not null`（drizzle `text(..., { mode: "json" })`），寫入前 MUST 經核心套件的 schema 驗證；
  需要被查詢或排序的欄位才拆成獨立欄位。

`@pickball/core/api/user-data-tables` SHALL 匯出 `USER_DATA_TABLES`（所有使用者資料表名稱）。auth 核心四張表（`user`、`session`、`account`、`verification`）
以外的每張資料表都 MUST 列入，且清單中的每個名稱都 MUST 存在——由後端測試**雙向**比對 `sqlite_master`。E2E 的資料清空以此清單為唯一來源，
漏列會讓測試帳號殘留資料、使登入態 E2E 互相污染。

#### Scenario: USER_DATA_TABLES 與實際資料表一致

- **GIVEN** 測試用 D1 已套用全部 migration
- **WHEN** 列出 `sqlite_master` 中的資料表，排除 `sqlite_%`、`_cf_%`、`d1_migrations` 與 auth 核心四張表
- **THEN** 排序後等於排序後的 `USER_DATA_TABLES`，且清單長度大於等於 1
- **驗收**：`hono-pickball/test/user-data-tables.test.ts`，it 名稱「USER_DATA_TABLES 恰為 auth 以外的所有資料表」

#### Scenario: 每張使用者資料表符合欄位慣例

- **WHEN** 對 `USER_DATA_TABLES` 的每張表查 `pragma_table_info` 與 `pragma_foreign_key_list`
- **THEN** 皆有 `user_id`、`version`、`updated_at` 三欄且為 NOT NULL；`user_id` 的 foreign key 指向 `user.id` 且 `on_delete` 為 `CASCADE`
- **驗收**：`hono-pickball/test/user-data-tables.test.ts`，it 名稱「每張使用者資料表皆有 user_id、version 與 updated_at 且 user_id 參照 user 並 cascade」

### Requirement: 前端依 session 選擇儲存模式

`nextjs-pickball/lib/sync/storage-mode.ts` SHALL 匯出 `resolveStorageMode(snapshot: SessionSnapshot & { readonly hydrated?: boolean }): "local" | "remote" | "pending"`（呼叫端直接傳入 `useSession()` 的回傳值），
是前端「存本機還是存雲端」的**唯一判斷**：只有 `status === "ready"`、`authEnabled === true` 且 `user !== null` 時回 `"remote"`；
`status === "loading"` 且快照帶 `localFallback: true`（本機備援：使用者在 session 無法確認時選擇先用這台裝置的資料）時回 `"local"`；
否則 `status === "loading"` 且符合下列任一條件時回 `"pending"`（儲存模式未定）：
① 快照帶 `signedInHint: true`（`auth`「全頁共用的 session store 與 useSession」：瀏覽器記得上次確認時為登入狀態——含必帶提示的無法確認快照 `unavailable: true`）；
② `hydrated === false`（伺服器端 render 與 hydration 那次 render，此時無從得知提示）。其餘一律 `"local"`；`hydrated` 未提供時視同 `true`。

hydration 完成後，session 仍在載入且**沒有**上次登入提示時 MUST 為 `"local"`：訪客（含正式站從未登入的使用者、auth 停用）在 hydration 之後的時序 SHALL NOT 因等待 `/api/session` 而改變。
`"pending"` 時 SHALL NOT 交出本機資料、SHALL NOT 啟用雲端 hook，各使用端的呈現見「資料來源確定前的等待中畫面」。
因提示而來的 `"pending"` 在下列兩種情況結束：採用到非 `null` 的 session 回應（轉為 ready），或使用者按下「先用這台裝置的資料」（本機備援，轉為 `"local"`）。
session 請求失敗或帶提示等待逾時 SHALL NOT 結束它（改為無法確認，呈現見「session 無法確認時的阻擋畫面與本機備援」）；已登入使用中 `refresh()` 失敗時，儲存模式也會由 `"remote"` 回到 `"pending"`。

同檔 SHALL 匯出 `pendingDataStatus(snapshot: SessionSnapshot): "pending" | "unavailable"`：快照為無法確認（`status === "loading"` 且 `unavailable === true`）時回 `"unavailable"`，其餘一律回 `"pending"`。
儲存模式為 `"pending"` 的使用端 MUST 以它決定要呈現的顯示狀態（`DataStatus`），SHALL NOT 自行讀取快照的 `unavailable` 欄位。

各資料的 store hook SHALL 以「選擇器」形態接上儲存模式：既有本機實作保留（改名為同檔的 `useLocal<X>Store`），
新增 `hooks/useRemote<X>Store.ts`（參數含 `enabled: boolean` 與 `onUnauthorized: () => void`），對外名稱 `use<X>Store` 依 `useSession()` 與 `resolveStorageMode` 回傳：
`"remote"` 時回傳雲端實作；`"local"` 時回傳本機實作，本機資料讀入前 `syncStatus` 為 `"pending"`、讀入後為 `"local"`；`"pending"` 時回傳等待中結果。
兩個 hook 每次 render 都呼叫（遵守 hooks 規則），未被選用的一方 SHALL NOT 發出請求或寫入 localStorage 以外的副作用。
雲端 hook 收到 401 時 MUST 呼叫 `onUnauthorized`（選擇器傳入 `useSession().refresh`）：session 確認為未登入時自動回到本機模式；session 無法確認時改為無法確認畫面，SHALL NOT 自動回到本機模式。

#### Scenario: 只有就緒、啟用且已登入時為 remote

- **WHEN** 以 `{ status: "loading" }`、`{ status: "ready", authEnabled: false, user: null }`、`{ status: "ready", authEnabled: true, user: null }`、`{ status: "ready", authEnabled: true, user: <使用者> }` 分別呼叫
- **THEN** 只有最後一種回 `"remote"`，其餘皆為 `"local"`
- **驗收**：`nextjs-pickball/lib/sync/storage-mode.test.ts`，it 名稱「只有 session 就緒、auth 啟用且有 user 時為 remote」

#### Scenario: session 載入中且帶上次登入提示時為 pending

- **WHEN** 以 `{ status: "loading", signedInHint: true }` 呼叫，另以不帶 `signedInHint` 的 `{ status: "loading" }`、以及型別轉換硬塞 `signedInHint: true` 的三種 ready 快照（auth 停用、未登入、已登入）呼叫
- **THEN** 第一種回 `"pending"`；不帶提示的 loading 回 `"local"`；三種 ready 快照的結果與不帶提示時相同（依序 `"local"`、`"local"`、`"remote"`），提示只在 `loading` 時有作用
- **驗收**：`nextjs-pickball/lib/sync/storage-mode.test.ts`，it 名稱「session 載入中且帶上次登入提示時為 pending」

#### Scenario: 伺服器端與 hydration 時尚未 hydration 的 session 為 pending

- **WHEN** 以 `{ status: "loading", hydrated: false }`、`{ status: "loading", hydrated: true }`、`{ status: "ready", authEnabled: true, user: <使用者>, hydrated: false }` 分別呼叫
- **THEN** 依序為 `"pending"`、`"local"`、`"remote"`
- **驗收**：`nextjs-pickball/lib/sync/storage-mode.test.ts`，it 名稱「尚未 hydration 的 loading 快照為 pending，hydration 後無提示時為 local」

#### Scenario: 本機備援為 local、無法確認為 pending

- **WHEN** 以 `{ status: "loading", localFallback: true }`、`{ status: "loading", signedInHint: true, unavailable: true }`，以及兩者各加上 `hydrated: true` 分別呼叫
- **THEN** 本機備援兩種皆為 `"local"`；無法確認兩種皆為 `"pending"`
- **驗收**：`nextjs-pickball/lib/sync/storage-mode.test.ts`，it 名稱「本機備援的 loading 快照為 local，無法確認的 loading 快照為 pending」（regression guard）

#### Scenario: 等待中的顯示狀態依快照區分無法確認

- **WHEN** 以無法確認快照、`{ status: "loading", signedInHint: true }`、`{ status: "loading" }`、`{ status: "loading", localFallback: true }` 與三種 ready 快照分別呼叫 `pendingDataStatus`
- **THEN** 只有無法確認快照回 `"unavailable"`，其餘皆回 `"pending"`
- **驗收**：`nextjs-pickball/lib/sync/storage-mode.test.ts`，it 名稱「pendingDataStatus 在無法確認時為 unavailable，其餘為 pending」

### Requirement: 前端 API 請求的結果分類

`nextjs-pickball/lib/sync/api-client.ts` SHALL 匯出 `requestJson(method, path, { body?, schema })`，是使用者資料 API 的唯一 fetch 入口，
MUST NOT throw，回傳以下其一：

| 結果 | 條件 |
|---|---|
| `{ kind: "ok", value }` | 2xx，且回應 JSON 通過 `schema`（204 時 `value` 為 `undefined`，不驗證） |
| `{ kind: "conflict" }` | 409 |
| `{ kind: "unauthorized" }` | 401 |
| `{ kind: "rejected", status }` | 其餘 4xx（重試不會成功，如 400、404） |
| `{ kind: "failed" }` | 5xx、網路錯誤、回應不是 JSON 或不符 `schema`（可重試） |

請求 MUST 使用相對路徑（same-origin，經前端 proxy）並帶 `credentials: "same-origin"`；有 `body` 時以 `JSON.stringify` 送出並帶
`Content-Type: application/json`；`GET` MUST 帶 `keepalive: true`（WebKit 在導覽中斷 GET 時會記 console 錯誤，B3 Open Questions 第 14 條的同一處理）。

#### Scenario: 成功回應通過 schema 時為 ok

- **WHEN** fetch 回 200 與符合 schema 的 JSON
- **THEN** 回傳 `{ kind: "ok", value }`，`value` 為 schema 解析後的值
- **驗收**：`nextjs-pickball/lib/sync/api-client.test.ts`，it 名稱「2xx 且回應符合 schema 時為 ok」

#### Scenario: 409 與 401 各自分類

- **WHEN** fetch 分別回 409 與 401
- **THEN** 分別回傳 `conflict` 與 `unauthorized`
- **驗收**：`nextjs-pickball/lib/sync/api-client.test.ts`，it 名稱「409 為 conflict、401 為 unauthorized」

#### Scenario: 其餘 4xx 為 rejected

- **WHEN** fetch 分別回 400 與 404
- **THEN** 皆回傳 `rejected`，`status` 為原狀態碼
- **驗收**：`nextjs-pickball/lib/sync/api-client.test.ts`，it 名稱「其餘 4xx 為 rejected 並帶狀態碼」

#### Scenario: 可重試的失敗不 throw

- **WHEN** fetch 分別回 500、reject（網路錯誤）、回 200 但 body 不是 JSON、回 200 但不符 schema
- **THEN** 皆回傳 `failed`，呼叫端的 promise 不 reject
- **驗收**：`nextjs-pickball/lib/sync/api-client.test.ts`，it 名稱「5xx、網路錯誤或回應不符 schema 時為 failed 且不 throw」

#### Scenario: 請求帶正確的 fetch 選項

- **WHEN** 分別以 `GET` 與帶 body 的 `PUT` 呼叫
- **THEN** 兩者皆帶 `credentials: "same-origin"`；GET 帶 `keepalive: true` 且無 body；PUT 的 body 為 `JSON.stringify(body)` 且 header 含 `Content-Type: application/json`
- **驗收**：`nextjs-pickball/lib/sync/api-client.test.ts`，it 名稱「GET 帶 keepalive，有 body 時帶 JSON content-type，皆為 same-origin 憑證」

### Requirement: 最新優先的雲端儲存與自動重試

`nextjs-pickball/lib/sync/latest-wins-saver.ts` SHALL 匯出 `createLatestWinsSaver<T>({ send, onResult })`，供雲端 hook 儲存狀態：

- 同一時間 MUST 只有一個 `send` 在途；在途期間再呼叫 `save(payload)` 只保留**最新**一份待送，舊的待送值直接丟棄（中間狀態不必送達，最終狀態必達）。
- `send` 結果為 `ok` 時若有待送值，MUST 立即送出下一份；呼叫端在 `send` 內自行帶入最新 `version`。
- 結果為 `failed` 時 MUST 以 1、2、4、8 秒的間隔重試，之後每 8 秒重試，直到成功或被停止；等待期間的新 `save` 取代待送值，不重置等待時間。
- 結果為 `conflict`、`unauthorized`、`rejected` 時 MUST 停止（取消計時器、丟棄待送值），由呼叫端決定後續（重新載入、回本機模式、提示）。
- `dispose()` MUST 取消計時器並忽略之後到達的結果（元件卸載）。
- 每次狀態轉換 MUST 透過 `onResult` 通知呼叫端：`saving`、`saved`、`retrying`、以及停止時的結果種類。

重新整理或關閉頁面時尚未送達的變更會遺失；系統以「同步狀態提示」告知，本 change SHALL NOT 把待送值持久化到 localStorage。

#### Scenario: 同時只送一個請求且只保留最新一份

- **GIVEN** 第一次 `save(A)` 的 `send` 尚未完成
- **WHEN** 依序呼叫 `save(B)`、`save(C)`，接著讓第一次 `send` 回 ok
- **THEN** `send` 總共被呼叫兩次，參數依序為 A 與 C；B 從未送出
- **驗收**：`nextjs-pickball/lib/sync/latest-wins-saver.test.ts`，it 名稱「同時只送一個請求，在途期間再存只保留最新一份」

#### Scenario: 失敗時以退避間隔重試

- **GIVEN** `send` 持續回 failed（fake timers）
- **WHEN** 呼叫 `save(A)` 並推進時間
- **THEN** 第 2～7 次呼叫分別發生在前一次失敗後的 1、2、4、8、8、8 秒，`onResult` 回報 `retrying`；某次回 ok 後停止重試並回報 `saved`
- **驗收**：`nextjs-pickball/lib/sync/latest-wins-saver.test.ts`，it 名稱「failed 時依 1、2、4、8 秒後每 8 秒重試，成功後停止」

#### Scenario: 不可重試的結果停止佇列

- **WHEN** `send` 分別回 conflict、unauthorized、rejected，且呼叫前已有待送值
- **THEN** 不再呼叫 `send`、待送值被丟棄，`onResult` 回報對應種類；之後推進時間也不會再送
- **驗收**：`nextjs-pickball/lib/sync/latest-wins-saver.test.ts`，it 名稱「conflict、unauthorized、rejected 時停止並丟棄待送資料」

#### Scenario: 重試等待期間的新資料取代待送值

- **GIVEN** `save(A)` 失敗、正在等待 1 秒後重試
- **WHEN** 等待期間呼叫 `save(B)`，再推進 1 秒
- **THEN** 重試送出的是 B，且送出時間仍為原定的 1 秒後
- **驗收**：`nextjs-pickball/lib/sync/latest-wins-saver.test.ts`，it 名稱「重試等待期間的新資料取代待送值且不重置等待時間」

#### Scenario: dispose 後不再送出

- **GIVEN** 正在等待重試
- **WHEN** 呼叫 `dispose()` 並推進時間；另一情境為在途 `send` 於 `dispose()` 後才回 ok
- **THEN** 不再呼叫 `send`，`onResult` 不再被呼叫
- **驗收**：`nextjs-pickball/lib/sync/latest-wins-saver.test.ts`，it 名稱「dispose 後取消重試並忽略在途結果」

### Requirement: 同步狀態與提示

雲端 hook SHALL 對外回報 `SyncStatus`（`nextjs-pickball/lib/sync/sync-status.ts`）：
`local`（本機模式）、`loading`（雲端載入中）、`synced`（已與雲端一致）、`saving`（儲存中）、`retrying`（儲存失敗、等待重試）、
`conflict`（版本衝突，已重新載入）、`load-failed`（載入失敗）、`rejected`（雲端拒絕儲存）。
同檔 SHALL 匯出 `syncStatusMessageKey(status)`，回傳翻譯檔 `sync` namespace 的 key（型別以 `import type` 自 `nextjs-pickball/messages/zh-TW.json` 推導）或 `null`，SHALL NOT 回傳文案本身（見 `i18n`「非 React 模組以翻譯 key 回傳使用者文案」）。中文文案在 `messages/zh-TW.json`，固定如下（MUST 逐字）；英文見「英文語系的同步提示與本機備援提示」：

| 狀態 | key | 中文文案 |
|---|---|---|
| `local`、`synced`、`saving` | `null` | （不顯示） |
| `loading` | `loading` | 正在載入雲端資料… |
| `retrying` | `retrying` | 尚未儲存到雲端，將自動重試 |
| `conflict` | `conflict` | 資料已在其他裝置更新，已重新載入最新資料 |
| `load-failed` | `loadFailed` | 無法載入雲端資料，請重新整理頁面 |
| `rejected` | `rejected` | 雲端拒絕儲存，請重新整理頁面 |

`nextjs-pickball/components/sync/SyncStatusNotice.tsx` SHALL 以 `useTranslations("sync")` 取得 key 對應的文案並以 `role="status"` 呈現，key 為 `null` 時不渲染任何元素。
本機模式（`local`）下頁面 SHALL NOT 渲染任何同步相關元素或屬性（含 `data-sync-status`），使訪客的 DOM 與本 change 前相同。
唯一例外是本機備援時 root layout 的本機提示（`LocalFallbackBanner`，見「session 無法確認時的阻擋畫面與本機備援」）：它不帶 `data-sync-status`，只在使用者明確選擇先用這台裝置的資料之後出現；
訪客（未登入、auth 停用、沒有上次登入提示）SHALL NOT 看到它。

`conflict` 的處理 MUST 為：停止儲存佇列 → 重新 `GET` → 以雲端資料取代畫面狀態 → 顯示衝突文案；SHALL NOT 合併兩邊的變更（D3）。
衝突文案維持顯示，直到下一次儲存成功（`synced`）為止。

#### Scenario: 只有需要使用者注意的狀態才有文案

- **WHEN** 對八種狀態逐一呼叫 `nextjs-pickball/tests/zh-text/sync-status.ts` 的 `syncStatusMessage`（以 `syncStatusMessageKey` 取 key 後讀 `messages/zh-TW.json` 的 `sync` namespace）
- **THEN** `local`、`synced`、`saving` 回 `null`，其餘五種回上表文案（逐字比對）
- **驗收**：`nextjs-pickball/lib/sync/sync-status.test.ts`，it 名稱「local、synced、saving 不顯示提示，其餘狀態各有固定文案」

#### Scenario: 訪客的計分板不渲染同步元素

- **GIVEN** 未登入（或 auth 停用）
- **WHEN** 開啟 `/scoreboard` 並得分一次
- **THEN** 頁面上不存在 `[data-sync-status]` 元素，也不存在同步提示文案
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-local-mode.spec.ts`，test 名稱「訪客模式下計分板不渲染同步提示與 data-sync-status」

### Requirement: 多筆使用者資料的逐筆版本化契約

每位使用者有多筆、以 id 區分的資料（B6：對戰分配機參賽者；B7：對戰場次的計分板分槽；之後的 change 沿用於同型資料）SHALL 以「逐筆版本化」契約讀寫，
其餘規則（路由、授權、停用閘門、400／401／404／409 的錯誤碼）與「版本化讀寫契約」及「使用者資料 API 的路由、授權與停用閘門」相同：

- **列出**：`GET /api/<feature>/<items>` MUST 回 `200 { "items": [{ "data": <T>, "version": <正整數> }] }`；沒有資料時 `items` 為空陣列。
  排列順序 MUST 由該資料的 Requirement 定義；未另行定義時依建立順序（`sort_order` 遞增）。
- **建立或更新單筆**：`PUT /api/<feature>/<items>/:id`，body `{ "data": <T>, "version": <非負整數> }`。`data` 中代表 id 的欄位 MUST 等於 path 的 `:id`，否則 400。
  版本規則同單筆契約（0 為建立、等於目前版本才更新並回 `version + 1`、其餘 409 且資料不變）；資料有 `sort_order` 時，新建立的那筆為該使用者現有最大值加一。
  資料的 Requirement 可以為「建立」再加前置條件（例：分槽的場次必須屬於目前回合），條件不成立時 MUST 回 409 且不寫入。
- **刪除單筆**：`DELETE /api/<feature>/<items>/:id` MUST 回 `204`，不比對版本、**冪等**（不存在也回 204）。刪除表達的是使用者明確意圖；
  與另一裝置的編輯同時發生時以刪除為準，對方下一次 PUT 會因資料不存在（`version > 0`）而得到 409 並重新載入。
  刪除 MUST 依「刪除後重建的使用者資料版本不得重複」在同一個 `batch()` 內先提高版本下限：之後即使以同一 id 重建，對方持有的舊 version 也不會與新列相等。
- **批次附加**：`POST /api/<feature>/<items>/import`，body `{ "<items>": [<T>, ...] }`（至少一筆、id 互不重複，否則 400），
  MUST 以單一 D1 `batch()` 依序插入（`sort_order` 接續現有最大值），任一筆 id 已存在時**整份不寫入**並回 409；成功回 `200 { "items": [{ data, version }, ...] }`，`version` 為實際寫入的初始版本（同單筆契約：從未刪除過該類資料時為 1，否則為版本下限加一）。
  原子性來自 D1 batch：任一陳述式失敗時整批回滾（design 的 Context7 查證）。
- **重置**：`POST /api/<feature>/reset` MUST 以單一 `batch()` 刪除該使用者在此 feature 的所有使用者資料表的列並回 `204`；該 batch 的第一條 MUST 依「刪除後重建的使用者資料版本不得重複」提高版本下限；之後的 change 為同一 feature 新增資料表時 MUST 把該表加進這個 batch。

各資料 MAY 只提供上列端點的**子集**（例：分槽不提供批次附加；歷史只增不改，不提供 PUT），但提供的端點 MUST 依上列語意；子集與排序 MUST 在該資料的 Requirement 中明列。

前端對多筆資料 MUST 採樂觀更新，並以**每筆一個**最新優先儲存佇列（`createLatestWinsSaver`）送出 PUT／DELETE；任一筆收到 409 時 MUST 停止所有佇列、
丟棄待送值、重新 `GET` 整份清單取代畫面狀態，並回報 `conflict`——SHALL NOT 嘗試逐筆合併（D3）。多個佇列的狀態彙總為單一 `SyncStatus`：
任一在重試中為 `retrying`、否則任一在途為 `saving`、否則 `synced`。

#### Scenario: 共用的清單與匯入 schema

- **WHEN** 以 `PlayerImportRequestSchema` 解析「空陣列」「含兩筆相同 id」「兩筆合法且 id 相異」，以 `PlayerListResponseSchema` 解析「含一筆 `rating` 為 99」的回應
- **THEN** 只有「兩筆合法且 id 相異」通過；清單回應因該筆不合 `PlayerSchema` 而失敗
- **驗收**：`packages/pickball-core/test/api/players.test.ts`，it 名稱「PlayerImportRequestSchema 要求至少一位且 id 不重複」與「PlayerListResponseSchema 以 PlayerSchema 驗證每一筆」

#### Scenario: 分槽清單 schema 要求 matchId 非 null

- **WHEN** 以 `MatchSlotListResponseSchema` 解析「一筆 `data.matchId` 為 `null`」與「兩筆 `matchId` 皆為字串」的回應
- **THEN** 前者失敗、後者通過
- **驗收**：`packages/pickball-core/test/api/round.test.ts`，it 名稱「MatchSlotListResponseSchema 要求每筆分槽的 matchId 為字串」

### Requirement: 後端多表寫入以單一 batch 與整批守衛完成

同一個請求需要寫入多張使用者資料表（或同一張表的多列），且其中任一寫入以版本或存在性為前提時，後端 SHALL 以**單一** D1 `batch()` 完成全部寫入，
SHALL NOT 拆成多次 `run()`／`batch()`、SHALL NOT 以「先寫、失敗再手動補償」的方式達成原子性——D1 沒有互動式 transaction，
多次呼叫之間的失敗會留下部分寫入。

batch 中**影響 0 列的 UPDATE／DELETE 不是錯誤**，不會讓整批回滾（D1 文件查證，並由下方 characterization 測試守住）。因此版本條件 SHALL NOT 只寫在各 UPDATE 的 `WHERE` 中；
MUST 以**整批守衛**表達：batch 的第一條陳述式為

```sql
INSERT INTO sync_batch_guards (user_id, version, updated_at)
VALUES (?, CASE WHEN <全部前提成立> THEN 1 END, ?)
```

前提不成立時 `CASE` 得到 `NULL`、違反 `version` 的 NOT NULL 約束，該陳述式失敗並使整批回滾；batch 的最後一條陳述式 MUST 刪除這一列，使 `sync_batch_guards` 在任何 batch 結束後恆為空。
守衛陳述式 SHALL NOT 使用 `INSERT OR IGNORE`、`INSERT OR REPLACE` 或改變 NOT NULL 衝突處理的寫法——`OR IGNORE` 會把違反約束的列靜默略過，使守衛失效。
`<全部前提成立>` MUST 是只讀取資料庫目前內容的純 SQL 條件（例：`(SELECT version FROM matchmaker_round WHERE user_id = ?) = ?`），SHALL NOT 依賴 batch 外先讀到的值——
先讀後寫之間的競態正是守衛要消除的。

守衛失敗的錯誤 MUST 被分類為 `409 { "error": "VERSION_CONFLICT" }`；其他資料庫錯誤 SHALL NOT 被吞成 409，MUST 照常回 500。分類邏輯集中在
`hono-pickball/src/matchmaker/batch-guard.ts`，以錯誤訊息是否指向 `sync_batch_guards.version`（或該 Requirement 明列的唯一性約束）判定。

#### Scenario: batch 中影響 0 列的 UPDATE 不會使整批回滾

- **GIVEN** 測試用 D1 已套用全部 migration，有一位使用者
- **WHEN** 執行 `batch([插入一列 matchmaker_round, 對不存在的 user_id 執行 UPDATE matchmaker_players])`
- **THEN** batch 不拋出，`matchmaker_round` 的那一列已寫入
- **驗收**：`hono-pickball/test/d1-batch-guard.test.ts`，it 名稱「batch 中影響 0 列的 UPDATE 不會使整批回滾」

#### Scenario: 整批守衛的條件不成立時整批回滾

- **GIVEN** 同上
- **WHEN** 執行 `batch([守衛（條件為假）, 插入一列 matchmaker_round, 刪除守衛列])`
- **THEN** batch 拋出且錯誤被 `batch-guard.ts` 分類為版本衝突；`matchmaker_round` 與 `sync_batch_guards` 皆無該使用者的列
- **AND** 條件為真時同一組陳述式成功，`matchmaker_round` 有一列、`sync_batch_guards` 為空
- **驗收**：`hono-pickball/test/d1-batch-guard.test.ts`，it 名稱「整批守衛的條件不成立時整批回滾且被分類為版本衝突」

#### Scenario: 非守衛的資料庫錯誤不被分類為版本衝突

- **WHEN** 以一個 foreign key 違反的錯誤（不存在的 `user_id`）呼叫分類函式
- **THEN** 分類結果不是版本衝突
- **驗收**：`hono-pickball/test/d1-batch-guard.test.ts`，it 名稱「非守衛的資料庫錯誤不被分類為版本衝突」

### Requirement: 使用者資料請求的預期帳號守衛

同一瀏覽器的多個分頁共用同一個 session cookie；另一分頁換成其他帳號後，本分頁的請求會以新帳號的身分通過 `requireSession`。
為使「前端以為的帳號」由伺服器驗證，`hono-pickball/src/auth/require-expected-user.ts` SHALL 匯出 `requireExpectedUser`（`createMiddleware<SessionAppEnv>`）：

- 讀取請求標頭 `X-Expected-User-Id`（名稱取自 `@pickball/core/api/headers` 的 `EXPECTED_USER_ID_HEADER`；標頭名稱比對不分大小寫）。
- 標頭缺少、為空字串、或值不**完全等於** `c.var.user.id`（不 trim、不接受逗號串接的多值）時 MUST 回 `401 { "error": "ACCOUNT_MISMATCH" }`，
  且 SHALL NOT 執行之後的 validator 與 handler——資料 MUST 不變，GET 亦 SHALL NOT 回傳任何資料。所有 HTTP 方法（含 GET）一律要求標頭。
- 相符時 MUST 原樣交給下一層，資料仍只以 `c.var.user.id` 決定。

守衛 MUST 位於 `localAuth` 與 `requireSession` 之後：auth 停用時仍回 404、未登入時仍回 `401 UNAUTHORIZED`、`getSession` 例外時仍回 500。
缺標頭與不符共用同一個錯誤碼，SHALL NOT 另設 400 類錯誤碼。

`@pickball/core/api/errors` 的 `API_ERROR_CODES` SHALL 恰含 `UNAUTHORIZED`、`VERSION_CONFLICT`、`INVALID_BODY`、`ACCOUNT_MISMATCH`、`PAYLOAD_TOO_LARGE` 五個鍵（本 Requirement 補充「版本化讀寫契約」所列的錯誤碼清單；`PAYLOAD_TOO_LARGE` 的語意見「批次寫入端點的筆數與 body 上限」）；
`@pickball/core/api/headers` SHALL 匯出 `EXPECTED_USER_ID_HEADER = "X-Expected-User-Id"`，前後端 MUST 使用同一個常數。

守衛範圍 MUST 為「所有使用者資料路由」：`hono-pickball/src/index.ts` 的 app 中，除 `/api/health`、`/api/cookie-check`、`/api/auth/*`、`/api/me`、`/api/session` 之外的每一條路由。
本 change 時為 13 條：`GET／PUT /api/scoreboard/current`；`GET /api/matchmaker/players`、`PUT／DELETE /api/matchmaker/players/:id`、`POST /api/matchmaker/players/import`、`POST /api/matchmaker/reset`；
`GET／PUT /api/matchmaker/round`、`GET /api/matchmaker/slots`、`GET／PUT /api/matchmaker/slots/:matchId`、`POST /api/matchmaker/round/matches/:matchId/score`。
`hono-pickball/test/expected-user-guard.test.ts` MUST 以 `app.routes` 列舉這些路由逐一驗證，每條路由一份「若放行就會改變或回傳資料」的樣本請求，
且列舉結果 MUST 與樣本表的鍵完全一致——之後的 change 新增端點或 sub-app 時，未補樣本或未掛守衛都會使該測試失敗。

#### Scenario: 預期帳號守衛：帳號不符時每條使用者資料路由回 401 且資料不變

- **GIVEN** 使用者 A 與 B 皆已登入，且各自在計分板、名單、回合與分槽皆有資料
- **WHEN** 對每一條使用者資料路由，以 B 的 cookie 與 `X-Expected-User-Id: <A 的 id>` 送出合法的樣本請求
- **THEN** 每一條皆回 `401 { "error": "ACCOUNT_MISMATCH" }`；請求前後 `USER_DATA_TABLES` 每張表中 A 與 B 的列完全相同
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」

#### Scenario: 預期帳號守衛：缺少標頭時每條使用者資料路由回 401 且資料不變

- **GIVEN** 使用者 B 已登入且已有資料
- **WHEN** 對每一條使用者資料路由，以 B 的 cookie、不帶 `X-Expected-User-Id`（另一輪帶空字串）送出合法的樣本請求
- **THEN** 每一條皆回 `401 { "error": "ACCOUNT_MISMATCH" }`，資料不變
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「缺少或空白的預期帳號標頭使使用者資料路由回 401 ACCOUNT_MISMATCH 且資料不變」

#### Scenario: 預期帳號守衛：列舉出的路由恰與樣本表一致

- **WHEN** 由 `app.routes` 取出所有路由，排除 method `ALL` 與上列非使用者資料路由
- **THEN** 取得的「方法＋路徑」集合與樣本表的鍵完全相同，且數量為 13
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「列舉出的使用者資料路由恰與守衛樣本表一致」

#### Scenario: 預期帳號守衛：未登入與停用的回應優先於帳號守衛

- **WHEN** 不帶 cookie 也不帶標頭呼叫每一條使用者資料路由；另以 auth 停用且無 DB binding 的 env 呼叫同一批路由
- **THEN** 前者皆為 `401 { "error": "UNAUTHORIZED" }`，後者皆為 404
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「未登入回 UNAUTHORIZED、停用回 404，皆優先於帳號守衛」

#### Scenario: 預期帳號守衛：標頭與 session 相符時照常處理

- **GIVEN** 使用者 A 已登入
- **WHEN** 以 A 的 cookie 與 `x-expected-user-id: <A 的 id>`（小寫標頭名）呼叫 `PUT /api/scoreboard/current`（`version: 0`），再 GET
- **THEN** PUT 回 200 與 `version: 1`，GET 取回相同資料
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「標頭與 session 相符時使用者資料端點照常處理且標頭名稱不分大小寫」

#### Scenario: 預期帳號守衛：非使用者資料路由不要求標頭

- **GIVEN** 使用者 A 已登入
- **WHEN** 以 A 的 cookie、不帶 `X-Expected-User-Id` 呼叫 `GET /api/me`、`GET /api/session`、`GET /api/health`
- **THEN** 三者皆回 200，`/api/me` 與 `/api/session` 的 `user.id` 為 A
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「非使用者資料路由不要求預期帳號標頭」

#### Scenario: 預期帳號守衛：錯誤碼常數含 ACCOUNT_MISMATCH

- **WHEN** 匯入 `@pickball/core/api/errors` 的 `API_ERROR_CODES`
- **THEN** 恰含 `UNAUTHORIZED`、`VERSION_CONFLICT`、`INVALID_BODY`、`ACCOUNT_MISMATCH`、`PAYLOAD_TOO_LARGE` 五個鍵，且各鍵的值等於鍵名
- **驗收**：`packages/pickball-core/test/api/errors.test.ts`，it 名稱「API_ERROR_CODES 恰為五個錯誤碼且值等於鍵名」

#### Scenario: 預期帳號守衛：標頭名稱常數

- **WHEN** 匯入 `@pickball/core/api/headers` 的 `EXPECTED_USER_ID_HEADER`
- **THEN** 其值為 `"X-Expected-User-Id"`
- **驗收**：`packages/pickball-core/test/api/headers.test.ts`，it 名稱「EXPECTED_USER_ID_HEADER 為 X-Expected-User-Id」

### Requirement: 前端使用者資料請求帶預期帳號

本 Requirement 補充「前端 API 請求的結果分類」：`requestJson` 的 options SHALL 為 `{ body?, schema, expectedUserId }`，`expectedUserId: string` 為**必填**（型別層面不可能漏帶）。
每個請求（含 GET）MUST 帶標頭 `X-Expected-User-Id: <expectedUserId>`（名稱取自 `EXPECTED_USER_ID_HEADER`），有 body 時與 `Content-Type: application/json` 並存於同一個 headers 物件。
401 一律分類為 `{ kind: "unauthorized" }`，不區分 `UNAUTHORIZED` 與 `ACCOUNT_MISMATCH`（兩者的處置相同：停止並 refresh session）。

`requestJson` SHALL NOT 自行讀取 session store（`lib/sync` 維持與 auth 解耦）：預期帳號 MUST 由呼叫端提供，且 MUST 代表「這份資料屬於誰」——
雲端 store 傳入該世代載入時的 user id，一次性操作傳入觸發當下元件所見的 user id（見「雲端 store 以登入帳號為界」）。

所有使用者資料 API 薄包裝（`lib/sync/roster-api.ts`、`lib/sync/round-api.ts`、`lib/matchmaker/remote-transfer.ts`，以及之後的 change 新增者）MUST 以**第一個參數**接收 `expectedUserId` 並原樣交給 `requestJson`；
直接呼叫 `requestJson` 的雲端 hook（`useRemoteScoreboardStore`）同樣 MUST 傳入。`lib/sync/round-command-queue.ts` 的 `putRound`／`submitScore` options MUST 為「已綁定帳號」的函式型別
（不含 `expectedUserId` 參數），由持有佇列的 hook 在每個世代以閉包綁定帳號後傳入；佇列本身不知道帳號。

#### Scenario: 請求標頭：每個請求帶預期帳號標頭

- **WHEN** 分別以 `GET`（無 body）與 `PUT`（有 body）呼叫 `requestJson`，`expectedUserId` 為 `"user-a"`
- **THEN** 兩者的 headers 皆含 `X-Expected-User-Id: user-a`；PUT 同時含 `Content-Type: application/json`
- **驗收**：`nextjs-pickball/lib/sync/api-client.test.ts`，it 名稱「每個請求帶 X-Expected-User-Id 標頭，有 body 時與 Content-Type 並存」

#### Scenario: 請求標頭：預期帳號只來自呼叫端

- **GIVEN** session store 的快照為使用者 B
- **WHEN** 以 `expectedUserId: "user-a"` 呼叫 `requestJson`
- **THEN** 送出的 `X-Expected-User-Id` 為 `user-a`
- **驗收**：`nextjs-pickball/lib/sync/api-client.test.ts`，it 名稱「requestJson 只使用呼叫端給的 expectedUserId，不讀 session store」

#### Scenario: 請求標頭：帳號不符的 401 同樣分類為 unauthorized

- **WHEN** fetch 回 `401 { "error": "ACCOUNT_MISMATCH" }`
- **THEN** 回傳 `{ kind: "unauthorized" }`
- **驗收**：`nextjs-pickball/lib/sync/api-client.test.ts`，it 名稱「401 ACCOUNT_MISMATCH 同樣分類為 unauthorized」

#### Scenario: 請求標頭：API 薄包裝把預期帳號原樣交給 requestJson

- **WHEN** 以 `"user-a"` 為第一參數呼叫名單（列出、PUT、DELETE、批次附加、重置）、回合（GET、PUT）、分槽（清單、單筆 GET、PUT）與送出比分的每個包裝函式
- **THEN** 每次 `requestJson` 呼叫的 `expectedUserId` 皆為 `"user-a"`，方法、路徑、body 與 schema 與既有斷言相同
- **驗收**：`nextjs-pickball/lib/sync/roster-api.test.ts` 與 `nextjs-pickball/lib/sync/round-api.test.ts`，it 名稱皆為「包裝把 expectedUserId 交給 requestJson」

### Requirement: 雲端 store 以登入帳號為界

所有雲端 store hook（`useRemoteScoreboardStore`、`useRemoteRosterStore`、`useRemoteRoundStore`、`useRemoteMatchSlotStore`，以及之後的 change 新增者）的 options MUST 含 `userId: string | null`；
`user-data-sync`「前端依 session 選擇儲存模式」、`scoreboard`、`player-roster`、`round-lifecycle` 中 `useRemote<X>Store({ enabled, … })` 的參數列以本 Requirement 補充的 `userId` 為準。
選擇器（`useScoreboardStore`、`useRosterStore`、`useRoundStore`）MUST 把 `useSession()` 快照中的 user id 作為 `userId` 傳入（session 為 `loading` 或無 user 時為 `null`）。
`enabled` 為 true 而 `userId` 為 `null` 時 MUST 視同停用（不發請求）。

- **世代**：hook 的載入與儲存以「世代」為單位，`enabled`、`userId`（分槽另含 `matchId`）任一改變即結束舊世代、開始新世代。世代內的**每一個**請求（載入、儲存、重試、重置、送出比分、衝突後重載）
  MUST 以該世代的 `userId` 作為 `expectedUserId`，SHALL NOT 在送出當下改讀其他來源。
- **結束舊世代**：MUST 停止並丟棄所有儲存佇列與命令佇列（待送值、退避計時器），忽略所有在途請求的結果；舊世代的結果 SHALL NOT 更新狀態，
  也 SHALL NOT 呼叫跨 store 的 port（`applyRemotePlayers`、`reloadRemotePlayers`）或 `updatePlayer`。舊帳號的待送變更被丟棄時 SHALL NOT 新增提示文案或 `SyncStatus`。
- **新世代**：`syncStatus` 為 `loading`，以新的 `userId` 重新載入，成功後以回應取代狀態（無資料時為初始狀態），SHALL NOT 立即寫回。
- **不顯示前一帳號的資料**：hook MUST 記錄目前狀態所屬的 `userId`；render 時若與 options 的 `userId` 不同，MUST 回傳初始狀態（計分板為初始比分、名單為空、回合為 `null` 且 `remoteMatchSlots` 為空物件、分槽為初始狀態）
  與 `syncStatus: "loading"`，且此期間所有使用者操作 MUST 不送出請求、不改變狀態。
- **401（含 `ACCOUNT_MISMATCH`）**：沿用既有規則停止並呼叫 `onUnauthorized`；session refresh 後 user id 改變時，依上列規則以新帳號開始新世代。
- **一次性雲端操作**（參賽者 CSV 雲端匯入、雲端 JSON 匯出、`CourtCard` 建立雲端分槽，以及之後的 change 新增者）MUST 以觸發當下元件經 `useSession()` 取得的 user id 呼叫 API 包裝；
  同一次操作內的多個請求 MUST 使用同一個 user id；結果為未授權時 MUST 呼叫 `useSession().refresh()`（另照常顯示既有錯誤訊息）。
  為此 `lib/matchmaker/remote-transfer.ts` 的失敗結果 MUST 以機器可讀的欄位標示「未授權」，元件 SHALL NOT 以比對訊息字串判斷。

#### Scenario: 帳號世代：計分板換帳號時丟棄待送變更並以新帳號重新載入

- **GIVEN** `enabled: true`、`userId: "user-a"`，載入完成後得分一次，該次 PUT 回 500、正在等待重試（fake timers）
- **WHEN** 以 `userId: "user-b"` rerender，GET 回 `{ data: <比分 4:2 的狀態>, version: 3 }`，再推進 30 秒
- **THEN** rerender 之後送出的請求只有一次帶 `X-Expected-User-Id: user-b` 的 GET，不再有任何 PUT；狀態為 4:2、`syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「userId 變更時丟棄前一帳號的待送變更並以新帳號重新載入」

#### Scenario: 帳號世代：名單換帳號時丟棄待送變更並以新帳號重新載入

- **GIVEN** `enabled: true`、`userId: "user-a"`，載入兩位參賽者後新增一位，該次 PUT 回 500、正在等待重試
- **WHEN** 以 `userId: "user-b"` rerender，GET 回一位不同的參賽者，再推進 30 秒
- **THEN** 不再有任何 PUT 或 DELETE；名單為 B 的那一位、`syncStatus` 為 `synced`；該 GET 帶 `X-Expected-User-Id: user-b`
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「userId 變更時丟棄前一帳號的待送變更並以新帳號重新載入」

#### Scenario: 帳號世代：回合換帳號時丟棄命令佇列並以新帳號重新載入

- **GIVEN** `enabled: true`、`userId: "user-a"`，回合載入完成後執行一次回合變更，該次 PUT 回 500、正在等待重試
- **WHEN** 以 `userId: "user-b"` rerender，`GET /round` 與 `GET /slots` 回 B 的資料，再推進 30 秒
- **THEN** 不再有任何回合 PUT 或送出比分 POST；`round` 與 `remoteMatchSlots` 為 B 的資料；兩個 GET 皆帶 `X-Expected-User-Id: user-b`；`updatePlayer` 未被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「userId 變更時丟棄前一帳號的命令佇列並以新帳號重新載入」

#### Scenario: 帳號世代：分槽換帳號時丟棄待送變更並以新帳號重新載入

- **GIVEN** `enabled: true`、`matchId: "m1"`、`userId: "user-a"`，載入後得分一次，該次 PUT 回 500、正在等待重試
- **WHEN** 以 `userId: "user-b"` rerender，`GET /slots/m1` 回 `{ data: null, version: 0 }`，再推進 30 秒
- **THEN** 不再有任何 PUT；`bindingStatus` 為 `missing`；該 GET 帶 `X-Expected-User-Id: user-b`
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「userId 變更時丟棄前一帳號的待送變更並以新帳號重新載入」

#### Scenario: 帳號世代：每個世代的請求一律帶該世代的帳號

- **GIVEN** `userId: "user-a"`，載入、儲存一次、失敗後重試一次
- **WHEN** 以 `userId: "user-b"` rerender 後再載入與儲存一次
- **THEN** rerender 前的所有請求 `X-Expected-User-Id` 皆為 `user-a`，之後的所有請求皆為 `user-b`
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx` 與 `nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱皆為「每個世代的請求一律帶該世代的帳號」

#### Scenario: 帳號世代：換帳號的那一次 render 起不回傳前一帳號的資料

- **GIVEN** `userId: "user-a"` 已載入資料（計分板 7:5；名單兩位；回合一輪且有一個分槽）
- **WHEN** 以 `userId: "user-b"` rerender，B 的 GET 尚未回應
- **THEN** rerender 後立即讀到的回傳值為初始狀態（計分板 0:0；名單為空；`round` 為 `null`、`remoteMatchSlots` 為空物件）且 `syncStatus` 為 `loading`；此時呼叫使用者操作不送出請求、不改變狀態
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`、`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx` 與 `nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱皆為「userId 變更的那一次 render 起不回傳前一帳號的資料」

#### Scenario: 帳號世代：userId 為 null 時視同停用

- **WHEN** 以 `enabled: true`、`userId: null` mount 並呼叫各操作
- **THEN** fetch 未被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`、`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`、`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx` 與 `nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱皆為「enabled 為 true 但 userId 為 null 時不發出任何請求」

#### Scenario: 帳號世代：換帳號後才回來的送出比分結果不影響名單

- **GIVEN** `userId: "user-a"`，送出比分的 POST 在途
- **WHEN** 以 `userId: "user-b"` rerender 後，該 POST 才回 200 與四位參賽者
- **THEN** `applyRemotePlayers` 與 `reloadRemotePlayers` 皆未被呼叫，`round` 不含該次結果
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「換帳號後才回來的送出比分結果不呼叫 applyRemotePlayers」

#### Scenario: 帳號世代：選擇器把 session 的 user id 交給雲端 hook

- **GIVEN** `useSession` 先回已登入的使用者 A，之後改回使用者 B
- **WHEN** 分別渲染 `useScoreboardStore()`（含帶 `matchId` 的分槽分支）、`useRosterStore()`、`useRoundStore(...)`
- **THEN** 對應的雲端 hook 依序以 A 的 id、B 的 id 送出載入請求的 `X-Expected-User-Id`；session 為 loading 或訪客時沒有任何使用者資料請求
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`、`nextjs-pickball/hooks/useRosterStore.test.tsx`、`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱皆為「選擇器把 session 的 user id 傳給雲端 hook」

#### Scenario: 帳號世代：一次性雲端操作以觸發當下的帳號送出

- **WHEN** 以 `"user-a"` 呼叫 `importRemoteRoster` 與 `buildRemoteBackupSnapshot`
- **THEN** 其中每一個請求（匯入前的 GET、匯入的 POST、備份的名單與回合 GET）的 `expectedUserId` 皆為 `"user-a"`
- **驗收**：`nextjs-pickball/lib/matchmaker/remote-transfer.test.ts`，it 名稱「雲端匯入與備份的每個請求都帶呼叫端給的帳號」

#### Scenario: 帳號世代：一次性雲端操作標示未授權

- **WHEN** 雲端匯入的 GET 或 POST、雲端備份的任一 GET 回 401
- **THEN** 回傳的失敗結果帶有未授權標示（訊息仍為既有的 `REMOTE_TRANSFER_MESSAGES.unauthorized`）；其他失敗不帶該標示
- **驗收**：`nextjs-pickball/lib/matchmaker/remote-transfer.test.ts`，it 名稱「雲端匯入與備份遇到 401 時以機器可讀欄位標示未授權」

#### Scenario: 帳號世代：建立雲端分槽帶入目前帳號且未授權時刷新 session

- **GIVEN** 雲端模式（傳入 `remoteNavigate`），`useSession` 為使用者 A
- **WHEN** 點擊「進入計分板」，分槽 PUT 回 `unauthorized`
- **THEN** PUT 的 `expectedUserId` 為 A 的 id；`refresh` 被呼叫一次；顯示既有錯誤訊息且 `remoteNavigate` 未被呼叫
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「雲端建立分槽帶入目前帳號且未授權時刷新 session 並不導向」

### Requirement: 另一分頁換帳號時本分頁不寫入新帳號

以測試帳號 A 的 storage state 開啟頁面並同步完成後，同一 context 以衍生的第二帳號 B 登入（cookie 被覆寫，等同另一分頁換帳號）。
此後本分頁的任何使用者資料寫入 MUST 被後端以 401 拒絕且 B 與 A 的雲端資料皆不變；頁面 MUST 經 session refresh 改以 B 的身分與資料呈現（帳號入口顯示 B 的名稱）。
經前端 proxy 送出的使用者資料請求 MUST 帶上目前帳號的 `X-Expected-User-Id`（proxy 原樣轉發標頭，不需修改）。

#### Scenario: 換帳號 E2E：本分頁的計分不寫入新帳號

- **GIVEN** 以 A 開啟 `/scoreboard` 並同步完成；切換為 B 後，以 B 的身分把 B 的雲端計分板寫為 2:0
- **WHEN** 在原頁得分一次
- **THEN** 該次 PUT 回 401；頁面最終顯示 B 的 2:0 且帳號入口顯示 B 的名稱；以 B 讀取仍為 2:0 與原 version；以 A 的 storage state 另開 context 讀取 A 的計分板未變
- **驗收**：`nextjs-pickball/tests/e2e/user-data/account-switch.spec.ts`，test 名稱「另一分頁換成帳號 B 後，本分頁的計分不會寫入 B 且改以 B 的資料重新載入」

#### Scenario: 換帳號 E2E：本分頁新增的參賽者不寫入新帳號

- **GIVEN** 以 A 開啟 `/matchmaker/players` 並同步完成；切換為 B 後，B 的名單有一位參賽者
- **WHEN** 在原頁新增一位參賽者
- **THEN** 該次 PUT 回 401；B 的名單仍只有原本那一位；A 的名單未變；頁面最終顯示 B 的名單
- **驗收**：`nextjs-pickball/tests/e2e/user-data/account-switch.spec.ts`，test 名稱「另一分頁換成帳號 B 後，本分頁新增的參賽者不會寫入 B 的名單」

#### Scenario: 換帳號 E2E：本分頁的重置不刪除新帳號的資料

- **GIVEN** 同上，B 的名單有一位參賽者
- **WHEN** 在原頁確認重置名單
- **THEN** `POST /api/matchmaker/reset` 回 401；B 的名單仍有那一位；A 的名單未變
- **驗收**：`nextjs-pickball/tests/e2e/user-data/account-switch.spec.ts`，test 名稱「另一分頁換成帳號 B 後，本分頁的重置不會刪除 B 的資料」

#### Scenario: 換帳號 E2E：本分頁產生的對戰不寫入新帳號

- **GIVEN** 以 A 開啟 `/matchmaker`，A 的名單有四位且同步完成；切換為 B（B 沒有回合）
- **WHEN** 在原頁產生一輪對戰
- **THEN** 回合 PUT 回 401；以 B 讀取 `GET /api/matchmaker/round` 仍為 `{ data: null, version: 0 }`；A 的回合未變
- **驗收**：`nextjs-pickball/tests/e2e/user-data/account-switch.spec.ts`，test 名稱「另一分頁換成帳號 B 後，本分頁產生的對戰不會寫入 B 的回合」

#### Scenario: 換帳號 E2E：本分頁送出比分不寫入新帳號

- **GIVEN** 以 A 開啟 `/matchmaker` 並已產生一輪、同步完成；切換為 B
- **WHEN** 在原頁對一場送出比分
- **THEN** 送出比分的 POST 回 401；B 的回合與名單不變；以 A 的 storage state 另開 context，A 的該場仍為未完成
- **驗收**：`nextjs-pickball/tests/e2e/user-data/account-switch.spec.ts`，test 名稱「另一分頁換成帳號 B 後，本分頁送出比分不會寫入 B 的回合與歷史」

#### Scenario: 換帳號 E2E：本分頁進入計分板不在新帳號建立分槽

- **GIVEN** 以 A 開啟 `/matchmaker` 並已產生一輪、同步完成；切換為 B
- **WHEN** 在原頁點擊某場的「進入計分板」
- **THEN** 分槽 PUT 回 401；頁面停留在 `/matchmaker` 並顯示錯誤；帳號入口最終顯示 B 的名稱；以 B 讀取 `GET /api/matchmaker/slots` 為空清單
- **驗收**：`nextjs-pickball/tests/e2e/user-data/account-switch.spec.ts`，test 名稱「另一分頁換成帳號 B 後，本分頁進入計分板不會在 B 建立分槽」

#### Scenario: 換帳號 E2E：經前端 proxy 的請求帶上目前帳號

- **GIVEN** 已以 A 登入，開啟 `/scoreboard`
- **WHEN** 頁面送出 `GET /api/scoreboard/current`
- **THEN** 該請求的 `x-expected-user-id` 等於 `GET /api/session` 回傳的 `user.id`，回應為 200
- **驗收**：`nextjs-pickball/tests/e2e/user-data/account-switch.spec.ts`，test 名稱「使用者資料請求經前端 proxy 帶上目前帳號的標頭」

### Requirement: 本機資料匯入雲端的 API

後端 SHALL 提供 `POST /api/import`（sub-app `src/routes/import.ts`，型別 `SessionAppEnv`，開頭 MUST 為 `use("*", localAuth, requireSession, requireExpectedUser)`、錯誤處理沿用 `userDataOnError`；以 `app.route("/api/import", …)` 掛載；授權、停用閘門、預期帳號守衛與錯誤碼依「使用者資料 API 的路由、授權與停用閘門」與「使用者資料請求的預期帳號守衛」；SQL MUST 帶 `user_id = c.var.user.id`），
把一份本機資料一次寫入雲端。請求以核心 `@pickball/core/api/import` 的 `LocalImportRequestSchema` 驗證：

```
LocalImportRequestSchema = BackupSchema.extend({
  players: PlayerWriteSchema[],
  scoreboard: { current: ScoreboardState（matchId 為 null）| null, matches: ScoreboardState[]（matchId 皆非 null） }
})
```

`matches` 每一筆即一個場次分槽，分槽鍵為該筆的 `matchId`（與 B7 `matchmaker_match_slots` 的 `match_id` 等於 `data.matchId` 的不變式一致）。
`players` 以 `@pickball/core/api/players` 的 `PlayerWriteSchema`（`PlayerSchema` 再要求 `id` 為非空字串）驗證；`BackupSchema` 與 `PlayerSchema` 本身不變（見 `player-roster`「參賽者雲端 API」）。

並 MUST 額外拒絕（`400 INVALID_BODY`）：參賽者 id 為空字串、參賽者 id 重複、歷史 `matchId` 重複、分槽 `matchId` 重複、分槽的 `matchId` 不屬於 `currentRound` 中未完成的場次（`currentRound` 為 `null` 時不得有分槽）、
五段皆為空（無參賽者、無回合、無歷史、無分槽、無獨立計分板）。

**大小與筆數上限**（依「批次寫入端點的筆數與 body 上限」）：

- 請求 body 超過核心 `IMPORT_BODY_LIMIT_BYTES`（10,000,000 位元組）時 MUST 回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，且 SHALL NOT 執行 validator 與 handler。
- 通過 schema 後，以核心 `checkImportLimits(request)` 判定：參賽者超過 `MAX_PLAYERS_PER_IMPORT`（500）位，或 `serializeImportSegments(request)` 產生的五段 JSON 參數（參賽者、回合、分槽、歷史、獨立計分板）任一段的 UTF-8 位元組數超過 `IMPORT_SEGMENT_LIMIT_BYTES`（1,900,000）時，
  MUST 回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，且 MUST 在呼叫 `db.batch()` **之前**拒絕——不寫入任何列、不建立守衛列。恰等於上限時 MUST 照常匯入。各段分別計算，SHALL NOT 以各段加總判定。
- 送進 `json_each` 的五個參數 MUST 就是 `checkImportLimits` 通過時回傳的 `segments`（即 `serializeImportSegments` 的輸出），repository SHALL NOT 自行另組 JSON：前端判定 oversize 用的是同一個函式，形狀只有一份，判定才會與後端一致。
- 判定上限與 D1 平台上限的關係：D1 單一字串／BLOB／列最大 2,000,000 位元組；1,900,000 為 5% 的餘裕（正式 D1 無法在本機驗證；本機 miniflare 約到 2.1～2.2MB 仍會成功，不能代表正式環境）。

**拒絕規則（使用者定案）**：該使用者在 `matchmaker_players`、`matchmaker_round`、`matchmaker_match_slots`、`matchmaker_history` 任一表已有資料時，
MUST 回 `409 VERSION_CONFLICT` 且**整份不寫入**——SHALL NOT 覆寫、SHALL NOT 合併。獨立計分板（`scoreboard_current`）不在拒絕條件內：
雲端已有一筆時該段 MUST 略過（不覆寫），其餘照常匯入，並在回應中標示 `scoreboardCurrent: "skipped"`——
獨立計分板只是「一場進行中的比賽」，若也納入拒絕條件，使用過登入態計分板的使用者將永遠無法匯入名單。
雲端已有資料時把備份的參賽者與歷史附加到雲端，由「本機備份附加到雲端的 API」（`POST /api/import/append`）另行提供；本端點的拒絕規則 SHALL NOT 因此改變。

**原子性與冪等**：全部寫入 MUST 在**單一** D1 `batch()` 內完成，第一條為整批守衛（條件：上述四張表皆無該使用者的列），依「後端多表寫入以單一 batch 與整批守衛完成」。
守衛條件 SHALL NOT 包含 `sync_version_floors`：重置後該使用者的下限列仍存在，納入會使重置後永遠無法匯入。
同一份資料重複匯入時，第二次必因第一次已寫入名單、回合或歷史而被守衛拒絕；歷史的 `(user_id, match_id)` 主鍵是第二道防線。因此重複匯入 SHALL NOT 產生重複歷史。

**陳述式數量為常數**：參賽者、分槽、歷史各以**一條** `INSERT … SELECT … FROM json_each(?)` 寫入（整段陣列為單一參數），SHALL NOT 逐筆展開成多條陳述式或多個參數——
D1 每條陳述式最多 100 個參數、單一字串最多 2,000,000 位元組（見 design「查證紀錄」）。插入順序 MUST 依陣列順序（`ORDER BY key`）：
參賽者的 `sort_order` 為陣列索引；歷史的 `played_at` 為 `Date.parse(playedAt)`、插入順序即本機的追加順序（B8 的同時間排序依 `rowid`）。參賽者、回合、分槽列的 `version` 為該使用者的版本下限加一（以子查詢在同一條 `INSERT … SELECT` 內讀取，不增加陳述式數量；從未刪除過對戰分配機資料時為 1），
歷史與獨立計分板列的 `version` 為 1——見「刪除後重建的使用者資料版本不得重複」。

成功回 `200 { imported: { players, round: boolean, slots, history, scoreboardCurrent: "imported" | "skipped" | "none" } }`。

**預期帳號守衛**：本端點是使用者資料路由，`hono-pickball/test/expected-user-guard.test.ts` 的樣本表 MUST 補 `POST /api/import` 一條（合法的匯入 body），列舉出的使用者資料路由由 14 條變為 15 條（之後「本機備份附加到雲端的 API」再補 `POST /api/import/append`，目前共 16 條）。
匯入一旦寫錯帳號，整份訪客資料會進入另一位使用者的雲端且無法以 API 撤回，因此本端點另在自身測試檔驗證「缺少或不符時雲端不寫入」。

**歷史可被讀回**：匯入的歷史列 MUST 能被 `GET /api/matchmaker/history`（`hono-pickball/src/matchmaker/history-repository.ts`）依區間與兩種排序讀回：`played_at` 為 `Date.parse(playedAt)` 的毫秒值，同 `played_at` 時依插入順序（`rowid`）。

**陳述式上限**：整個 batch 為固定的 7 條陳述式（守衛、參賽者、回合、分槽、歷史、獨立計分板、釋放守衛），不隨資料筆數增加。任一段參數超過上限時依上方「大小與筆數上限」回 413、不送出 batch（前端以同一個 `checkImportLimits` 先行阻擋，見 `data-transfer`「登入後匯入本機資料到雲端」）。
batch 本身拋出的其他錯誤（非整批守衛違規）MUST 照常回 500，SHALL NOT 被分類為 409；batch 失敗時整批回滾是 D1 的平台行為，由 `hono-pickball/test/d1-batch-guard.test.ts` 固定。

#### Scenario: 匯入 API：auth 停用時匯入端點回 404

- **WHEN** 以 auth 停用且無 DB binding 的 env 呼叫 `POST /api/import`
- **THEN** 回 404
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「auth 停用且無 DB binding 時匯入端點回 404」

#### Scenario: 匯入 API：未登入時匯入端點回 401

- **WHEN** 未帶 session 呼叫 `POST /api/import`
- **THEN** 回 `401 { "error": "UNAUTHORIZED" }`
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「未登入呼叫匯入端點回 401」

#### Scenario: 匯入 API：匯入只寫入本人且不受他人資料影響

- **GIVEN** 使用者 A 已有名單與歷史
- **WHEN** 使用者 B 匯入一份含相同參賽者 id 與相同歷史 `matchId` 的資料
- **THEN** B 回 200；A 的資料逐列不變
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「B 的匯入不受 A 的資料影響且不改動 A」

#### Scenario: 匯入 API：匯入五段資料並保留順序

- **GIVEN** 雲端為空
- **WHEN** 匯入 3 位參賽者、一個回合、`m1` 的分槽、依序 `h1`／`h2`／`h3`（`h2`、`h3` 的 `playedAt` 相同）的歷史與一場獨立計分板
- **THEN** 回 200 且 `imported` 為 `{ players: 3, round: true, slots: 1, history: 3, scoreboardCurrent: "imported" }`；
  `GET /api/matchmaker/players` 依原順序；`GET /api/matchmaker/history?order=asc` 依 `h1`、`h2`、`h3`；`GET /api/matchmaker/round`、`/slots`、`/api/scoreboard/current` 各為匯入值；所有 `version` 為 1
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「匯入五段資料後各自為 version 1 且保留原順序」

#### Scenario: 匯入 API：雲端已有對戰分配機資料時整份不寫入

- **GIVEN** 分別讓雲端只有一位參賽者、只有回合、只有一個分槽、只有一筆歷史（四種情境）
- **WHEN** 匯入一份合法資料
- **THEN** 四種情境皆回 409 `VERSION_CONFLICT`；匯入資料的任何一段都沒有寫入（含獨立計分板）
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「四張對戰分配機表任一有資料時回 409 且整份不寫入」

#### Scenario: 匯入 API：重複匯入同一份資料

- **WHEN** 以同一份資料連續匯入兩次
- **THEN** 第一次 200、第二次 409；`matchmaker_history` 的筆數等於該份資料的歷史筆數
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「同一份資料重複匯入時第二次回 409 且歷史不重複」

#### Scenario: 匯入 API：雲端已有獨立計分板時略過該段

- **GIVEN** 雲端 `scoreboard_current` 已有一筆（version 4）
- **WHEN** 匯入含獨立計分板與 2 位參賽者的資料
- **THEN** 回 200，`scoreboardCurrent` 為 `"skipped"`；雲端獨立計分板仍為原值與 version 4；2 位參賽者已寫入
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「雲端已有獨立計分板時略過該段且不覆寫」

#### Scenario: 匯入 API：不合法的匯入請求

- **WHEN** 分別送出：參賽者 id 重複、歷史 `matchId` 重複、分槽不屬於回合、分槽屬於已完成場次、`currentRound` 為 null 卻有分槽、五段皆空、`version` 不是 1
- **THEN** 七者皆回 400 `INVALID_BODY`，且不寫入任何資料
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「重複 id、孤兒分槽、空匯入或版本不符的請求回 400 且不寫入」

#### Scenario: 匯入 API：大量資料以常數個陳述式匯入

- **WHEN** 匯入 300 位參賽者與 2,000 筆歷史
- **THEN** 回 200；兩表筆數分別為 300 與 2,000，且列的順序與 `match_id` 依陣列順序
- **AND** 另一次匯入的歷史段 JSON 參數約 2.4MB（超過 D1 單一字串上限 2,000,000 位元組）時回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，且該使用者在各使用者資料表與 `sync_batch_guards` 皆無任何列
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「300 位參賽者與 2000 筆歷史可一次匯入」

#### Scenario: 匯入 API：共用的匯入請求 schema

- **WHEN** 以 `LocalImportRequestSchema` 解析「歷史 `matchId` 重複」「分槽不屬於回合」「五段皆空」與「合法請求」
- **THEN** 只有合法請求通過
- **驗收**：`packages/pickball-core/test/api/import.test.ts`，it 名稱「LocalImportRequestSchema 拒絕重複 id、孤兒分槽與空匯入」

#### Scenario: 匯入 API：預期帳號與 session 不符時匯入回 401 且雲端不寫入

- **GIVEN** 使用者 A、B 皆已登入且雲端皆為空
- **WHEN** 以 B 的 cookie 分別帶 `X-Expected-User-Id: <A 的 id>`、不帶該標頭、帶空字串，送出一份合法的匯入資料
- **THEN** 三者皆回 `401 { "error": "ACCOUNT_MISMATCH" }`；A 與 B 在 `USER_DATA_TABLES` 每張表中皆無任何列
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「預期帳號缺少或與 session 不符時匯入回 401 ACCOUNT_MISMATCH 且雲端不寫入」

#### Scenario: 匯入 API：守衛樣本表含匯入端點

- **WHEN** 執行預期帳號守衛的列舉測試
- **THEN** `app.routes` 列舉出的使用者資料路由含 `POST /api/import`，與樣本表一致（共 16 條，含「本機備份附加到雲端的 API」的 `POST /api/import/append`）；該樣本在帳號不符、缺少或空白標頭時回 `401 ACCOUNT_MISMATCH` 且資料不變
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`（樣本表補 `POST /api/import`），it 名稱「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」「缺少或空白的預期帳號標頭使使用者資料路由回 401 ACCOUNT_MISMATCH 且資料不變」「列舉出的使用者資料路由恰與守衛樣本表一致」

#### Scenario: 匯入 API：匯入的歷史可依區間與排序讀回

- **GIVEN** 雲端為空
- **WHEN** 匯入依序 `h1`（`playedAt` 為 T1）、`h2`、`h3`（兩者 `playedAt` 皆為 T2，T2 > T1）的歷史，之後以 `GET /api/matchmaker/history` 讀取：不帶參數、`order=asc`、`from=<T2 毫秒>`、`to=<T2 毫秒>`
- **THEN** 不帶參數（desc）為 `h2`、`h3`、`h1`；`asc` 為 `h1`、`h2`、`h3`；`from=T2` 只含 `h2`、`h3`；`to=T2` 只含 `h1`；每筆 `data` 與匯入值深度相等、`version` 為 1
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「匯入的歷史可被歷史端點依區間與兩種排序讀回」

#### Scenario: 匯入 API：單段參數恰為上限時匯入、超過時回 413 且不寫入

- **GIVEN** 雲端為空
- **WHEN** 分別送出：歷史段經 `serializeImportSegments` 後恰為 1,900,000 位元組的請求；歷史段多 1 位元組的請求；參賽者段多 1 位元組的請求（三者各用不同使用者）
- **THEN** 第一個回 200 且歷史已寫入；後兩個皆回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，該使用者在 `USER_DATA_TABLES` 每張表與 `sync_batch_guards` 皆無任何列
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「單段 JSON 參數恰為上限時匯入成功，超過一位元組時回 413 PAYLOAD_TOO_LARGE 且雲端不寫入」

#### Scenario: 匯入 API：參賽者超過 500 位時回 413 且不寫入

- **WHEN** 分別匯入恰 500 位與 501 位參賽者（各用不同使用者，其餘段為空）
- **THEN** 前者回 200 且 `matchmaker_players` 有 500 列；後者回 `413 { "error": "PAYLOAD_TOO_LARGE" }` 且該使用者在 `USER_DATA_TABLES` 每張表中皆無任何列
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「參賽者恰為 500 位時匯入成功，501 位時回 413 PAYLOAD_TOO_LARGE 且雲端不寫入」

#### Scenario: 匯入 API：請求 body 超過上限時回 413 且不寫入

- **WHEN** 送出一份 schema 合法、但另含一個約 10MB 未知欄位而使 body 超過 10,000,000 位元組的匯入請求
- **THEN** 回 `413 { "error": "PAYLOAD_TOO_LARGE" }`（未知欄位在 schema 驗證時會被剝除，所以只有 body 上限能擋下）；該使用者在 `USER_DATA_TABLES` 每張表中皆無任何列
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「請求 body 超過匯入上限時回 413 PAYLOAD_TOO_LARGE 且雲端不寫入」

#### Scenario: 匯入 API：超過上限時不送出 D1 batch

- **GIVEN** 一個 `batch` 被呼叫即計數並拋錯的 D1 替身（`prepare` 照常委派給真實 D1，session 驗證可通過）
- **WHEN** 以該替身送出參賽者 501 位的匯入請求
- **THEN** 回 413 `PAYLOAD_TOO_LARGE`，替身的 `batch` 被呼叫 0 次
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「超過上限的匯入不呼叫 D1 batch」

#### Scenario: 匯入 API：batch 的非守衛錯誤回 500 而非 409

- **GIVEN** 一個 `batch` 一律拋出一般錯誤的 D1 替身
- **WHEN** 以該替身送出一份合法且未超過上限的匯入請求
- **THEN** 回 500（不是 409）
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「batch 拋出非守衛錯誤時匯入回 500 而非 409」

#### Scenario: 匯入 API：參賽者 id 為空字串時回 400 且不寫入

- **WHEN** 送出含一位 `id` 為 `""` 的參賽者（其餘欄位合法）的匯入請求
- **THEN** 回 `400 { "error": "INVALID_BODY" }`；該使用者在 `USER_DATA_TABLES` 每張表中皆無任何列
- **驗收**：`hono-pickball/test/local-import.test.ts`，it 名稱「參賽者 id 為空字串的匯入請求回 400 且不寫入」

#### Scenario: 匯入 API：共用的匯入參數形狀與位元組數

- **WHEN** 以一份五段皆有資料的請求呼叫 `serializeImportSegments`；另以 ASCII、2 位元組、3 位元組（中文）、4 位元組（emoji）字元與單獨的代理字元呼叫 `utf8ByteLength`
- **THEN** 五段依序為 `[{ id, data, sortOrder }]`（`sortOrder` 為陣列索引）、`[{ data }]`（回合；`currentRound` 為 null 時為 `[]`）、`[{ matchId, data }]`、`[{ matchId, playedAt: Date.parse(playedAt), data }]`、`[{ data }]`（獨立計分板；null 時為 `[]`）的 `JSON.stringify` 結果；
  `utf8ByteLength` 與 `new TextEncoder().encode(text).length` 逐一相等
- **驗收**：`packages/pickball-core/test/api/import-limits.test.ts`，it 名稱「serializeImportSegments 產生後端 json_each 參數的五段 JSON」「utf8ByteLength 與 TextEncoder 的位元組數一致」

#### Scenario: 匯入 API：共用的上限判定

- **WHEN** 以 `checkImportLimits` 判定：五段各自恰為 1,900,000 位元組、各自多 1 位元組；參賽者恰 500 位與 501 位；兩段各約 1,200,000 位元組（加總超過上限）
- **THEN** 恰為上限、500 位、兩段各自未超過者 `ok` 為 true 且回傳的 `segments` 等於 `serializeImportSegments` 的輸出；任一段多 1 位元組或 501 位者 `ok` 為 false
- **驗收**：`packages/pickball-core/test/api/import-limits.test.ts`，it 名稱「checkImportLimits 依後端參數形狀判定，五段各自恰為上限時通過、多一位元組即超過」「checkImportLimits 拒絕超過 500 位參賽者且不以各段加總判定」

### Requirement: 批次寫入端點的筆數與 body 上限

「批次寫入端點」指以客戶端送來的陣列一次寫入多列的使用者資料端點，目前恰為 `POST /api/matchmaker/players/import`、`POST /api/import` 與 `POST /api/import/append`；
其餘寫入端點（各 `PUT`、`DELETE`、`POST /api/matchmaker/reset`、送出比分）每次只寫入單筆或由伺服器產生固定筆數，不屬此類。之後新增批次寫入端點時 MUST 同樣遵守本 Requirement。

每個批次寫入端點 SHALL 同時具備：

- **body 上限**：以 `hono-pickball/src/http/body-limit.ts` 的共用 middleware（包裝 `hono/body-limit` 的 `bodyLimit`）掛在該路由的 validator **之前**；超過時 MUST 回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，SHALL NOT 執行 validator 與 handler。
  middleware 位於 sub-app 的 `localAuth`、`requireSession`、`requireExpectedUser` 之後：未登入、停用與帳號不符的回應仍優先。
- **筆數上限**：參賽者一次最多 `MAX_PLAYERS_PER_IMPORT`（500）位；超過時 MUST 回 `413 { "error": "PAYLOAD_TOO_LARGE" }`。歷史與分槽不另設筆數上限，由單段位元組上限約束（見「本機資料匯入雲端的 API」與「本機備份附加到雲端的 API」；兩者的 body 上限皆為 `IMPORT_BODY_LIMIT_BYTES`，單段判定分別為 `checkImportLimits` 與 `checkAppendLimits`）。
- **在寫入前拒絕**：超過任一上限時 MUST 在呼叫 `db.batch()` 之前回應，SHALL NOT 寫入任何列；恰等於上限時 MUST 照常處理。

所有上限數值 MUST 定義在 `@pickball/core`（`api/players` 的 `MAX_PLAYERS_PER_IMPORT`、`PLAYER_IMPORT_BODY_LIMIT_BYTES`；`api/import` 的 `IMPORT_SEGMENT_LIMIT_BYTES`、`IMPORT_BODY_LIMIT_BYTES`），前後端引用同一個常數，SHALL NOT 在任一端另寫數字。
錯誤碼 `PAYLOAD_TOO_LARGE` 只用於本 Requirement 所列的超過上限；schema 不合法仍為 `400 INVALID_BODY`。前端 `requestJson` 對 413 照既有規則分類為 `{ kind: "rejected", status: 413 }`，由各呼叫端依狀態碼轉為「超過上限」的結果。

#### Scenario: 批次寫入上限：共用 body 上限 middleware 回 413 JSON

- **WHEN** 以只掛共用 body 上限 middleware（上限 16 位元組）的測試用 Hono app 分別送出 16 位元組與 17 位元組的 body，以及不帶 `Content-Length` 的 17 位元組串流 body
- **THEN** 16 位元組時交給下一層（回 200）；17 位元組與串流 17 位元組皆回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，且下一層未被執行
- **驗收**：`hono-pickball/test/body-limit.test.ts`，it 名稱「共用 body 上限 middleware 超過上限時回 413 PAYLOAD_TOO_LARGE 且不執行下一層」

#### Scenario: 批次寫入上限：錯誤碼與上限常數由核心匯出

- **WHEN** 匯入 `@pickball/core/api/players` 與 `@pickball/core/api/import` 的上限常數
- **THEN** `MAX_PLAYERS_PER_IMPORT` 為 500、`PLAYER_IMPORT_BODY_LIMIT_BYTES` 為 1,000,000、`IMPORT_SEGMENT_LIMIT_BYTES` 為 1,900,000、`IMPORT_BODY_LIMIT_BYTES` 為 10,000,000；`IMPORT_SEGMENT_LIMIT_BYTES` 小於 D1 單一字串上限 2,000,000，`PLAYER_IMPORT_BODY_LIMIT_BYTES` 亦小於 2,000,000
- **驗收**：`packages/pickball-core/test/api/import-limits.test.ts`，it 名稱「批次寫入的上限常數皆小於 D1 單一字串上限」

### Requirement: 刪除後重建的使用者資料版本不得重複

樂觀鎖只比對「呼叫端持有的 `version` 是否等於目前 `version`」。`matchmaker_players`、`matchmaker_round`、`matchmaker_match_slots`（以下稱**可重建的版本化表**）的列被刪除後，
可能以**同一個主鍵**重新建立（重置後再建立回合；重置或刪除後以原 id 匯入參賽者與分槽）；若重建的列 `version` 從 1 起算，仍持有舊列版本的裝置會比對成功而靜默覆蓋新資料（ABA）。
因此後端 SHALL 維持下列不變式：**同一主鍵的列在任何時點的 `version`，都大於該主鍵先前任何一代列曾出現過的 `version`**。

- **版本下限**：後端 SHALL 為每位使用者保存一個版本下限（表 `sync_version_floors`，每位使用者至多一列，`version` 欄即下限；沒有列視為 0）。下限只升不降。
- **刪除時提高下限**：任何刪除可重建的版本化表之列的寫入，MUST 在**同一個** D1 `batch()` 內、於刪除陳述式**之前**，把下限設為 `max(目前下限, 將被刪除之列的最大 version)`；
  將被刪除的列 MUST 以與刪除陳述式相同的條件在 SQL 內選出，SHALL NOT 依賴 batch 外先讀到的值。沒有任何列將被刪除時，SHALL NOT 寫入或改動下限列，且該陳述式 SHALL NOT 失敗（不得因 `max()` 得到 NULL 而違反 NOT NULL 使整批回滾）。
  適用的刪除路徑為：`DELETE /api/matchmaker/players/:id`、`POST /api/matchmaker/reset`、`PUT /api/matchmaker/round` 的孤兒分槽清除、`POST /api/matchmaker/round/matches/:matchId/score` 的該場分槽刪除；
  之後新增任何會刪除這三張表之列的寫入 MUST 同樣處理。
- **建立時取下限加一**：在可重建的版本化表建立列時（`PUT` 以 `version: 0` 建立參賽者、回合或分槽；`POST /api/matchmaker/players/import`；`POST /api/import` 的參賽者、回合、分槽三段；`POST /api/import/append` 新增的參賽者），
  初始 `version` MUST 為「下限 + 1」，且下限 MUST 在建立的**同一條**陳述式內以 SQL 子查詢讀取，SHALL NOT 先在 JS 端讀取再寫入。從未刪除過這三張表之列的使用者下限為 0，初始 `version` 仍為 1。
  回應中的 `version` MUST 為實際寫入的值。
- **更新不變**：既有列的更新仍為 `version + 1`（「版本化讀寫契約」）；更新不讀也不改下限。
- **不適用的表**：`scoreboard_current` 沒有任何刪除路徑（重置不含此表、匯入為 `ON CONFLICT DO NOTHING`），`version` 只增不減；`matchmaker_history` 沒有任何接受呼叫端 `version` 的寫入端點（只增不改，`version` 恆為 1）；
  `sync_batch_guards` 在每個 batch 結束時即被刪除且 `version` 不對外。三者的寫入 SHALL NOT 讀取或提高下限，建立時 `version` 維持 1。
- **重置與匯入**：`POST /api/matchmaker/reset` SHALL NOT 刪除下限列；`POST /api/import` 的整批守衛條件 SHALL NOT 包含 `sync_version_floors`。`POST /api/import/append` 只在建立參賽者時以子查詢讀取下限，SHALL NOT 寫入或改動下限列；它附加的歷史 `version` 為 1（`matchmaker_history` 不適用下限）。
- 下限只屬於本人：所有讀寫 MUST 帶 `user_id = c.var.user.id`，一位使用者的刪除 SHALL NOT 影響其他使用者的建立版本。

#### Scenario: 版本下限：重置後重建的回合不被持舊版本的裝置覆寫

- **GIVEN** 回合以 `version: 0` 建立後再更新一次（目前 version 2），另一台裝置持有 version 1 與 version 2 的回合
- **WHEN** 呼叫 `POST /api/matchmaker/reset`，再以 `version: 0` PUT 新回合 R2，接著分別以 `version: 1`、`version: 2` PUT 舊回合 R1′；
  之後再呼叫重置，並以 `POST /api/import` 匯入一位參賽者、一筆歷史與獨立計分板（不含回合與分槽）
- **THEN** 重建的回合 version 為 3；兩次舊版本 PUT 皆回 `409 { "error": "VERSION_CONFLICT" }`；`GET /api/matchmaker/round` 為 R2 且 version 3；
  匯入回 200，匯入的參賽者 version 為 4（下限取自第二次重置前的回合 version 3），歷史與獨立計分板的 version 皆為 1（不適用下限）
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「重置後重建的回合版本大於重置前且持舊版本的 PUT 回 409，再重置後匯入的歷史與獨立計分板版本仍為 1」

#### Scenario: 版本下限：重置後以 version 0 重建同 id 的參賽者

- **GIVEN** 參賽者 p1 為 version 3、p2 為 version 1
- **WHEN** 呼叫重置，以 `version: 0` PUT p1，再以 `version: 3` PUT p1
- **THEN** 重建的 p1 version 為 4；`version: 3` 的 PUT 回 409；`GET /api/matchmaker/players` 的 p1 為重建值與 version 4
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「重置後以 version 0 重建同 id 的參賽者版本大於重置前且持舊版本的 PUT 回 409」

#### Scenario: 版本下限：重置後批次附加同 id 的參賽者

- **GIVEN** 參賽者 p1 為 version 2
- **WHEN** 呼叫重置，以 `POST /api/matchmaker/players/import` 附加 p1、p2，再分別以 `version: 1`、`version: 2` PUT p1
- **THEN** 匯入回應的兩筆 `version` 皆為 3，且等於 `GET /api/matchmaker/players` 讀回的 version；兩次舊版本 PUT 皆回 409
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「重置後批次附加同 id 的參賽者回應實際版本且持舊版本的 PUT 回 409」

#### Scenario: 版本下限：重置後重建同場次的分槽

- **GIVEN** 回合（version 1）含 `pending` 的 `m1`，`m1` 的分槽為 version 2
- **WHEN** 呼叫重置，以 `version: 0` PUT 含 `pending` 的 `m1` 的回合，再以 `version: 0` PUT `m1` 的分槽，接著分別以 `version: 1`、`version: 2` PUT `m1` 的分槽
- **THEN** 重建的回合與分槽 version 皆為 3；兩次舊版本 PUT 皆回 409；`GET /api/matchmaker/slots/m1` 為重建值
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「重置後重建同場次的分槽版本大於重置前且持舊版本的 PUT 回 409」

#### Scenario: 版本下限：重置後重新匯入同一份本機資料時持舊版本的寫入皆被拒

- **GIVEN** 雲端為空時以 `POST /api/import` 匯入資料 P（參賽者——含 `m1` 兩隊的選手、含 `pending` 場次 `m1` 的回合、`m1` 的分槽、歷史 `h1`、獨立計分板），另一台裝置讀到的參賽者、回合、分槽皆為 version 1
- **WHEN** 呼叫重置後再匯入同一份 P，接著依該裝置持有的舊版本：以 `version: 1` PUT 其中一位參賽者、以 `version: 1` PUT 回合、以 `version: 1` PUT `m1` 的分槽、以 `roundVersion: 1` 對 `m1` 送出比分
- **THEN** 第二次匯入回 200 且 `scoreboardCurrent` 為 `"skipped"`；重新匯入的參賽者、回合、分槽 version 皆為 2，歷史 `h1` 的 version 為 1，獨立計分板仍為原值與 version 1；
  四個舊版本寫入皆回 409，名單、回合、分槽與歷史皆與第二次匯入後相同
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「重置後重新匯入同一份本機資料時持舊版本的寫入皆回 409」

#### Scenario: 版本下限：刪除參賽者後以同 id 重建

- **GIVEN** 參賽者 p1 為 version 3、p2 為 version 1
- **WHEN** 依序 `DELETE` p1、`DELETE` p2，再以 `version: 0` PUT p1，接著以 `version: 3` PUT p1
- **THEN** 兩次 DELETE 皆回 204；重建的 p1 version 為 4（下限取較大者，不被後一次較小的值降低）；`version: 3` 的 PUT 回 409
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「刪除參賽者後以同 id 重建時版本大於刪除前」

#### Scenario: 版本下限：刪除參賽者以單一 batch 提高下限並刪除

- **WHEN** 以記錄 `batch()` 呼叫的 D1 替身注入 env，`DELETE` 一位既有參賽者
- **THEN** 回 204；只送出一次 `batch()`，含兩條陳述式（提高下限、刪除）
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「刪除參賽者以單一 D1 batch 提高版本下限並刪除」

#### Scenario: 版本下限：回合 PUT 清除的分槽以同場次重建

- **GIVEN** 回合含 `pending` 的 `m1`、`m2`，`m1` 的分槽為 version 3
- **WHEN** PUT 只含 `m2`、`m3` 的回合（`m1` 的分槽被清除），再 PUT 把 `pending` 的 `m1` 加回的回合，接著以 `version: 0` PUT `m1` 的分槽，最後以 `version: 3` PUT `m1` 的分槽
- **THEN** 重建的分槽 version 為 4；`version: 3` 的 PUT 回 409
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「回合 PUT 清除的分槽以同場次重建時版本大於清除前」

#### Scenario: 版本下限：送出比分刪除的分槽在重置後重新匯入

- **GIVEN** 以 `POST /api/import` 匯入參賽者（含 `m1` 兩隊的選手）、含 `pending` 的 `m1` 的回合與 `m1` 的分槽後，把 `m1` 的分槽更新到 version 5，再對 `m1` 送出比分（分槽被刪除；回合與參與該場的參賽者變為 version 2）
- **WHEN** 呼叫重置後再匯入同一份資料
- **THEN** 重新匯入的 `m1` 分槽 version 為 6（大於送出比分前的 5，而非只取重置當下其餘列的最大值加一）
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「送出比分刪除的分槽在重置後重新匯入時版本大於刪除前」

#### Scenario: 版本下限：逐筆刪除路徑只依本人的資料提高下限

- **GIVEN** 使用者 B 的參賽者 p1 為 version 5，回合（version 6）含 `pending` 的 `m1`、`m2`，兩者的分槽皆為 version 9
- **WHEN** 使用者 A 依序：建立 p1（version 1）後 `DELETE` p1；以 `version: 0` PUT 含 `m1`、`m2` 的回合並建立 `m1` 的分槽，再 PUT 只含 `m2` 的回合（`m1` 的分槽被清除）；建立 `m2` 兩隊的選手與 `m2` 的分槽後對 `m2` 送出比分
- **THEN** 三步之後 A 的下限依序為 1、2、3（只取自 A 被刪除的列）；B 的參賽者與分槽 version 不變，`sync_version_floors` 沒有 B 的列
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「其他使用者有較高版本的同 id 資料時逐筆刪除路徑只依本人的資料提高下限」

#### Scenario: 版本下限：沒有任何資料時重置不失敗

- **GIVEN** 使用者從未寫入任何對戰分配機資料
- **WHEN** 呼叫重置，再以 `version: 0` PUT 回合與一位參賽者
- **THEN** 重置回 204；回合與參賽者的 version 皆為 1；`sync_version_floors` 沒有該使用者的列
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「沒有任何資料時重置仍回 204 且之後建立的版本為 1」

#### Scenario: 版本下限：一位使用者的下限不影響他人

- **GIVEN** 使用者 A 的回合為 version 3 並已重置
- **WHEN** 從未刪除過資料的使用者 B 以 `version: 0` PUT 回合與一位參賽者
- **THEN** B 的回合與參賽者 version 皆為 1；`sync_version_floors` 沒有 B 的列
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「一位使用者的重置不影響其他使用者的建立版本」

#### Scenario: 版本下限：重置只依本人的資料提高下限

- **GIVEN** 使用者 B 的參賽者 p1 為 version 5、回合為 version 6、`m1` 的分槽為 version 7；使用者 A 的參賽者 p1 為 version 2、回合與 `m1` 的分槽為 version 1
- **WHEN** A 呼叫重置，再以 `version: 0` PUT 回合、參賽者 p1 與 `m1` 的分槽
- **THEN** 重置回 204；A 的下限為 2；A 重建的回合、參賽者與分槽 version 皆為 3；B 的參賽者、回合、分槽 version 仍為 5、6、7，且 `sync_version_floors` 沒有 B 的列
- **驗收**：`hono-pickball/test/version-floor.test.ts`，it 名稱「其他使用者有較高版本的資料時重置只依本人的資料提高下限」

#### Scenario: 版本下限：重置在同一個 batch 內提高下限並刪除四張表

- **WHEN** 以記錄 `batch()` 呼叫的 D1 替身注入 env，呼叫 `POST /api/matchmaker/reset`
- **THEN** 回 204；只送出一次 `batch()`，含五條陳述式（提高下限與四條刪除）
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「重置以單一 D1 batch 送出四條刪除」（既有 it，斷言由 `[4]` 改為 `[5]`）

### Requirement: 資料來源確定前的等待中畫面

資料來源還沒確定時，前端 MUST 只顯示等待中提示，SHALL NOT 顯示空清單、空狀態、預設值（例 0:0）或錯誤一邊的資料，SHALL NOT 讓使用者觸發任何本機寫入或本機與雲端之間的資料互動（匯入、還原、備份匯出、CSV 匯出入），也 SHALL NOT 發出任何使用者資料請求。
「還沒確定」包含：伺服器輸出與 JavaScript 載入前、hydration、儲存模式為 `"pending"`（「前端依 session 選擇儲存模式」），以及儲存模式為 `"local"` 但本機資料尚未讀入。
本機資料讀入與等待中提示消失 MUST 在同一次 render：沒有上次登入提示的訪客在 hydration 後讀入本機資料時直接看到本機資料，中間 SHALL NOT 出現空狀態。
儲存模式為 `"pending"` 而 session 無法確認時，資料與操作的限制與等待中相同，只有顯示狀態改為 `"unavailable"`、提示改為無法載入文案與按鈕（「session 無法確認時的阻擋畫面與本機備援」）。

**顯示狀態與判斷**（`nextjs-pickball/lib/sync/sync-status.ts`）：

- `type DataStatus = SyncStatus | "pending" | "unavailable"`（`unavailable` 見「session 無法確認時的阻擋畫面與本機備援」）；`SyncStatus` 的 8 個值與其固定文案不變。
- 等待中的文案為翻譯檔的 `sync.dataPending`（中文「正在載入資料…」），是等待中唯一的文案（不指涉本機或雲端：伺服器輸出對訪客與登入者相同）；`sync-status.ts` SHALL NOT 匯出該字串，測試比對中文時經 `nextjs-pickball/tests/zh-text/sync-status.ts` 的 `DATA_PENDING_MESSAGE` 取得（值讀自 `messages/zh-TW.json`）。
- `isContentBlocked(status: DataStatus): boolean`：`pending`、`unavailable`、`loading`、`load-failed` 為 true，其餘為 false。所有「以提示取代主要內容」的判斷 MUST 使用它，SHALL NOT 各自內聯比較。唯一例外是 `components/matchmaker/RemoteHistoryView.tsx` 內雲端歷史專屬的那一處（`syncStatus === "loading" || syncStatus === "load-failed"`，test-plan C7 已豁免）：該元件只在雲端模式掛載，狀態來自 `useRemoteHistory`，型別為 `SyncStatus` 而不含 `pending`，不可能出現等待中；本 change 不改該檔（Impact「不改」清單），改用 `isContentBlocked` 也不會改變任何行為。
- `nextjs-pickball/components/sync/SyncStatusNotice.tsx` 的 `status` 型別為 `DataStatus`；`pending` 時以既有 `role="status"` 外觀顯示 `sync.dataPending` 的文案；`unavailable` 的呈現見「session 無法確認時的阻擋畫面與本機備援」。

**選擇器的等待中結果**：

- 儲存模式為 `"pending"` 時三者皆不啟用雲端 hook（`enabled` 為 false、`userId` 為 `null`），回傳的 `syncStatus` 為 `pendingDataStatus(session)`（`"pending"`，session 無法確認時為 `"unavailable"`；下列「`syncStatus` 為 `"pending"`」皆依此）：
  - `useRosterStore()`：`players` MUST 為空陣列（即使同一個 mount 先前在雲端模式已載入名單——已登入使用中轉為無法確認時，未啟用的雲端名單 hook 仍保有先前的名單，選擇器 SHALL NOT 沿用它）、`droppedCount` 為 0、`syncStatus` 為 `"pending"`；`addPlayer`、`updatePlayer`、`removePlayer`、`togglePlayerActive`、`resetRoster`、`applyRemotePlayers`、`reloadRemotePlayers` 皆不改變回傳的名單、不寫入本機、不發請求。
  - `useRoundStore(options)`：`round` 為 `null`、`history` 為空陣列、`droppedCount` 為 0、`syncStatus` 為 `"pending"`、`remoteMatchSlots` 為 `null`；八個操作皆回傳 `ok: false` 且不改變回合、不寫入本機、不發請求。
    因 `round` 為 `null`，對戰頁的分槽回填 effect 在等待中不會讀取或清除本機分槽、不會把本機比分送進本機歷史。
  - `useScoreboardStore(matchId)`：`state` 為計分板初始狀態（多次 render 間 MUST 為同一個參考：`Scoreboard` 以 state 參考變化在 render 中更新衍生狀態，每次給新物件會無限 re-render）、`dispatch` 不改變狀態也不寫入本機、`syncStatus` 為 `"pending"`；`bindingStatus` 在 `matchId === null` 時為 `"standalone"`，否則為 `"pending"`——SHALL NOT 為 `"missing"`，否則已登入者開啟 `/scoreboard?match=` 會先閃「場次已失效」。
- 儲存模式為 `"local"` 時，三個本機 hook MUST 各自回報本機資料是否已讀入（在既有讀取 effect 內，**無論有沒有本機資料**都標記為已讀入）；讀入前選擇器回傳本機結果、`syncStatus` 為 `"pending"`，讀入後為 `"local"`。既有「沒有本機資料時不 dispatch `HYDRATE`」與寫入守門不變。

本機 hook 依 hooks 規則在等待中仍會 mount：其 mount 時讀取並把**同一份**本機資料寫回的既有行為（雲端模式下同樣發生）不變；等待中 SHALL NOT 有任何會改變本機資料內容的寫入。

**頁面與元件**：

- 參賽者頁、對戰頁、`LocalStatsContent`、`RemoteStatsContent`（名單）與 `Scoreboard` 在 `isContentBlocked(syncStatus)` 時以 `SyncStatusNotice` 取代主要內容，根元素帶 `data-sync-status={syncStatus}`（等待中為 `"pending"`、無法確認為 `"unavailable"`）；`local` 時照舊不輸出任何同步元素或屬性。
- 歷史頁：`HistoryModeSwitch` 在儲存模式為 `"pending"` 時 MUST 渲染帶 `data-sync-status={pendingDataStatus(session)}` 的容器與同一狀態的 `SyncStatusNotice`，SHALL NOT 掛載 `HistoryView` 或 `RemoteHistoryView`；`HistoryView` 在本機歷史讀入前 MUST 渲染同一個等待中容器，SHALL NOT 渲染區間篩選與空狀態。
- 統計頁入口 `nextjs-pickball/app/[locale]/matchmaker/stats/page.tsx`：`"pending"` 時 MUST 渲染 `LocalStatsContent`（由選擇器的 `pending` 顯示提示），SHALL NOT 掛載 `RemoteStatsContent`——雲端內容只在 `"remote"` 時掛載。
- 資料頁：`JsonBackupSection`、`HistoryCsvSection`、`RosterCsvImportSection` 在 `"pending"` 時保留區塊標題與說明，操作區（帶 `data-sync-status={pendingDataStatus(session)}` 的 `CardContent`）MUST 只渲染同一狀態的 `SyncStatusNotice`——「匯出 JSON」「匯出 CSV」「確認匯入」按鈕與三種選檔（`json-backup-import-input`、`json-backup-cloud-import-input`、`roster-csv-import-input`）皆不渲染；
  `LocalDataImportSection` 在 `"pending"` 時不渲染（與本機模式相同）；`ClearLocalDataSection` 兩種模式語意相同（只清本機 key），不受儲存模式影響。

不在本 Requirement 範圍：首頁導覽列與目錄的捲動樣式、減少動態偏好（不屬資料狀態，伺服器端無從得知）；client 端導覽時本機資料於 effect 讀入前的那一次 render（顯示等待中提示）。

#### Scenario: pending 與 loading、load-failed 同樣取代內容且有獨立文案

- **WHEN** 以 `SyncStatus` 的八個值與 `pending` 分別呼叫 `isContentBlocked`，並讀取 `tests/zh-text/sync-status.ts` 的 `DATA_PENDING_MESSAGE`（`unavailable` 見「session 無法確認時的阻擋畫面與本機備援」）
- **THEN** 只有 `pending`、`loading`、`load-failed` 為 true；`DATA_PENDING_MESSAGE` 為「正在載入資料…」，與 `loading` 的固定文案不同
- **驗收**：`nextjs-pickball/lib/sync/sync-status.test.ts`，it 名稱「pending、loading、load-failed 取代內容，pending 的文案為正在載入資料」

#### Scenario: 同步提示在等待中顯示正在載入資料

- **WHEN** 分別以 `pending`、`loading`、`local` 渲染 `SyncStatusNotice`
- **THEN** `pending` 時 `role="status"` 的文字為「正在載入資料…」；`loading` 時為「正在載入雲端資料…」；`local` 時不渲染任何元素
- **驗收**：`nextjs-pickball/components/sync/SyncStatusNotice.test.tsx`，it 名稱「pending 顯示正在載入資料，loading 顯示雲端文案，local 不渲染」

#### Scenario: 等待中：名單選擇器不交出本機名單且操作無效

- **GIVEN** `matchmaker:roster:v1` 有一位參賽者；mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** `useRosterStore()` mount 後呼叫 `addPlayer`
- **THEN** `players` 為空陣列、`syncStatus` 為 `pending`；`matchmaker:roster:v1` 解析後仍只有原本那一位；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「session 等待中時不回傳本機名單、syncStatus 為 pending 且操作不寫入本機也不發請求」
- **驗收**（損壞筆數，regression guard）：同檔，it 名稱「session 等待中時即使本機資料含損壞筆數 droppedCount 仍為 0」——本機資料含一筆損壞資料時，等待中的 `droppedCount` 仍為 0、`players` 為空陣列

#### Scenario: 等待中：確認為未登入後改回本機名單

- **GIVEN** `matchmaker:roster:v1` 有一位參賽者；mock `useSession` 先為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** mock 改為 `{ status: "ready", authEnabled: true, user: null }` 並 rerender
- **THEN** 改變前 `players` 為空陣列；改變後 `players` 為本機那一位、`syncStatus` 為 `local`
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「等待中的 session 確認為未登入時改回本機名單」

#### Scenario: 本機名單讀入前為等待中

- **GIVEN** mock `useSession` 為訪客（`{ status: "ready", authEnabled: true, user: null }`）；第一輪 `matchmaker:roster:v1` 有一位參賽者，第二輪沒有任何本機資料
- **WHEN** `useRosterStore()` mount，並在 render 階段同步記錄每次 render 的 `syncStatus`
- **THEN** 兩輪的第一筆皆為 `pending`；兩輪的最終值皆為 `local`；第一輪最終 `players` 為那一位，且沒有任何一次 render 是「`syncStatus` 為 `local` 而 `players` 為空」
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「本機名單讀入前 syncStatus 為 pending，讀入後為 local 且無資料時也會轉為 local」
- **驗收**（三個選擇器共用的判斷，regression guard）：`nextjs-pickball/lib/sync/sync-status.test.ts`，it 名稱「本機資料讀入前為 pending，讀入後為 local」——`localDataStatus(false)` 為 `pending`、`localDataStatus(true)` 為 `local`

#### Scenario: 等待中：回合選擇器不交出本機回合與歷史且操作無效

- **GIVEN** `matchmaker:round:v1` 有一輪、`matchmaker:history:v1` 有一筆；mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** `useRoundStore(options)` mount 後呼叫 `generateRound`
- **THEN** `round` 為 `null`、`history` 為空陣列、`syncStatus` 為 `pending`、`remoteMatchSlots` 為 `null`；`generateRound` 回傳 `ok: false`；兩個本機 key 解析後與 mount 前相同；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「session 等待中時不回傳本機回合與歷史、syncStatus 為 pending 且操作不生效」

#### Scenario: 本機回合讀入前為等待中

- **GIVEN** mock `useSession` 為訪客；第一輪 `matchmaker:round:v1` 有一輪，第二輪沒有任何本機資料
- **WHEN** `useRoundStore(options)` mount，並在 render 階段同步記錄每次 render 的 `syncStatus` 與 `round`
- **THEN** 兩輪的第一筆 `syncStatus` 皆為 `pending`、最終皆為 `local`；第一輪最終 `round` 非 `null`，且沒有任何一次 render 是「`syncStatus` 為 `local` 而 `round` 為 `null`」
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「本機回合讀入前 syncStatus 為 pending，讀入後為 local 且無資料時也會轉為 local」

#### Scenario: 等待中：計分板選擇器不交出本機計分且綁定場次不顯示為失效

- **GIVEN** `scoreboard:current:v1` 有非初始的比分；`scoreboard:matches:v1` 沒有 `m1`；mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** `useScoreboardStore(null)` mount 後 dispatch `RALLY_WON`；另以 `useScoreboardStore("m1")` mount
- **THEN** 前者 `state` 等於計分板初始狀態且 dispatch 後不變、`bindingStatus` 為 `standalone`、`syncStatus` 為 `pending`，`scoreboard:current:v1` 解析後與 mount 前相同；後者 `bindingStatus` 為 `pending`（不是 `missing`）、`syncStatus` 為 `pending`；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「session 等待中時不回傳本機計分且 syncStatus 為 pending，帶 matchId 時綁定狀態為 pending」

#### Scenario: 等待中：計分板選擇器在多次 render 間回傳同一個 state 參考

- **GIVEN** mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** `useScoreboardStore(null)` mount 後再 rerender 一次
- **THEN** 兩次回傳的 `state` 為同一個參考（`Object.is`）
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「session 等待中時多次 render 回傳同一個 state 參考」

#### Scenario: 本機計分讀入前為等待中

- **GIVEN** mock `useSession` 為訪客；`scoreboard:current:v1` 有比分 5:3；`scoreboard:matches:v1` 沒有 `gone`
- **WHEN** `useScoreboardStore(null)` 與 `useScoreboardStore("gone")` 各自 mount，並在 render 階段同步記錄每次 render 的 `syncStatus`
- **THEN** 兩者第一筆皆為 `pending`、最終皆為 `local`；前者沒有任何一次 render 是「`syncStatus` 為 `local` 而比分為 0:0」；後者最終 `bindingStatus` 為 `missing`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「本機計分讀入前 syncStatus 為 pending，讀入後為 local」

#### Scenario: 等待中：歷史頁顯示等待中且不讀本機歷史

- **GIVEN** `matchmaker:history:v1` 有一筆今日的紀錄；mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** 渲染 `HistoryModeSwitch`
- **THEN** `role="status"` 的文字為「正在載入資料…」、容器帶 `data-sync-status="pending"`；radiogroup「歷史區間」與該筆紀錄卡片皆不存在；`RemoteHistoryView` 未掛載
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryModeSwitch.test.tsx`，it 名稱「session 等待中時顯示等待中提示且不渲染本機歷史」

#### Scenario: 本機歷史讀入前為等待中而非空狀態

- **GIVEN** `matchmaker:history:v1` 有一筆今日的紀錄
- **WHEN** 以 `renderToString` 渲染 `HistoryView`；另以一般 render 渲染
- **THEN** 伺服器端輸出含「正在載入資料…」與 `data-sync-status="pending"`，不含「還沒有任何對戰紀錄」與「歷史區間」；一般 render 完成後顯示該筆紀錄卡片、`[data-sync-status]` 不存在
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryView.test.tsx`，it 名稱「伺服器端輸出為等待中提示而非空狀態，讀入後顯示本機紀錄」

#### Scenario: 等待中：統計頁顯示等待中且不掛載雲端統計

- **GIVEN** mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** 渲染 `app/matchmaker/stats/page.tsx` 的頁面元件
- **THEN** `role="status"` 的文字為「正在載入資料…」、`main` 帶 `data-sync-status="pending"`；heading「球員統計」不存在；`RemoteStatsContent` 未掛載；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/stats/page.test.tsx`，it 名稱「session 等待中時統計頁顯示等待中提示且不掛載雲端統計內容」

#### Scenario: 等待中：JSON 備份區塊不提供匯出與還原

- **GIVEN** mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** 渲染 `JsonBackupSection`
- **THEN** heading「JSON 完整備份」存在；`role="status"` 的文字為「正在載入資料…」；按鈕「匯出 JSON」、`json-backup-import-input`、`json-backup-cloud-import-input` 皆不存在
- **驗收**：`nextjs-pickball/components/matchmaker/JsonBackupSection.test.tsx`，it 名稱「session 等待中時以等待中提示取代匯出與還原操作」

#### Scenario: 等待中：歷史 CSV 區塊不提供匯出

- **GIVEN** mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** 渲染 `HistoryCsvSection`
- **THEN** heading「歷史賽果 CSV 匯出」存在；`role="status"` 的文字為「正在載入資料…」；按鈕「匯出 CSV」不存在
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryCsvSection.test.tsx`，it 名稱「session 等待中時以等待中提示取代匯出操作」

#### Scenario: 等待中：參賽者 CSV 匯入區塊不提供選檔與確認

- **GIVEN** mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** 渲染 `RosterCsvImportSection`
- **THEN** heading「參賽者名單 CSV 匯入」存在；`role="status"` 的文字為「正在載入資料…」；`roster-csv-import-input` 與按鈕「確認匯入」皆不存在
- **驗收**：`nextjs-pickball/components/matchmaker/RosterCsvImportSection.test.tsx`，it 名稱「session 等待中時以等待中提示取代選檔與確認匯入」

#### Scenario: 等待中：匯入本機資料區塊不渲染

- **GIVEN** 本機有可匯入的名單；mock `useSession` 為 `{ status: "loading", signedInHint: true, hydrated: true }`
- **WHEN** 渲染 `LocalDataImportSection`
- **THEN** `local-import-section` 不存在，且沒有任何 `fetch`
- **驗收**：`nextjs-pickball/components/matchmaker/LocalDataImportSection.test.tsx`，it 名稱「regression guard：session 等待中時不渲染匯入區塊」

#### Scenario: JavaScript 載入前各頁只顯示等待中提示

- **GIVEN** 訪客、停用 JavaScript（`javaScriptEnabled: false`），即只看伺服器輸出
- **WHEN** 依序開啟 `/matchmaker/players`、`/matchmaker`、`/matchmaker/stats`、`/matchmaker/history`、`/matchmaker/data`、`/scoreboard`、`/scoreboard?match=m1`
- **THEN** 每頁皆可見 `[data-sync-status="pending"]` 與「正在載入資料…」；且「目前還沒有參賽者」「共 0 位參賽者」「目前沒有可出場的參賽者」「尚未產生任何回合」「還沒有任何對戰紀錄」「選擇備份檔…」、按鈕「匯出 CSV」「確認匯入」、`[aria-label="我方目前 0 分"]` 皆不存在
- **驗收**：`nextjs-pickball/tests/e2e/specs/data-pending.spec.ts`，test 名稱「JavaScript 載入前各頁只顯示等待中提示而不顯示空狀態或預設值」

#### Scenario: 訪客載入本機資料的過程中從未出現空狀態或預設值

- **GIVEN** 訪客、本機有兩位可出場的參賽者、一輪回合、一筆今日歷史、比分 5:3 的獨立計分板；以閃爍記錄器監看整個載入過程
- **WHEN** 依序開啟 `/matchmaker/players`、`/matchmaker`、`/matchmaker/stats`、`/scoreboard`，各等到本機資料可見
- **THEN** 每頁的記錄皆為空：從未出現「目前還沒有參賽者」「共 0 位參賽者」「目前沒有可出場的參賽者」「尚未產生任何回合」「還沒有任何對戰紀錄」或 `[aria-label="我方目前 0 分"]`；本機資料可見後 `[data-sync-status]` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/specs/data-pending.spec.ts`，test 名稱「訪客載入本機資料的過程中參賽者、對戰、統計與計分板頁從未出現空狀態或預設值」

#### Scenario: 訪客載入本機歷史的過程中從未出現空狀態

- **GIVEN** 訪客、本機有一筆今日歷史；以閃爍記錄器監看整個載入過程
- **WHEN** 開啟 `/matchmaker/history`，等到該筆紀錄可見
- **THEN** 記錄為空：從未出現「還沒有任何對戰紀錄」；紀錄可見後 `[data-sync-status]` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/specs/data-pending.spec.ts`，test 名稱「訪客載入本機歷史的過程中從未出現空狀態」

#### Scenario: 已登入者重新整理時在 session 回應前顯示等待中而非空名單

- **GIVEN** 以測試帳號登入、雲端有一位參賽者、本機名單為空；已開啟過一次 `/matchmaker/players` 並看到 `[data-sync-status="synced"]`（上次登入提示已寫入）；重新整理前注入閃爍記錄器
- **WHEN** 以 `page.route` 暫停 `/api/session` 後重新整理，並在放行前檢查畫面，之後放行
- **THEN** 放行前 `main[data-sync-status="pending"]` 可見、`role="status"` 文字為「正在載入資料…」；放行後 `[data-sync-status="synced"]` 可見且雲端那位參賽者可見；記錄為空：從未出現「目前還沒有參賽者」與「共 0 位參賽者」
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「已登入者重新整理參賽者頁時在 session 回應前顯示等待中而非空名單」

#### Scenario: 訪客重新整理時 session 回應前即顯示本機名單

- **GIVEN** 訪客（無 storage state）、本機名單有一位參賽者、沒有上次登入提示
- **WHEN** 以 `page.route` 暫停 `/api/session` 後重新整理 `/matchmaker/players`，並在放行前檢查畫面，之後放行
- **THEN** 放行前該參賽者可見、`[data-sync-status]` 與 `role="status"` 皆不存在；放行後相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/data-pending.spec.ts`，test 名稱「訪客重新整理參賽者頁時在 session 回應前即顯示本機名單」

#### Scenario: 上次登入提示殘留但已非登入時短暫等待後回到本機

- **GIVEN** 訪客、本機名單有一位參賽者；以 `addInitScript` 讓下一個文件載入前就寫入上次登入提示（模擬 cookie 已過期）
- **WHEN** 以 `page.route` 暫停 `/api/session` 後開啟（或重新整理）`/matchmaker/players`（測試以 `goto` 進入），並在放行前檢查畫面，之後放行
- **THEN** 放行前 `main[data-sync-status="pending"]` 可見且該參賽者不存在；放行後該參賽者可見、`[data-sync-status]` 不存在，且上次登入提示已被清除
- **驗收**：`nextjs-pickball/tests/e2e/specs/data-pending.spec.ts`，test 名稱「上次登入提示殘留但已非登入時先顯示等待中再顯示本機名單並清除提示」

### Requirement: session 無法確認時的阻擋畫面與本機備援

有上次登入提示的使用者在 session 無法確認時（`auth`「全頁共用的 session store 與 useSession」的無法確認快照：請求失敗或帶提示等待逾時，含已登入使用中重新取得 session 失敗），
前端 MUST 先擋住資料畫面，SHALL NOT 自動改用本機資料、SHALL NOT 交出本機資料、SHALL NOT 發出任何使用者資料請求；只有使用者按下按鈕「先用這台裝置的資料」才進入本機備援。
沒有上次登入提示時 session 請求失敗仍 fail-closed 為 auth 停用（訪客），直接顯示本機資料，SHALL NOT 出現本 Requirement 的提示、按鈕或本機提示。

**顯示狀態與文案**（`nextjs-pickball/lib/sync/sync-status.ts` 與翻譯檔）：

- `unavailable` 是 `DataStatus` 的值（不是 `SyncStatus`：雲端 hook 不會回報它），`isContentBlocked("unavailable")` 為 true。
- 按鈕文字為翻譯檔的 `sync.localFallbackAction`（中文「先用這台裝置的資料」），本機提示為 `localFallback.notice`（中文「目前連不上雲端，修改只會存在這台裝置。重新整理會再次連線雲端，請先到「資料」頁匯出 JSON 備份，連線後再選擇備份檔匯入雲端」），是本 Requirement 唯一新增的兩個文案；`sync-status.ts` SHALL NOT 匯出這兩個字串，測試比對中文時經 `nextjs-pickball/tests/zh-text/sync-status.ts` 的 `LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE` 取得；
  無法確認時的提示文字 MUST 沿用既有 `load-failed` 的 key（`sync.loadFailed`，「無法載入雲端資料，請重新整理頁面」），不另立文案。E2E MUST 自 `tests/zh-text/sync-status.ts` 匯入常數，不抄字面值。
  本機提示同時是備援期間的備份提醒：重新整理並連上雲端後，資料頁「匯出 JSON」匯出的是雲端資料、本機資料沒有任何匯出入口，且「匯入本機資料到雲端」在雲端已有資料時會被拒絕，
  所以文案 MUST 提醒使用者在重新整理**之前**先到「資料」頁（導覽名稱，見 `lib/matchmaker/section-nav.ts`）匯出 JSON 備份，連線後再於同頁「JSON 完整備份」區塊選擇備份檔匯入雲端（雲端已有資料時走附加流程）。
  本機備援期間儲存模式為 `"local"`，「匯出 JSON」匯出本機資料；提示只改文字，SHALL NOT 加連結或按鈕。
- `SyncStatusNotice` 在 `unavailable` 時以既有 `role="status"` 外觀顯示上述 load-failed 文案，並在該 `role="status"` 元素**之外**渲染一顆 `<button type="button">`，文字為 `sync.localFallbackAction` 的文案，按下 MUST 呼叫 `chooseLocalFallback()`。
  按鈕 SHALL NOT 放在 `role="status"` 元素內（live region 內的互動元素會隨內容更新被重複朗讀）。其他狀態 SHALL NOT 渲染此按鈕。

**使用端**：

- 三個選擇器、`HistoryModeSwitch`、資料頁 `JsonBackupSection`、`HistoryCsvSection`、`RosterCsvImportSection` 在儲存模式為 `"pending"` 時以 `pendingDataStatus(session)` 取得顯示狀態（「前端依 session 選擇儲存模式」）；
  無法確認時其 `syncStatus` 與容器 `data-sync-status` 為 `"unavailable"`，資料與操作與等待中相同（「資料來源確定前的等待中畫面」的選擇器等待中結果與元件呈現）。
  參賽者頁、統計頁（`LocalStatsContent`）與 `Scoreboard` 經選擇器取得 `unavailable`，依既有 `isContentBlocked` 分支以 `SyncStatusNotice` 取代內容。資料頁三區塊各自顯示一組提示與按鈕，任一顆按下效果相同。
- 對戰頁（`app/matchmaker/page.tsx`）合併名單與回合的顯示狀態時，`unavailable` MUST 優先於其他所有狀態（`SYNC_STATUS_PRIORITY` 第一位）——漏列時合併結果會落到 `local` 而畫出空舞台。
- `useRoundStore` 傳給雲端回合 hook 的名單狀態（型別為 `SyncStatus`）在名單為 `unavailable` 時與 `pending` 相同，以 `loading` 傳入。

**本機備援**：

- 按下按鈕後快照為 `{ status: "loading", localFallback: true }`，儲存模式為 `"local"`：各頁依本機模式顯示本機資料（本機讀入規則不變），使用者的修改只寫入本機；本次頁面期間不會被晚到的 session 回應切回雲端。
- `nextjs-pickball/components/sync/LocalFallbackBanner.tsx`（client 元件，掛在 `nextjs-pickball/app/site-document.tsx` 的 `<body>` 內；該檔由 `nextjs-pickball/app/[locale]/layout.tsx` 與 `nextjs-pickball/app/global-not-found.tsx` 共用，因此兩個語系與 404 頁都有此提示）MUST 只在本機備援快照時渲染 `role="status"` 的提示，文字為 `localFallback.notice` 的文案；
  它 MUST 以固定定位呈現、不佔版面（計分板 `h-dvh` 的零垂直捲動版面不受影響）、不攔截指標事件（不擋住下方操作）、列印時隱藏，且層級 MUST 低於計分板專注模式操作列（`z-40`）與對話框遮罩（`z-[130]`）——不得蓋住計分操作列或浮在對話框之上；計分板專注模式（`html` 帶 `sb-focus`）時 MUST 移到浮動操作列上方，文字不被操作列遮住。其他快照（含伺服器輸出與 hydration 那次 render）SHALL NOT 渲染任何元素，因此不影響 hydration。
- 已知取捨：navbar `AccountEntry` 與登入頁 `LoginForm` 只看 `status === "loading"`，在無法確認與本機備援時仍顯示載入中佔位（沒有登入或登出入口）；重新整理頁面即重新確認 session。

#### Scenario: 無法確認的顯示狀態取代內容且新文案為固定值

- **WHEN** 呼叫 `isContentBlocked("unavailable")`，並讀取 `tests/zh-text/sync-status.ts` 的 `LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE` 與 `syncStatusMessage("load-failed")`
- **THEN** `isContentBlocked` 為 true；兩個常數依序為「先用這台裝置的資料」與「目前連不上雲端，修改只會存在這台裝置。重新整理會再次連線雲端，請先到「資料」頁匯出 JSON 備份，連線後再選擇備份檔匯入雲端」；load-failed 文案仍為「無法載入雲端資料，請重新整理頁面」
- **驗收**：`nextjs-pickball/lib/sync/sync-status.test.ts`，it 名稱「unavailable 取代內容，按鈕與本機提示文案為固定值」

#### Scenario: 同步提示在無法確認時顯示載入失敗文案與按鈕

- **GIVEN** `chooseLocalFallback` 被替換為假函式
- **WHEN** 以 `unavailable` 渲染 `SyncStatusNotice` 並按下按鈕；另以 `pending`、`load-failed` 渲染
- **THEN** `unavailable` 時 `role="status"` 的文字為「無法載入雲端資料，請重新整理頁面」、按鈕「先用這台裝置的資料」存在、不在 `role="status"` 元素內且 `type` 為 `button`，按下後假函式被呼叫一次；`pending` 與 `load-failed` 時沒有任何按鈕
- **驗收**：`nextjs-pickball/components/sync/SyncStatusNotice.test.tsx`，it 名稱「unavailable 顯示無法載入雲端資料與先用這台裝置的資料按鈕，按下後呼叫 chooseLocalFallback」

#### Scenario: 無法確認：名單選擇器回報 unavailable 且不交出本機名單

- **GIVEN** `matchmaker:roster:v1` 有一位參賽者；mock `useSession` 為 `{ status: "loading", signedInHint: true, unavailable: true, hydrated: true }`
- **WHEN** `useRosterStore()` mount 後呼叫 `addPlayer`
- **THEN** `players` 為空陣列、`droppedCount` 為 0、`syncStatus` 為 `unavailable`；`matchmaker:roster:v1` 解析後仍只有原本那一位；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「session 無法確認時 syncStatus 為 unavailable 且不回傳本機名單也不發請求」

#### Scenario: 已登入使用中轉為無法確認時名單選擇器不交出先前的雲端名單

- **GIVEN** mock `useSession` 為已登入；雲端 GET 回一位參賽者，選擇器已為 `synced`
- **WHEN** mock 改為無法確認快照並 rerender，之後呼叫 `addPlayer`
- **THEN** rerender 後 `players` 為空陣列、`syncStatus` 為 `unavailable`；`addPlayer` 之後 `fetch` 的呼叫次數不變
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「已登入使用中 session 轉為無法確認時不交出先前的雲端名單且操作不發請求」

#### Scenario: 本機備援：名單選擇器回傳本機名單

- **GIVEN** `matchmaker:roster:v1` 有一位參賽者；mock `useSession` 為 `{ status: "loading", localFallback: true, hydrated: true }`
- **WHEN** `useRosterStore()` mount
- **THEN** `players` 為本機那一位、`syncStatus` 為 `local`；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「選擇先用這台裝置的資料後回傳本機名單且 syncStatus 為 local」（regression guard）

#### Scenario: 無法確認：回合選擇器回報 unavailable 且不交出本機回合與歷史

- **GIVEN** `matchmaker:round:v1` 有一輪、`matchmaker:history:v1` 有一筆；mock `useSession` 為無法確認快照
- **WHEN** `useRoundStore(options)`（`rosterSyncStatus` 為 `unavailable`）mount 後呼叫 `generateRound`
- **THEN** `round` 為 `null`、`history` 為空陣列、`syncStatus` 為 `unavailable`、`remoteMatchSlots` 為 `null`；`generateRound` 回傳 `ok: false`；兩個本機 key 解析後與 mount 前相同；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「session 無法確認時 syncStatus 為 unavailable 且不回傳本機回合與歷史」

#### Scenario: 無法確認：計分板選擇器回報 unavailable 且不交出本機計分

- **GIVEN** `scoreboard:current:v1` 有非初始的比分；`scoreboard:matches:v1` 沒有 `m1`；mock `useSession` 為無法確認快照
- **WHEN** `useScoreboardStore(null)` mount 後 dispatch `RALLY_WON`；另以 `useScoreboardStore("m1")` mount
- **THEN** 前者 `state` 等於計分板初始狀態且 dispatch 後不變、`bindingStatus` 為 `standalone`、`syncStatus` 為 `unavailable`，`scoreboard:current:v1` 解析後與 mount 前相同；後者 `bindingStatus` 為 `pending`、`syncStatus` 為 `unavailable`；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「session 無法確認時 syncStatus 為 unavailable 且不回傳本機計分，帶 matchId 時綁定狀態為 pending」

#### Scenario: 無法確認：歷史頁顯示無法載入提示與按鈕

- **GIVEN** `matchmaker:history:v1` 有一筆今日的紀錄；mock `useSession` 為無法確認快照
- **WHEN** 渲染 `HistoryModeSwitch`
- **THEN** `role="status"` 的文字為「無法載入雲端資料，請重新整理頁面」、按鈕「先用這台裝置的資料」存在、容器帶 `data-sync-status="unavailable"`；radiogroup「歷史區間」與該筆紀錄卡片皆不存在；`RemoteHistoryView` 未掛載
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryModeSwitch.test.tsx`，it 名稱「session 無法確認時顯示無法載入提示與按鈕且不渲染歷史」

#### Scenario: 無法確認：JSON 備份區塊不提供匯出與還原

- **GIVEN** mock `useSession` 為無法確認快照
- **WHEN** 渲染 `JsonBackupSection`
- **THEN** heading「JSON 完整備份」存在；`role="status"` 的文字為「無法載入雲端資料，請重新整理頁面」、按鈕「先用這台裝置的資料」存在、`[data-sync-status="unavailable"]` 存在；按鈕「匯出 JSON」、`json-backup-import-input`、`json-backup-cloud-import-input` 皆不存在
- **驗收**：`nextjs-pickball/components/matchmaker/JsonBackupSection.test.tsx`，it 名稱「session 無法確認時以無法載入提示與按鈕取代匯出與還原操作」

#### Scenario: 無法確認：歷史 CSV 區塊不提供匯出

- **GIVEN** mock `useSession` 為無法確認快照
- **WHEN** 渲染 `HistoryCsvSection`
- **THEN** heading「歷史賽果 CSV 匯出」存在；`role="status"` 的文字為「無法載入雲端資料，請重新整理頁面」、按鈕「先用這台裝置的資料」存在、`[data-sync-status="unavailable"]` 存在；按鈕「匯出 CSV」不存在
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryCsvSection.test.tsx`，it 名稱「session 無法確認時以無法載入提示與按鈕取代匯出操作」

#### Scenario: 無法確認：參賽者 CSV 匯入區塊不提供選檔與確認

- **GIVEN** mock `useSession` 為無法確認快照
- **WHEN** 渲染 `RosterCsvImportSection`
- **THEN** heading「參賽者名單 CSV 匯入」存在；`role="status"` 的文字為「無法載入雲端資料，請重新整理頁面」、按鈕「先用這台裝置的資料」存在、`[data-sync-status="unavailable"]` 存在；`roster-csv-import-input` 與按鈕「確認匯入」皆不存在
- **驗收**：`nextjs-pickball/components/matchmaker/RosterCsvImportSection.test.tsx`，it 名稱「session 無法確認時以無法載入提示與按鈕取代選檔與確認匯入」

#### Scenario: 無法確認：對戰頁以提示與按鈕取代場次舞台

- **GIVEN** 本機名單有兩位可出場的參賽者；mock `useSession` 為無法確認快照
- **WHEN** 渲染 `app/matchmaker/page.tsx` 的頁面元件
- **THEN** `main` 帶 `data-sync-status="unavailable"`；`role="status"` 的文字為「無法載入雲端資料，請重新整理頁面」、按鈕「先用這台裝置的資料」存在；「目前沒有可出場的參賽者」與「尚未產生任何回合」皆不存在；沒有任何 `fetch`
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.test.tsx`，it 名稱「session 無法確認時對戰頁以無法載入提示與按鈕取代場次舞台」

#### Scenario: 本機提示只在本機備援時出現

- **WHEN** mock `useSession` 依序為本機備援快照、無法確認快照、`{ status: "loading", signedInHint: true }`、`{ status: "loading" }`、訪客的 ready、auth 停用的 ready、已登入的 ready，各自渲染 `LocalFallbackBanner`
- **THEN** 只有本機備援時渲染 `role="status"`、文字為「目前連不上雲端，修改只會存在這台裝置。重新整理會再次連線雲端，請先到「資料」頁匯出 JSON 備份，連線後再選擇備份檔匯入雲端」，且最外層元素的 class 含 `fixed`、`pointer-events-none`、`print:hidden`、`z-30` 與 `[.sb-focus_&]:bottom-16`；其餘六種 `container` 皆為空
- **驗收**：`nextjs-pickball/components/sync/LocalFallbackBanner.test.tsx`，it 名稱「只在本機備援時顯示修改只存在這台裝置的提示，其餘快照不渲染」

#### Scenario: 有上次登入提示而 session 請求失敗時先擋住畫面，選擇後改用本機名單

- **GIVEN** 訪客、本機名單有一位參賽者；以 `addInitScript` 讓下一個文件載入前就寫入上次登入提示；`/api/session` 一律回 500
- **WHEN** 開啟 `/matchmaker/players`，等到提示出現後按下「先用這台裝置的資料」
- **THEN** 按下前 `main[data-sync-status="unavailable"]` 可見、`role="status"` 文字為「無法載入雲端資料，請重新整理頁面」、按鈕可見、該參賽者不存在、上次登入提示仍為 `"1"`；
  按下後該參賽者可見、本機提示「目前連不上雲端，修改只會存在這台裝置。重新整理會再次連線雲端，請先到「資料」頁匯出 JSON 備份，連線後再選擇備份檔匯入雲端」可見、`[data-sync-status]` 不存在、上次登入提示仍為 `"1"`
- **驗收**：`nextjs-pickball/tests/e2e/specs/data-pending.spec.ts`，test 名稱「有上次登入提示而 session 請求失敗時先擋住畫面，按下先用這台裝置的資料後顯示本機名單與本機提示」

#### Scenario: 有上次登入提示而 session 請求網路中斷時同樣先擋住畫面

- **GIVEN** 同上，但 `/api/session` 的請求一律以 `route.abort()` 中斷
- **WHEN** 開啟 `/matchmaker/players`
- **THEN** `main[data-sync-status="unavailable"]` 可見、`role="status"` 文字為「無法載入雲端資料，請重新整理頁面」、按鈕「先用這台裝置的資料」可見、該參賽者不存在
- **驗收**：`nextjs-pickball/tests/e2e/specs/data-pending.spec.ts`，test 名稱「有上次登入提示而 session 請求網路中斷時顯示無法載入提示與按鈕」

### Requirement: 本機備份附加到雲端的 API

後端 SHALL 提供 `POST /api/import/append`，掛在「本機資料匯入雲端的 API」的同一個 sub-app（`hono-pickball/src/routes/import.ts`，開頭的 `use("*", localAuth, requireSession, requireExpectedUser)` 與 `onError(userDataOnError)` 因此一併適用；授權、停用閘門、預期帳號守衛與錯誤碼依「使用者資料 API 的路由、授權與停用閘門」與「使用者資料請求的預期帳號守衛」；SQL MUST 帶 `user_id = c.var.user.id`），
把一份備份中的參賽者與歷史**附加**到雲端：只新增雲端沒有的，SHALL NOT 覆寫、刪除或改動雲端任何既有的列。用途是讓使用者自行決定把 session 無法確認期間在本機產生的資料（經 JSON 備份）救回雲端（使用者定案）。

**請求**以核心 `@pickball/core/api/import` 的 `AppendImportRequestSchema` 驗證：

```
AppendImportRequestSchema = { players: PlayerWriteSchema[], history: MatchHistoryEntry[] }
```

- 不含回合、分槽與獨立計分板：備份中的進行中回合 SHALL NOT 匯入（使用者定案）；未知欄位依 zod 預設剝除。
- MUST 額外拒絕（`400 INVALID_BODY`）：參賽者 id 為空字串、參賽者 id 重複、歷史 `matchId` 重複、兩段皆為空。參賽者與歷史本身不合 `PlayerWriteSchema`／`MatchHistoryEntrySchema` 時同樣回 400。
- 不合法時 SHALL NOT 寫入任何列。

**大小與筆數上限**（依「批次寫入端點的筆數與 body 上限」）：

- body 上限 MUST 沿用 `IMPORT_BODY_LIMIT_BYTES`（10,000,000 位元組），以共用 body 上限 middleware 掛在 validator 之前；超過時回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，不執行 validator 與 handler。
- 通過 schema 後以核心 `checkAppendLimits(request)` 判定：參賽者（去重前的請求筆數）超過 `MAX_PLAYERS_PER_IMPORT`（500）位，或 `serializeAppendSegments(request)` 產生的三段 JSON 參數（參賽者、參賽者對照、歷史）任一段的 UTF-8 位元組數超過 `IMPORT_SEGMENT_LIMIT_BYTES`（1,900,000）時，
  MUST 回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，且 MUST 在呼叫 `db.batch()` **之前**拒絕。恰等於上限時 MUST 照常附加。各段分別計算，SHALL NOT 以加總判定。
- 送進 `json_each` 的三個參數 MUST 就是 `checkAppendLimits` 通過時回傳的 `segments`，repository SHALL NOT 另組 JSON。

**共用的參數形狀**（`serializeAppendSegments`，純函式）：

- 參賽者段為 `[{ id, data }]` 的 `JSON.stringify` 結果，只含請求中**每個名稱的第一位**（名稱以 `data.name` 完全相同判定；`PlayerSchema` 已 trim 名稱，大小寫、全半形與中間空白視為不同），順序為請求順序。
  同一份請求內的同名去重在這裡完成，因為同一條 `INSERT … SELECT` 看不到自己剛插入的列，SQL 無法替同批資料去重。
- 參賽者對照段為請求中**全部**參賽者（不去重）的 `[{ id, name }]`（`name` 為 `data.name`），順序為請求順序；只用於下方歷史球員 id 的改寫，不寫入任何表。
- 歷史段 MUST 與 `serializeImportSegments` 對同一個歷史陣列產生的歷史段逐字相同（`[{ matchId, playedAt: Date.parse(playedAt), data }]`）。

**寫入規則**（使用者定案）：

- **參賽者**：同名視為同一人。名稱與雲端名單任一位（本人的 `matchmaker_players`）完全相同者 MUST 略過；`id` 已存在於本人雲端名單者（同一筆資料，即使名稱不同）MUST 略過；兩者皆不覆寫雲端那一列。
  其餘依參賽者段的順序新增：每位新增者的 `sort_order` MUST 大於附加前本人雲端名單的最大 `sort_order`，且依參賽者段順序遞增（`GET /api/matchmaker/players` 因此依原名單、再依備份順序列出）；
  `data` 原樣寫入（強度分數取自備份，雲端同名者的分數不變）。
  本規則與 `data-transfer`「參賽者 CSV 匯入的預覽、附加寫入與整份原子性」的「同名視為不同人」刻意不同：CSV 匯入的是新名單，本端點附加的是同一群人在另一台裝置上的資料。
- **歷史**：`(user_id, match_id)` 已存在者 MUST 略過且不覆寫；其餘依陣列順序插入（`ORDER BY key`，同 `played_at` 時讀回順序即備份順序），`played_at` 為 `Date.parse(playedAt)`。
- **歷史中的球員 id 改寫**（使用者定案，讓附加的比賽算到雲端同名球員身上——`player-stats` 以球員 id 為統計鍵）：附加寫入的每筆歷史，其 `teamA.players[].id` 與 `teamB.players[].id`（歷史中唯一引用球員 id 的欄位；`doublesComposition` 不含 id）MUST 依下列規則逐一決定，
  判定所用的雲端名單 MUST 是同一個 batch 中**參賽者寫入之後**的本人 `matchmaker_players`：
  ① 該 id 已是本人雲端名單的 id（雲端原有或本次新增）→ 不變；
  ② 否則若該 id 屬於請求中的某位參賽者（參賽者對照段）→ 改寫為本人雲端名單中與該參賽者**同名**、`sort_order` 最小（同值依 `rowid`）者的 id——即因雲端同名而略過者對應到雲端那位，備份內同名的第二位以後對應到同名的第一位（雲端已有則為雲端那位，否則為本次新增的那位）；
  ③ 否則（歷史中出現、但不在備份名單的球員；或屬於備份名單但雲端名單找不到同名者，例如該名稱的第一位因 id 已存在而略過）→ 不變。
  每個球員的 `name`、`ratingBefore`、`ratingAfter` 與陣列順序 MUST 不變，歷史的其他欄位 MUST 原樣寫入；略過（`matchId` 已存在）的歷史不寫入，自然也不改寫。
  改寫 MUST 在歷史那條 `INSERT … SELECT` 內以 SQL 完成，SHALL NOT 依賴 batch 外先讀到的雲端名單——略過判定與 id 對應看到的必須是同一份名單。
- **不碰的表**：SHALL NOT 寫入、刪除或改動 `matchmaker_round`、`matchmaker_match_slots`、`scoreboard_current`、`sync_version_floors`、`sync_batch_guards`。
- **版本**：新增參賽者的 `version` MUST 依「刪除後重建的使用者資料版本不得重複」為本人的版本下限加一（`initialVersion`，以子查詢寫在同一條陳述式內）；附加的歷史 `version` 為 1。雲端既有列的 `version` 不變，
  因此其他裝置對既有參賽者的樂觀並行不受影響；其他已開啟的裝置或分頁要到重新載入（或因其他寫入衝突而重新讀取）時才看到附加的資料——雲端 store 只在掛載與衝突時讀取，沒有輪詢，本端點不為此另加通知。

**原子性、冪等與陳述式數量**：

- 全部寫入 MUST 在**單一** D1 `batch()` 內完成，固定兩條 `INSERT … SELECT … FROM json_each(?)`（參賽者；含 id 改寫的歷史），SHALL NOT 逐筆展開；任一條失敗時整批回滾（D1 平台行為）。
- 本端點沒有「全部寫入或全部不寫」的前提：逐列略過即為預期語意，因此 SHALL NOT 使用整批守衛；略過條件 MUST 寫在同一條 SQL 內、對資料庫目前內容判定，SHALL NOT 依賴 batch 外先讀到的值。
- 同一份備份附加兩次時，第二次 MUST 全部略過（新增 0 位、0 筆），SHALL NOT 產生重複的參賽者或歷史。
- batch 拋出的錯誤 MUST 照常回 500，SHALL NOT 被分類為 409；本端點沒有 409 回應。

**回應**：成功回 `200 { appended: { players: { added, skipped }, history: { added, skipped } } }`（以 `AppendImportResponseSchema` 定義，四者皆為非負整數）。
`added` 為實際寫入的列數（取自同一個 batch 的 `RETURNING` 結果），`skipped` 為請求筆數減 `added`——參賽者的 `skipped` 含請求內同名的第二位以後、雲端已有同名者與 id 已存在者。

**預期帳號守衛**：`hono-pickball/test/expected-user-guard.test.ts` 的樣本表 MUST 補 `POST /api/import/append` 一條（合法的附加 body），列舉出的使用者資料路由由 15 條變為 16 條。

#### Scenario: 附加 API：auth 停用時附加端點回 404

- **WHEN** 以 auth 停用且無 DB binding 的 env 呼叫 `POST /api/import/append`
- **THEN** 回 404
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「auth 停用且無 DB binding 時附加端點回 404」

#### Scenario: 附加 API：未登入時附加端點回 401

- **WHEN** 未帶 session 呼叫 `POST /api/import/append`
- **THEN** 回 `401 { "error": "UNAUTHORIZED" }`
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「未登入呼叫附加端點回 401」

#### Scenario: 附加 API：略過同名或已存在的參賽者與重複歷史，其餘依備份順序接在後面

- **GIVEN** 本人雲端名單依序為 `c1`「甲」（rating 3）、`c2`「乙」，雲端歷史有 `h1`
- **WHEN** 附加參賽者 `b1`「甲」（rating 5）、`b2`「丙」、`c2`「改名乙」、`b3`「丁」，歷史 `h1`（內容與雲端不同）、`h2`、`h3`（`h2`、`h3` 的 `playedAt` 相同且晚於 `h1`）
- **THEN** 回 200，`appended` 為 `{ players: { added: 2, skipped: 2 }, history: { added: 2, skipped: 1 } }`；
  `GET /api/matchmaker/players` 依序為 `c1`「甲」（rating 仍為 3）、`c2`「乙」、`b2`「丙」、`b3`「丁」，`b2`、`b3` 的 `sort_order` 皆大於附加前的最大值；
  `GET /api/matchmaker/history?order=asc` 依序為 `h1`（仍為雲端原內容）、`h2`、`h3`
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「雲端已有資料時附加略過同名或已存在 id 的參賽者與重複歷史，其餘依備份順序接在後面」

#### Scenario: 附加 API：附加不改動回合、分槽、獨立計分板、版本下限與守衛表

- **GIVEN** 本人雲端有回合、`m1` 的分槽、獨立計分板與版本下限列
- **WHEN** 附加一位新參賽者與一筆新歷史
- **THEN** 回 200；`matchmaker_round`、`matchmaker_match_slots`、`scoreboard_current`、`sync_version_floors` 的本人列與附加前逐列相同；`sync_batch_guards` 沒有本人的列
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「附加不改動回合、分槽、獨立計分板、版本下限與整批守衛表」

#### Scenario: 附加 API：同一份備份附加兩次

- **GIVEN** 雲端已有一位參賽者
- **WHEN** 以同一份含 2 位新參賽者與 2 筆新歷史的請求連續附加兩次
- **THEN** 第一次 `added` 為 2 與 2；第二次為 `{ players: { added: 0, skipped: 2 }, history: { added: 0, skipped: 2 } }`；`matchmaker_players` 為 3 列、`matchmaker_history` 為 2 列
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「同一份備份附加兩次時第二次全部略過且不產生重複」

#### Scenario: 附加 API：備份內同名的參賽者只新增第一位

- **GIVEN** 雲端名單只有「甲」
- **WHEN** 附加 `x1`「戊」、`x2`「戊」、`x3`「己」
- **THEN** `appended.players` 為 `{ added: 2, skipped: 1 }`；新增的「戊」為 `x1`，`x2` 不存在
- **AND** 同名比對區分大小寫、全半形與中間空白：另一位使用者雲端有 `Ann`，附加 `ann` → `added` 1、`skipped` 0（兩位並存）；再一位使用者雲端有 `Ann`，附加 `Ａnn`、`A nn` → `added` 2、`skipped` 0
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「備份內同名的參賽者只新增第一位」

#### Scenario: 附加 API：附加的歷史中因同名而略過的參賽者 id 改寫為雲端那位的 id

- **GIVEN** 本人雲端名單依序為 `c1`「甲」、`c5`「甲」（同名的第二位）
- **WHEN** 附加參賽者 `b1`「甲」、`b2`「丙」、`b9`「丙」；歷史 `r1`（單打：teamA `[b1]`、teamB `[b2]`）與 `r2`（雙打：teamA `[b1, b9]`、teamB `[z1, b2]`，`z1` 不在備份名單）
- **THEN** `appended.players` 為 `{ added: 1, skipped: 2 }`（新增 `b2`）；讀回的 `r1` teamA 為 `[c1]`、teamB 為 `[b2]`；`r2` teamA 為 `[c1, b2]`、teamB 為 `[z1, b2]`；
  每位球員的 `name`、`ratingBefore`、`ratingAfter` 與陣列順序不變，兩筆歷史除上述 id 外與請求深度相等（含 `doublesComposition`）
- **AND** 再加入 `r3`（teamA `[z2, z3]`、teamB `[b1, b9]`）時，讀回的 `r3` teamB 為 `[c1, b2]`、teamA 不變（`[z2, z3]`），且除 id 外與請求深度相等：對手方的 id 同樣改寫
- **AND** 規則 ①（備份參賽者的 id 已在雲端名單時，歷史中的該 id 不變）：另一位使用者雲端有 `c1`「甲」、`c5`「甲」，附加參賽者 `c5`「甲」與引用 `c5`、`c1` 的歷史 → `players` `{ added: 0, skipped: 1 }`、`history` `{ added: 1, skipped: 0 }`，讀回的歷史 teamA 仍為 `c5`、teamB 為 `c1`，且與請求深度相等
- **AND** 讀回的三筆歷史（`r1`～`r3`）中不再出現 `b1`、`b9`（`player-stats` 以球員 id 為統計鍵，故 `c1` 的出場會包含這三場；統計頁的端到端證據見 `data-transfer`「登入資料工具：雲端已有資料時以 JSON 備份附加參賽者與歷史」）
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「附加的歷史中因同名而略過的參賽者 id 改寫為雲端同名者的 id，其餘欄位不變」

#### Scenario: 附加 API：附加的參賽者與歷史版本

- **GIVEN** 本人的參賽者 `p1` 更新到 version 3 後呼叫重置（版本下限為 3），再以 `version: 0` PUT 一位參賽者 `p2`「甲」（version 4）
- **WHEN** 附加參賽者 `p1`「乙」與一筆歷史
- **THEN** 附加的 `p1` version 為 4（下限加一，大於重置前的 3），「甲」仍為 version 4；附加的歷史 version 為 1；以 `version: 3` PUT `p1` 回 409
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「附加的參賽者版本為版本下限加一，附加的歷史版本為 1」

#### Scenario: 附加 API：附加只寫入本人且不受他人資料影響

- **GIVEN** 使用者 A 有參賽者「甲」（id `s1`）、另兩位參賽者（`sort_order` 最大值為 2）與歷史 `h1`；B 的雲端只有一位「乙」（`sort_order` 最大值為 0）
- **WHEN** B 附加參賽者 `s1`「甲」與歷史 `h1`
- **THEN** B 回 200 且 `added` 為 1 與 1；A 的各表逐列不變；B 新增者的 `sort_order` 只取 B 自己的最大值加 1（A 的最大值較大，使用全域最大值會得到不同序號）
- **AND** A2／B2 情境：A2 先有 `a1`「甲」，B2 雲端有 `cb2`「甲」；B2 附加參賽者 `b1`「甲」、`a1`「甲」與引用兩者的歷史（teamA `[b1]`、teamB `[a1]`）→ `players` `{ added: 0, skipped: 2 }`、`history` `{ added: 1, skipped: 0 }`，讀回的 teamA、teamB 皆為 `cb2`（`b1` 不得對應到 A2 的 `a1`，`a1` 在 B2 雲端沒有故依同名改寫）；A2 的各表逐列不變
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「B 的附加不受 A 的資料影響且不改動 A」

#### Scenario: 附加 API：不合法的附加請求

- **WHEN** 分別送出：參賽者 id 為空字串、參賽者 id 重複、歷史 `matchId` 重複、兩段皆空、一位 `rating` 為 99 的參賽者
- **THEN** 五者皆回 `400 { "error": "INVALID_BODY" }`；該使用者在 `USER_DATA_TABLES` 每張表的列與送出前相同
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「空字串或重複的參賽者 id、重複的歷史 matchId 或兩段皆空的附加請求回 400 且不寫入」

#### Scenario: 附加 API：超過筆數或單段上限時回 413 且不送出 batch

- **GIVEN** 一個 `batch` 被呼叫即計數並拋錯的 D1 替身（`prepare` 委派給真實 D1）；另以真實 D1 準備恰為上限的請求
- **WHEN** 分別送出：501 位參賽者；歷史段經 `serializeAppendSegments` 後多 1 位元組；歷史段恰為 1,900,000 位元組（真實 D1）
- **THEN** 前兩者回 `413 { "error": "PAYLOAD_TOO_LARGE" }` 且替身的 `batch` 被呼叫 0 次；恰為上限者回 200 且歷史已寫入
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「附加的參賽者超過 500 位或單段參數超過上限時回 413 PAYLOAD_TOO_LARGE 且不呼叫 D1 batch」

#### Scenario: 附加 API：請求 body 超過上限時回 413 且不寫入

- **WHEN** 送出一份 schema 合法、但另含約 10MB 未知欄位而使 body 超過 10,000,000 位元組的附加請求
- **THEN** 回 `413 { "error": "PAYLOAD_TOO_LARGE" }`；該使用者在 `USER_DATA_TABLES` 每張表的列與送出前相同
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「請求 body 超過附加上限時回 413 PAYLOAD_TOO_LARGE 且雲端不寫入」

#### Scenario: 附加 API：預期帳號與 session 不符時回 401 且雲端不寫入

- **GIVEN** 使用者 A、B 皆已登入，B 的雲端有一位參賽者
- **WHEN** 以 B 的 cookie 分別帶 `X-Expected-User-Id: <A 的 id>`、不帶該標頭、帶空字串，送出一份合法的附加請求
- **THEN** 三者皆回 `401 { "error": "ACCOUNT_MISMATCH" }`；A 與 B 在 `USER_DATA_TABLES` 每張表的列與送出前相同
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「預期帳號缺少或與 session 不符時附加回 401 ACCOUNT_MISMATCH 且雲端不寫入」

#### Scenario: 附加 API：大量資料以單一 batch 的固定兩條陳述式附加

- **GIVEN** 一個記錄 `batch()` 呼叫並委派給真實 D1 的替身；雲端已有一位參賽者
- **WHEN** 附加 300 位參賽者與 2,000 筆歷史
- **THEN** 回 200 且 `added` 為 300 與 2,000；`batch()` 只被呼叫一次且含 2 條陳述式；兩表的列與 `match_id` 依陣列順序
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「附加以單一 D1 batch 的固定兩條陳述式寫入 300 位參賽者與 2000 筆歷史」

#### Scenario: 附加 API：batch 錯誤回 500 而非 409

- **GIVEN** 一個 `batch` 一律拋出一般錯誤的 D1 替身
- **WHEN** 送出一份合法且未超過上限的附加請求
- **THEN** 回 500
- **驗收**：`hono-pickball/test/local-import-append.test.ts`，it 名稱「batch 拋出錯誤時附加回 500」

#### Scenario: 附加 API：守衛樣本表含附加端點

- **WHEN** 執行預期帳號守衛的列舉測試
- **THEN** `app.routes` 列舉出的使用者資料路由含 `POST /api/import/append`，與樣本表一致（共 16 條）；該樣本在帳號不符、缺少或空白標頭時回 `401 ACCOUNT_MISMATCH` 且資料不變
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`（樣本表補 `POST /api/import/append`，長度斷言改為 16），it 名稱「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」「缺少或空白的預期帳號標頭使使用者資料路由回 401 ACCOUNT_MISMATCH 且資料不變」「列舉出的使用者資料路由恰與守衛樣本表一致」

#### Scenario: 附加 API：共用的附加請求與回應 schema

- **WHEN** 以 `AppendImportRequestSchema` 解析：參賽者 id 為空字串、參賽者 id 重複、歷史 `matchId` 重複、兩段皆空、只有歷史、只有參賽者、帶 `currentRound` 的合法請求；以 `AppendImportResponseSchema` 解析缺欄位、負數、小數與合法回應
- **THEN** 前四者失敗；只有歷史、只有參賽者通過；帶 `currentRound` 者通過且解析結果不含 `currentRound`；回應只有合法者通過
- **驗收**：`packages/pickball-core/test/api/import.test.ts`，it 名稱「AppendImportRequestSchema 拒絕空字串或重複的參賽者 id、重複的歷史 matchId 與兩段皆空」「AppendImportResponseSchema 只接受新增與略過筆數的固定形狀」

#### Scenario: 附加 API：共用的附加參數形狀

- **WHEN** 以參賽者依序為 `x1`「戊」、`x2`「己」、`x3`「戊」與兩筆歷史的請求呼叫 `serializeAppendSegments`
- **THEN** 參賽者段等於 `JSON.stringify([{ id: "x1", data: <x1> }, { id: "x2", data: <x2> }])`；參賽者對照段等於 `JSON.stringify([{ id: "x1", name: "戊" }, { id: "x2", name: "己" }, { id: "x3", name: "戊" }])`；歷史段等於以同一歷史陣列呼叫 `serializeImportSegments` 所得的歷史段
- **驗收**：`packages/pickball-core/test/api/import-limits.test.ts`，it 名稱「serializeAppendSegments 同名只保留第一位參賽者，對照段含全部參賽者，歷史段與整份匯入的歷史段相同」

#### Scenario: 附加 API：共用的附加上限判定

- **WHEN** 以 `checkAppendLimits` 判定：參賽者段、參賽者對照段、歷史段各自恰為 1,900,000 位元組與各自多 1 位元組；參賽者恰 500 位與 501 位（其中有同名，去重後少於 500 位）；參賽者段與歷史段各約 1,200,000 位元組（加總超過上限）
- **THEN** 恰為上限、500 位與各段各自未超過者 `ok` 為 true 且 `segments` 等於 `serializeAppendSegments` 的輸出；任一段多 1 位元組或 501 位者 `ok` 為 false
- **驗收**：`packages/pickball-core/test/api/import-limits.test.ts`，it 名稱「checkAppendLimits 三段各自恰為上限時通過，多一位元組或超過 500 位參賽者即不通過」

### Requirement: 英文語系的同步提示與本機備援提示

英文語系下，`SyncStatusNotice` 與 `LocalFallbackBanner` SHALL 以 `messages/en.json` 的同一組 key（`sync`、`localFallback` namespace）呈現英文文案，可見文字 SHALL NOT 含中日韓字元。`sync` 登記於 `CLIENT_NAMESPACES.matchmaker` 與 `scoreboard`，`localFallback` 登記於 `shell`。顯示規則、`role`、按鈕位置與 `data-sync-status` 與中文版相同。英文值：`loading`「Loading cloud data…」、`loadFailed`「Couldn't load cloud data. Please refresh the page.」、`dataPending`「Loading data…」、`localFallbackAction`「Use data on this device for now」，其餘依 `messages/en.json`。

#### Scenario: 英文語系的同步提示與按鈕

- **GIVEN** 測試語系設為 `en`，`chooseLocalFallback` 被替換為假函式
- **WHEN** 依序以 `loading`、`pending`、`unavailable` 渲染 `SyncStatusNotice`
- **THEN** `role="status"` 依序為「Loading cloud data…」「Loading data…」「Couldn't load cloud data. Please refresh the page.」；`unavailable` 時存在名稱為「Use data on this device for now」的按鈕
- **驗收**：`nextjs-pickball/components/sync/SyncStatusNotice.en.test.tsx`，it 名稱「英文語系的同步提示與先用這台裝置的資料按鈕為英文」

#### Scenario: 英文語系的本機備援提示

- **GIVEN** 測試語系設為 `en`；`useSession` 回傳本機備援快照
- **WHEN** 渲染 `LocalFallbackBanner`
- **THEN** `role="status"` 的文字等於 `messages/en.json` 的 `localFallback.notice`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/sync/LocalFallbackBanner.en.test.tsx`，it 名稱「英文語系的本機備援提示為英文」

#### Scenario: 英文語系在 JavaScript 載入前的等待中提示

- **GIVEN** 前後端 dev server 皆已啟動，停用 JavaScript
- **WHEN** 開啟 `/en/matchmaker` 與 `/en/scoreboard`
- **THEN** 兩頁都有 `[data-sync-status="pending"]` 元素，且可見文字「Loading data…」
- **驗收**：`nextjs-pickball/tests/e2e/i18n/sync.spec.ts`，test 名稱「英文語系在 JavaScript 載入前的等待中提示為英文」

#### Scenario: 英文語系在 session 無法確認時的提示與本機備援

- **GIVEN** 訪客；以 `addInitScript` 寫入上次登入提示；`/api/session` 一律回 500
- **WHEN** 開啟 `/en/matchmaker/players`，等到提示出現後按下「Use data on this device for now」
- **THEN** 按下前 `main[data-sync-status="unavailable"]` 內 `role="status"` 為「Couldn't load cloud data. Please refresh the page.」；按下後頁面可見 `localFallback.notice` 的英文文案
- **驗收**：`nextjs-pickball/tests/e2e/i18n/sync.spec.ts`，test 名稱「英文語系在 session 無法確認時的提示、按鈕與本機備援提示為英文」

### Requirement: 錯誤回應附帶核心錯誤碼

使用者資料 API 的錯誤回應 body SHALL 維持以 `error`（`API_ERROR_CODES` 之一）表示傳輸層類別。失敗源自核心純函式的失敗結果時，body MUST 另帶 `code`，值為該結果的 `errorCode`（見 `pickball-core`「核心錯誤帶穩定錯誤碼」）；其他錯誤（版本不符、整批守衛、schema 不符、授權、body 上限）SHALL NOT 帶 `code`。錯誤回應 SHALL NOT 含給人讀的文字。目前適用的端點只有 `POST /api/matchmaker/round/matches/:matchId/score`；`@pickball/core/api/errors` 的 `ApiErrorBody` MUST 以可選欄位 `code?: CoreErrorCode` 表達。HTTP 狀態碼與 `error` 的值不因本 Requirement 改變。

#### Scenario: 送出比分的核心失敗回應帶錯誤碼

- **GIVEN** 已登入且雲端回合 version 為 3，`m1` 為未完成場次、`m2` 為已完成場次
- **WHEN** 以 `roundVersion: 3` 依序送出：`m1` 比分 `""`／`"7"`、`"abc"`／`"7"`、`"-1"`／`"7"`、`"5"`／`"5"`，`nope` 比分 `"11"`／`"7"`，`m2` 比分 `"11"`／`"7"`
- **THEN** 狀態依序為 400、400、400、400、409、409；body 依序為 `{ error: "INVALID_BODY", code: "score.emptyField" }`、`{ error: "INVALID_BODY", code: "score.invalidNumber" }`、`{ error: "INVALID_BODY", code: "score.negativeScore" }`、`{ error: "INVALID_BODY", code: "score.tie" }`、`{ error: "VERSION_CONFLICT", code: "score.matchNotFound" }`、`{ error: "VERSION_CONFLICT", code: "score.alreadyCompleted" }`；資料皆不變
- **驗收**：`hono-pickball/test/matchmaker-score.test.ts`，it 名稱「送出比分的格式錯誤回 400、場次不存在或已完成回 409，且皆不寫入」

#### Scenario: 評分失敗的回應帶錯誤碼

- **GIVEN** 雲端回合的 `m1` 有一位球員已不在雲端名單
- **WHEN** 以正確的 `roundVersion` 對 `m1` 送出合法比分
- **THEN** 回 409，body 為 `{ error: "VERSION_CONFLICT", code: "score.scoringFailed" }`，資料不變
- **驗收**：`hono-pickball/test/matchmaker-score-error-code.test.ts`，it 名稱「評分失敗時 409 回應帶 score.scoringFailed」

#### Scenario: 非核心造成的錯誤不帶錯誤碼

- **WHEN** 對送出比分端點分別以不符的 `roundVersion`、不符 schema 的 body（`roundVersion: 0`）送出
- **THEN** 前者回 409 且 body 恰為 `{ error: "VERSION_CONFLICT" }`，後者回 400 且 body 恰為 `{ error: "INVALID_BODY" }`，兩者皆沒有 `code` 鍵
- **驗收**：`hono-pickball/test/matchmaker-score-error-code.test.ts`，it 名稱「版本不符與 schema 不符的錯誤回應不帶 code」

### Requirement: 開新球聚端點納入預期帳號守衛與版本下限

`POST /api/matchmaker/new-session` 是使用者資料路由，MUST 受 `requireExpectedUser` 保護；`hono-pickball/test/expected-user-guard.test.ts` 的樣本表 MUST 補此端點，列舉出的使用者資料路由由 16 條變為 17 條。此端點刪除回合與分槽，屬「刪除後重建的使用者資料版本不得重複」的刪除路徑：版本下限 MUST 在同一個 batch、刪除之前提高。開新球聚之後，以舊版本寫入回合、分槽或參賽者 MUST 回 409；以版本 0 重建的回合，版本 MUST 大於開新球聚前。

#### Scenario: 守衛樣本表含開新球聚端點

- **WHEN** 以 `app.routes` 列舉使用者資料路由並與樣本表比對
- **THEN** 列舉結果含 `POST /api/matchmaker/new-session`，與樣本表的鍵完全一致，共 17 條
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「列舉出的使用者資料路由恰與守衛樣本表一致」

#### Scenario: 開新球聚端點在預期帳號不符時回 401 且資料不變

- **GIVEN** A 已登入，A、B 各有名單、回合與分槽
- **WHEN** 以 A 的 session、`X-Expected-User-Id` 為 B 呼叫 `POST /api/matchmaker/new-session`
- **THEN** 回 `401 { "error": "ACCOUNT_MISMATCH" }`；A、B 的資料皆不變
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」

#### Scenario: 開新球聚後持舊版本的寫入回 409

- **GIVEN** 使用者有回合 R1（version v）、分槽 S（version s）、參賽者 P（version p）
- **WHEN** 呼叫 `POST /api/matchmaker/new-session`，再以 version v PUT 回合、以 version s PUT 分槽 S、以 version p PUT 參賽者 P，最後以 version 0 PUT 新回合 R2
- **THEN** 三個舊版本寫入皆回 `409`；R2 的 version 大於 v
- **驗收**：`hono-pickball/test/matchmaker-new-session.test.ts`，it 名稱「開新球聚後持舊版本的回合、分槽與參賽者寫入皆回 409，重建的回合版本大於開新球聚前」

### Requirement: 看板分享端點納入預期帳號守衛，公開看板端點不屬使用者資料路由

`GET`、`POST`、`DELETE /api/matchmaker/live-share` 是使用者資料路由，MUST 受 `requireExpectedUser` 保護；`hono-pickball/test/expected-user-guard.test.ts` 的樣本表 MUST 補這三條（測試帳號預先各有一列分享，使被放行的請求能改變或回傳資料），列舉出的使用者資料路由由 17 條變為 20 條。`POST /api/live-board` 不需登入、以分享碼而非 `c.var.user.id` 決定讀取對象，是「使用者資料 API 的路由、授權與停用閘門」與「使用者資料請求的預期帳號守衛」的唯一例外：MUST 列入該測試的非使用者資料路徑，且只能讀取、SHALL NOT 寫入任何資料表。

#### Scenario: 守衛樣本表含看板分享端點且不含公開看板端點

- **WHEN** 以 `app.routes` 列舉使用者資料路由並與樣本表比對
- **THEN** 列舉結果含 `GET`、`POST`、`DELETE /api/matchmaker/live-share`，不含 `POST /api/live-board`，與樣本表的鍵完全一致，共 20 條
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「列舉出的使用者資料路由恰與守衛樣本表一致」

#### Scenario: 看板分享端點在預期帳號不符時回 401 且資料不變

- **GIVEN** A、B 皆已登入，各有名單、回合、分槽與一列分享
- **WHEN** 以 B 的 session、`X-Expected-User-Id` 為 A（及其他不符的值）呼叫三個分享端點
- **THEN** 皆回 `401 { "error": "ACCOUNT_MISMATCH" }`；`USER_DATA_TABLES`（含 `matchmaker_live_shares`）中 A、B 的列皆不變
- **驗收**：`hono-pickball/test/expected-user-guard.test.ts`，it 名稱「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」
