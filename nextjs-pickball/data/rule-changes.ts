// 規則變更頁的順序與條號。條號依 USA Pickleball 2027 年版規則書，文字在 messages 的 `ruleChanges` namespace。
// 規則書每年改版：換版時對照新舊兩版原文重寫，並一起改 ruleChanges 內的年份。

/** id 是網址錨點，不可改名；key 為 `ruleChanges` namespace 下的名稱。 */
export const RULE_CHANGE_GROUPS = [
	{
		title: "playTitle",
		items: [
			{ id: "slow-serve", key: "slowServe", rule: "6.D, 22.B.10" },
			{ id: "no-score", key: "noScore", rule: "6.G" },
			{ id: "wrong-position", key: "wrongPosition", rule: "5.C.1" },
			{ id: "deadline", key: "deadline", rule: "8.J, 9.B.2, 9.B.3.a" },
			{ id: "own-fault", key: "ownFault", rule: "9.B.2" },
			{ id: "partner-paddle", key: "partnerPaddle", rule: "12.A" },
			{ id: "blow-ball", key: "blowBall", rule: "10.C.6" },
			{ id: "hidden-release", key: "hiddenRelease", rule: "7.B.3.a" },
			{ id: "hinder", key: "hinder", rule: "9.C" },
		],
	},
	{
		title: "tournamentTitle",
		items: [
			{ id: "starting-server", key: "startingServer", rule: "21.F.3, 24.A" },
			{ id: "coaching", key: "coaching", rule: "20.G" },
			{ id: "opponent-fault", key: "opponentFault", rule: "9.B.3, 17.D.8" },
		],
	},
] as const;
