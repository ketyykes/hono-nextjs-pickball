// 練習菜單的順序與分鐘數；文字在 messages 的 `drills` namespace。每份菜單合計 30 分鐘。

/** id 是網址錨點；key 為 `drills` namespace 下的名稱。 */
export const DRILL_PLANS = [
	{
		id: "solo",
		title: "soloTitle",
		drills: [
			{ id: "wall-rally", key: "wallRally", minutes: 10 },
			{ id: "deep-serve", key: "deepServe", minutes: 10 },
			{ id: "solo-drop", key: "soloDrop", minutes: 10 },
		],
	},
	{
		id: "pair",
		title: "pairTitle",
		drills: [
			{ id: "straight-dink", key: "straightDink", minutes: 5 },
			{ id: "soft-volley", key: "softVolley", minutes: 5 },
			{ id: "third-drop", key: "thirdDrop", minutes: 10 },
			{ id: "half-court", key: "halfCourt", minutes: 10 },
		],
	},
	{
		id: "group",
		title: "groupTitle",
		drills: [
			{ id: "dink-game", key: "dinkGame", minutes: 10 },
			{ id: "first-three", key: "firstThree", minutes: 20 },
		],
	},
] as const;
