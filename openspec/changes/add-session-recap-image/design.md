# Design: add-session-recap-image

## Context

讀檔時工作樹為 `change/show-hero-before-hydration`，與 `pre-develop` 的差異不涉及歷史與匯出相關檔案。本 change 以「本批前六個 change 都已合併封存」的程式碼為基準；其中四個在撰寫時尚未實作，介面讀自各自的 design，tasks 1.2 要核對。路徑除另註明外皆在 `nextjs-pickball/` 下。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 紀錄內容 | `@pickball/core/matchmaker/history` 的 `MatchHistoryEntry` 含對戰時間、比分、勝方與球員姓名快照，也含強度（`rating`、`ratingBefore`、`ratingAfter`），所以戰報不能直接把紀錄交給繪圖 |
| 2 | 今日範圍 | `HistoryView` 以 `filterHistoryByRange` 取今日，`RemoteHistoryView` 由後端依前端算好的裝置時區界線取今日；兩者都在記憶體持有完整陣列，不需另外讀取 |
| 3 | 既有統計 | `lib/matchmaker/player-stats.ts` 的最常搭檔是「每位球員各自的」，且排序含強度；沒有連勝與最接近的一場。計算目的不同，不重用 |
| 4 | 繪圖分工 | `export-scene.ts` 組內容、`scene-canvas.ts` 繪製並下載 JPG（例外層）；`lib/scoreboard/recording/score-overlay.ts` 以注入的量測函式截斷姓名 |
| 5 | 分享檔案 | `lib/scoreboard/recording/save-video.ts` 的 `saveVideo(file, deps)`：`canShare` 通過才分享，`AbortError` 不下載，其他失敗改為下載。`lib/share/share-text.ts`（前面 change 新增）只處理文字與網址 |
| 6 | Web Share | MDN（Context7 查詢）：`navigator.share` 需要使用者操作當下的 transient activation；PNG 屬常見可分享類型；前一次分享未結束再呼叫會丟 `InvalidStateError` |
| 7 | 字型 | MDN：`document.fonts.load(font, text)` 只載入涵蓋 `text` 字元的字型檔，任一載入失敗即 reject。`document.fonts.ready` 只等頁面已用到的字，畫布才用到的字不保證已載入。body 字型清單另含後備字型 `Noto Sans TC Fallback`，來源是 `local("Arial")`（現行建置產物與 `self-host-fonts` 提案都是）；裝置沒有 Arial 時，`load()` 在 Chromium、Firefox 立刻 reject，此時網頁字型仍在下載。2026-12-23 以 repo 的 Playwright 在空白頁實測（字型檔延遲 1.5 秒）：兩者約 4ms 就 reject，WebKit 等到載入完成；之後再等 `document.fonts.ready`，三個瀏覽器都在約 1.5 秒字型載入後才繼續 |
| 8 | 單元測試環境 | happy-dom 20.10.2 的 `Navigator` 沒有 `share`／`canShare`，也沒有 2D context |
| 9 | 翻譯替身 | `tests/i18n-mock.ts` 的 `useTranslations` 每次 render 都回傳新的函式，放進 effect 相依會無限重跑 |
| 10 | 翻譯範圍 | `CLIENT_NAMESPACES.matchmaker` 已含 `matchmakerHistory`、`ui`。`navbar` 屬於 `shell`，巢狀 provider 整包取代上層，歷史頁取不到 `navbar.brand` |
| 11 | 站台網址 | `lib/site-origin.ts` 的 `SITE_ORIGIN`（由 `add-share-preview-and-search-metadata` 新增） |
| 12 | 主 spec | 前六個 change 都沒有修改 `match-history`；`visual-export` 只規範單一回合的對戰表，不衝突 |
| 13 | 本文程式碼 | 2026-12-23 以現有 `tsconfig.json`、ESLint 設定在記憶體中檢查 D1～D6 的程式碼（文案與 `site-origin.ts` 以本文內容代入）：型別錯誤 0、lint 0。D3 的 `document.fonts.ready` 與 D6 的註解為之後依審查加入，兩段已重跑 lint（0），型別未重跑，由 tasks 3.3、4.1 的 tsc 確認。D1、D2 另以測試計畫的範例實跑，結果即該處的期望值；瀏覽器繪製尚未執行 |

### 授權修改的既有測試

無。`HistoryView*.test.tsx`、`RemoteHistoryView*.test.tsx`、`RecordingPanel*.test.tsx`、`matchmaker-history.spec.ts`、`i18n/matchmaker-data.spec.ts` 都必須不改即綠；任何既有測試轉紅時停下回報。

### 使用者可見文案

放在 `matchmakerHistory.recap`，接在 `matchmakerHistory.card` 之後，兩檔同 key、同順序：

| key | zh-TW | en |
|---|---|---|
| `trigger` | 製作今日戰報 | Create today's recap |
| `title` | 球局戰報 | Session Recap |
| `description` | 圖片只在這台裝置上產生，不會上傳。 | The image is created on this device and is never uploaded. |
| `hideNames` | 隱藏姓名 | Hide player names |
| `namesNotice` | 圖片包含球員姓名，分享前請先確認大家都同意。 | The image includes player names. Make sure everyone agrees before you share it. |
| `hiddenNotice` | 圖片上的姓名會改為「球員 1」「球員 2」。 | Names in the image are replaced with Player 1, Player 2, and so on. |
| `drawing` | 正在產生圖片… | Creating the image… |
| `ready` | 圖片已產生，可以分享了。 | The image is ready to share. |
| `failed` | 無法產生圖片，請關閉視窗後再試一次。 | Couldn't create the image. Close this window and try again. |
| `previewAlt` | `戰報圖片預覽：{matches} 場、{players} 人、總得分 {points}` | `Recap image preview. Matches: {matches}, players: {players}, total points: {points}` |
| `save` | 分享或下載圖片 | Share or download image |
| `siteName` | 匹克球指南 | Pickleball Guide |
| `nameSeparator` | `、` | `, `（逗號加一個半形空格） |
| `matchesLabel` | 總場次 | Matches |
| `playersLabel` | 上場人數 | Players |
| `pointsLabel` | 總得分 | Total points |
| `closestMatch` | `{count, plural, =1 {本場比分} other {最接近的一場}}` | `{count, plural, =1 {Match score} other {Closest match}}` |
| `longestWinStreak` | 最長連勝 | Longest win streak |
| `mostPlayed` | 出場最多 | Most matches played |
| `topPartners` | 最常搭檔 | Top partners |
| `wins` | `{count} 連勝` | `{count} wins` |
| `matches` | `{count} 場` | `{count} matches` |
| `tiedPlayers` | `{count} 人並列` | `{count} players tied` |
| `tiedPairs` | `{count} 組並列` | `{count} pairs tied` |
| `hiddenPlayer` | `球員 {number}` | `Player {number}` |

`wins`、`matches`、`tiedPlayers`、`tiedPairs` 的數字一定 ≥ 2（D1、D2），英文不需要單數。`siteName` 與 `navbar.brand` 同值；為了一個字串把整個 `navbar` 加進歷史頁範圍不划算（Context 10）。

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」：

| zh-TW | en | 備註 |
|---|---|---|
| 戰報（球局戰報） | recap（Session Recap） | 當天對戰紀錄整理成的圖片 |
| 最接近的一場 | Closest match | 分差最小的一場 |
| 連勝 | win streak；`N wins` | 對戰連勝；每日挑戰的連續天數仍用「連續 N 天」 |
| 隱藏姓名 | Hide player names | |
| 並列 | tied | |

## Goals / Non-Goals

**Goals:**
- 歷史頁有今日紀錄時，兩次點擊內產生一張可直接傳到群組的圖片
- 訪客與登入者用同一個元件、同一份統計規則
- 圖片不含強度分數，姓名可隱藏，過程不寫入也不送出資料
- 統計、版面與隱藏姓名都由純函式決定，可單元測試

**Non-Goals:**
- 上傳圖片、公開戰報網址、任何後端或資料庫改動
- 月度或年度回顧、個人卡片、照片合成、勝率排名
- 改變歷史頁與統計頁既有的計算與呈現
- 重新命名或搬移 `save-video.ts`

## Decisions

### Decision D1：統計規則放在 `lib/matchmaker/session-recap.ts`

**Choice**：新增檔案，全文如下。

```ts
// 今日戰報的統計。純函式：只看傳入的紀錄，不讀時鐘與儲存空間；結果不帶強度分數，圖上才不可能出現。

import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";

/** 勝負類項目的最低出場數；場次太少時幾場的結果沒有代表性 */
const MIN_MATCHES_FOR_WIN_STREAK = 5;
/** 各項最高值至少要 2 才列出：最高只有 1 時幾乎人人並列 */
const MIN_LEADER_COUNT = 2;

export interface RecapPlayer {
	readonly id: string;
	readonly name: string;
}

export interface RecapMatch {
	readonly teamA: readonly RecapPlayer[];
	readonly teamB: readonly RecapPlayer[];
	readonly scoreA: number;
	readonly scoreB: number;
}

/** 某一項的最高值與所有並列者；一個並列者是一位球員，或一組搭檔兩人。 */
export interface RecapLeaders {
	readonly count: number;
	readonly holders: readonly (readonly RecapPlayer[])[];
}

/** `null` 的項目不列在圖上 */
export interface SessionRecap {
	/** 最後一場的對戰時間（ISO 8601）；圖片與檔名的日期都取自這裡 */
	readonly latestPlayedAt: string;
	readonly matchCount: number;
	readonly playerCount: number;
	readonly pointCount: number;
	readonly closestMatch: RecapMatch | null;
	readonly longestWinStreak: RecapLeaders | null;
	readonly mostPlayed: RecapLeaders | null;
	readonly topPartners: RecapLeaders | null;
}

interface Tally {
	readonly playerIds: readonly string[];
	count: number;
}

function addOne(tallies: Map<string, Tally>, playerIds: readonly string[]): void {
	// 搭檔不分先後，排序後才會是同一個 key
	const key = JSON.stringify([...playerIds].sort());
	const tally = tallies.get(key);
	if (tally === undefined) {
		tallies.set(key, { playerIds, count: 1 });
	} else {
		tally.count += 1;
	}
}

/** 由舊到新；同一時間的紀錄依 matchId 排序，結果才不受傳入順序影響。 */
function sortByPlayedAt(entries: readonly MatchHistoryEntry[]): MatchHistoryEntry[] {
	return [...entries].sort((a, b) => {
		const difference = Date.parse(a.playedAt) - Date.parse(b.playedAt);
		if (difference !== 0) return difference;
		return a.matchId < b.matchId ? -1 : 1;
	});
}

/** 分差較小者優先，同分差取總分較高者，再相同取較晚者（呼叫端由舊到新傳入）。0 比 0 沒有真的打，不算。 */
function isCloser(candidate: MatchHistoryEntry, current: MatchHistoryEntry | null): boolean {
	const total = candidate.scoreA + candidate.scoreB;
	if (total === 0) return false;
	if (current === null) return true;
	const margin = Math.abs(candidate.scoreA - candidate.scoreB);
	const currentMargin = Math.abs(current.scoreA - current.scoreB);
	if (margin !== currentMargin) return margin < currentMargin;
	return total >= current.scoreA + current.scoreB;
}

/** 每位球員最長的連續勝場；平手與落敗都會中斷。 */
function longestWinStreaks(matches: readonly MatchHistoryEntry[]): Map<string, number> {
	const current = new Map<string, number>();
	const longest = new Map<string, number>();
	for (const match of matches) {
		for (const side of ["teamA", "teamB"] as const) {
			for (const player of match[side].players) {
				const streak = match.winner === side ? (current.get(player.id) ?? 0) + 1 : 0;
				current.set(player.id, streak);
				longest.set(player.id, Math.max(longest.get(player.id) ?? 0, streak));
			}
		}
	}
	return longest;
}

export function computeSessionRecap(entries: readonly MatchHistoryEntry[]): SessionRecap {
	const matches = sortByPlayedAt(entries);
	const latest = matches.at(-1);
	if (latest === undefined) {
		throw new Error("Session recap needs at least one match");
	}

	// 同一人當天改名時，由舊到新覆寫，留下最後一次的姓名
	const names = new Map<string, string>();
	const played = new Map<string, Tally>();
	const partners = new Map<string, Tally>();
	let pointCount = 0;
	let closest: MatchHistoryEntry | null = null;

	for (const match of matches) {
		pointCount += match.scoreA + match.scoreB;
		if (isCloser(match, closest)) closest = match;
		for (const team of [match.teamA, match.teamB]) {
			for (const player of team.players) {
				names.set(player.id, player.name);
				addOne(played, [player.id]);
			}
			if (match.format === "doubles" && team.players.length === 2) {
				addOne(partners, team.players.map((player) => player.id));
			}
		}
	}

	const streaks = longestWinStreaks(matches);
	const streakTallies = [...played.values()]
		.filter((tally) => tally.count >= MIN_MATCHES_FOR_WIN_STREAK)
		.map(({ playerIds }) => ({ playerIds, count: streaks.get(playerIds[0]) ?? 0 }));

	const toPlayers = (playerIds: readonly string[]): RecapPlayer[] =>
		playerIds.map((id) => ({ id, name: names.get(id) ?? "" }));

	const leadersOf = (tallies: readonly Tally[]): RecapLeaders | null => {
		const count = Math.max(0, ...tallies.map((tally) => tally.count));
		if (count < MIN_LEADER_COUNT) return null;
		return {
			count,
			holders: tallies.filter((tally) => tally.count === count).map((tally) => toPlayers(tally.playerIds)),
		};
	};

	return {
		latestPlayedAt: latest.playedAt,
		matchCount: matches.length,
		playerCount: names.size,
		pointCount,
		closestMatch:
			closest === null
				? null
				: {
						teamA: toPlayers(closest.teamA.players.map((player) => player.id)),
						teamB: toPlayers(closest.teamB.players.map((player) => player.id)),
						scoreA: closest.scoreA,
						scoreB: closest.scoreB,
					},
		longestWinStreak: leadersOf(streakTallies),
		mostPlayed: leadersOf([...played.values()]),
		topPartners: leadersOf([...partners.values()]),
	};
}

function pad(value: number): string {
	return String(value).padStart(2, "0");
}

/** 檔名日期採裝置時區，與圖上的日期一致。 */
export function recapFileName(latestPlayedAt: string): string {
	const date = new Date(latestPlayedAt);
	return `pickleball-recap-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}.png`;
}
```

規則整理：

| 項目 | 取法 | 不列出的條件 |
|---|---|---|
| 總得分 | 各場兩隊比分相加 | — |
| 最接近的一場 | 分差最小（平手為 0）→ 總分較高 → 較晚 | 全部都是 0 比 0 |
| 最長連勝 | 每人當天由舊到新的連續勝場，平手與落敗都中斷 | 沒有人同時滿 5 場且連勝達 2 |
| 出場最多 | 每人出場數 | 最高只有 1 場 |
| 最常搭檔 | 雙打中同隊兩人的次數，不分先後 | 最高只有 1 次，或都是單打 |

球員以 id 辨識，同名不同人不合併。

**Rationale**：少於 5 場的勝負結果沒有代表性，門檻與 DUPR Replay 每類至少 5 場的做法相同（來源見 proposal）。輸出型別只有 id、姓名與比分，後面的程式拿不到強度，圖上就不可能出現。

**Alternatives considered**:
- 以 `computePlayerStats` 組合：會帶入強度排序，且沒有連勝與「全場最常的一組搭檔」，仍要另外計算。
- 放進 `@pickball/core`：後端用不到，不增加共用套件的內容。
- 加入「勝率最高」：等同公開排名，且當天場次少時容易誤導；scope 也沒有列。
- 並列時依姓名挑一位：對被略過的人不公平，改為列出並列人數（D2）。

### Decision D2：內容與版面放在 `lib/matchmaker/recap-scene.ts`

**Choice**：新增檔案，全文如下。

```ts
// 戰報圖片的內容與版面。純函式：文字與量測函式都由呼叫端注入，輸出為可直接繪製的矩形與文字，
// 繪製在 recap-canvas.ts。

import type { RecapLeaders, RecapMatch, RecapPlayer, SessionRecap } from "./session-recap";

export type MeasureText = (text: string, sizePx: number, weight: number) => number;

/** 圖上的文字，由元件層依語系提供 */
export interface RecapText {
	readonly siteName: string;
	readonly siteUrl: string;
	readonly title: string;
	readonly nameSeparator: string;
	readonly matchesLabel: string;
	readonly playersLabel: string;
	readonly pointsLabel: string;
	readonly longestWinStreak: string;
	readonly mostPlayed: string;
	readonly topPartners: string;
	date(playedAt: string): string;
	closestMatch(matchCount: number): string;
	wins(count: number): string;
	matches(count: number): string;
	tiedPlayers(count: number): string;
	tiedPairs(count: number): string;
	hiddenPlayer(number: number): string;
}

export interface RecapSceneRect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
	readonly color: string;
}

export interface RecapSceneText {
	readonly text: string;
	readonly x: number;
	/** 垂直中心；繪製端須以 textBaseline = "middle" 繪製 */
	readonly y: number;
	readonly align: "left" | "center" | "right";
	readonly sizePx: number;
	readonly weight: number;
	readonly color: string;
}

export interface RecapScene {
	readonly width: number;
	readonly height: number;
	/** 第一個是整張底色 */
	readonly rects: readonly RecapSceneRect[];
	readonly texts: readonly RecapSceneText[];
}

export interface RecapSceneOptions {
	readonly text: RecapText;
	readonly hideNames: boolean;
	readonly measure: MeasureText;
}

export const ELLIPSIS = "…";

// 座標單位即圖片像素。手機聊天室約縮到三分之一顯示，字級因此不小於 36
const WIDTH = 1080;
const PADDING = 72;
const CONTENT_WIDTH = WIDTH - PADDING * 2;
const TOTALS_TOP = 316;
const TOTALS_HEIGHT = 200;
const TOTALS_GAP = 24;
const CARDS_TOP = TOTALS_TOP + TOTALS_HEIGHT + 32;
const CARD_GAP = 24;
const CARD_PADDING = 40;
const CARD_INNER_LEFT = PADDING + CARD_PADDING;
const CARD_INNER_RIGHT = WIDTH - PADDING - CARD_PADDING;
const CARD_INNER_WIDTH = CARD_INNER_RIGHT - CARD_INNER_LEFT;
const CARD_ACCENT_WIDTH = 10;
const CARD_LABEL_Y = 50;
const MATCH_CARD_HEIGHT = 244;
const LEADER_CARD_HEIGHT = 176;
const FOOTER_HEIGHT = 128;
/** 項目很少時補足高度，圖片才不會變成橫的 */
const MIN_HEIGHT = WIDTH;
/** 姓名與旁邊數字之間至少留的距離 */
const NAME_GAP = 32;
/** 超過這個人數就不寫姓名，只寫並列人數：放不下，也不必挑誰來寫 */
const MAX_NAMES = 2;

const LABEL_SIZE = 36;
const NAME_SIZE = 50;
const TEAM_NAME_SIZE = 44;
const BOLD = 700;
const BLACK = 900;
const REGULAR = 500;

const BACKGROUND_COLOR = "#0f172a";
const CARD_COLOR = "#1e293b";
const ACCENT_COLOR = "#a3e635";
const TEXT_COLOR = "#ffffff";
const MUTED_COLOR = "#cbd5e1";

/** 自尾端逐字移除並補上「…」；以 Array.from 切字，避免把代理對從中間切壞。 */
function truncate(name: string, maxWidth: number, measureName: (text: string) => number): string {
	if (measureName(name) <= maxWidth) return name;
	const chars = Array.from(name);
	while (chars.length > 0 && measureName(chars.join("") + ELLIPSIS) > maxWidth) {
		chars.pop();
	}
	return chars.join("") + ELLIPSIS;
}

/** 隱藏姓名時依在圖上出現的先後編號，同一人在各項目的編號相同。 */
function createNameOf(text: RecapText, hideNames: boolean): (player: RecapPlayer) => string {
	if (!hideNames) return (player) => player.name;
	const numbers = new Map<string, number>();
	return ({ id }) => {
		const number = numbers.get(id) ?? numbers.size + 1;
		numbers.set(id, number);
		return text.hiddenPlayer(number);
	};
}

export function buildRecapScene(recap: SessionRecap, { text, hideNames, measure }: RecapSceneOptions): RecapScene {
	const rects: RecapSceneRect[] = [];
	const texts: RecapSceneText[] = [];
	const nameOf = createNameOf(text, hideNames);
	const centerX = WIDTH / 2;

	texts.push(
		{ text: text.siteName, x: centerX, y: 92, align: "center", sizePx: LABEL_SIZE, weight: BOLD, color: ACCENT_COLOR },
		{ text: text.title, x: centerX, y: 176, align: "center", sizePx: 84, weight: BLACK, color: TEXT_COLOR },
		{ text: text.date(recap.latestPlayedAt), x: centerX, y: 256, align: "center", sizePx: 40, weight: REGULAR, color: MUTED_COLOR },
	);

	const totals = [
		{ value: recap.matchCount, label: text.matchesLabel },
		{ value: recap.playerCount, label: text.playersLabel },
		{ value: recap.pointCount, label: text.pointsLabel },
	];
	const totalWidth = (CONTENT_WIDTH - TOTALS_GAP * (totals.length - 1)) / totals.length;
	totals.forEach(({ value, label }, index) => {
		const x = PADDING + index * (totalWidth + TOTALS_GAP);
		rects.push({ x, y: TOTALS_TOP, width: totalWidth, height: TOTALS_HEIGHT, color: CARD_COLOR });
		texts.push(
			{ text: String(value), x: x + totalWidth / 2, y: TOTALS_TOP + 82, align: "center", sizePx: 84, weight: BLACK, color: TEXT_COLOR },
			{ text: label, x: x + totalWidth / 2, y: TOTALS_TOP + 158, align: "center", sizePx: LABEL_SIZE, weight: REGULAR, color: MUTED_COLOR },
		);
	});

	let y = CARDS_TOP;
	const addCard = (label: string, height: number): number => {
		const top = y;
		rects.push(
			{ x: PADDING, y: top, width: CONTENT_WIDTH, height, color: CARD_COLOR },
			{ x: PADDING, y: top, width: CARD_ACCENT_WIDTH, height, color: ACCENT_COLOR },
		);
		texts.push({ text: label, x: CARD_INNER_LEFT, y: top + CARD_LABEL_Y, align: "left", sizePx: LABEL_SIZE, weight: BOLD, color: ACCENT_COLOR });
		y += height + CARD_GAP;
		return top;
	};

	const addMatchCard = (label: string, match: RecapMatch): void => {
		const centerY = addCard(label, MATCH_CARD_HEIGHT) + 154;
		const score = `${match.scoreA} : ${match.scoreB}`;
		const scoreSize = 76;
		const teamWidth = (CARD_INNER_WIDTH - measure(score, scoreSize, BLACK)) / 2 - NAME_GAP;
		const addTeam = (players: readonly RecapPlayer[], x: number, align: "left" | "right"): void => {
			// 每人一行，整隊對齊比分的垂直中心
			players.forEach((player, index) => {
				texts.push({
					text: truncate(nameOf(player), teamWidth, (value) => measure(value, TEAM_NAME_SIZE, BOLD)),
					x,
					y: centerY + (index - (players.length - 1) / 2) * 60,
					align,
					sizePx: TEAM_NAME_SIZE,
					weight: BOLD,
					color: TEXT_COLOR,
				});
			});
		};
		addTeam(match.teamA, CARD_INNER_LEFT, "left");
		texts.push({ text: score, x: centerX, y: centerY, align: "center", sizePx: scoreSize, weight: BLACK, color: TEXT_COLOR });
		addTeam(match.teamB, CARD_INNER_RIGHT, "right");
	};

	const addLeaderCard = (label: string, leaders: RecapLeaders, detail: string, tied: (count: number) => string): void => {
		const centerY = addCard(label, LEADER_CARD_HEIGHT) + 120;
		const players = leaders.holders.flat();
		let value = tied(leaders.holders.length);
		if (players.length <= MAX_NAMES) {
			const measureName = (name: string): number => measure(name, NAME_SIZE, BOLD);
			const available = CARD_INNER_WIDTH - NAME_GAP - measure(detail, NAME_SIZE, BLACK);
			const nameWidth = (available - measureName(text.nameSeparator) * (players.length - 1)) / players.length;
			value = players.map((player) => truncate(nameOf(player), nameWidth, measureName)).join(text.nameSeparator);
		}
		texts.push(
			{ text: value, x: CARD_INNER_LEFT, y: centerY, align: "left", sizePx: NAME_SIZE, weight: BOLD, color: TEXT_COLOR },
			{ text: detail, x: CARD_INNER_RIGHT, y: centerY, align: "right", sizePx: NAME_SIZE, weight: BLACK, color: ACCENT_COLOR },
		);
	};

	const { closestMatch, longestWinStreak, mostPlayed, topPartners } = recap;
	if (closestMatch) addMatchCard(text.closestMatch(recap.matchCount), closestMatch);
	if (longestWinStreak) {
		addLeaderCard(text.longestWinStreak, longestWinStreak, text.wins(longestWinStreak.count), text.tiedPlayers);
	}
	if (mostPlayed) addLeaderCard(text.mostPlayed, mostPlayed, text.matches(mostPlayed.count), text.tiedPlayers);
	if (topPartners) addLeaderCard(text.topPartners, topPartners, text.matches(topPartners.count), text.tiedPairs);

	const height = Math.max(MIN_HEIGHT, y - CARD_GAP + FOOTER_HEIGHT);
	texts.push({
		text: text.siteUrl,
		x: centerX,
		y: height - FOOTER_HEIGHT / 2,
		align: "center",
		sizePx: LABEL_SIZE,
		weight: REGULAR,
		color: MUTED_COLOR,
	});
	rects.unshift({ x: 0, y: 0, width: WIDTH, height, color: BACKGROUND_COLOR });

	return { width: WIDTH, height, rects, texts };
}
```

固定寬 1080，四個項目都有時高 1520；項目少時縮短，最低 1080。並列者合計 1～2 人才寫姓名（一位球員、兩位並列球員，或一組搭檔），超過就寫「N 人並列」「N 組並列」。

隱藏姓名的編號依圖上出現的先後（最接近的一場第一隊 → 第二隊 → 連勝 → 出場最多 → 搭檔），同一人編號相同。依圖上順序而不是紀錄順序，圖上的編號才會從「球員 1」開始且不跳號。

**Rationale**：沿用 `export-scene` 先組內容再繪製的分工；文字寬度由呼叫端注入，截斷與左右不重疊都能用假的量測函式測試。

**Alternatives considered**:
- 擴充 `ExportScene`：它是回合對戰表的固定格線，兩種版面沒有共用內容。
- 固定 1080×1920：場次少時會有大片空白。
- 縮小字級塞下長姓名：手機聊天室會看不清楚；截斷較可讀。
- 沿用 `score-overlay.ts` 未匯出的 `truncateLabel`：匯出它會讓對戰功能相依錄影模組的版面檔，只有 7 行，各自持有。

### Decision D3：繪製放在 `lib/matchmaker/recap-canvas.ts`（例外層）

**Choice**：

```ts
// lib/matchmaker/recap-canvas.ts
//
// 【例外層】不走「先紅燈單元測試」，理由與 scene-canvas.ts 相同：內容與版面都已在
// recap-scene.ts 決定，happy-dom 沒有 2D context。以 tests/e2e/specs/session-recap.spec.ts
// 與 tests/e2e/i18n/session-recap.spec.ts 驗收。新增判斷 MUST 放進 recap-scene.ts。
// 瀏覽器 API 只在函式內使用，模組層級不得碰觸。

import { ELLIPSIS, buildRecapScene } from "./recap-scene";
import type { RecapText } from "./recap-scene";
import type { SessionRecap } from "./session-recap";

/** 把戰報畫成 PNG。字型載入失敗時以系統字型繪製；無法繪製或編碼時丟出錯誤。 */
export async function renderRecapPng(recap: SessionRecap, text: RecapText, hideNames: boolean): Promise<Blob> {
	const canvas = document.createElement("canvas");
	const ctx = canvas.getContext("2d");
	if (ctx === null) {
		throw new Error("2D canvas is not supported, cannot draw the recap");
	}

	const fontFamily = getComputedStyle(document.body).fontFamily;
	const fontOf = (sizePx: number, weight: number): string => `${weight} ${sizePx}px ${fontFamily}`;

	// 字型依字元分檔，頁面沒出現過的字要先載入，量到的寬度才正確。
	// 寬度一律當成 0 即不會截斷，取得的是圖上可能用到的全部文字
	const untruncated = buildRecapScene(recap, { text, hideNames, measure: () => 0 });
	await Promise.allSettled(
		untruncated.texts.map((item) => document.fonts.load(fontOf(item.sizePx, item.weight), item.text + ELLIPSIS)),
	);
	// 後備字型來自 local("Arial")，裝置沒有 Arial 時 load() 會提早 reject，要再等其餘分片下載完
	await document.fonts.ready;

	const scene = buildRecapScene(recap, {
		text,
		hideNames,
		measure: (value, sizePx, weight) => {
			ctx.font = fontOf(sizePx, weight);
			return ctx.measureText(value).width;
		},
	});

	canvas.width = scene.width;
	canvas.height = scene.height;
	for (const rect of scene.rects) {
		ctx.fillStyle = rect.color;
		ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
	}
	ctx.textBaseline = "middle";
	for (const item of scene.texts) {
		ctx.font = fontOf(item.sizePx, item.weight);
		ctx.textAlign = item.align;
		ctx.fillStyle = item.color;
		ctx.fillText(item.text, item.x, item.y);
	}

	const blob = await new Promise<Blob | null>((resolve) => {
		canvas.toBlob(resolve, "image/png");
	});
	if (blob === null) {
		throw new Error("Failed to encode the recap as PNG");
	}
	return blob;
}
```

**Rationale**：色塊與文字為主，PNG 文字邊緣清楚，也屬常見可分享類型。1080 寬已是聊天室的常用尺寸，不再放大。

**Alternatives considered**:
- 只等 `document.fonts.ready`：畫布才用到的字還沒開始下載，不會等到（Context 7）。
- 只等 `document.fonts.load`：沒有 Arial 的裝置會提早繼續，同一張圖混用系統字型與網頁字型（Context 7）。
- `load` 時排除後備字型：要解析字型清單字串，比多等一次 `ready` 複雜。
- JPG：純色底上的文字會有雜點。
- 以 HTML 轉圖套件：要新增相依，跨瀏覽器結果也不一致。

### Decision D4：文字由 `components/matchmaker/recap-text.ts` 注入

**Choice**：

```ts
// 戰報圖片的文字：把 matchmakerHistory.recap 的翻譯組成 lib 層需要的 RecapText。
// 放在元件層是因為 lib 不依語系取字（同 export-scene-text.ts）。
import type { useTranslations } from "next-intl";
import type { RecapText } from "@/lib/matchmaker/recap-scene";
import { SITE_ORIGIN } from "@/lib/site-origin";

export type RecapTranslator = ReturnType<typeof useTranslations<"matchmakerHistory.recap">>;

export function createRecapText(t: RecapTranslator, locale: string): RecapText {
	const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "full" });
	return {
		siteName: t("siteName"),
		siteUrl: new URL(SITE_ORIGIN).host,
		title: t("title"),
		nameSeparator: t("nameSeparator"),
		matchesLabel: t("matchesLabel"),
		playersLabel: t("playersLabel"),
		pointsLabel: t("pointsLabel"),
		longestWinStreak: t("longestWinStreak"),
		mostPlayed: t("mostPlayed"),
		topPartners: t("topPartners"),
		date: (playedAt) => dateFormat.format(new Date(playedAt)),
		closestMatch: (count) => t("closestMatch", { count }),
		wins: (count) => t("wins", { count }),
		matches: (count) => t("matches", { count }),
		tiedPlayers: (count) => t("tiedPlayers", { count }),
		tiedPairs: (count) => t("tiedPairs", { count }),
		hiddenPlayer: (number) => t("hiddenPlayer", { number }),
	};
}
```

**Rationale**：與 `export-scene-text.ts` 同一做法。日期為裝置時區，與「今日」的定義一致。

**Alternatives considered**: 在 `recap-scene.ts` 取翻譯：違反 lib 不碰 next-intl 的慣例。

### Decision D5：視窗元件 `components/matchmaker/SessionRecapDialog.tsx`

**Choice**：

```tsx
"use client";

import { useEffect, useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { buildSaveVideoDeps } from "@/components/scoreboard/recording/build-save-video-deps";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { renderRecapPng } from "@/lib/matchmaker/recap-canvas";
import { computeSessionRecap, recapFileName } from "@/lib/matchmaker/session-recap";
import { saveVideo } from "@/lib/scoreboard/recording/save-video";
import { createRecapText } from "./recap-text";

type RecapImage =
	| { status: "drawing" }
	| { status: "failed" }
	| { status: "ready"; file: File; url: string };

interface SessionRecapProps {
	/** 目前畫面上的今日紀錄；至少一筆 */
	entries: readonly MatchHistoryEntry[];
}

export function SessionRecapDialog({ entries }: SessionRecapProps) {
	const t = useTranslations("matchmakerHistory.recap");
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="outline" className="self-start max-md:min-h-11">
					{t("trigger")}
				</Button>
			</DialogTrigger>
			<DialogContent className="flex max-h-[90dvh] flex-col">
				<DialogHeader>
					<DialogTitle>{t("title")}</DialogTitle>
					<DialogDescription>{t("description")}</DialogDescription>
				</DialogHeader>
				<RecapPreview entries={entries} />
			</DialogContent>
		</Dialog>
	);
}

// 視窗關閉即卸載，重新開啟時選項與圖片都從頭開始。
function RecapPreview({ entries }: SessionRecapProps) {
	const t = useTranslations("matchmakerHistory.recap");
	const locale = useLocale();
	const hideNamesId = useId();
	const noticeId = useId();
	// 統計與文字在開啟時取一次，之後只有隱藏姓名會觸發重畫
	const [source] = useState(() => ({
		recap: computeSessionRecap(entries),
		text: createRecapText(t, locale),
	}));
	const [hideNames, setHideNames] = useState(false);
	const [image, setImage] = useState<RecapImage>({ status: "drawing" });
	const [saving, setSaving] = useState(false);

	// 圖片在按下分享前就準備好：iPhone 要求在點擊當下呼叫系統分享，點擊後才產圖會被拒絕
	useEffect(() => {
		let active = true;
		let url: string | null = null;
		renderRecapPng(source.recap, source.text, hideNames).then(
			(blob) => {
				if (!active) return;
				url = URL.createObjectURL(blob);
				const file = new File([blob], recapFileName(source.recap.latestPlayedAt), { type: "image/png" });
				setImage({ status: "ready", file, url });
			},
			() => {
				if (active) setImage({ status: "failed" });
			},
		);
		return () => {
			active = false;
			if (url !== null) URL.revokeObjectURL(url);
		};
	}, [source, hideNames]);

	function changeHideNames(next: boolean) {
		// 先收起舊圖，避免重畫期間分享到仍有姓名的圖片
		setImage({ status: "drawing" });
		setHideNames(next);
	}

	function save(file: File) {
		setSaving(true);
		void saveVideo(file, buildSaveVideoDeps()).finally(() => setSaving(false));
	}

	return (
		<>
			<div className="-m-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-1">
				<div className="flex items-center gap-2 max-md:min-h-11">
					<input
						id={hideNamesId}
						type="checkbox"
						checked={hideNames}
						disabled={saving}
						onChange={(event) => changeHideNames(event.target.checked)}
						aria-describedby={noticeId}
						className="size-4 shrink-0 accent-primary"
					/>
					<Label htmlFor={hideNamesId}>{t("hideNames")}</Label>
				</div>
				<p id={noticeId} className="text-sm text-muted-foreground">
					{hideNames ? t("hiddenNotice") : t("namesNotice")}
				</p>
				{image.status === "drawing" && (
					<p role="status" className="text-sm text-muted-foreground">
						{t("drawing")}
					</p>
				)}
				{image.status === "failed" && (
					<p role="alert" className="text-sm text-destructive">
						{t("failed")}
					</p>
				)}
				{image.status === "ready" && (
					// eslint-disable-next-line @next/next/no-img-element -- 瀏覽器內產生的 blob 圖片，不經圖片最佳化服務
					<img
						src={image.url}
						alt={t("previewAlt", {
							matches: source.recap.matchCount,
							players: source.recap.playerCount,
							points: source.recap.pointCount,
						})}
						className="h-auto w-full rounded-md border"
					/>
				)}
			</div>
			<DialogFooter>
				<Button
					className="max-md:min-h-11"
					disabled={image.status !== "ready" || saving}
					onClick={() => {
						if (image.status === "ready") save(image.file);
					}}
				>
					{t("save")}
				</Button>
			</DialogFooter>
		</>
	);
}
```

預設顯示姓名：戰報的用意就是讓球友看到自己。提示固定在勾選欄旁，分享前一定看得到。分享與下載都有系統自己的畫面，不另外顯示「已完成」。

**Rationale**：同一個按鈕處理分享與下載，使用者不需要先知道瀏覽器支援哪一種。`saving` 期間停用按鈕，否則連點的第二次會以 `InvalidStateError` 退回下載。

**Alternatives considered**:
- 預設隱藏姓名：較保守，但每次都要多按一下才是大多數人要的結果；列入 Open Questions。
- 按下按鈕才產圖：iPhone 會拒絕分享（Context 6）。
- `next/image`：對 blob 網址等同不最佳化，還要另外傳寬高。
- 分享與下載兩個按鈕：支援分享的裝置可由分享選單儲存，多一個按鈕沒有增加能力。

### Decision D6：檔案分享重用 `saveVideo`，搬出 `buildSaveVideoDeps`

**Choice**：把 `components/scoreboard/recording/RecordingPanel.tsx` 內的 `buildSaveVideoDeps` 連同上方的 iPhone 手勢註解搬到 `components/scoreboard/recording/build-save-video-deps.ts` 並匯出，`RecordingPanel` 改為匯入；行為不變，由既有 `RecordingPanel*.test.tsx` 與 `save-video.test.ts` 守住。

```ts
import type { SaveVideoDeps } from "@/lib/scoreboard/recording/save-video";
import { downloadBlob } from "./downloadBlob";

// 影片與戰報圖片共用。
// 分享與下載都在這裡組好，且只在使用者點擊的同一個呼叫堆疊內使用：
// iPhone 的 navigator.share 必須在使用者手勢內直接呼叫
export function buildSaveVideoDeps(): SaveVideoDeps {
	const deps: SaveVideoDeps = {
		download: (file, fileName) => downloadBlob(file, fileName),
	};
	if (typeof navigator.canShare === "function") {
		deps.canShare = (data) => navigator.canShare(data);
	}
	if (typeof navigator.share === "function") {
		deps.share = (data) => navigator.share(data);
	}
	return deps;
}
```

**Rationale**：取消不下載、失敗才下載的規則已有實作與測試，內容與檔案類型無關。

**Alternatives considered**:
- 新增 `lib/share/share-file.ts`：會有第二份相同規則。
- 把 `saveVideo` 改名並搬到 `lib/share/`：名稱較準確，但要改錄影的測試與主 spec，超出本 change；日後有第三個使用者時再做。

### Decision D7：入口放在區間篩選器之後、紀錄清單之前

**Choice**：`HistoryView.tsx` 與 `RemoteHistoryView.tsx` 各自只改「有紀錄」的分支，把清單包進 fragment：

```tsx
<>
	{selectedRange === "today" && <SessionRecapDialog entries={filteredEntries} />}
	<div className="flex flex-col gap-3">{/* 既有清單不變 */}</div>
</>
```

`RemoteHistoryView` 傳入 `items.map((item) => item.data)`。兩檔檔頭「唯讀」的說明仍成立，不修改。

**Rationale**：外層已是 `flex flex-col gap-4`，fragment 內兩個元素各自成為子項。放在這個分支，載入中、載入失敗與空狀態自然不會出現；篩選器的位置不變，換區間時焦點不會遺失。

**Alternatives considered**:
- 放在頁面標題旁：標題是 server 元件，拿不到區間與紀錄。
- 也支援本週、本月：場次多時項目意義不同，scope 限定今日。

### Decision D8：`nextjs-pickball/CLAUDE.md` 的改動

共四處：

- 「目錄約定」`lib/` 一條的 `matchmaker/` 清單，在 `scene-canvas` 之後加入 `、session-recap、recap-scene、recap-canvas`
- 「瀏覽器 I/O 擺放慣例」一條，``唯一例外：`lib/matchmaker/scene-canvas.ts`——canvas 繪製與 Blob 下載不可分割，理由見下方 TDD 例外清單與該檔檔頭`` 改為 ``例外：`lib/matchmaker/scene-canvas.ts`（canvas 繪製與 Blob 下載不可分割）與 `lib/matchmaker/recap-canvas.ts`（只繪製並回傳 PNG 的 `Blob`，分享與下載仍在元件層），理由見下方 TDD 例外清單與各檔檔頭``
- 同一條之後新增一條：

```
  - **今日戰報圖片**：`lib/matchmaker/session-recap.ts` 算統計（輸出不含強度）、`recap-scene.ts` 決定內容與版面、`recap-canvas.ts` 畫成 PNG；`components/matchmaker/SessionRecapDialog.tsx` 在開啟視窗時就產圖，因為 iPhone 只接受在點擊當下呼叫系統分享。分享或下載檔案沿用 `lib/scoreboard/recording/save-video.ts` 與 `components/scoreboard/recording/build-save-video-deps.ts`
```

- 「TDD」例外清單在 `lib/matchmaker/scene-canvas.ts` 的說明之後加入：

```
、`lib/matchmaker/recap-canvas.ts`（戰報圖片的字型載入與繪製：內容與版面都在已有單元測試的 `recap-scene.ts`，以 `tests/e2e/specs/session-recap.spec.ts`、`tests/e2e/i18n/session-recap.spec.ts` 驗收；新增判斷 MUST 放進 `recap-scene.ts`）
```

### Decision D9：TDD 分層與預期紅燈

| 檔案 | it 數 | 寫入時的預期 | 失敗原因 |
|---|---|---|---|
| `lib/matchmaker/session-recap.test.ts` | 6 | 整檔載入失敗 | 模組不存在 |
| `lib/matchmaker/recap-scene.test.ts` | 5 | 整檔載入失敗 | 模組不存在 |
| `components/matchmaker/recap-text.test.ts` | 2 | 整檔載入失敗 | 模組不存在 |
| `components/matchmaker/SessionRecapDialog.test.tsx` | 7 | 整檔載入失敗 | 模組不存在 |
| `components/matchmaker/SessionRecapDialog.en.test.tsx` | 1 | 整檔載入失敗 | 模組不存在 |
| `components/matchmaker/HistoryView.recap.test.tsx` | 2 | 1 failed／1 passed | 找不到按鈕；另一個是 regression guard |
| `components/matchmaker/RemoteHistoryView.recap.test.tsx` | 1 | 1 failed | 找不到按鈕 |

合計 7 檔、24 個 it（審查後增為 8 檔、29 個，見 D10），其中 23 個為真紅燈、1 個為加入即綠的 regression guard（今日沒有紀錄時不提供入口）。`buildSaveVideoDeps` 搬移是重構，由既有測試守住。`recap-canvas.ts` 為例外層，由 E2E 在合併前 gate 驗收，不宣稱紅燈。

### Decision D10：審查處置

2026-12-23 獨立審查 warning 2、suggestion 4，全部採納。以下與 D2、D3、D5 的程式碼片段不同之處，以本節與實際程式碼為準。

| 意見 | 處置 |
|---|---|
| W1 分享期間按鈕用 `disabled`，焦點會遺失 | 改用 `aria-disabled`，重複點擊由 `save` 擋下；只淡化底色，不淡化焦點框。產圖中與失敗時仍為 `disabled` |
| W2 「隱藏姓名」的 44px 高度加在不可點的容器上 | 移到 `<Label>`；英文 E2E 量它的高度 |
| S1 產圖完成沒有通知報讀器 | 狀態列常駐，產圖中、完成後各有文字（新增 `ready`）；失敗時清空，由 `role="alert"` 說明 |
| S2 切換隱藏姓名時視窗縮起再撐開 | 預覽框以 `aspect-ratio` 預留高度。尺寸取自 `buildRecapScene`：高度只由項目數量決定，與文字寬度、是否隱藏姓名無關。舊圖仍立即收起 |
| S3 一短一長的兩個姓名，長的被不必要截斷 | 每人至少分到平均寬度，另一人用不到的寬度也讓出來；合計放得下就不截斷 |
| S4 字型一直沒有回應時停在產圖中 | 新增 `lib/wait-at-most.ts`，最多等 5 秒，逾時以當下可用的字型繪製。等待規則有單元測試；字型實際卡住的情況沒有自動測試 |

`RecordingPanel.tsx`、`LiveShareSection.tsx` 也有 W1 的寫法，屬既有程式，不在本 change 範圍。

## Risks / Trade-offs

- [Risk] 圖片含球友姓名，傳出後無法收回 → Mitigation: 分享前固定顯示提示並可隱藏姓名；切換時先收起舊圖，不會誤傳有姓名的版本。
- [Risk] 隱藏姓名後，認識當天賽況的人仍可能從比分猜出是誰 → Mitigation: 接受；隱藏姓名針對的是不認識的人。
- [Risk] iPhone 分享圖片檔只能由真機確認 → Mitigation: 單元測試守住「點擊當下就呼叫」；真機確認列入 Open Questions。
- [Risk] 長姓名或英文文字超出畫布 → Mitigation: 截斷由單元測試守住；E2E 記錄每次繪製的左右緣，並以截圖目視。
- [Risk] 實際字型比預期寬 → Mitigation: 同一個 E2E 以真實字型量測；preview 再目視中英兩張。
- [Risk] 沒有 Arial 的裝置混用字型，而開發機有 Arial，E2E 與 preview 都測不到 → Mitigation: D3 繪製前再等 `document.fonts.ready`，已在空白頁驗證等待行為；Android 是否有 Arial 未驗證，真機確認列入 Open Questions。
- [Trade-off] 跨過午夜的球聚會分成兩天，只能產生今日部分 → 接受，與歷史頁「今日」的定義相同。
- [Trade-off] 視窗開啟期間新增的紀錄不會進入圖片，要關閉重開 → 接受。

## Migration Plan

沒有資料與設定變更。回復方式為 revert 合併 commit。

## Open Questions

1. 預設顯示姓名是否合適；要改為預設隱藏時，只需把 `hideNames` 的初始值改為 `true` 並調整對應測試。不阻擋實作。
2. iPhone、Android 真機的系統分享畫面，傳到 LINE 後的清晰度，以及 Android 上整張圖的中文字型是否一致，都未驗證，需要實體裝置；不阻擋合併。
