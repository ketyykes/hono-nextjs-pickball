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

/** 版面共用的固定文字 */
export type RecapFrameText = Pick<RecapText, "siteName" | "siteUrl" | "nameSeparator" | "hiddenPlayer">;

/** 項目由上往下排列：一場比賽、並列的球員與次數，或只有一段文字 */
export type RecapItem =
	| { readonly kind: "match"; readonly label: string; readonly match: RecapMatch }
	| {
			readonly kind: "leaders";
			readonly label: string;
			readonly leaders: RecapLeaders;
			readonly detail: string;
			readonly tied: (count: number) => string;
	  }
	| { readonly kind: "text"; readonly label: string; readonly value: string };

/** 一張戰報圖片的內容 */
export interface RecapContent {
	readonly title: string;
	readonly subtitle: string;
	readonly totals: readonly { readonly value: number; readonly label: string }[];
	readonly items: readonly RecapItem[];
}

export interface RecapLayoutOptions {
	readonly text: RecapFrameText;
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

const TITLE_SIZE = 84;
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
function createNameOf(text: RecapFrameText, hideNames: boolean): (player: RecapPlayer) => string {
	if (!hideNames) return (player) => player.name;
	const numbers = new Map<string, number>();
	return ({ id }) => {
		const number = numbers.get(id) ?? numbers.size + 1;
		numbers.set(id, number);
		return text.hiddenPlayer(number);
	};
}

/** 今日戰報與個人戰績共用的版面。標題過長時截斷；要不要在標題寫姓名由呼叫端決定。 */
export function layoutRecap(content: RecapContent, { text, hideNames, measure }: RecapLayoutOptions): RecapScene {
	const rects: RecapSceneRect[] = [];
	const texts: RecapSceneText[] = [];
	const nameOf = createNameOf(text, hideNames);
	const centerX = WIDTH / 2;

	const title = truncate(content.title, CONTENT_WIDTH, (value) => measure(value, TITLE_SIZE, BLACK));
	texts.push(
		{ text: text.siteName, x: centerX, y: 92, align: "center", sizePx: LABEL_SIZE, weight: BOLD, color: ACCENT_COLOR },
		{ text: title, x: centerX, y: 176, align: "center", sizePx: TITLE_SIZE, weight: BLACK, color: TEXT_COLOR },
		{ text: content.subtitle, x: centerX, y: 256, align: "center", sizePx: 40, weight: REGULAR, color: MUTED_COLOR },
	);

	const { totals } = content;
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
			const namesWidth = available - measureName(text.nameSeparator) * (players.length - 1);
			const names = players.map(nameOf);
			const totalWidth = names.reduce((sum, name) => sum + measureName(name), 0);
			value = names
				.map((name) => {
					// 至少分到平均寬度；其他人用不到的寬度也讓給這個人
					const othersWidth = totalWidth - measureName(name);
					return truncate(name, Math.max(namesWidth / names.length, namesWidth - othersWidth), measureName);
				})
				.join(text.nameSeparator);
		}
		texts.push(
			{ text: value, x: CARD_INNER_LEFT, y: centerY, align: "left", sizePx: NAME_SIZE, weight: BOLD, color: TEXT_COLOR },
			{ text: detail, x: CARD_INNER_RIGHT, y: centerY, align: "right", sizePx: NAME_SIZE, weight: BLACK, color: ACCENT_COLOR },
		);
	};

	const addTextCard = (label: string, value: string): void => {
		const centerY = addCard(label, LEADER_CARD_HEIGHT) + 120;
		texts.push({ text: value, x: CARD_INNER_LEFT, y: centerY, align: "left", sizePx: NAME_SIZE, weight: BOLD, color: TEXT_COLOR });
	};

	for (const item of content.items) {
		if (item.kind === "match") addMatchCard(item.label, item.match);
		if (item.kind === "leaders") addLeaderCard(item.label, item.leaders, item.detail, item.tied);
		if (item.kind === "text") addTextCard(item.label, item.value);
	}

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

export function buildRecapScene(recap: SessionRecap, { text, hideNames, measure }: RecapSceneOptions): RecapScene {
	const { closestMatch, longestWinStreak, mostPlayed, topPartners } = recap;
	const items: RecapItem[] = [];
	if (closestMatch) items.push({ kind: "match", label: text.closestMatch(recap.matchCount), match: closestMatch });
	const addLeaders = (
		label: string,
		leaders: RecapLeaders | null,
		detail: (count: number) => string,
		tied: (count: number) => string,
	): void => {
		if (leaders) items.push({ kind: "leaders", label, leaders, detail: detail(leaders.count), tied });
	};
	addLeaders(text.longestWinStreak, longestWinStreak, text.wins, text.tiedPlayers);
	addLeaders(text.mostPlayed, mostPlayed, text.matches, text.tiedPlayers);
	addLeaders(text.topPartners, topPartners, text.matches, text.tiedPairs);

	const content: RecapContent = {
		title: text.title,
		subtitle: text.date(recap.latestPlayedAt),
		totals: [
			{ value: recap.matchCount, label: text.matchesLabel },
			{ value: recap.playerCount, label: text.playersLabel },
			{ value: recap.pointCount, label: text.pointsLabel },
		],
		items,
	};
	return layoutRecap(content, { text, hideNames, measure });
}
