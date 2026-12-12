# Proposal: session-rest-baseline

## Why

`restCount`（休息次數）會跨球聚累積，沒有歸零的入口。候選排序是「`restCount` 多者優先、同次數時強度高者優先」（`packages/pickball-core/src/matchmaker/candidates.ts`），新參賽者從 0 起算、暫停後恢復出場者保留舊值。結果是新來的人與剛恢復出場的人要等很多輪才輪得到上場。這是使用者 2026-12-10 選入本批的 P5（`session-ops-runbook-p1-p7.md`），裁決 D1 定了兩條規則：

1. 提供「開新球聚」，把所有人的休息次數歸零。
2. 恢復出場或中途新增的人，休息次數從「其他出場中參賽者的最小值」起算。

### 模擬結果

propose 前以 `simulation/simulate.mjs` 直接載入 `@pickball/core` 的 `createRound`／`submitScore` 實跑。設定為 12 人、雙打 2 場，每輪 8 人上場；比分固定（平均強度高的一隊 11:7 勝）。

**情境①：9 位老手＋3 位新人（強度 2.5／3.5／4.5）**

| 起始狀態 | 規則 | 新人首次上場 | 前 12 輪上場數（新人 vs 老手） |
|---|---|---|---|
| 老手 `restCount` 皆為 30 | 現行 | 第 36 輪（先休 35 輪） | 0／0／0 vs 10～12 |
| 老手皆為 30 | 只套用新增基準 | 第 3／1／1 輪 | 8／8／9 vs 7～9 |
| 老手皆為 30 | 開新球聚（全員歸零） | 第 3／1／1 輪 | 8／8／9 vs 7～9 |
| 老手 20～40 不等 | 現行 | 第 35／33／33 輪 | 0／0／0 vs 6～12 |
| 老手 20～40 不等 | 只套用新增基準 | 第 8／6／4 輪 | 3／2／4 vs 2～12 |
| 老手 20～40 不等 | 開新球聚 | 第 3／1／1 輪 | 8／8／9 vs 7～9 |

**情境②：新球聚 12 人出場＋R 暫停，R 在第 N 輪後恢復出場**

表中數字為恢復後第幾輪首次上場；括號內是恢復後 13 輪的上場數，格式為「R（其他人範圍）」。

| N | R 強度 | 現行 | 新規則 |
|---|---|---|---|
| 4 | 2.2／3.5／4.8 | 5／4／4 | 5／4／4（最小值為 0，規則不起作用） |
| 8 | 2.2 | 7（5，其他人 7～9） | 4（7，其他人 7～9） |
| 8 | 3.5／4.8 | 6／6（5） | 1／1（8） |
| 12 | 2.2 | 9（4） | 4（7） |
| 12 | 3.5／4.8 | 8／8（4） | 4／3（8） |

**情境③：P12 第 4 輪後暫停、第 6 輪後恢復（本人 2，其他人最小值 0）**

- 現行規則與 `max` 規則：維持 2，立即上場。
- 若改為直接取最小值（設為 0）：P12 先休 4 輪才上場。

因此基準採**只升不降**。

**情境④：第 N 輪後新增 X**

表中數字為 X 第幾輪首次上場，格式為「現行 → 新規則」。

| N | X 強度 2.2 | X 強度 4.8 |
|---|---|---|
| 4 | 5 → 5 | 4 → 4 |
| 8 | 7 → 4 | 6 → 1 |
| 12 | 9 → 4 | 8 → 3 |

### 結論

- 單靠「最小值基準」在老手次數不一時仍不夠：情境① 第 5 列新人仍要等 4～8 輪。
- 「開新球聚」才能讓新一次球聚的起點真正公平。兩者都需要。
- 剩下 3～4 輪的等待，來自既有的「休息結算晚一輪」：第 N 輪選人看不到第 N-1 輪的休息，同一組人連休兩輪（情境⑤）。這屬於結算時機問題，本 change 不處理，列入 design Open Questions。

## What Changes

- **開新球聚**
  - 對戰頁新增「開新球聚」按鈕，按下後以確認框二次確認。
  - 確認後清除：
    - 目前回合，含計時與重複迴避依據。
    - 所有場次的計分板分槽。
  - **所有**參賽者（含暫停出場者）的 `restCount` 歸零。
  - 保留不變：
    - `rating`、`gamesPlayed`、`isActive`。
    - 歷史紀錄。
    - 獨立計分板（`scoreboard:current:v1`）。
    - 設定區的本輪設定（對戰方式、場地數、目標分數、計分方式、計時長度）。這只保留在目前頁面，未持久化。
  - 沒有回合、且所有人 `restCount` 皆為 0 時，按鈕停用並顯示說明。
- **休息次數基準**（只升不降）
  - 恢復出場時，`restCount` 設為 `max(本人目前值, 其他出場中參賽者 restCount 的最小值)`。
  - 新增參賽者時，`restCount` 設為出場中參賽者 `restCount` 的最小值。
  - 沒有出場中參賽者時，新增為 0，恢復出場保留本人的值。
  - 沒有「球聚進行中」的狀態概念，任何時刻都套用同一規則。
  - CSV 匯入的新參賽者經 `addPlayer` 建立，同樣套用此規則。
  - 不套用此規則、保留檔案中原值的路徑：
    - JSON 備份還原。
    - 本機資料匯入雲端（`POST /api/import`）。
    - 備份附加（`POST /api/import/append`）。
- **純函式在核心套件**
  - 新增 `packages/pickball-core/src/matchmaker/rest-baseline.ts`，提供四個函式：`restBaseline`、`restCountOnJoin`、`newSessionRestResets`、`canStartNewSession`。
  - `nextjs-pickball/lib/matchmaker/roster.ts` 的 `addPlayer`、`togglePlayerActive` 改用這些函式。
  - **候選排序、同次數比強度與嚴格優先序完全不改**（`match-allocation` 零修改）。
- **雲端新增端點 `POST /api/matchmaker/new-session`**
  - 無 body。以單一 D1 batch 完成四條陳述式：
    1. 提高版本下限。
    2. 刪除分槽。
    3. 刪除回合。
    4. 把本人所有參賽者的 `restCount` 設為 0，並將 `version` 加 1。
  - 回 `200 { players: [{ data, version }] }`，schema 為 `@pickball/core/api/round` 的 `NewSessionResponseSchema`。
  - 掛在既有 matchmaker sub-app 內，自動受預期帳號守衛保護，守衛樣本表由 16 條變為 17 條。
  - 無 D1 migration。
- **前端雲端流程**
  - 回合命令佇列新增 `newSession` 命令，依先進先出排在既有命令之後送出。
  - 送出後畫面立即顯示沒有回合；成功後清除分槽，並以回應的名單更新休息次數。
  - 遇到 409 時重新載入回合、分槽與名單。
- **新增翻譯**：`matchStage.newSession` 底下 6 個 key（zh-TW／en 同 key）。
- **術語表**：合併時追加三個用語——球聚、開新球聚、休息次數。
- 沒有 **BREAKING** 變更：既有資料不搬移，下次恢復出場、新增或開新球聚時才套用新規則。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `player-roster`
  - MODIFIED「出場狀態切換」：恢復出場套用休息次數基準。
  - ADDED「新增參賽者時休息次數取出場中參賽者的最小值」。
- `round-lifecycle`，ADDED 五條：
  - 「休息次數基準與開新球聚的純函式」
  - 「開新球聚清除目前回合並把休息次數歸零」
  - 「開新球聚的雲端 API」
  - 「回合命令佇列的開新球聚命令」
  - 「雲端模式的開新球聚」
- `match-stage`，ADDED 兩條：
  - 「開新球聚的操作入口與二次確認」
  - 「開新球聚依語系呈現」
- `user-data-sync`，ADDED：「開新球聚端點納入預期帳號守衛與版本下限」。
- `match-allocation` 不改。

## Impact

- **核心套件**
  - 新增 `src/matchmaker/rest-baseline.ts`。
  - `src/api/round.ts` 新增 `NewSessionResponseSchema`。
  - 測試：
    - 新增 `test/matchmaker/rest-baseline.test.ts`（6 it）、`test/api/new-session.test.ts`（1 it）。
    - 修改既有 `test/module-boundary.test.ts`：`CORE_MODULES` 由 26 項變為 27 項，不增刪 it。
- **後端**
  - 修改 `src/routes/matchmaker.ts`（新路由）、`src/matchmaker/round-repository.ts`（新增 `startNewSession`）。
  - 測試：
    - 新增 `test/matchmaker-new-session.test.ts`（4 it）。
    - 修改既有 `test/expected-user-guard.test.ts`：補樣本，16 改為 17，不增刪 it。
- **前端產品程式**
  - 修改：
    - `lib/matchmaker/roster.ts`
    - `lib/sync/round-api.ts`
    - `lib/sync/round-command-queue.ts`
    - `hooks/useRoundStore.ts`
    - `hooks/useRemoteRoundStore.ts`
    - `app/[locale]/matchmaker/page.tsx`
    - `messages/zh-TW.json`、`messages/en.json`
  - 新增 `components/matchmaker/NewSessionDialog.tsx`。
- **前端測試**：新增 9 檔、19 it（apply 階段 Stage 2 追加 1 it）。
  - `lib/matchmaker/roster.rest-baseline.test.ts`
  - `hooks/useRemoteRosterStore.rest-baseline.test.tsx`
  - `lib/sync/round-api.new-session.test.ts`
  - `lib/sync/round-command-queue.new-session.test.ts`
  - `hooks/useRoundStore.new-session.test.tsx`
  - `hooks/useRemoteRoundStore.new-session.test.tsx`
  - `components/matchmaker/NewSessionDialog.test.tsx`
  - `components/matchmaker/NewSessionDialog.en.test.tsx`
  - `app/[locale]/matchmaker/page.new-session.test.tsx`
- **既有前端測試檔不改**（design「既有測試檔變動清單」）。
- **E2E**：新增 3 檔，`--list` 共 +17。
  - `tests/e2e/specs/new-session.spec.ts`：3 test × 5 個瀏覽器 project。
  - `tests/e2e/user-data/new-session-sync.spec.ts`：1 test。
  - `tests/e2e/i18n/new-session.spec.ts`：1 test。
- **文件**
  - `hono-pickball/CLAUDE.md`：守衛 16 條改為 17 條，端點清單補 `POST /new-session`。
  - `packages/pickball-core/CLAUDE.md`：`CORE_MODULES` 26 項改為 27 項，matchmaker 純邏輯模組 15 個改為 16 個。
  - 術語表（`docs/i18n-runbook-l1-l9.md`）於合併時追加三列。
- **不改**：
  - 程式：`match-allocation` 相關程式、`candidates.ts`、`allocation.ts`。
  - 設定：`i18n/client-namespaces.ts`（`matchStage` 已登記）、寫死漢字允許清單、`playwright.config.ts`、lockfile。
  - 資料庫與資源：D1 schema 與 migration、`wrangler.jsonc`。
- **部署**：先 hono-pickball 後 nextjs-pickball。兩種過渡狀態都不會損壞資料（design D9）。
