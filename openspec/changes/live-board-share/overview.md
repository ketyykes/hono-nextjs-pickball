# Overview: live-board-share

## Scope

讓已登入的主持人產生一條 12 小時有效、可撤銷的分享連結；球員不必登入，用手機開啟就能看到本輪各場地對戰、休息名單、下一輪預估與已完成比分，畫面約每 10 秒自動更新。看板任何地方都不出現強度分數。

- **規模：large**。影響 6 個 capability（新增 `live-board`，修改 `match-stage`、`user-data-sync`、`backend-database`、`i18n`、`dev-workflow`），tasks 超過 20 項，跨核心、後端、前端三個 workspace，且有 D1 migration。
- **前端需求：有**。新增看板頁，對戰頁新增分享入口與對話框。
- **資料庫結構：有**。新表 `matchmaker_live_shares`。
- **資料遷移：無**。只建新表，不搬移或轉換既有資料。
- **跨元件流程：有**。主持人建立分享、球員輪詢與撤銷，跨瀏覽器、Next.js 轉發層、Hono、D1 四方，且有輪詢與時序。

## What Changes

- 核心：白名單輸出 schema 與投影純函式；下一輪預估依實際排序分層。
- 後端：新表、三個主持人端點（守衛樣本 17 → 20）、一個不需登入的公開端點（統一 404、三個回應標頭）。
- 前端：靜態看板頁 `/live#<分享碼>`（noindex）、輪詢與退避、唯讀元件、對戰頁分享入口（只在雲端模式）。
- 相依：`uqr@0.1.3`（待使用者核准）。
- 文件：README 遠端 migration 與 curl 驗收。

下圖對照變更前後「球員怎麼看到本輪對戰」。

```
=== Before ===
 host phone (signed in)                players
 +------------------------+            ( no access )
 | /matchmaker            |  shout ->  stand around the host's screen
 | courts, ratings, rest  |
 +------------------------+

=== After ===
 host phone (signed in)                player phones (no sign-in)
 +------------------------+   link /   +---------------------------+
 | /matchmaker            |   QR code  | /live#<token>             |
 | [Share live board]  ---+----------->| round, courts, resting,   |
 |   create / stop        |            | next-round estimate,      |
 +------------------------+            | finished scores, NO rating|
                                       | polls every 10 s          |
                                       +---------------------------+
```

## UI Mockups

主持人端：對戰頁新增按鈕與分享對話框。只在雲端模式出現，訪客的畫面不變。

```
=== State 0: guest or auth disabled (unchanged) ===
+--------------------------------------------------------------+
| Matches                                                      |
| [Export JPG] [Print]                                         |
| ( no share button rendered )                                 |
+--------------------------------------------------------------+

=== State 1: signed in (remote mode) ===
+--------------------------------------------------------------+
| Matches                                                      |
| [Export JPG] [Print]                                         |
| [Share live board]                     <- no request on load |
+--------------------------------------------------------------+
        |
        v  click -> GET /api/matchmaker/live-share
=== State 2: not shared yet (privacy notice first) ===
+------------------------------------------------------+
| Share live board                                 [x] |
| Players can open the link on their phones ...        |
| +--------------------------------------------------+ |
| | Before you create a link                         | |
| | Anyone with the link can see names, colors,      | |
| | matches, resting list, estimate, finished        | |
| | scores - but not ratings. Expires in 12 h.       | |
| +--------------------------------------------------+ |
|                        [Cancel]  [Create link]       |
+------------------------------------------------------+
        |
        v  POST /api/matchmaker/live-share
=== State 3: shared (token cached in this tab) ===
+------------------------------------------------------+
| Share live board                                 [x] |
| Board link                                           |
| [https://.../live#Xq3...k9A ] [Copy link]            |
|   +-----------+                                      |
|   | QR code   |   Valid until 22:40                  |
|   |  ######   |   (about 11 h 59 min left)           |
|   +-----------+                                      |
| [Generate new link]  old link stops working          |
| [Stop sharing]                                       |
+------------------------------------------------------+
        |
        v  [Stop sharing]
=== State 4: confirm stop ===
+--------------------------------------------+
| Stop sharing the live board?               |
| Everyone with the link will see that it    |
| no longer works.                           |
|                     [Cancel] [Stop sharing]|
+--------------------------------------------+
        |  confirm -> DELETE -> back to State 2

=== State 5: shared, but token not in this tab ===
+------------------------------------------------------+
| A link is active until 22:40. It's only shown in     |
| the tab that created it. Generate a new one to show  |
| it here (the old link will stop working).            |
| [Generate new link]  [Stop sharing]                  |
+------------------------------------------------------+
```

球員端：看板頁 `/live#<分享碼>`，沿用全站 navbar。

```
=== State A: board ===
+--------------------------------------+
| Live Board                           |
| Refreshes every 10 s. No sign-in.    |
| Round 3              Updated 21:05:12|
| +----------------------------------+ |
| | Court 1          Completed 11 : 7| |
| | Team 1 (Win)  [Amy ] [Ben ]      | |
| | Team 2        [Cat ] [Dan ]      | |
| +----------------------------------+ |
| +----------------------------------+ |
| | Court 2          In progress     | |
| | Team 1        [Eve ] [Fay ]      | |
| | Team 2        [Gus ] [Left rost.]| |
| +----------------------------------+ |
| Resting this round: [Hal]            |
| Next-round estimate (estimate)       |
|   Up next:        Hal, Ivy           |
|   May play:       Amy, Cat, Eve      |
|   Likely resting: Ben, Dan           |
+--------------------------------------+

=== State B: no round yet ===
| The host hasn't generated a round yet|
| Next-round estimate: available after |
| the host generates a round           |

=== State C: fetch failed (keeps last board) ===
| ! Can't refresh right now. Retrying. |
| ( last board stays visible )         |

=== State D: unavailable (no token, expired, stopped) ===
+--------------------------------------+
| This board link isn't available      |
| Ask the host for a new link.         |
+--------------------------------------+
```

## Data Model

新表只與 `user` 有一對一關聯；既有表不變。

```
=== Before ===
+-- user --+
| id PK    |
| (...)    |
+----------+

=== After ===
+-- user --+            +-- matchmaker_live_shares ----------+
| id PK    | 1 ---- 0..1| user_id     text PK FK -> user.id  |
| (...)    |            |             on delete cascade      |
+----------+            | token_hash  text NOT NULL UNIQUE   |
                        | version     integer NOT NULL       |
                        | created_at  timestamp_ms NOT NULL  |
                        | expires_at  timestamp_ms NOT NULL  |
                        | updated_at  timestamp_ms NOT NULL  |
                        +------------------------------------+
  create = upsert (new hash, version + 1)
  revoke = DELETE row
  listed in USER_DATA_TABLES (E2E cleanup)
```

## Architecture

元件與資料流。核心套件是前後端唯一共用的契約。

```
 nextjs-pickball (Worker)                 hono-pickball (Worker)
 +-----------------------------+          +------------------------------+
 | /matchmaker                 |          | matchmaker sub-app           |
 |  LiveShareSection ----------+--/api--->|  localAuth, requireSession,  |
 |   share-api (requestJson,   |  proxy   |  requireExpectedUser         |
 |   X-Expected-User-Id)       |          |  GET/POST/DELETE /live-share |
 |   share-cache (session-     |          |   share-repository --------+ |
 |   Storage), qr (uqr)        |          |                            | |
 |                             |          | /api/live-board (public)   | |
 | /live#token  (static, ●)    |          |  isAuthEnabled -> 404      | |
 |  LiveBoardClient            |          |  parse/limit   -> 404      | |
 |   share-url (fragment)      |          |  board-reader (1 batch) ---+ |
 |   poller (10s, backoff)     |          |  projectLiveBoard          | |
 |   board-api (credentials:   |--/api--->|  no-store/noindex/no-ref   | |
 |   omit) -> LiveBoardView    |  proxy   +----------------------------+-+
 +-----------------------------+                                       |
                                                                       v
 +-----------------------------------+                  +-----------------+
 | @pickball/core                    |                  | D1              |
 |  api/live-board (strict schemas)  |<- both workers   |  live_shares    |
 |  matchmaker/live-board (project)  |                  |  round, players |
 +-----------------------------------+                  +-----------------+
```

## Sequence Diagram

建立、輪詢、新一輪、撤銷的關鍵路徑與失敗分支。

```
 Host page        Hono (auth)         D1           Viewer page     Hono (public)
    |                  |               |                |                |
    |-- POST live-share ->|            |                |                |
    |                  |-- upsert hash ->|              |                |
    |<- {token,expires}-|               |                |                |
    | cache in sessionStorage           |                |                |
    |  ~~~ link / QR ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~>|                |
    |                  |               |  read #token    |                |
    |                  |               |                |-- POST {token} ->|
    |                  |               |<-- 1 batch: share+round+players -|
    |                  |               |                |<- 200 {board} --|
    |                  |               |       every 10 s (visible only)  |
    |-- generate round (existing PUT round) ->|          |                |
    |                  |               |                |-- POST {token} ->|
    |                  |               |                |<- 200 round N+1-|
    |-- DELETE live-share ->|          |                |                |
    |                  |-- delete row ->|               |                |
    |                  |               |                |-- POST {token} ->|
    |                  |               |                |<- 404 UNAVAIL. -|
    |                  |               |                | stop polling   |
    |                  |               |                |                |
  failure branches:                                                      |
    network / 500  -> viewer keeps last board, retries 20 / 40 / 60 s    |
    page hidden    -> no requests until visible, then fetch at once      |
    auth disabled / bad body / bad token -> same 404, D1 untouched       |
```

## Task Tree

tasks.md 的依賴樹。§8 只在 QR 相依核准後執行。

```
§1 align & baseline (leader)
├── §2 A core schemas + projection
│   ├── §4 C token + host endpoints  (also needs §3)
│   │   └── §5 D public endpoint
│   └── §6 E frontend data layer
│       ├── §7 F live page
│       └── §8 G QR dependency (only if D8 approved)
├── §3 B table + migration (settings layer)
│
§9 H host share UI          <- §4, §7, (§8)
§10 I E2E specs (not run)   <- §5, §7, §9
§11 J docs                  <- §5, §9
§12 acceptance              <- §10, §11
    ├── 12.1-12.5 leader: tsc, lint, unit counts, build, validate
    └── 12.6-12.9 coordinator: E2E gate, preview, verify, archive
```

## Cross-Cutting Impact

| 模組 | 新增 | 修改 | 備註 |
|---|---|---|---|
| `packages/pickball-core/src/api` | `live-board.ts` | `user-data-tables.ts` | strict schema、統一錯誤碼不進 `API_ERROR_CODES` |
| `packages/pickball-core/src/matchmaker` | `live-board.ts` | — | 只讀 `candidates.ts` 的排序與 `countPlaying` |
| `hono-pickball/src/db`、`drizzle/` | migration（工具產生） | `schema.ts` | 遠端由使用者套用 |
| `hono-pickball/src/live-board` | `token.ts`、`share-repository.ts`、`board-reader.ts` | — | |
| `hono-pickball/src/routes` | `live-board.ts` | `matchmaker.ts` | 公開路由不掛 `localAuth` |
| `hono-pickball/src/index.ts` | — | 掛載一行 | |
| `nextjs-pickball/app/[locale]/live` | `page.tsx` | — | ●、noindex、no-referrer |
| `nextjs-pickball/app/[locale]/matchmaker/page.tsx` | — | 掛載分享入口 | 訪客 DOM 不變 |
| `nextjs-pickball/components/live-board` | `LiveBoardView`、`LiveBoardClient` | — | 不重用含強度的元件 |
| `nextjs-pickball/components/matchmaker` | `LiveShareSection`、`LiveShareQr` | — | |
| `nextjs-pickball/lib/live-board` | 7 個模組 | — | 不匯入 next-intl、React |
| `nextjs-pickball/i18n` | — | `client-namespaces.ts`、`page-metadata.ts` | 範圍 7 → 8 |
| `nextjs-pickball/messages` | `liveBoard` | `matchStage.liveShare` | 兩語系同 key |
| 既有測試 | — | `module-boundary`、`expected-user-guard`、`layout.metadata` | 其他不改即綠 |
| 設定 | — | `package.json`、lockfile（僅 D8 核准） | `wrangler.jsonc`、中間件、playwright 設定不改 |
| 文件 | — | README、三份 `CLAUDE.md` | 術語表於封存時追加 |
