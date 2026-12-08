# Design: align-scoreboard-slot-on-load

## Context

前提：`align-setup-slot-with-round`（C3）已合併封存（`openspec/changes/archive/2026-12-08-align-setup-slot-with-round/`）。C3 只在對戰頁入口對齊尚未開打的分槽，proposal「已知限制」記下兩點：不經入口回到計分板頁不會對齊、已開著的計分板頁不會更新。C3 design D1 曾以「計分板頁開打前反查回合違反『計分板不反查 `matchmaker:round:v1`』的既有單向相依」否決本做法；使用者 2026-12-09 裁決改走計分板頁自行重讀，因此本 change 必須以 MODIFIED 修改 `scoreboard`「對戰場次綁定與失效處理」的「綁定的建立」一段，並把回合相依限制在少數檔案內（Decision D7）。

現況（`main@ce83ba7b`，propose 時讀碼確認；apply 1.2 以分支起點重新核對）：

| 項目 | 位置 | 現況 |
|---|---|---|
| 計分板頁 | `nextjs-pickball/app/[locale]/scoreboard/page.tsx` | server component 讀 `searchParams.match`，以 `key={matchId ?? "standalone"}` 渲染 `Scoreboard`；頁面與 `Scoreboard` 本身不讀回合 |
| 選擇器 | `nextjs-pickball/hooks/useScoreboardStore.ts` 的 `useScoreboardStore` | 每次 render 都呼叫本機實作、`useRemoteScoreboardStore`、`useRemoteMatchSlotStore`；`resolveStorageMode(session)` 為 `pending` 回 `PENDING_STATE`，`remote` 且有 `matchId` 回雲端分槽，`local` 回本機實作 |
| 本機實作 | 同檔 `useLocalScoreboardStore` | `useReducer(scoreboardReducer)`；mount 時一次性 read effect：分槽有條目 → `HYDRATE`＋`bound`，否則 `missing`；write effect 在 `bound`／`standalone` 時每次 state 變更都寫回（`writeScoreboard` → `writeMatchSlot`）。登入時仍會掛載並讀取本機 key，但 `missing` 時不寫、`bound` 時只以相同內容寫回 |
| 雲端分槽 | `nextjs-pickball/hooks/useRemoteMatchSlotStore.ts` | `trackedReducer`：非 `HYDRATE` 一律標 `dirty` → `createLatestWinsSaver` 以 `versionRef` PUT；409 → `loadSlot(true)` 重新 GET＋`HYDRATE`、`conflict`；世代以 `[enabled, matchId, userId]` 為界 |
| 計分板 reducer | `packages/pickball-core/src/scoreboard/reducer.ts` | 未知 action 走 `default: return state`；`SET_TARGET_SCORE`／`SET_SCORING_MODE` 在綁定場次一律忽略 |
| C3 判定 | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的 `alignSetupSlot(existing, seed)` | 只讀 seed 的 `targetScore`、`scoringMode`、`matchId`；`status !== "setup"` 或兩項相同回 `null`；否則以 `RESET` 重建 |
| 本機回合 | `nextjs-pickball/lib/matchmaker/round-storage.ts` 的 `readRound()` | 讀 `matchmaker:round:v1`（`ROUND_STORAGE_KEY`），損壞清除並回 `null` |
| 雲端回合 | `nextjs-pickball/lib/sync/round-api.ts` 的 `fetchRemoteRound(expectedUserId)` | `GET /api/matchmaker/round`，回 `{ data: Round \| null, version }`；結果種類 `ok`／`conflict`／`unauthorized`／`rejected`／`failed` |
| 回合可變更的設定 | `packages/pickball-core/src/matchmaker/round.ts` | `targetScore`、`scoringMode` 在本輪任一場開始前可改（`isTargetScoreLocked`：本輪場次的槽非 `setup` 即鎖定） |
| 頁面事件的既有用法 | `nextjs-pickball/hooks/useRecordingSession.ts` | 以 `document.addEventListener("visibilitychange", …)` 判斷 `document.visibilityState`；全專案目前沒有 `storage` 事件的監聽 |
| hooks 歸屬清單守衛 | `nextjs-pickball/hooks/hooksInventory.test.ts` | 讀**主 spec** `pickleball-guide-page` 的清單段落，與 `hooks/use*.ts(x)` 檔名雙向比對 |

## Goals

- 計分板頁在綁定且分槽為 `setup` 時，於載入、重新可見、取得焦點（本機另加其他分頁改了回合）時採用本輪目前的目標分數與計分方式。
- 本機寫回 `scoreboard:matches:v1`；雲端以版本 PUT 分槽。判定與重建沿用 C3 的 `alignSetupSlot`，不另寫一份。
- 已開打的分槽在任何時序下都不被改寫（含讀取回合期間就開打）。
- 雲端讀取失敗或離線時不阻擋計分板。

## Non-Goals

- **一直亮著停在計分板頁、沒有重新載入也沒有切換可見性或焦點的裝置**（例如場邊常亮的平板）即時跟上本輪設定（使用者 2026-12-09 補充裁決）。該裝置仍顯示舊設定，若有人在上面開始計分，該場會以舊設定開打並鎖定本輪設定。因應是操作面：主持人改完設定後提醒場邊重新整理一次；**不新增 UI 提示、不做定時檢查**（之後再評估）。見 proposal「已知限制」。
- 定時輪詢、即時推播（WebSocket、SSE、Durable Objects 等）。
- 已開打分槽的任何對齊；球員顯示資訊（姓名、顏色）或對戰方式的對齊。
- 改變對戰頁入口（C3 的 `ensureMatchSlot`、`ensureRemoteMatchSlot`）的行為。
- 計分板頁重新讀取分槽本身（另一裝置的計分進度仍只在衝突時重新載入，沿用既有行為）。
- 後端、核心套件、翻譯檔的任何變更；新增 storage key 或資料形狀。

## Decisions

### Decision D1: 計分板頁在既有生命週期事件自行重讀

**Choice**: 綁定且分槽為 `setup` 時，計分板頁在「綁定判定完成」「`visibilitychange` 後為 `visible`」「`window` 的 `focus`」三個時機重讀本輪設定；本機模式另監聽 `storage` 事件（key 為 `matchmaker:round:v1`）。

**Rationale**:
- 使用者裁決的範圍：不經入口回到計分板頁（重新整理、直接輸入網址、上一頁／下一頁）都會重新掛載或重新可見，載入時重讀即涵蓋；另一台裝置或分頁的計分板頁，使用者回到該頁時（切分頁、解鎖螢幕、切回 App）會觸發 `visibilitychange` 或 `focus`。
- `storage` 事件只在同一瀏覽器的**其他**文件寫入 localStorage 時觸發，正好對應「本機模式另一分頁改了回合」，代價是零網路請求。雲端模式的回合不在 localStorage，監聽它沒有意義（`storage` 事件只對本機模式）。
- 已開打後不讀取：已開打的分槽本來就不會對齊，省掉請求。

**Alternatives considered**:
- 定時輪詢：使用者明確裁決不做；且常亮裝置的耗電與請求量都不划算。
- 即時推播：需要後端長連線（Durable Objects／WebSocket），超出需要，使用者明確裁決不做。
- 主持人改設定時順便改寫所有 `setup` 分槽（C3 D1 的替代方案）：仍無法讓已開著的頁面更新畫面（它手上的狀態不會變），最後還是需要頁面端重讀。

### Decision D2: 依回合判定的純函式 `alignSlotWithRound`

**Choice**: `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 新增並匯出：

```ts
export function alignSlotWithRound(
	existing: ScoreboardState,
	round: Round | null,
): (ScoreboardState & { matchId: string }) | null
```

- `round === null`、`existing.matchId === null`、或 `round.matches` 不含 `existing.matchId` → `null`。
- 否則 `alignSetupSlot(existing, { ...existing, targetScore: round.targetScore, scoringMode: round.scoringMode, matchId: existing.matchId })`。

**Rationale**:
- 計分板頁手上沒有名單，無法呼叫 `buildMatchSlotSeed`；`alignSetupSlot` 只讀 seed 的三個欄位，以現有狀態加上回合的兩項設定組出比對值即可，判定（`status === "setup"`、兩項是否相同、以 `RESET` 重建）仍只有 C3 那一份。
- 「場次不在回合中」不對齊：分槽可能是前一輪殘留或回合已重排（綁定有效與否仍只看分槽，見 `scoreboard`「對戰場次綁定與失效處理」）；拿別輪的設定改寫它沒有意義。
- `matchId` 取自 `existing`：綁定模式下槽的 `matchId` 即頁面的 `matchId`（本機以 key 讀出、雲端以 path 讀出並重申）。

**Alternatives considered**:
- 讓 `alignSetupSlot` 改收 `{ targetScore, scoringMode }`：要改 C3 已封存 spec 的函式簽章與三個呼叫點，效果相同。
- 在 hook 內直接比對欄位：會出現第二份判定，主 spec（C3）明文 SHALL NOT。

### Decision D3: 對齊在 reducer 內判定（`SlotAction`／`applySlotAction`）

**Choice**: 同檔新增：

```ts
export type SlotAction = Action | { type: "ALIGN_WITH_ROUND"; round: Round };
export function applySlotAction(state: ScoreboardState, action: SlotAction): ScoreboardState
```

`ALIGN_WITH_ROUND` 時回傳 `alignSlotWithRound(state, action.round) ?? state`（不需對齊時為**同一個參考**），其餘交給 `scoreboardReducer`。

- 本機實作：`useReducer(scoreboardReducer)` 改為 `useReducer(applySlotAction)`，回傳的 dispatch 型別為 `Dispatch<SlotAction>`。
- 雲端分槽：`trackedReducer` 改用 `applySlotAction`；`ALIGN_WITH_ROUND` 且結果與 `current.state` 為同一參考時**回傳 `current`**（不標 `dirty`、不觸發儲存），否則 `{ state: next, dirty: true }`。回傳 dispatch 型別為 `Dispatch<SlotAction>`。
- 選擇器對外仍回傳 `Dispatch<Action>`（`Dispatch<SlotAction>` 可指派給它），`Scoreboard.tsx` 不改。

**Rationale**:
- **競態**：使用者剛按下「贏這球」與重讀結果抵達的先後不可控（雲端 GET 尤其）。判定放在 reducer 內，React 依序處理 action：計分在前 → 狀態已是 `playing` → 對齊回原參考，什麼都不做；對齊在前 → 之後的計分在對齊後的設定上進行。不需要任何「最新狀態 ref」或鎖。
- 本機的 write effect 依賴 `state`；回傳同一參考時 React 不重繪、不寫入，重複觸發（`focus` 與 `visibilitychange` 連發、`storage` 事件重送）自然冪等。
- 雲端以「改變了才標 `dirty`」讓對齊寫入走既有的最新優先儲存：帶目前 version、失敗退避、409 重新載入全部沿用。

**Alternatives considered**:
- 在 effect 內以閉包或 ref 的狀態算好後 `HYDRATE`：`HYDRATE` 無條件取代狀態，讀取期間開打就會被蓋回 `setup`（正是要避免的覆寫）；且雲端 `HYDRATE` 不標 `dirty`，不會寫回。
- 在核心 `Action` 新增對齊 action：要改核心套件與其 CLAUDE.md 約定、後端共用的型別；而且核心 reducer 不應知道回合模型。
- 以 `SET_TARGET_SCORE`／`SET_SCORING_MODE` 套用：兩者在綁定場次一律忽略（主 spec 明文），不可改。

### Decision D4: 事件訂閱與去重 `subscribePageRevisit`

**Choice**: 新檔 `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts`：

```ts
export function subscribePageRevisit(
	onRevisit: () => void,
	options: { watchLocalRound: boolean },
): () => void
```

- `document` 的 `visibilitychange`：僅在 `document.visibilityState === "visible"` 時呼叫。
- `window` 的 `focus`：呼叫。
- `watchLocalRound` 為 `true` 時加上 `window` 的 `storage`：僅在 `event.key === ROUND_STORAGE_KEY` 時呼叫。
- 回傳的函式移除全部監聽。

去重分兩層：本機靠 D3 的冪等（讀到同一份回合 → 同一參考 → 不寫入）；雲端靠 D5 的單一在途。不做時間視窗式的防抖。

**Rationale**: 事件訂閱是可單獨測的純 DOM 邏輯，與 React 無關，放 `lib/` 方便以 happy-dom 直接 dispatch 事件測試。時間視窗防抖會讓「快速切回又切走」的行為依賴計時，測試要用假計時器，也可能吞掉真正的第二次變更。

**Alternatives considered**:
- `pageshow`（bfcache 還原）：HTML 規範在還原時會把可見性更新為 `visible` 並觸發 `visibilitychange`，且 App Router 的上一頁多為重新掛載；不另外監聽（見 Risks）。
- 監聽 `online`：離線恢復時使用者多半會切回頁面或操作，已由 `focus`／`visibilitychange` 涵蓋；多一個事件只增加測試面。

### Decision D5: 雲端讀取 `createRemoteRoundReader`

**Choice**: 同檔新增：

```ts
export function createRemoteRoundReader(
	userId: string,
	handlers: { onRound: (round: Round) => void; onUnauthorized: () => void },
): { read: () => void; dispose: () => void }
```

| 情況 | 行為 |
|---|---|
| `read()` 時已有在途請求或已 `dispose` | 不發請求 |
| `fetchRemoteRound(userId)` 回 `ok` 且 `value?.data` 為回合 | `onRound(round)` |
| `ok` 但 `value` 為 `undefined` 或 `data === null` | 不呼叫任何處理函式 |
| `unauthorized` | `onUnauthorized()` |
| `failed`、`rejected`、`conflict` | 不呼叫任何處理函式（不改狀態、不顯示提示） |
| 請求完成時已 `dispose` | 忽略結果 |

**Rationale**:
- 單一在途即「`focus` 與 `visibilitychange` 同時觸發只送一次」：兩者通常相隔數毫秒，第二次觸發時第一個 GET 仍在途。
- 讀取器以世代為單位建立（`userId`、`matchId`、儲存模式）並在世代結束時 `dispose`：符合 `user-data-sync`「雲端 store 以登入帳號為界」——世代內每個請求都帶該世代的 `userId`，舊世代結果不得套用。
- 讀取失敗不提示：計分板的可信資料是分槽（已成功載入），回合只用來對齊未開打的設定；為此把畫面換成錯誤提示或顯示「重試中」都會誤導使用者以為比分有問題。下一次切回頁面會再試。
- 401 交給 `session.refresh`（與分槽 store 一致）：refresh 後若帳號改變，選擇器會以新世代重新載入。

**Alternatives considered**:
- 在 `useRemoteMatchSlotStore` 內部讀回合：該 hook 的既有測試以「依呼叫順序回應、用完即失敗」的佇列替身 fetch（`useRemoteMatchSlotStore.test.tsx`），載入後多一個 GET 會吃掉為 PUT 準備的回應，需改動多個既有 it；也讓分槽 store 相依回合模型。
- 分槽與回合平行 GET：省一次往返，但要處理「回合先到、分槽未到」的狀態組合；對齊是低頻需求，先後依序較單純。畫面在對齊前會短暫顯示舊設定（見 Risks）。
- 新增後端端點「讀分槽並一併回傳本輪設定」：要改後端與 API 契約，超出需要。

### Decision D6: 選擇器的接線（`hooks/useScoreboardStore.ts` 內部）

**Choice**: 在 `useScoreboardStore` 內呼叫同檔一個**不匯出**的內部 hook，輸入：

- `source`：`mode === "local"` → `"local"`；`mode === "remote" && matchId !== null` → `"remote"`；其餘 `null`。
- 被選用那一方的 `dispatch`、`bindingStatus`、目前 `state.status`（以 ref 保存最新值）。
- `matchId`、`userId`、`session.refresh`。

一個 effect，依賴 `[source, matchId, userId, isBound, dispatch]`（`isBound` 為 `bindingStatus === "bound"`）：

1. `source === null`、`matchId === null`、`!isBound` 或（雲端）`userId === null` → 不做事。
2. 本機：`check = () => { if (statusRef.current === "setup") dispatch({ type: "ALIGN_WITH_ROUND", round }) }`，`round` 取 `readRound()`；`readRound()` 為 `null` 時不 dispatch。
3. 雲端：建立 `createRemoteRoundReader(userId, { onRound: (round) => dispatch(ALIGN), onUnauthorized: refresh })`；`check = () => { if (statusRef.current === "setup") reader.read() }`。
4. 立即執行一次 `check()`（綁定判定完成時），再 `subscribePageRevisit(check, { watchLocalRound: source === "local" })`。
5. cleanup：取消訂閱；雲端另 `reader.dispose()`。

`state.status` 不放進依賴：已開打後監聽仍在，但 `check` 直接略過，不發請求；這樣 UNDO 回到 `setup` 不會因 effect 重跑而多讀一次。

**Rationale**: 選擇器是唯一同時知道儲存模式、綁定狀態與帳號的地方；把接線放在同檔內部，`Scoreboard.tsx` 與兩個 store 的對外介面不變。本機只在 `local` 模式接線，所以登入時不會以本機回合對齊、也不會因對齊改寫本機分槽（`scoreboard`「本機模式的 localStorage 持久化」的雲端段落）。

**Alternatives considered**:
- 新增獨立的 hook 檔案（如 `hooks/useSlotRoundAlignment.ts`）：見 D7。
- 在 `Scoreboard.tsx` 接線：元件層會相依回合模型，違反 MODIFIED 後「`components/scoreboard/` SHALL NOT import 回合模型」。

### Decision D7: 放置位置與相依方向

**Choice**: 回合相關的程式碼只放在 `lib/matchmaker/scoreboard-binding.ts`、`lib/matchmaker/slot-round-recheck.ts`，由 `hooks/useScoreboardStore.ts`（與 `hooks/useRemoteMatchSlotStore.ts` 的 `applySlotAction`）呼叫。`lib/scoreboard/**`、`components/scoreboard/**` 不改、不 import 回合模型。**不新增 `hooks/` 下的檔案。**

**Rationale**:
- `scoreboard` 主 spec 的單向相依理由是「回合 schema 調整不應波及獨立計分板」：回合讀取只在綁定模式的接線層發生，獨立計分板不讀回合，理由仍成立；MODIFIED 把這條界線寫明。
- 不新增 hook 檔案：`hooks/hooksInventory.test.ts` 讀的是**主 spec** 的歸屬清單，apply 期間新增 hook 檔會在封存前一直紅燈，且需要額外 MODIFIED `pickleball-guide-page`。改為 `lib/` 純模組加上既有 hook 內的內部函式，兩者皆可避免。

**Alternatives considered**:
- 新 hook 檔＋`pickleball-guide-page` MODIFIED：守衛測試在主 spec 封存前必紅，等於讓 apply 期間的全套測試無法全綠。

### Decision D8: TDD 分層

**Choice**:
- §2（`scoreboard-binding`）：三個 it 皆為真紅燈；`alignSlotWithRound`、`applySlotAction` 以 `import * as` 取用後轉型呼叫，函式不存在時為執行期 TypeError。
- §3（`slot-round-recheck`）：RED commit 同時加入**只有型別與簽章的骨架**（`subscribePageRevisit` 回傳空的取消函式、`createRemoteRoundReader` 回傳空的 `read`／`dispose`，不加任何監聽、不發請求、不含分支），讓 tsc exit 0；五個 it 的失敗原因是行為不存在（回呼未被呼叫、請求數為 0）。
- §4（`useRemoteMatchSlotStore`）：一個 it 為真紅燈；RED 以 `as unknown as Action` 轉型 dispatch 對齊動作（現況未知 action 會被標 `dirty` 並 PUT 未改變的資料，斷言資料為 15 分制即失敗）。GREEN 後移除轉型。
- §5（`useScoreboardStore`）：五個 it 為真紅燈（現況完全不讀回合；雲端情境以「回合 GET 被發出」的斷言確保紅燈有鑑別力）；「已開打、場次失效或獨立計分板時不因本輪設定改變計分狀態也不寫入分槽」為 regression guard（現況即不變）。
- 每個 commit `pnpm -r exec tsc --noEmit` exit 0。

### Decision D9: 封存後的 spec 警告數

四條 ADDED Requirement 本文 ≤ 500 字（propose 量測：481、489、378、459；verify 第 1 輪 S1 補一句後「本機綁定場次的計分板頁對齊本輪設定」為 491）。三條 MODIFIED 皆以 python 從主 spec 複製整個區塊後只改預期的行：`match-stage`「尚未開打的計分板槽對齊該輪設定」改 1 行（本文 437 → 483，仍 ≤ 500，不新增警告）；`scoreboard`「對戰場次綁定與失效處理」改 2 行、「登入時獨立計分板以雲端為準」改 1 行並加 1 行（兩者封存前已超過 500 字、已在警告清單內）。封存後 `openspec validate --specs --strict` 的 WARNING 數 MUST 不多於封存前（161）。verify 第 1 輪（W1）另加 MODIFIED「綁定場次的隊伍標示」：45 行對 45 行、只改 1 行（相依界線半句），該區塊封存前已在警告清單內；以 /tmp 複本模擬封存，WARNING 仍為 161、`scoreboard` 與 `match-stage` 無重複標題。

### Decision D10: 本機對齊前重讀分槽（verify 第 1 輪 S1 補記）

**Choice**: `useRoundRealign` 的本機 `check` 在 `statusRef.current === "setup"` 之外，先以既有的 `lib/scoreboard/match-slots.ts` 的 `readMatchSlot`（與 mount 時讀分槽同一條讀取路徑；分槽資料損壞時的清除行為沿用既有）重讀 `scoreboard:matches:v1` 的該場條目；條目不存在或其 `status !== "setup"` 時直接返回，不讀回合、不 dispatch。條目仍為 `setup` 時照舊以 `readRound()` 讀回合並 dispatch `ALIGN_WITH_ROUND`。

**Rationale**:
- 本機的記憶體狀態只在 mount 時讀一次分槽，之後不監聽 `scoreboard:matches:v1` 的 `storage` 事件；分頁凍結或背景期間漏收事件時，另一分頁可能已開打該場。此時只看記憶體的 `setup` 會對齊並經 write effect 把槽寫回 `setup`，蓋掉另一分頁的進度。
- 只做「不對齊」而不 `HYDRATE` 分槽：重新讀取分槽進度屬 Non-Goals（「計分板頁重新讀取分槽本身」），本修正只關掉覆寫路徑。
- 雲端模式不需要：對齊寫入走帶 version 的 PUT，另一裝置已開打時 409 重新載入（Risks 第 2 項）。

**Alternatives considered**:
- 監聽 `scoreboard:matches:v1` 的 `storage` 事件並 `HYDRATE`：等於新增分槽同步行為，超出本 change。
- 把判定放進 `applySlotAction`：reducer 應維持純函式，不讀 storage。

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 |
|---|---|---|
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts` | 新增 3 個 it；既有 it 不改 | D2、D3 的純函式 |
| `nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx` | 新增 1 個 it；既有 it 與佇列替身不改 | D3 的雲端 reducer 行為；既有 it 不會 dispatch 對齊動作，store 本身不讀回合（D5），佇列不受影響 |
| `nextjs-pickball/hooks/useScoreboardStore.test.tsx` | 新增 6 個 it（verify 第 1 輪再加 3 個：S1 真紅燈 1、S6 regression guard 2，共 9 個）；既有 it 不改 | D6 的接線。既有的雲端綁定 it（「已登入且帶 matchId 時改用雲端分槽且不寫入 scoreboard:matches:v1」「選擇器把 session 的 user id 傳給雲端 hook」「regression guard：帶 matchId 的雲端分槽 GET 回 401 時呼叫 session.refresh」）以 `mockImplementation` 依路徑或方法回應：前者對回合 GET 回分槽形狀 → schema 不符為 `failed`、被忽略；中者對非分槽路徑回 `{ data: null, version: 0 }` → 不對齊；後者分槽 GET 即 401、不會進入 `bound`。三者預期不需修改，apply 1.2 實測確認 |
| `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts` | 新增 4 個 test（verify 第 1 輪 S3 只調整本 change 新增的 test，名稱不變） | — |
| `nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts` | 新增 2 個 test（verify 第 1 輪 S2 只調整本 change 新增的 test，名稱不變） | — |

新增檔：`nextjs-pickball/lib/matchmaker/slot-round-recheck.ts`、`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`（5 個 it）。
既有 it／test 的名稱與斷言一律不改。清單之外的既有測試需要修改時，停下回報 coordinator。

## 新增翻譯用語

無。本 change 不新增使用者可見文案（`messages/*.json` 不改）；雲端對齊寫入衝突時沿用既有的 `sync` 衝突提示。

## Risks / Trade-offs

- [Risk] 對齊前畫面會短暫顯示舊設定（本機一幀；雲端為分槽載入後到回合 GET 完成之間）→ Mitigation: 對齊只發生在 `setup`、不影響比分；E2E 以 Playwright 的自動等待斷言最終狀態。接受。
- [Risk] 另一台裝置剛開打同一場、本頁仍在舊的 `setup` 畫面時，本頁的對齊 PUT 收到 409 → 既有衝突重載載入已開打的分槽，並顯示「資料已在其他裝置更新」提示。已開打分槽不被覆寫（後端樂觀鎖）。接受並記入 proposal「已知限制」。
- [Risk] 主持人從對戰頁入口（C3）與已開著的計分板頁同時對齊同一槽 → 兩者寫入相同內容，後到者 409 後重載，內容一致，僅多一次提示 → 接受。
- [Risk] 常亮的場邊裝置不會重讀（使用者已裁決為操作面因應）→ Mitigation: proposal「已知限制」與 Non-Goals 記載，由主持人提醒重新整理。
- [Risk] bfcache 還原未觸發 `visibilitychange` 的瀏覽器 → Mitigation: 還原後的第一次 `focus` 也會觸發；App Router 的上一頁／下一頁多為重新掛載（載入即重讀）。preview 走查（7.7）以 iPhone 以外的桌機瀏覽器確認一次上一頁的行為。
- [Risk] 既有 E2E 在計分板頁攔截或計數 `/api/matchmaker/*` 的請求，計分板頁多一次回合 GET 後行為改變 → Mitigation: tasks 1.2 逐一讀過（propose 時已讀：`round-sync.spec.ts` 的「登入時經計分板完成的場次…」在返回對戰前才註冊回合 GET 的等待，且該槽當時為 `finished`、計分板頁不再讀回合；其他攔截回合的 test 只在對戰頁）；合併前 gate 的 `user-data` project 全綠才算數。
- [Risk] MODIFIED 區塊在 propose 後、apply 前被其他 change 改動 → Mitigation: tasks 1.2 以腳本比對，差異只能是預期的行；不符就以最新主 spec 重新產生。
- [Trade-off] 登入時，綁定且未開打的計分板頁每次載入、重新可見、取得焦點都多一次回合 GET（需要對齊時再加一次 PUT）。接受：單一使用者、低頻；已開打後不再讀。

## Migration Plan

1. 只改前端；合併後由使用者 push，沒有部署順序的額外要求（後端不變）。
2. 無資料 migration、無資料形狀變更（分槽仍為 `ScoreboardStateSchema`／`MatchSlotSchema`，對齊只改既有欄位的值；E2E 的「逐字相同」比對只涉及名單、回合、歷史三個 key，本 change 不寫它們）。
3. 回滾：還原 commit 重新部署，行為回到「只在入口對齊」。

## Open Questions

### propose 時的判定紀錄（2026-12-09）

- **主 spec 其他敘述是否過時（③）**：
  - `user-data-sync`「本機備份附加到雲端的 API」有一句「雲端 store 只在掛載與衝突時讀取，沒有輪詢」。判定**不需 MODIFIED**：該句說的是附加的名單與歷史何時在其他裝置可見；本 change 的回合讀取不在任何雲端 store 內（D5、D6 在選擇器接線），也不重新讀取名單、歷史或分槽，「沒有輪詢」仍成立。
  - `round-lifecycle`「登入時回合與場次分槽以雲端為準」：回合請求「MUST 經 `round-api.ts` 的薄包裝」——本 change 經 `fetchRemoteRound`，相符，不需 MODIFIED。C3 新增的「雲端模式進入計分板時對齊尚未開打的分槽」只描述入口，沒有「只在入口」的排他敘述，不需 MODIFIED。
  - `scoreboard`「綁定場次的隊伍標示」：`teamPlayers` 為快照、「需等重新走一次進入計分板的 seed 建立流程才會更新」。C3 起入口對齊已保留 `teamPlayers`（不更新），該句在 C3 封存時已不精確；本 change 同樣保留 `teamPlayers`、不改變此現況。判定屬既有落差，不在本 change 範圍，不 MODIFIED（如需修正另開 change）。
  - `pickleball-guide-page` 的 hooks 歸屬清單：不新增 hook 檔（D7），不需 MODIFIED。
  - `scoreboard`「計分方式設定與階段鎖定」「賽前設定與階段鎖定」：綁定場次忽略 `SET_SCORING_MODE`／`SET_TARGET_SCORE` 的規則不變；對齊動作不經這兩個 action（D3）。
- **資料形狀（④）**：`grep -rn "逐字相同" nextjs-pickball/tests/e2e` 只命中名單、回合、歷史的比對（`player-stats.spec.ts`、`locale-switcher.spec.ts`、`visual-export.spec.ts` 的註解）；本 change 不寫這三個 key、不改分槽 schema，無影響。
- **預期數字**：前端單元測試 258／1602 → **259／1617**（＋1 檔、＋15 個 it：§2 3、§3 5、§4 1、§5 6）；後端 29／244、核心 13／36 不變；`playwright test --list` 1122 → **1144 tests in 53 files**（`specs/` 4 個 × 5 個瀏覽器 project＋`user-data/` 2 個）。

### apply 1.2 查證紀錄（2026-12-09，分支起點 `main@18460d6b`）

- ① `openspec list --json` 只有本 change；`openspec/changes/archive/2026-12-08-align-setup-slot-with-round/` 存在。
- ② Context 表逐列相符：`alignSetupSlot` 只讀 seed 的 `targetScore`、`scoringMode`、`matchId`；核心 reducer `default: return state`（`reducer.ts` 133 行）；`useLocalScoreboardStore` 的 write effect（`bound`／`standalone` 時寫回）與 mount 一次的 read effect 如表所述；`trackedReducer` 為 `dirty: action.type !== "HYDRATE"`；`fetchRemoteRound` 以 `RoundGetResponseSchema`（`versionedEnvelopeSchema(RoundSchema)`）解析，結果種類 `ok`（`value` 可為 `undefined`，204）／`conflict`／`unauthorized`／`rejected`／`failed`（含 schema 不符）。
- ③ 三個 MODIFIED 區塊以腳本（`difflib` 對主 spec 同名區塊）比對：`match-stage`「尚未開打的計分板槽對齊該輪設定」37 對 37、1 行不同；`scoreboard`「對戰場次綁定與失效處理」69 對 69、2 行不同；「登入時獨立計分板以雲端為準」167 對 168、1 行不同＋1 行新增；主 spec 三個區塊尾端皆無 `---`。與 D9 預期相同，不需重產。
- ④ `useScoreboardStore.test.tsx` 三個雲端綁定 it：「已登入且帶 matchId…」對回合 GET 回分槽形狀 → schema 不符為 `failed`、忽略，PUT 仍只有 1 次；「選擇器把 session 的 user id…」對非分槽路徑回 `{ data: null, version: 0 }` → 不對齊，且其 `expectedUsers` 以 `/api/matchmaker/slots` 前綴過濾，回合 GET 不影響；「regression guard：…401…」分槽 GET 即 401、不進 `bound`、不發回合 GET。三者預期不需修改。`useRemoteMatchSlotStore.test.tsx` 的佇列替身：store 本身不讀回合，不受影響。
  E2E：計分板頁攔截／等待回合或分槽請求的 test——`round-sync.spec.ts`「登入時經計分板完成的場次…」的回合 GET 等待在 11 球打完（槽為 `finished`）後才註冊，計分板頁載入時那次回合 GET 早已完成；「登入時場次計分板的進度在重新整理後…」的槽與回合設定相同，不會多出對齊 PUT，重新整理後槽為 `playing`、不讀回合；`account-switch.spec.ts` 只在對戰頁或獨立計分板攔截；`scoreboard-sync.spec.ts` 只用獨立計分板。訪客側 `scoreboard-binding.spec.ts`、`i18n/scoreboard.spec.ts`、`i18n/no-cjk.spec.ts` 直接種入的槽皆為 `playing`／`finished`，不會被對齊。無疑慮項。
- ⑤ `git grep -n "useReducer(scoreboardReducer\|trackedReducer" -- nextjs-pickball/hooks ':!*.test.*'` 只命中 `useRemoteMatchSlotStore.ts`（38、92 行）與 `useRemoteScoreboardStore.ts`（40、86 行）。`useLocalScoreboardStore` 的 `useReducer(` 與 `scoreboardReducer` 分在兩行（`useScoreboardStore.ts`），因此第一個樣式不命中；`useRemoteScoreboardStore.ts` 的同名 `trackedReducer` 屬獨立計分板雲端 store，不在本 change 範圍、不改。位置與 design 所述一致。
- ⑥ `openspec validate align-scoreboard-slot-on-load --strict` valid；ADDED 標題與主 spec 既有標題無逐字重複、delta 內無重複；四條 ADDED 本文 481／489／378／459（≤ 500）。


### apply 階段紀錄（leader，2026-12-09）

- **Final review 後修正 delta 一句**：`specs/scoreboard/spec.md` MODIFIED「對戰場次綁定與失效處理」中「對齊所需的回合讀取與判定 MUST 集中於兩檔，只由 `useScoreboardStore.ts` 呼叫」範圍比實作與 D7 窄（`useRemoteMatchSlotStore.ts` 也以 `applySlotAction` 套用對齊；本機以 `readRound` 讀取），改為「判定集中於 `scoreboard-binding.ts`，頁面事件訂閱與雲端回合讀取集中於 `slot-round-recheck.ts`；回合讀取只由 `useScoreboardStore.ts` 發起，`useRemoteMatchSlotStore.ts` 只以 `applySlotAction` 套用對齊、不讀取回合」。同一行內改寫，D9 的差異行數不變（2 行不同），`validate --strict` valid。
- **後續評估（不在本 change 處理）**：`alignSlotWithRound` 未檢查回合中該場 `status` 是否為 `pending`。本機分頁凍結漏收 `storage` 事件、期間另一處改設定又手動送出該場比分，解凍後 `visibilitychange` 可能重寫已完成場次的槽；實務上設定在任一場開始後即鎖定，與「停在舊畫面的分頁計分也會寫回」屬同類既有問題，雲端有樂觀鎖。
- **給 7.6 gate**：`scoreboard-binding.spec.ts`「同一瀏覽器另一分頁改了本輪設定時已開著的計分板即時採用」是 repo 第一個依賴同 context 跨分頁 `storage` 事件的 E2E，請特別看 webkit／mobile-safari；`round-sync.spec.ts`「登入時已開著的計分板頁重新可見後採用雲端本輪設定」最後的 synced 斷言可能比中對齊前的舊值（不會 flaky，只是鑑別力弱）。失敗依 7.6 流程隔離重跑，不直接判為雜訊。
- **給 7.8 verify**：test-plan「計分板端不 import 回合」的 `git grep -e round-storage …` 會命中 `lib/scoreboard/storage.test.ts:211` 的既有註解（main 即有、非 import）；建議改用 `git grep -nE "from ['\"].*(round-storage|round-api|slot-round-recheck)" -- nextjs-pickball/components/scoreboard nextjs-pickball/lib/scoreboard`（無輸出）。
- **未處理的 minor（各組 Stage 2，不阻擋）**：A 組 golden path 未斷言 `isFirstServiceOfGame`、`makeBoundSlot` 重複寫 `matchId`；C 組「在途開打」it 放行回合後固定等 20ms 再 `focus`；分槽 PUT 401 後 `versionRef` 為 null 時對齊只改畫面不寫入（既有寫入守衛）；D 組新 helper 與既有 test 的內聯步驟重複、「計分板頁重新可見…」中「仍為舊設定」的斷言會立即通過。
- **7.4 build**：第一次 build 因 Google Fonts 下載失敗（暫時性網路）exit 1，重跑 exit 0。

## Verify 處置紀錄

### 第 1 輪（HEAD `3580e908`）：critical 0／warning 1／suggestion 6

| 編號 | 類別 | 問題 | 處置 |
|---|---|---|---|
| W1 | WARNING | 主 spec `scoreboard`「綁定場次的隊伍標示」寫「`scoreboard` capability 不得 import `lib/matchmaker/`」，與 MODIFIED「綁定的建立」改成的界線（`lib/scoreboard/`、`components/scoreboard/` 不 import 回合模型）矛盾 | coordinator 修正：（`94602609`）delta 新增 MODIFIED「綁定場次的隊伍標示」，以腳本從主 spec 整段複製、只改該半句為「`nextjs-pickball/lib/scoreboard/` 與 `nextjs-pickball/components/scoreboard/` 不得 import `lib/matchmaker/` 的計算邏輯（…；綁定場次的回合對齊例外見「對戰場次綁定與失效處理」）」；D9、proposal 同步；模擬封存 161 WARNING、無重複 |
| S1 | SUGGESTION | 本機模式只以記憶體狀態判定，漏收 `storage` 事件的分頁重新可見時可能把另一分頁已開打的分槽寫回為 `setup` | leader 修正（TDD，tasks §8.1～8.3）：delta ADDED「本機綁定場次的計分板頁對齊本輪設定」補一句（本文 378 → 491）與 Scenario「本機對齊前分槽已在其他分頁開打或移除時不對齊」，design 補 D10，`182c2c69`；RED `4b9d5b9c`（真紅燈，1 failed／30 passed，`expected 15 to be 11`，leader checkout 複驗）→ GREEN `56634f32`（本機 `check` 先以 `readMatchSlot` 重讀，不存在或非 `setup` 即返回）；Stage 1／Stage 2 APPROVED |
| S2 | SUGGESTION | `round-sync.spec.ts`「登入時已開著的計分板頁重新可見後採用雲端本輪設定」最後的 synced 斷言可能比對到對齊前，且未驗證雲端分槽寫回 | leader 修正（tasks §8.5）：`a4a7cd90`，在 `pageB` dispatch `visibilitychange` 前建立等待對齊 PUT（`version !== 0` 且 ok）的 `waitForResponse`，dispatch 後 await 再斷言 synced；名稱不變；未執行（合併前 gate）；Stage 1／Stage 2 APPROVED |
| S3 | SUGGESTION | `scoreboard-binding.spec.ts`「仍為舊設定」斷言立即通過、不具鑑別力 | leader 修正（tasks §8.6）：`c3947363`，補 `readMatchSlot` 斷言分槽仍為 11、`setup`、`scoringMode` 非 `rally`；名稱不變；未執行（合併前 gate）；Stage 1／Stage 2 APPROVED |
| S4 | SUGGESTION | test-plan「計分板端不 import 回合」的 grep 會命中既有註解，與預期「無輸出」不符 | coordinator 修正：（`94602609`）改為只抓 `from '…'` 的 import 樣式（實跑無輸出） |
| S5 | SUGGESTION | `nextjs-pickball/CLAUDE.md` 第 27、113、118 行未反映計分板頁重讀本輪設定 | coordinator 修正：（`94602609`）三處補上新行為與「本機 hook 不因雲端功能改動」的例外 |
| S6 | SUGGESTION | 雲端回合 GET 401 呼叫 `session.refresh`、換帳號丟棄在途讀取，只在讀取器層級有測試，hook 接線未釘住 | leader 補（tasks §8.4）：`295edf40`，「useScoreboardStore 對齊本輪設定」新增「regression guard：雲端綁定場次的回合 GET 回 401 時呼叫 session.refresh」「regression guard：換帳號後前一帳號在途的雲端回合讀取不套用」，加入即綠（33 passed），標 regression guard；對應 delta「雲端回合讀取成功才交出回合」「釋放後才到達的讀取結果被忽略」的 hook 接線，記於 test-plan；Stage 1／Stage 2 APPROVED |

第 1 輪修正後前端單元測試預期 259 檔／1620（＋3 個 it：S1 真紅燈 1、S6 regression guard 2）；`--list` 仍為 1144。未處理的 Stage 2 minor 見 tasks 8.7。

### 第 2 輪（HEAD `95f799f8`）：critical 0／warning 0／suggestion 6

| 編號 | 類別 | 問題 | 處置 |
|---|---|---|---|
| S1 | SUGGESTION | tasks 8.3、8.7 寫註解用詞 minor「未處理」，實已由 `95f799f8` 修正；W1、S4、S5 未記 commit | coordinator 修正：8.3、8.7 改記 `95f799f8`；第 1 輪 W1、S4、S5 補 `94602609` |
| S2 | SUGGESTION | test-plan 指令驗收仍寫「三個 MODIFIED」，缺「綁定場次的隊伍標示」小節；S1 列尾少一個 `|` | coordinator 修正：改為四個 MODIFIED 並補預期與「綁定場次的隊伍標示（MODIFIED）」小節；表格列尾 `|` 經腳本檢查全數齊備，未重現 |
| S3 | SUGGESTION | ADDED「本機綁定場次的計分板頁對齊本輪設定」只寫非 `setup` 時不對齊或寫入，實作連回合都不讀 | coordinator 修正：改為「SHALL NOT 讀取回合、對齊或寫入」，本文仍 ≤ 500 |
| S4 | SUGGESTION | `nextjs-pickball/CLAUDE.md:27` 把判定寫成 `applySlotAction`，且未提本機對齊前重讀分槽 | coordinator 修正：改寫為由 `applySlotAction` 套用、判定沿用 `alignSlotWithRound`／`alignSetupSlot`，並補 D10 |
| S5 | SUGGESTION | proposal「What Changes」未反映 D10 | coordinator 修正：補一句本機每次對齊前重讀分槽 |
| S6 | SUGGESTION | 本 change 新增的 E2E 寫死中文文案（同檔既有 test 亦同） | sonnet implementer 修正（`30b4023a`）：只改本 change 新增的 test，改由 `messages/zh-TW.json` 取值（`matchStage.court.openScoreboard`、`scoreboard.setup.backToMatchmaker`、`scoreboard.panel.scoreLabel`）；同檔既有 test 的字面量屬既有落差、不在本 change 範圍 |
