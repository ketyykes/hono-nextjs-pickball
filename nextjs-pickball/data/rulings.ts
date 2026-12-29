// 常見爭議的順序與條號。條號依 USA Pickleball 2027 年版規則書，文字在 messages 的 `rulings` namespace。
// 規則書每年改版且條號會移動：換版時逐條對照原文，並一起改 rulings.intro、rulebookLink、shareText 的年份。

export const RULEBOOK_URL = "https://usapickleball.org/wp-content/uploads/usa-pickleball-official-rulebook-2027.pdf";

/** id 是網址錨點，會被貼到群組，改掉會讓舊連結找不到那一條；key 為 `rulings` namespace 下的名稱。 */
export const RULING_GROUPS = [
	{
		id: "lines",
		title: "linesTitle",
		items: [
			{ id: "line-unclear", key: "lineUnclear", rule: "8.D, 8.E, 8.F" },
			{ id: "who-calls", key: "whoCalls", rule: "8.A" },
			{ id: "partners-disagree", key: "partnersDisagree", rule: "8.I" },
			{ id: "ask-opponent", key: "askOpponent", rule: "8.J" },
			{ id: "out-in-air", key: "outInAir", rule: "8.G.1, 8.G.3, 8.G.4" },
		],
	},
	{
		id: "contact",
		title: "contactTitle",
		items: [
			{ id: "paddle-hand", key: "paddleHand", rule: "7.E.4, 7.E.5, 10.C.3" },
			{ id: "double-hit", key: "doubleHit", rule: "10.D" },
			{ id: "around-post", key: "aroundPost", rule: "13.C, 13.D, 13.E" },
		],
	},
	{
		id: "replay",
		title: "replayTitle",
		items: [
			{ id: "kitchen-dispute", key: "kitchenDispute", rule: "9.B.3" },
			{ id: "stray-ball", key: "strayBall", rule: "9.C" },
			{ id: "cracked-ball", key: "crackedBall", rule: "10.G" },
			{ id: "no-score-call", key: "noScoreCall", rule: "6.C.1, 6.G" },
			{ id: "let-serve", key: "letServe", rule: "7.E" },
		],
	},
] as const;
