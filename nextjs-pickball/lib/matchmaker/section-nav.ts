import type zhTW from "@/messages/zh-TW.json";

// matchmaker 區段導覽（對戰／參賽者）的分頁清單與 active 判定——純函式，
// 不 import React 或 next/navigation，純函式才能在 lib/ 這一層做單元測試；
// 「兩頁共用一份判定」本身是 app/matchmaker/layout.tsx
// 只掛一份導覽所保證的，非本模組職責。

/** 分頁名稱的翻譯 key，型別只在編譯期由中文翻譯檔推導 */
export type MatchmakerNavTabKey = keyof (typeof zhTW)["matchmakerNav"]["tabs"];

/** matchmaker 區段導覽的單一分頁 */
export interface MatchmakerSectionTab {
	readonly labelKey: MatchmakerNavTabKey;
	readonly href: string;
	readonly active: boolean;
}

/** matchmaker 主頁路由——對戰頁與計分板返回動線共用此常數，避免路徑字面值重複 */
export const MATCHMAKER_ROUTE = "/matchmaker";

const MATCHMAKER_SECTION_HREFS = [
	MATCHMAKER_ROUTE,
	`${MATCHMAKER_ROUTE}/players`,
	`${MATCHMAKER_ROUTE}/history`,
	`${MATCHMAKER_ROUTE}/data`,
	`${MATCHMAKER_ROUTE}/stats`,
] as const;

const MATCHMAKER_SECTION_LABEL_KEYS: Record<
	(typeof MATCHMAKER_SECTION_HREFS)[number],
	MatchmakerNavTabKey
> = {
	"/matchmaker": "play",
	"/matchmaker/players": "players",
	"/matchmaker/history": "history",
	"/matchmaker/data": "data",
	"/matchmaker/stats": "stats",
};

// 精確比對（===）是刻意的：清單內的子頁路徑都以第一筆的 /matchmaker 為前綴，改用前綴
// 比對會讓「對戰」在每個子頁跟著亮起；清單外的巢狀路徑（例如 /matchmaker/history/xxx）
// 則一律回傳全部非 active，同樣不做前綴比對。
export function matchmakerSectionTabs(
	pathname: string,
): MatchmakerSectionTab[] {
	return MATCHMAKER_SECTION_HREFS.map((href) => ({
		labelKey: MATCHMAKER_SECTION_LABEL_KEYS[href],
		href,
		active: pathname === href,
	}));
}
