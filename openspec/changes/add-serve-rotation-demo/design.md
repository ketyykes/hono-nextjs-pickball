# Design: add-serve-rotation-demo

## Context

路徑除另註明外皆在 `nextjs-pickball/` 下。以「排在前面的 change 都已合併封存」的程式碼為基準。

| # | 項目 | 查證結果（2026-12-23） |
|---|---|---|
| 1 | 規則 | 規則書 5.B.3：開局先發者在己隊分數 0 或偶數時站右側、奇數時站左側，搭檔相反，發球與接球時都適用。5.B.5：得分後左右交替。5.B.2：換邊發球後由站右側的人先發。開局先發者視為第二發球員，所以是 0-0-2 |
| 2 | 核心可直接用 | `@pickball/core/scoreboard/reducer` 的 `createInitialState()` 預設就是雙打、發球得分制、11 分、us 先發；`RALLY_WON`、`UNDO`、`RESET` 對應四個按鈕。`status` 為 `finished` 後忽略 `RALLY_WON`；沒有歷史時 `UNDO` 不變 |
| 3 | 不會多載 zod | `reducer.ts` 與 `rules.ts` 只以 `import type` 取 `types.ts`，打包後不含 zod |
| 4 | 段落結構 | `ServeSection` 是 server component，可以直接放 client 元件；內容依序是 p1、p2、`TipCard`、p3（雙打輪轉）、p4（單打） |
| 5 | 翻譯範圍 | 首頁的 client 翻譯只有 `home`，由 `client-namespaces-guide-tour.test.ts` 釘住；`guide` 不可送到前端。翻譯檔 key 深度上限為 3，`home.rotation.start` 剛好 3 層 |
| 6 | 列印守門 | `fix-guide-print-styles` 斷言首頁卡片恰 17 張、`guide-figure` 恰 1 個；`data-print="hide"` 是既有的隱藏標記 |
| 7 | 既有定位器 | `page.en.test.tsx` 與 `i18n/guide.spec.ts` 都以 `#court` 限定球場圖，新的 `role="img"` 不會混淆；沒有首頁測試計算按鈕或 `role="status"` 的數量 |

試跑：2026-12-23 在 repo 外以本文件的程式碼執行（沒有跑專案測試、沒有開瀏覽器）。10 球以內 2,047 個局面與獨立的站位追蹤器全部一致；`tsc`（專案設定）與 ESLint 皆 0 錯誤；以 happy-dom 實際按過得分、換發、換人、上一步、重來與一局結束，中英輸出如「使用者可見文案」；兩語系的球場圖轉成圖片目視，文字沒有重疊；以實際字型檔的字寬推算，兩語系的說明在 320 寬都不超過預留的四行。審查修正（讀法說明、Server／Receiver、字級）後以同樣方式重跑，結果相同。

## Goals

- 按一下就看得出：誰發、站哪裡、怎麼報、為什麼。
- 答案永遠和計分板一致，因為用的是同一套規則程式。
- 沒有 JavaScript 或還沒載入完時，看到的仍是正確的開局圖。

## Non-Goals

- 小考、題庫、分享、保存進度。
- 落地得分制（左右場規則尚待使用者裁決）與單打。
- 改寫 `guide.serve` 的任何文字、改 `CourtDiagram`。

## Decisions

### D1：站位與說明是純函式，規則交給核心

**Choice**：新增 `lib/guide/serve-rotation.ts`，全文：

```ts
// 首頁「雙打發球輪轉」互動用的純函式：比分、發球權與發球側都由核心套件決定，這裡只換算四個人的站位與說明。
import { scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import { resolveServeSide } from "@pickball/core/scoreboard/rules";
import type { ScoreboardState, ServeSide, Team } from "@pickball/core/scoreboard/types";

export type TeamLabel = "A" | "B";
export type PlayerLabel = `${TeamLabel}${1 | 2}`;

export const TEAM_LABELS = { us: "A", them: "B" } as const satisfies Record<Team, TeamLabel>;

export interface RotationView {
	/** 每隊站在右側與左側的球員，左右以面向球網為準。 */
	positions: Record<Team, Record<ServeSide, PlayerLabel>>;
	/** 下一球的發球員與接發球員；這局已結束時為 `null`。 */
	serve: { team: Team; side: ServeSide; server: PlayerLabel; receiver: PlayerLabel } | null;
	/** 下一球的報分；這局已結束時只有兩隊分數。 */
	scoreCall: string;
}

export type RotationNote =
	| { kind: "start" }
	| { kind: "point"; team: TeamLabel; server: PlayerLabel }
	| { kind: "secondServer"; team: TeamLabel; server: PlayerLabel; side: ServeSide }
	| { kind: "sideOut"; from: TeamLabel; to: TeamLabel; server: PlayerLabel }
	| { kind: "finished"; team: TeamLabel };

// 規則書 5.B.3：開局站右側的人，在該隊分數為偶數時站右側、奇數時站左側
function positionsOf(team: Team, score: number): Record<ServeSide, PlayerLabel> {
	const label = TEAM_LABELS[team];
	if (score % 2 === 0) return { right: `${label}1`, left: `${label}2` };
	return { right: `${label}2`, left: `${label}1` };
}

export function getRotationView(state: ScoreboardState): RotationView {
	const { scores, servingTeam, serverNumber } = state;
	const receivingTeam: Team = servingTeam === "us" ? "them" : "us";
	const positions = { us: positionsOf("us", scores.us), them: positionsOf("them", scores.them) };
	const scoreText = `${scores[servingTeam]}-${scores[receivingTeam]}`;
	if (state.status === "finished") return { positions, serve: null, scoreCall: scoreText };

	const side = resolveServeSide(state);
	return {
		positions,
		serve: {
			team: servingTeam,
			side,
			server: positions[servingTeam][side],
			// 兩隊面對面，斜對角的人站在自己的同一側
			receiver: positions[receivingTeam][side],
		},
		scoreCall: `${scoreText}-${serverNumber}`,
	};
}

/** 說明最後一球為什麼造成目前的站位；還沒打任何一球時說明開局。 */
export function describeLastRally(state: ScoreboardState): RotationNote {
	if (state.winner !== null) return { kind: "finished", team: TEAM_LABELS[state.winner] };
	const { serve } = getRotationView(state);
	if (serve === null || state.history.length === 0) return { kind: "start" };

	const before = scoreboardReducer(state, { type: "UNDO" });
	const team = TEAM_LABELS[state.servingTeam];
	if (before.servingTeam !== state.servingTeam) {
		return { kind: "sideOut", from: TEAM_LABELS[before.servingTeam], to: team, server: serve.server };
	}
	if (before.serverNumber !== state.serverNumber) {
		return { kind: "secondServer", team, server: serve.server, side: serve.side };
	}
	return { kind: "point", team, server: serve.server };
}
```

**Rationale**：發球員就是「發球隊站在 `resolveServeSide` 那一側的人」，不必另外記是誰發。說明由「最後一球前後的差異」推出，所以按「上一步」後自然顯示前一個局面的說明，元件不必多存狀態。

**Alternatives considered**：
- 用追蹤器自己搬動四個人：等於另寫一套規則，日後可能和計分板不一致。追蹤器只留在測試裡當對照。
- 在核心套件新增站位函式：只有這裡用得到，不擴大核心。

### D2：元件

**Choice**：新增 `components/guide/ServeRotationDemo.tsx`，全文：

```tsx
"use client";

import { useReducer } from "react";
import { useTranslations } from "next-intl";
import { createInitialState, scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import type { ServeSide, Team } from "@pickball/core/scoreboard/types";
import { Button } from "@/components/ui/button";
import {
	describeLastRally,
	getRotationView,
	TEAM_LABELS,
	type PlayerLabel,
	type RotationNote,
} from "@/lib/guide/serve-rotation";

// A 隊在下半場、B 隊在上半場；左右以面向球網為準，所以 B 隊的右側在畫面左邊（與 CourtDiagram 一致）
const SPOTS: Record<Team, Record<ServeSide, { x: number; y: number }>> = {
	us: { right: { x: 230, y: 236 }, left: { x: 90, y: 236 } },
	them: { right: { x: 90, y: 64 }, left: { x: 230, y: 64 } },
};
const SERVICE_COURT_TOP: Record<Team, number> = { us: 194, them: 10 };
const ROLE_LABEL_OFFSET: Record<Team, number> = { us: 44, them: -34 };

// 順序固定，球員互換位置時 React 才會移動同一個元素，過場動畫才成立
const PLAYERS: ReadonlyArray<{ team: Team; player: PlayerLabel }> = [
	{ team: "us", player: "A1" },
	{ team: "us", player: "A2" },
	{ team: "them", player: "B1" },
	{ team: "them", player: "B2" },
];

const TEAMS = ["us", "them"] as const satisfies readonly Team[];

const BUTTON_CLASS = "h-11 px-2 leading-tight whitespace-normal aria-disabled:cursor-default aria-disabled:opacity-50";

export function ServeRotationDemo() {
	const t = useTranslations("home.rotation");
	const [state, dispatch] = useReducer(scoreboardReducer, undefined, () => createInitialState());
	const { positions, serve, scoreCall } = getRotationView(state);
	const isFinished = serve === null;
	const isAtStart = state.history.length === 0;
	const receivingTeam: Team = state.servingTeam === "us" ? "them" : "us";

	function noteText(note: RotationNote): string {
		switch (note.kind) {
			case "start":
				return t("start");
			case "point":
				return t("point", { team: note.team, server: note.server });
			case "secondServer":
				return t("secondServer", { team: note.team, server: note.server, side: note.side });
			case "sideOut":
				return t("sideOut", { from: note.from, to: note.to, server: note.server });
			case "finished":
				return t("finished", { team: note.team });
		}
	}

	const placement = t("courtLabel", {
		aRight: positions.us.right,
		aLeft: positions.us.left,
		bRight: positions.them.right,
		bLeft: positions.them.left,
	});
	const courtLabel =
		serve === null
			? placement
			: `${placement} ${t("serveLabel", { server: serve.server, receiver: serve.receiver })}`;

	return (
		<div
			role="group"
			aria-labelledby="serve-rotation-title"
			data-print="hide"
			className="flex flex-col gap-4 rounded-2xl border bg-card p-3 leading-relaxed sm:p-6"
		>
			<div>
				<p id="serve-rotation-title" className="font-bold text-foreground">
					{t("title")}
				</p>
				<p className="text-sm">{t("intro")}</p>
			</div>

			<div role="status" className="text-center">
				<p className="text-sm">{isFinished ? t("finalCaption") : t("scoreCaption")}</p>
				<p className="font-outfit text-4xl leading-tight font-bold tabular-nums text-foreground">
					{scoreCall}
				</p>
				{/* 固定高度，說明長短不一時下方的球場與按鈕才不會跳動 */}
				<p className="mt-1 min-h-24 text-sm leading-6 sm:min-h-12">{noteText(describeLastRally(state))}</p>
			</div>

			<svg
				viewBox="0 0 320 300"
				xmlns="http://www.w3.org/2000/svg"
				className="mx-auto h-auto w-full max-w-[420px] rounded-xl bg-emerald-700"
				role="img"
				aria-label={courtLabel}
			>
				{/* 接發球員所在的發球區：發球要落在這裡 */}
				{serve !== null && (
					<rect
						data-part="target"
						x={SPOTS[receivingTeam][serve.side].x - 70}
						y={SERVICE_COURT_TOP[receivingTeam]}
						width="140"
						height="96"
						className="fill-emerald-900"
					/>
				)}
				{/* 外框、兩條廚房線與兩段中線；示意圖，長寬不按比例 */}
				<path
					d="M20 10H300V290H20ZM20 106H300M20 194H300M160 10V106M160 194V290"
					fill="none"
					stroke="white"
					strokeWidth="2"
				/>
				{/* 球網 */}
				<line x1="20" y1="150" x2="300" y2="150" stroke="white" strokeWidth="4" strokeDasharray="8 4" />
				{PLAYERS.map(({ team, player }) => {
					const spot = SPOTS[team][positions[team].right === player ? "right" : "left"];
					const isServer = serve?.server === player;
					const isReceiver = serve?.receiver === player;
					return (
						<g
							key={player}
							data-player={player}
							className="transition-transform duration-300 motion-reduce:transition-none"
							style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}
						>
							{isServer && <circle r="26" fill="none" strokeWidth="4" className="stroke-lime-300" />}
							<circle r="20" stroke="white" strokeWidth="2" className={team === "us" ? "fill-white" : "fill-slate-900"} />
							<text
								y="6"
								textAnchor="middle"
								fontSize="18"
								fontWeight="700"
								className={team === "us" ? "fill-slate-900" : "fill-white"}
							>
								{player}
							</text>
							{(isServer || isReceiver) && (
								<text
									y={ROLE_LABEL_OFFSET[team]}
									textAnchor="middle"
									fontSize="18"
									fontWeight="700"
									className="fill-white"
								>
									{isServer ? t("serving") : t("receiving")}
								</text>
							)}
						</g>
					);
				})}
			</svg>

			{/* 不能按時用 aria-disabled 而不是 disabled，鍵盤焦點才不會掉到 body；多按由核心 reducer 忽略 */}
			<div className="grid grid-cols-2 gap-2">
				{TEAMS.map((team) => (
					<Button
						key={team}
						variant={team === "us" ? "outline" : "default"}
						aria-disabled={isFinished}
						className={BUTTON_CLASS}
						onClick={() => dispatch({ type: "RALLY_WON", winner: team })}
					>
						{t("teamWins", { team: TEAM_LABELS[team] })}
					</Button>
				))}
				<Button variant="secondary" aria-disabled={isAtStart} className={BUTTON_CLASS} onClick={() => dispatch({ type: "UNDO" })}>
					{t("undo")}
				</Button>
				<Button variant="secondary" aria-disabled={isAtStart} className={BUTTON_CLASS} onClick={() => dispatch({ type: "RESET" })}>
					{t("reset")}
				</Button>
			</div>
		</div>
	);
}
```

- **先說明怎麼讀**：發球段落排在計分段落之前，讀者看到這裡時還不知道三個數字的意思；B 隊的右側又畫在畫面左邊。兩件事都寫在固定的 `intro`，不放進 `role="status"`，報讀器才不會每球重讀。
- **版面順序**：標題與讀法、報分與說明、球場、按鈕。說明區固定最小高度（窄螢幕 4 行、`sm` 以上 2 行），按鈕不會隨說明長短移動，連續點擊不會按錯。
- **375 寬**：扣掉頁面與卡片內距後球場約 285 × 267px，從報分到按鈕約 560px 高（推算）。圖中文字為 18 單位，375 寬約 16px、320 寬約 13px。球場上下縮短，不按實際比例，所以程式註解寫明是示意圖。
- **不只靠顏色**：發球員與接發球員都有文字標示；兩隊除了白底、深底之外，圓點內就是名字。
- **報讀器**：`role="status"` 一開始就存在，更新時整段讀出報分與原因。球場圖的無障礙名稱列出全部站位。
- **按鈕**：`h-11`（44px）；用 `aria-disabled` 不用 `disabled`，焦點不會掉到 `body`；多按由 reducer 忽略，不必另加判斷。
- **減少動態**：`motion-reduce:transition-none` 由 CSS 決定，伺服器輸出就生效，不需要 `useReducedMotion`。
- 不用 `Card`、不加 `guide-*` 標記（Context 6）。

**Alternatives considered**：
- 橫向球場：高度較省，但「右側」會變成畫面的下方，和指南的球場圖方向不同，初學者更難對照。
- 點球員或拖曳：觸控與鍵盤都較難操作，也看不出要做什麼。
- 每一步都開新的狀態歷程列表：畫面變長，「上一步」已足夠。

### D3：放進發球段落

**Choice**：`components/guide/ServeSection.tsx` 匯入元件，在 p3 與 p4 之間加一行：

```tsx
<p>{t.rich("serve.p3", { strong })}</p>
<ServeRotationDemo />
<p>{t.rich("serve.p4", { strong })}</p>
```

**Rationale**：緊接在被說明的那段文字之後；不開新頁。

### D4：站位追蹤器搬到共用 helper

**Choice**：新增 `tests/helpers/court-tracker.ts`，把 `lib/scoreboard/rules.test.ts` 內的 `CourtTracker`、`startTracker`、`trackRally` 連同上方兩行註解原樣搬過去並加上 `export`；`rules.test.ts` 改為匯入。內容與斷言不變。

**Rationale**：兩個測試檔要用同一個獨立對照，複製 40 行會各自走樣。追蹤器的球員名為 `us-A`、`us-B`、`them-A`、`them-B`，新測試以對照表換成 A1、A2、B1、B2。

### D5：文件與註解

`i18n/client-namespaces.ts` 的 `home` 註解原寫「只有 Hero 與目錄列這兩個 client 元件要翻譯」，改為「Hero、目錄列與雙打輪轉互動這三個 client 元件要翻譯」，其餘文字與清單值不動。

`CLAUDE.md`「目錄約定」中 `guide/` 的 client／server 分界：client component 清單的 `PartDivider` 之後加 `ServeRotationDemo`（該清單列出 `Hero`、`TocBar`、`PartDivider`、`shared/{…}`），括號內的原因補上「`ServeRotationDemo` 需要互動，規則一律取自核心 reducer 與 `resolveServeSide`，換算在 `lib/guide/serve-rotation.ts`，翻譯取 `home.rotation`」。

### D6：審查處置

- **圖上的角色標示與落點區塊沒有測試守住**：「按下哪隊贏球後…」每一步都核對四個人的座標、發球與接球標示，以及落點區塊的位置（regression guard；四種故意改壞都會轉紅）。
- **英文按鈕 Team A wins 像是贏整局**：改為「Team A won the rally」，與說明文字用詞一致；窄螢幕一行放不下時在按鈕內換行。

## 使用者可見文案

中英各 16 個 key，放在 `home` 的最後（`tocLabel` 之後），原樣貼入。

zh-TW：

```json
"rotation": {
	"title": "按按看：雙打發球怎麼輪",
	"intro": "選這一球誰贏，看四個人怎麼站、下一球誰發。報分的三個數字依序是：發球隊分數、接球隊分數、第幾位發球員。左右以面向球網為準。",
	"scoreCaption": "下一球這樣報分",
	"finalCaption": "終場比分",
	"start": "開局由站右側的 A1 發球。A 隊這一輪只有 A1 能發，直接算第二發球員，所以最後報 2。",
	"point": "{team} 隊發球又贏球，得 1 分。{team}1 和 {team}2 互換左右，{server} 繼續發。",
	"secondServer": "{team} 隊輸球，兩隊都不加分。換第二發球員 {server} 從{side, select, right {右側} other {左側}}發，大家站的位置不變。",
	"sideOut": "{from} 隊輸球，換邊發球，兩隊都不加分。{to} 隊由站右側的 {server} 先發，是第一發球員。",
	"finished": "{team} 隊贏得這一局：達到 11 分，而且至少領先 2 分。",
	"serving": "發球",
	"receiving": "接球",
	"courtLabel": "球場站位：A 隊右側 {aRight}、左側 {aLeft}；B 隊右側 {bRight}、左側 {bLeft}。",
	"serveLabel": "{server} 發球給 {receiver}。",
	"teamWins": "{team} 隊贏這球",
	"undo": "上一步",
	"reset": "重來"
}
```

en：

```json
"rotation": {
	"title": "Try it: how the doubles serve rotates",
	"intro": "Choose who wins each rally and see who serves next. The three numbers are the serving team's score, receiving team's score, and server number. Left and right are as you face the net.",
	"scoreCaption": "Call this score next",
	"finalCaption": "Final score",
	"start": "A1, on the right, serves first. Only A1 serves in Team A's opening turn, counting as the second server, so the last number is 2.",
	"point": "Team {team} won the rally on its own serve and scores 1 point. {team}1 and {team}2 swap sides, and {server} keeps serving.",
	"secondServer": "Team {team} lost the rally, and no one scores. {server} is now the second server, serving from the {side, select, right {right} other {left}}. No one moves.",
	"sideOut": "Team {from} lost the rally: side out, and no one scores. {server}, on Team {to}'s right, is the first server.",
	"finished": "Team {team} wins the game, with at least 11 points and a lead of 2 or more.",
	"serving": "Server",
	"receiving": "Receiver",
	"courtLabel": "Court positions: Team A has {aRight} on the right and {aLeft} on the left; Team B has {bRight} on the right and {bLeft} on the left.",
	"serveLabel": "{server} serves to {receiver}.",
	"teamWins": "Team {team} won the rally",
	"undo": "Undo",
	"reset": "Start over"
}
```

「A1」「B2」這類代號兩語系相同，由程式組出，不翻譯。圖上的短標示英文用 Server／Receiver（術語表「發球員／接發球員」）。中文不用「他／她」指稱球員。

## 新增翻譯用語

| 中文 | 英文 | 說明 |
|---|---|---|
| 終場比分 | Final score | 輪轉互動 |
| 互換左右 | swap sides | 同隊兩人交換位置，不是 side out |
| 重來（輪轉互動） | Start over | 回到 0-0-2 |

「第一／第二發球員」沿用指南的 first server／second server；「上一步」沿用 Undo。

## 授權修改的既有測試

| 檔案 | 允許的修改 |
|---|---|
| `lib/scoreboard/rules.test.ts` | 刪除搬走的追蹤器定義，改為從 `@/tests/helpers/court-tracker` 匯入；測試名稱與斷言一字不改 |
| `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` | 以 `-u` 更新。差異只能是：`text` 與發球段落所屬的 `blocks` 項目多出互動區文字；`ariaLabels` 多一筆球場圖名稱。`emphasis` 不變 |

其他既有測試轉紅時停下回報，不改測試遷就。

## TDD 分層與預期紅燈

| 檔案 | 層級 | it | RED 時的結果 |
|---|---|---|---|
| `lib/guide/serve-rotation.test.ts` | 純函式 | 6 | 整檔載入失敗（1 個 failed suite、0 個 it） |
| `components/guide/ServeRotationDemo.test.tsx` | 元件 | 6 | 整檔載入失敗 |
| `components/guide/ServeSection.rotation.test.tsx` | 元件 | 1 | 1 failed：找不到 `role="group"` |

合計 3 檔、13 個 it，全部是真紅燈。`rules.test.ts` 的搬移是重構，前後都是綠燈。E2E 1 檔 2 個 test，由合併前 gate 驗收，不宣稱紅燈。

## Risks / Trade-offs

- [Risk] 首頁多載入的 JavaScript 拖慢載入 → Mitigation：試算 gzip 後約 2.7 KB；驗收時比較前後 build 的首頁大小並記錄。超過 5 KB 時先查原因再合併。
- [Risk] 頁面還沒載入完就按，按鈕沒有反應 → Mitigation：互動區在首屏以下，捲到時通常已載入；先看到的仍是正確的開局圖。
- [Risk] 有些瀏覽器的 SVG `transform` 過場表現不同 → Mitigation：過場失效時球員直接到位，資訊不受影響；gate 在五個瀏覽器執行。
- [Risk] 初學者把「A 隊贏這球」理解成得分 → Mitigation：接球方贏球時，說明第一句就寫「兩隊都不加分」。
- [Risk] `change/site-editorial-redesign` 日後合併會衝突 → Mitigation：對既有檔案只加一行與一個匯入。

## Migration Plan

純前端新增，部署即生效；回退只需還原 commit。

## Open Questions

（無阻擋項）文案請使用者在推送前看過。
