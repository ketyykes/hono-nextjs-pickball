# Test Plan: session-rest-baseline

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **真紅燈**：寫測試當下（實作前）執行必定失敗，預期失敗內容見各列與 design D10。
> **regression guard**：行為已存在，照實寫「加入即綠／不改即綠」。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：E2E spec 在實作期間撰寫，任何角色都不執行 `playwright test`（`--list` 除外），由 coordinator 在合併前一次執行。

單檔指令（cwd 必須在 repo 內，每個指令以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && ` 開頭；`--run` 前不可加 `--`）：

- 核心：`pnpm --filter ./packages/pickball-core test --run test/matchmaker/rest-baseline.test.ts test/api/new-session.test.ts`
- 後端：`pnpm --filter ./hono-pickball test --run test/matchmaker-new-session.test.ts test/expected-user-guard.test.ts`
- 前端：`pnpm --filter ./nextjs-pickball test --run <相對 nextjs-pickball 的路徑…>`

## 測試替身約定

只描述測試環境，不描述實作。

**核心**
- `test/matchmaker/rest-baseline.test.ts` 以檔內 `makePlayer(overrides)` 建構完整參賽者（比照 `nextjs-pickball/lib/matchmaker/roster.test.ts:7-20`）。
- 回合以最小合法 `Round` 物件表示，只需非 `null`；可沿用 `round-types` 的型別並以 `as Round` 收斂。
- 「未修改傳入名單」以 `structuredClone` 前後比對。

**名單**
- `lib/matchmaker/roster.rest-baseline.test.ts` 的 `makePlayer` 同上。
- CSV 以 `parseRosterCsv` 產生 `parsed`，標題列取自 `roster-csv.test.ts` 的 `HEADER_LINE` 寫法；只需自行組出同語系的五欄標題，不得匯入其他測試檔。

**雲端 store**
- `hooks/useRemoteRosterStore.rest-baseline.test.tsx` 與 `hooks/useRemoteRoundStore.new-session.test.tsx` 比照各自既有同名測試檔的 `fetch` 佇列替身寫法（`vi.stubGlobal("fetch", fetchMock)`、依序回應、`waitFor` 等待 `syncStatus`）。
- 替身函式複製進新檔，**不得匯入或修改既有測試檔**。

**本機回合 store**
- `hooks/useRoundStore.new-session.test.tsx` 比照 `hooks/useRoundStore.test.tsx`：以 `renderHook` 搭配可變的 `players` 與 `updatePlayer` 替身，`useSession` mock 為訪客（本機模式）。
- 分槽與獨立計分板以 `localStorage.setItem` 預置後讀回比對。

**佇列**
- `lib/sync/round-command-queue.new-session.test.ts` 比照 `round-command-queue.test.ts:14-111` 的假回合（`{ log: string[] }` 轉型）與 `vi.useFakeTimers()`／`advanceTimersByTimeAsync(0)`。
- `putRound`、`submitScore` 與開新球聚命令的 `send` 皆為回傳手動控制 promise 的 `vi.fn`。

**API 包裝**
- `lib/sync/round-api.new-session.test.ts` 比照 `lib/sync/round-api.test.ts` 的 `fetch` 替身，斷言 method、URL、標頭與 body。

**元件與頁面**
- `NewSessionDialog.test.tsx`／`.en.test.tsx` 以 `@testing-library/react` 渲染。文案由 `@/messages/zh-TW.json`、`@/messages/en.json` 取得；英文用 `setTestLocale("en")`，比照 `PlayerCard.en.test.tsx`。
- `app/[locale]/matchmaker/page.new-session.test.tsx` 比照 `page.errors.test.tsx:94-119`：mock `@/hooks/useRoundStore`（回合為檔內可變變數，`startNewSession` 替身被呼叫時改為 `null` 並觸發重新渲染），以及 `@/components/matchmaker/RoundControls`（替身把收到的 `settings` 存進檔內變數）。
- 名單與 session 的 mock 照 `page.errors.test.tsx`。

**後端**
- `hono-pickball/test/matchmaker-new-session.test.ts` 使用 `test/helpers/matchmaker-fixtures.ts` 的 `seedAndSignIn`、`seedRound`、`seedSlot`、`seedHistory`、`request`、`appRequestInit` 等既有 helper。
- 參賽者以 `PUT /api/matchmaker/players/:id`（version 0）建立。
- 回應以 `@pickball/core/api/round` 的 `NewSessionResponseSchema` 解析。

## player-roster

### Requirement: 新增參賽者時休息次數取出場中參賽者的最小值

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| addPlayer 的休息次數取出場中參賽者休息次數的最小值（新增 `nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`） | 新增參賽者時休息次數取出場中參賽者的最小值 | 名單 p1(出場,4)、p2(出場,6)、p3(暫停,1) → 新增 p4 的 `restCount` 為 4、`gamesPlayed` 0、`isActive` true；p1～p3 與呼叫前相同 | **真紅燈**（golden path）：現況固定為 0 | unit |
| 名單只有暫停出場者時 addPlayer 的休息次數為 0（同檔） | 名單只有暫停出場者時新增參賽者的休息次數為 0 | 名單只有 p1(暫停,5) → p2 的 `restCount` 為 0 | **regression guard**（加入即綠）：現況本來就是 0，守住「暫停者不算基準」 | unit |
| CSV 匯入的新參賽者休息次數取出場中參賽者的最小值（同檔） | CSV 匯入的新參賽者休息次數取出場中參賽者的最小值 | p1(出場,3)、p2(出場,7)＋兩列 CSV，`ids: ["n1","n2"]` → n1、n2 皆 3；p1、p2 不變 | **真紅燈**：現況為 0；確認 CSV 經 `addPlayer` 一併套用（design D3） | unit |

### Requirement: 出場狀態切換（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| togglePlayerActive 切換 isActive 且不影響 restCount（既有 `nextjs-pickball/lib/matchmaker/roster.test.ts`，不改） | 切換為暫停出場 | 不變 | **regression guard**（不改即綠） | unit |
| togglePlayerActive 可來回切換（既有同檔，不改） | 恢復出場 | 不變 | **regression guard**（不改即綠）：單一參賽者，基準為 `null` | unit |
| togglePlayerActive 恢復出場時休息次數提升到其他出場中參賽者的最小值（`roster.rest-baseline.test.ts`） | 恢復出場時休息次數提升到其他出場中參賽者的最小值 | p1(暫停,1)、p2(出場,4)、p3(出場,6)、p4(暫停,0) → p1 為出場中、`restCount` 4；p2～p4 不變 | **真紅燈**（golden path）：現況保留 1 | unit |
| togglePlayerActive 恢復出場時本人休息次數較高則保留（同檔） | 恢復出場時本人休息次數較高則保留 | p1(暫停,5)、p2(出場,2) → p1 `restCount` 5 | **regression guard**（加入即綠）：現況本來就保留；守住「只升不降」 | unit |
| 雲端模式恢復出場以提升後的休息次數送出 PUT（新增 `nextjs-pickball/hooks/useRemoteRosterStore.rest-baseline.test.tsx`） | 雲端模式恢復出場以提升後的休息次數寫入 | GET 回 p1(暫停,0,v3)、p2(出場,3)、p3(出場,5) → `togglePlayerActive("p1")` 後立即 `players` 中 p1 `isActive` true、`restCount` 3；PUT 1 次，path 結尾 `/p1`，body `data.restCount` 3、`data.isActive` true、`version` 3 | **真紅燈**：現況送出 `restCount` 0；確認雲端 store 委派同一個純函式 | unit |
| 恢復出場的參賽者休息次數取出場中參賽者的最小值（新增 `nextjs-pickball/tests/e2e/specs/new-session.spec.ts`） | E2E 恢復出場的參賽者休息次數取出場中參賽者的最小值 | 預置 A(出場,3)、B(出場,5)、C(暫停,0)、D(出場,4) → 名單頁對 C 按 `players` namespace 的恢復出場按鈕文字 → C 顯示為出場中；`expect.poll` 讀 `matchmaker:roster:v1`，C 的 `restCount` 為 3，其餘不變 | E2E 驗收（合併前 gate） | e2e |

## round-lifecycle

### Requirement: 休息次數基準與開新球聚的純函式

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| restBaseline 取其他出場中參賽者休息次數的最小值，排除本人與暫停出場者（新增 `packages/pickball-core/test/matchmaker/rest-baseline.test.ts`） | 休息次數基準排除本人與暫停出場者 | a(出場,2)、b(出場,5)、c(暫停,0)：`restBaseline(p,"a")` 為 5；`restBaseline(p,"x")` 為 2 | **真紅燈**（golden path）：模組尚不存在 | unit |
| 沒有其他出場中參賽者時 restBaseline 為 null（同檔） | 沒有其他出場中參賽者時沒有基準 | `[]`、只有暫停者、只有本人出場中，三者皆 `null` | **真紅燈**：同上 | unit |
| restCountOnJoin 只升不降：本人較低時提升到基準，較高時保留（同檔） | 加入時的休息次數只升不降 | a(出場,4)、b(出場,6)：own 1 → 4；own 9 → 9 | **真紅燈**：同上；模擬情境③的結論 | unit |
| 沒有基準時 restCountOnJoin 保留本人的值（同檔） | 沒有基準時保留本人的休息次數 | `restCountOnJoin([a(暫停,3)],"a",3)` 為 3；`restCountOnJoin([],"x",0)` 為 0 | **真紅燈**：同上 | unit |
| newSessionRestResets 對休息次數大於 0 的參賽者（含暫停出場者）產生歸零（同檔） | 開新球聚的歸零名單涵蓋暫停出場者 | a(出場,3)、b(暫停,2)、c(出場,0) → `[{id:"a",restCount:0},{id:"b",restCount:0}]`；傳入名單與 `structuredClone` 副本相等 | **真紅燈**：同上 | unit |
| canStartNewSession 在有回合或任一休息次數大於 0 時為真，否則為假（同檔） | 有回合或有休息次數時才可開新球聚 | 四組輸入依序 `false`、`true`、`true`、`false` | **真紅燈**：同上 | unit |

### Requirement: 開新球聚清除目前回合並把休息次數歸零

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 本機模式開新球聚清除目前回合與計分板分槽，並把所有參賽者的休息次數歸零（新增 `nextjs-pickball/hooks/useRoundStore.new-session.test.tsx`） | 本機模式開新球聚清除回合與分槽並把休息次數歸零 | 6 位、單打 1 場地，連產兩輪並把第二輪的結算套進 `players`（含一位之後改為暫停出場），預置 `scoreboard:matches:v1` → `startNewSession()` 後 `round` 為 `null`、`localStorage.getItem("scoreboard:matches:v1")` 為 `null`、`matchmaker:round:v1` 的 `round` 為 `null`；`updatePlayer` 恰以 `restCount > 0` 者的 id 與 `{ restCount: 0 }` 各呼叫 1 次；之後 `generateRound` 回 `roundNumber` 1、`restSettlements` 為空 | **真紅燈**（golden path）：`startNewSession` 不存在 | unit |
| 本機模式開新球聚不改動強度分數、出場數、出場狀態與歷史（同檔） | 本機模式開新球聚保留強度分數、出場數與歷史 | 送出一場比分後（歷史 1 筆）預置 `scoreboard:current:v1` → `startNewSession()` 後 `history` 長度 1；`updatePlayer` 每次的 patch 鍵恰為 `["restCount"]`；`scoreboard:current:v1` 與呼叫前逐字相同 | **真紅燈**：同上 | unit |
| 開新球聚後回到空舞台、休息次數歸零且強度分數保留（新增 `tests/e2e/specs/new-session.spec.ts`） | E2E 本機開新球聚後回到空舞台且休息次數歸零 | 預置 6 位（一位暫停、`restCount` 2），設定 1 場地雙打、產生兩輪 → 按 `matchStage.newSession.trigger`、確認框按 `confirm` → `match-stage-region` 內顯示空舞台文案；`matchmaker:roster:v1` 所有 `restCount` 0、`rating`／`gamesPlayed` 與操作前相同；`matchmaker:round:v1` 的 `round` 為 `null`；設定區場地數仍為操作前的值 | E2E 驗收（合併前 gate） | e2e |
| 取消開新球聚時目前回合與休息次數不變（同檔） | E2E 取消開新球聚時資料不變 | 同上產生兩輪後記下兩個 key 的原字串 → 按觸發鈕後按 `cancel` → 確認框消失、舞台仍有場地卡片；兩個 key 與原字串逐字相同 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 開新球聚的雲端 API

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 開新球聚刪除本人的回合與分槽並把所有參賽者的休息次數歸零，其餘欄位不變（新增 `hono-pickball/test/matchmaker-new-session.test.ts`） | 開新球聚刪除回合與分槽並把所有參賽者的休息次數歸零 | 3 位(2,0,4，一位暫停)＋回合＋分槽＋歷史＋獨立計分板 → `200`；`NewSessionResponseSchema.safeParse` 成功；3 位 `restCount` 0、`version` 各 +1，其餘欄位與 GET 前相同；`GET /round` 為 `{data:null,version:0}`；`GET /slots` 為空；歷史筆數與獨立計分板不變 | **真紅燈**（golden path）：端點不存在（404） | integration |
| 沒有任何資料時開新球聚回 200 且名單為空（同檔） | 沒有任何資料時開新球聚回空名單 | 新使用者 → `200`、`{ players: [] }` | **真紅燈**：同上；守住「下限子查詢無列時不讓整批失敗」 | integration |
| 開新球聚不影響其他使用者的資料（同檔） | 開新球聚不影響其他使用者 | A 呼叫後，B 的名單（含 `restCount`、version）、回合、分槽與呼叫前相同 | **真紅燈**：同上 | integration |
| NewSessionResponseSchema 接受版本為正整數的參賽者清單並拒絕版本 0（新增 `packages/pickball-core/test/api/new-session.test.ts`） | 開新球聚回應的契約 | version 2 → `success` true；version 0 → `success` false | **真紅燈**：匯出尚不存在 | unit |

### Requirement: 回合命令佇列的開新球聚命令

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 開新球聚命令在先前命令完成後才送出，成功後已確認回合為 null、版本為 0（新增 `nextjs-pickball/lib/sync/round-command-queue.new-session.test.ts`） | 開新球聚命令排在先前命令之後 | initial version 3；enqueue transform → enqueue newSession → `send` 呼叫 0 次；resolve PUT ok(v4) → `send` 呼叫 1 次；resolve send ok → `getConfirmed()` 為 `{round:null,version:0}`、`onCommitted` 1 次、事件最後為 `saved` | **真紅燈**（golden path）：佇列不認得 `newSession` | unit |
| 開新球聚之後的產生回合命令以沒有回合為基礎並以版本 0 送出（同檔） | 開新球聚之後產生的回合以版本 0 送出 | initial version 5；enqueue newSession、transform（記錄收到的 round）→ send ok 後 transform 收到 `null`；`putRound` 第二參數為 0 | **真紅燈**：同上 | unit |
| 開新球聚請求衝突時停止佇列並回報 conflict（同檔） | 開新球聚請求衝突時停止佇列 | send 回 `{kind:"conflict"}` → 事件含 `conflict`、`getPending()` 為空、`onCommitted` 0 次 | **真紅燈**：同上 | unit |
| startRemoteNewSession 以 POST 呼叫開新球聚端點並帶預期帳號標頭（新增 `nextjs-pickball/lib/sync/round-api.new-session.test.ts`） | 前端以 POST 呼叫開新球聚端點 | fetch 替身回 200 合法 body → method `POST`、URL 結尾 `/api/matchmaker/new-session`、`X-Expected-User-Id` 為 `u1`、無 body；結果 `kind` 為 `ok`、`value.players` 等於回應 | **真紅燈**：匯出尚不存在 | unit |

### Requirement: 雲端模式的開新球聚

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 雲端模式開新球聚後畫面立即沒有回合，成功後清除分槽並以回應的名單更新休息次數（新增 `nextjs-pickball/hooks/useRemoteRoundStore.new-session.test.tsx`） | 雲端模式開新球聚後立即沒有回合並以回應更新名單 | GET 回合 v4、分槽 1 筆後 `synced` → POST 以手動 promise 擋住，呼叫 `startNewSession()` → 立即 `round` 為 `null`；放行 200（兩位 restCount 0）→ `remoteMatchSlots` 為 `[]`、`applyRemotePlayers` 以回應 `players` 呼叫 1 次、`syncStatus` 為 `synced`；請求為 `POST …/new-session` | **真紅燈**（golden path）：`startNewSession` 不存在 | unit |
| 雲端模式開新球聚遇到 409 時重新載入回合與名單（同檔） | 雲端模式開新球聚遇到衝突時重新載入 | POST 回 409 → 之後再有 `GET /api/matchmaker/round` 與 `GET /api/matchmaker/slots` 各 1 次、`reloadRemotePlayers` 呼叫 1 次 | **真紅燈**：同上 | unit |
| 雲端模式開新球聚後雲端回合清除且名單休息次數歸零（新增 `tests/e2e/user-data/new-session-sync.spec.ts`） | E2E 雲端模式開新球聚 | 比照 `round-sync.spec.ts:528`：`seedCloudPlayers(page, 5)`、產生兩輪、poll `restCount` 總和 > 0 → 按觸發鈕並確認，等 `POST /new-session` 回 ok → poll GET players 總和為 0、GET round `data` 為 `null`；畫面顯示空舞台、同步狀態為已同步 | E2E 驗收（合併前 gate） | e2e |

## match-stage

### Requirement: 開新球聚的操作入口與二次確認

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 無法開新球聚時按鈕停用並顯示說明（新增 `nextjs-pickball/components/matchmaker/NewSessionDialog.test.tsx`） | 無法開新球聚時按鈕停用並顯示說明 | `disabled` true → 名稱為 `trigger` 的按鈕 `disabled`、`disabledHint` 文字可見，點擊後沒有 `alertdialog`；`rerender` 為 false → 按鈕可用、說明不存在 | **真紅燈**（golden path）：元件不存在 | unit |
| 確認後才呼叫開新球聚，取消則不呼叫（同檔） | 確認後才開新球聚 | 點觸發鈕 → `alertdialog` 含 `title`、`description`；按 `cancel` → `onConfirm` 0 次、對話框消失；再開按 `confirm` → `onConfirm` 1 次 | **真紅燈**：同上 | unit |
| 開新球聚後設定區沿用原本回合的設定（新增 `nextjs-pickball/app/[locale]/matchmaker/page.new-session.test.tsx`） | 開新球聚後設定區沿用原本回合的設定 | 回合替身為雙打、3 場地、目標 15、計時 12 分 → 點觸發鈕並確認 → `startNewSession` 1 次；最後一次傳給 `RoundControls` 替身的 `settings` 為 `{format:"doubles",courtCount:3,targetScore:15,timerDurationMinutes:12,…}`，不等於 `createRoundSettings()` | **真紅燈**：頁面尚無入口（找不到按鈕） | unit |

### Requirement: 開新球聚依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文介面的開新球聚按鈕與確認框顯示英文文案（新增 `nextjs-pickball/components/matchmaker/NewSessionDialog.en.test.tsx`） | 英文介面的開新球聚元件 | `setTestLocale("en")`；`disabled` true 時按鈕名稱與說明為 `en.matchStage.newSession.trigger`／`disabledHint`；false 時開啟後標題、說明、`cancel`、`confirm` 皆為 en 值；`container.textContent` 與對話框文字不含 `/[\u3400-\u9fff]/` | **真紅燈**：元件不存在 | unit |
| 英文對戰頁的開新球聚按鈕與確認框顯示英文（新增 `tests/e2e/i18n/new-session.spec.ts`） | E2E 英文對戰頁的開新球聚 | 預置 4 位（一位 `restCount` 1）→ `/en/matchmaker` → 按 en `trigger` → 對話框標題、說明、取消、確認文字等於 en 值 → 按取消 → 名單 key 與原字串相同 | E2E 驗收（合併前 gate） | e2e |

## user-data-sync

### Requirement: 開新球聚端點納入預期帳號守衛與版本下限

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 列舉出的使用者資料路由恰與守衛樣本表一致（既有 `hono-pickball/test/expected-user-guard.test.ts`，樣本表補一條、長度 16 → 17） | 守衛樣本表含開新球聚端點 | 列舉結果等於樣本鍵、長度 17 | **真紅燈**：補樣本後、端點實作前，列舉只有 16 條 | integration |
| 每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變（既有同檔，it 不改） | 開新球聚端點在預期帳號不符時回 401 且資料不變 | 新樣本 `POST /api/matchmaker/new-session` 回 401、A／B 快照不變 | 依實測：sub-app 的 `use("*")` 可能在路由不存在時先回 401，因此 4.1 時可能已綠（照實記錄，不宣稱紅燈） | integration |
| 開新球聚後持舊版本的回合、分槽與參賽者寫入皆回 409，重建的回合版本大於開新球聚前（`matchmaker-new-session.test.ts`） | 開新球聚後持舊版本的寫入回 409 | 記下 R1 v、S s、P p → 開新球聚 → 三個舊版本 PUT 皆 409 → version 0 PUT R2 的 version > v | **真紅燈**：端點不存在 | integration |

## 指令驗收（記入 tasks 紀錄）

| 檢查 | 指令（皆先 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball`） | 期望 |
|---|---|---|
| 排序零修改 | `git diff main --stat -- packages/pickball-core/src/matchmaker/candidates.ts packages/pickball-core/src/matchmaker/allocation.ts packages/pickball-core/src/matchmaker/round.ts openspec/specs` | 無輸出 |
| 不新增 hook 檔與 namespace | `git diff main --name-status --diff-filter=A -- nextjs-pickball/hooks nextjs-pickball/i18n` | 只有 `hooks/` 下 3 個新測試檔（`useRemoteRosterStore.rest-baseline.test.tsx`、`useRoundStore.new-session.test.tsx`、`useRemoteRoundStore.new-session.test.tsx`），不含任何新 `use*.ts(x)` 產品檔；`i18n/` 無 |
| 設定與相依零修改 | `git diff main --stat -- nextjs-pickball/i18n nextjs-pickball/playwright.config.ts pnpm-lock.yaml package.json nextjs-pickball/package.json hono-pickball/package.json packages/pickball-core/package.json hono-pickball/wrangler.jsonc hono-pickball/drizzle` | 無輸出 |
| 既有測試檔只改兩檔 | `git diff main --name-status --diff-filter=M -- '*.test.ts' '*.test.tsx'` | 恰為 `packages/pickball-core/test/module-boundary.test.ts`、`hono-pickball/test/expected-user-guard.test.ts` |
| 翻譯 key 一致 | `pnpm --filter ./nextjs-pickball test --run messages/` | 全綠（key 集合、ICU 參數、不含 CJK、非空） |
| E2E 載入 | `pnpm --filter ./nextjs-pickball exec playwright test --list` | 1.1 實測值 **+17 tests、+3 files**（`specs/` 3 test × 5 project＋`user-data` 1＋`i18n` 1）；若 1.1 為 1144／53 則 1161／56 |
| E2E 不含寫死中文 | 逐行檢視三個新 E2E 檔 | 除 `test(...)` 名稱與註解外，字串字面量不含中文；文案皆取自 `messages/*.json` |
| delta 驗收錨點 | delta 中每個 it／test 名稱以 `git grep -cF "<名稱>"` 在對應測試檔各恰 1 次 | 全部恰 1 次（38 個，對應 delta 的 38 個 Scenario：新增 it 29（核心 7、後端 4、前端 18）、新增 E2E test 5、既有 it 4（`roster.test.ts` 2、`expected-user-guard.test.ts` 2）） |
| 型別 | `pnpm -r exec tsc --noEmit`、`pnpm --filter ./packages/pickball-core typecheck`、`pnpm --filter ./hono-pickball typecheck` | 皆 exit 0 |

新檔清單（測試）：

- 核心：`test/matchmaker/rest-baseline.test.ts`、`test/api/new-session.test.ts`
- 後端：`test/matchmaker-new-session.test.ts`
- 前端：
  - `lib/matchmaker/roster.rest-baseline.test.ts`
  - `hooks/useRemoteRosterStore.rest-baseline.test.tsx`
  - `lib/sync/round-api.new-session.test.ts`
  - `lib/sync/round-command-queue.new-session.test.ts`
  - `hooks/useRoundStore.new-session.test.tsx`
  - `hooks/useRemoteRoundStore.new-session.test.tsx`
  - `components/matchmaker/NewSessionDialog.test.tsx`
  - `components/matchmaker/NewSessionDialog.en.test.tsx`
  - `app/[locale]/matchmaker/page.new-session.test.tsx`
- E2E：`tests/e2e/specs/new-session.spec.ts`、`tests/e2e/user-data/new-session-sync.spec.ts`、`tests/e2e/i18n/new-session.spec.ts`

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文 it／test 名稱為準）
