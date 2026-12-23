# Design: fix-doubles-serve-side

> 路徑除另註明外皆在 `nextjs-pickball/` 下；「核心」指 `packages/pickball-core/src/`。

## Context

提案時逐項查證 round-3 的 factCheck，結果：

1. **`getServeSide` 只看奇偶**（核心 `scoreboard/rules.ts` 第 4 行）。產品程式只有 `ServeIndicator.tsx` 與 `captions.ts` 呼叫；錄影比分燒錄（`score-overlay.ts`）、看板、後端都沒有左右場。成立。
2. **規則書**：5.A.1 的奇偶規則只寫在單打；雙打為 5.B.2、5.B.3、5.B.5、5.B.6。成立。5.B.3 也提到奇偶，但那是「開局先發者」應站的位置，不是發球員的位置。
3. **判定公式**：以四人站位追蹤器窮舉 10 球以內、兩種先發方共 4,094 種局面，公式不符 0 種，現行寫法不符 2,206 種。成立（factCheck 的 47% 是勝率各半的隨機模擬，兩者算法不同）。
4. **球場圖**：factCheck 未目視圖 3-1；本次已看規則書該頁，近端半場標示左發球區在左、右發球區在右。現行圖下半場 x=115 標右、x=285 標左，上半場也相反。成立。
5. **`guide.fouls.p1`**：與 `data/guide/shotTerms.ts` 對第三拍的定義（發球、回發球之後）矛盾。成立；全站其他「前兩拍」敘述都正確。
6. **既有測試並沒有釘住錯的行為**（與評審所列風險不同）：`rules.test.ts` 直接測 `getServeSide` 的奇偶，單打仍適用；`captions.test.ts`、`message-keys.test.ts` 的雙打狀態都沒有 `history`，依 D2 退回奇偶，斷言不必改。

`history` 是完整的：`RALLY_WON` 每次附加、`UNDO` 移除最後一筆後重播、沒有任何地方截斷；雲端與本機都以 `ScoreboardStateSchema` 整份存取。

## Goals

- 發球得分制雙打的左右場與規則書一致，計分板與字幕共用同一個判定。
- 舊紀錄不需轉換。
- 日後若使用者決定調整落地得分制，只需修改 `resolveServeSide`。

## Non-Goals

- 落地得分制雙打的左右場（見 Open Questions）。
- 顯示是哪一位球員在發球、接發球員站位。
- 計分、換發、勝負判定；已存檔的字幕；新增 E2E。

## Decisions

### D1：核心新增 `resolveServeSide(state)`

**Choice**：在核心 `scoreboard/rules.ts` 檔尾新增下列函式（已在 repo 外以同內容執行過，10 球內窮舉不符 0 種）。

```ts
/**
 * 依完整對戰狀態判定發球位置。
 *
 * 雙打發球得分制（規則書 5.B）：每次換發後由站在右側的球員先發，之後每得一分左右交替，
 * 所以看的是「本次取得發球權後得了幾分」，不是該隊總分；第二發球員是隊友，站在另一側。
 * 得分數由 history 重播得出，不另存欄位，舊紀錄因此直接適用。
 */
export function resolveServeSide(state: ScoreboardState): ServeSide {
	const servingScore = state.scores[state.servingTeam];
	if (state.mode === "singles" || state.scoringMode === "rally") {
		return getServeSide(servingScore);
	}

	// 從 0-0-2 開局重播；scoreAtSideOut 為發球方最近一次取得發球權時的分數，尚未換發過則為 null
	let replayed: ScoreboardState = {
		...state,
		scores: { us: 0, them: 0 },
		servingTeam: state.firstServer,
		serverNumber: 2,
		isFirstServiceOfGame: true,
	};
	let scoreAtSideOut: number | null = null;
	for (const event of state.history) {
		const next = applyRallyResult(replayed, event.winner);
		if (next.servingTeam !== replayed.servingTeam) {
			scoreAtSideOut = next.scores[next.servingTeam];
		}
		replayed = next;
	}

	const matchesHistory =
		replayed.scores.us === state.scores.us &&
		replayed.scores.them === state.scores.them &&
		replayed.servingTeam === state.servingTeam &&
		replayed.serverNumber === state.serverNumber;
	// 開局第一輪只有先發球員一人發球，位置由該隊分數決定（5.B.3）；
	// 歷史對不上時無從得知本輪得分，同樣以分數奇偶代替
	if (scoreAtSideOut === null || !matchesHistory) return getServeSide(servingScore);

	const firstServerSide = getServeSide(servingScore - scoreAtSideOut);
	if (state.serverNumber === 1) return firstServerSide;
	return firstServerSide === "right" ? "left" : "right";
}
```

`getServeSide` 的簽章與行為不變，只改上方註解：

```ts
// 單打的發球位置：發球方當局分數偶數 → 右場，奇數 → 左場。
// 落地得分制也沿用；雙打發球得分制不能直接用，請呼叫 resolveServeSide
```

**Rationale**：換發與第二發球員的判定沿用 `applyRallyResult`，不另寫一份規則。每次重繪重播一次，一局頂多百餘筆純運算，不需要快取。

**Alternatives considered**：
- 在 state 存「取得發球權時的分數」：讀取較簡單，但要改 schema、雲端資料與 reducer，進行中的舊比賽也沒有值。
- 由 history 尾端往回數：第一發球員失球、0-0-2 開局、換發那一球不得分都要特別處理，容易寫錯。
- 修改 `getServeSide` 的簽章：單打與落地得分制的規格與測試都直接引用它，沒有必要更動。

### D2：歷史對不上時退回分數奇偶

**Choice**：重播後的比分、發球方、發球員編號任一不符，就回傳 `getServeSide(該隊分數)`。

**Rationale**：正常操作不會產生這種狀態，只會出現在手工組出的測試資料或異常資料；顯示提示文字不值得讓頁面出錯。結果與改版前相同，既有測試資料不必重寫。

**Alternatives considered**：拋錯（計分板會整頁失效）；隱藏左右場（多一種畫面與文案，沒有實際使用情境）。

### D3：`ServeIndicator` 改收 `side`

**Choice**：

```ts
interface ServeIndicatorProps {
	side: ServeSide;
	serverNumber: ServerNumber;
	showServerNumber: boolean; // 由呼叫端決定：雙打且發球得分制才顯示
}
```

元件移除 `getServeSide` 的匯入與 `servingTeamScore`，其餘 JSX、class 不變。`TeamPanel` 在 `isServing` 下一行加：

```ts
// 非發球方的指示是隱藏的佔位，因此兩隊都用發球方的結果即可
const serveSide = resolveServeSide(state);
```

並把 `servingTeamScore={score}` 換成 `side={serveSide}`。

`captions.ts` 把 `const side = getServeSide(state.scores[state.servingTeam]);` 換成 `const side = resolveServeSide(state);`，匯入同步更換。

**Rationale**：判定需要完整狀態，展示元件只負責文字。非發球方那份維持 `invisible` 與 `aria-hidden`，版面不變。

**Alternatives considered**：把 `state` 整份傳給 `ServeIndicator`：展示元件會多依賴不需要的欄位。

### D4：球場圖對調 x 座標，不動 DOM 順序

**Choice**：`CourtDiagram.tsx` 的四個發球區 `<text>` 只改 `x`，文字、`y`、順序都不變：

| 順序 | 標籤 | y | x（前） | x（後） |
|---|---|---|---|---|
| 1 | `diagramLeftServiceCourt` | 140 | 115 | 285 |
| 2 | `diagramRightServiceCourt` | 140 | 285 | 115 |
| 3 | `diagramRightServiceCourt` | 555 | 115 | 285 |
| 4 | `diagramLeftServiceCourt` | 555 | 285 | 115 |

區塊上方註解改為 `{/* 發球區標籤：左右以該半場球員面向球網的方向為準（規則書圖 3-1） */}`。

**Rationale**：文字順序不變，首頁中文快照就不會因此改變。文字置中且左右對稱，不會超出圖框。

**Alternatives considered**：對調翻譯 key：畫面相同，但快照會多出與勘誤文字無關的差異。

### D5：`guide.fouls.p1` 只改第三拍那一句

**Choice**：只改 `messages/zh-TW.json` 的最後一句，`<strong>` 內的文字不動。

| 語系 | 內容（最後一句） |
|---|---|
| zh-TW（前） | `換句話說，<strong>比賽的前兩拍回球都必須是落地球</strong>，從第三拍開始才可以選擇截擊或打落地球。` |
| zh-TW（後） | `換句話說，<strong>比賽的前兩拍回球都必須是落地球</strong>（接球方回發球、發球方打第三拍），從第四拍開始才可以選擇截擊或打落地球。` |
| en（不改） | `In other words, <strong>the first two shots of every rally (the serve and the return) must bounce before they are hit</strong>; after that, players may choose to volley or play the ball off the bounce.` |

**Rationale**：括號直接列出是哪兩拍，不會被讀成發球與回發球本身。主 spec 規定首頁快照更新時強調片段不變，這個寫法符合。

**Alternatives considered**：把粗體改成「前兩拍（發球與回發球）都必須先落地」：與英文更接近，但會改到強調片段，需再修改「首頁的英文語系呈現」。

### D6：共用測試 helper

**Choice**：新增 `tests/helpers/play-rallies.ts`，供 `rules.test.ts`、`TeamPanel.test.tsx`、`captions.test.ts` 使用：

```ts
import { createInitialState, scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import type { MatchSettings, ScoreboardState, Team } from "@pickball/core/scoreboard/types";

/** 由贏球順序產生真實的對戰狀態（含得分歷史）；預設雙打、發球得分制、我方先發。 */
export function playRallies(
	winners: readonly Team[],
	settings: Partial<MatchSettings> = {},
): ScoreboardState {
	return winners.reduce<ScoreboardState>(
		(state, winner) => scoreboardReducer(state, { type: "RALLY_WON", winner }),
		createInitialState(settings),
	);
}
```

**Rationale**：三個檔都要有歷史的狀態，手寫欄位容易與規則不符。

### 使用者可見文案

沒有新增 key，只有 D5 一處修改。發球指示與字幕沿用 `scoreboard.serve.*`、`recording.caption.*`。**新增翻譯用語**：無。

### 授權修改的既有測試

只能依下表修改；其他既有測試轉紅時停下回報。

| 檔案 | 修改 | 依據 |
|---|---|---|
| `lib/scoreboard/rules.test.ts` | 匯入 `resolveServeSide`、`playRallies` 與所需型別；新增 7 個 it；既有 it「發球方贏 → 該方 +1，serverNumber 不變（左右場由分數奇偶推導）」刪去括號說明，斷言不動 | 括號內的說法對雙打不成立；主 spec 沒有引用這個名稱 |
| `components/scoreboard/ServeIndicator.en.test.tsx` | 8 處 `servingTeamScore={3}` 改 `side="left"`、`={4}` 改 `side="right"`；第一個 it 內說明奇偶的註解改為「兩種場邊都要實際渲染，才驗得到 select 的分支」；斷言與 it 名稱不動 | D3 的 props 變更 |
| `components/scoreboard/TeamPanel.test.tsx` | 匯入 `playRallies`；新增 2 個 it | 新行為 |
| `lib/scoreboard/recording/captions.test.ts` | 匯入 `playRallies`；新增 1 個 it；第一個 it 的註解改為「沒有得分歷史，退回分數奇偶：對方 5 分為奇數 → 左場」，斷言不動 | 新行為 |
| `messages/guide-rules.test.ts` | 新增 1 個 it | 勘誤 |
| `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` | 以 `-u` 更新單一檔案；差異恰為兩行（`blocks` 的犯規段與整頁 `text`），內容只有 D5 的句子 | 勘誤例外 |

預期不改即綠：`message-keys.test.ts`、`TeamPanel.en.test.tsx`、`TeamPanel.contract.test.ts`、`Scoreboard*.test.tsx`、`useRecordingSession*.test.tsx`、`reducer.test.ts`、核心套件與後端全部測試。E2E 沒有任何斷言檢查左右場文字，不修改。

### TDD 分層與預期紅燈

| 組 | RED | 預期 | 原因 |
|---|---|---|---|
| 核心 | `rules.test.ts` | 7 failed、21 passed | `resolveServeSide` 不存在 |
| 計分板 | `ServeIndicator.en.test.tsx`、`TeamPanel.test.tsx` | 2＋2 failed、4 passed | 元件不認得 `side`，右場都顯示成左場；面板仍用奇偶 |
| 字幕 | `captions.test.ts` | 1 failed、6 passed | 3 分顯示左場 |
| 勘誤 | `guide-rules.test.ts` | 1 failed、11 passed | 仍為「從第三拍開始」 |
| 球場圖 | `CourtDiagram.test.tsx` | 2 failed | 左右相反 |

核心與計分板的 RED commit 會有型別錯誤，所以 RED 與 GREEN 要在同一次派工內完成。

## Risks / Trade-offs

- [Risk] 使用者習慣舊的顯示，以為新版算錯 → Mitigation：proposal 附條號與原文，回報時說明。
- [Risk] 追蹤器與實作犯同一個錯 → Mitigation：追蹤器只搬動球員、不計算分數，並另外檢查 5.B.3 的不變條件。
- [Risk] 常亮的計分板頁仍跑舊程式 → Mitigation：回報時提醒重新整理。
- [Trade-off] 落地得分制雙打仍與規則書不同，兩種計分方式的左右場邏輯不一致；這是既有裁決，交由使用者決定。

## Migration Plan

沒有資料遷移。沿用既有流程合併進 `pre-develop`；還原 merge commit 即可回復，資料不受影響。

## Open Questions

1. **落地得分制雙打的左右場是否改為規則書寫法（待使用者決定，不阻擋本 change）**
   - 現況：發球方分數偶數右場、奇數左場。使用者 2026-12-08 裁決，見 `docs/scoring-mode-runbook-c1-c3.md` 第 25 行。
   - 規則書 14.A.4（暫行規則）："After each side out, service begins with the player correctly positioned on the right side according to the team's score. The server will alternate serving areas after each point is won, until a rally is lost."
   - 差別：依 14.A.4，換發後第一球一律由右場發；現況在取得發球權後為奇數分時顯示左場。
   - 若要改：另開 change，修改 `resolveServeSide` 的落地得分制分支與「計分規則 — 落地得分制」Requirement，呼叫端不必動。

## 審查處置

### 第 1 輪（2026-12-23；0 項）

審查者依規則書 5.A.1、5.B.2、5.B.3、5.B.5、5.B.6 原文另寫四人站位追蹤器：隨機 300 局逐球相符，其中 60 局逐球 Undo 亦相符；文件的 4,094 種局面、2,206 種不符重算相同；單打與落地得分制雙打結果不變。沒有需要修改的項目。
