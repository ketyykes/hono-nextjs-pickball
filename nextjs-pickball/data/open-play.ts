// 第一次去臨打頁的階段與順序；文字在 messages 的 `openPlay` namespace。

/** id 是網址錨點，不可改名；key 為 `openPlay` namespace 下的名稱。 */
export const OPEN_PLAY_STAGES = [
	{
		id: "before",
		title: "beforeTitle",
		intro: null,
		items: [
			{ id: "level", key: "askLevel" },
			{ id: "bring", key: "bring" },
			{ id: "mark-paddle", key: "markPaddle" },
			{ id: "know-basics", key: "knowBasics" },
		],
	},
	{
		id: "queue",
		title: "queueTitle",
		intro: "queueIntro",
		items: [
			{ id: "paddle-queue", key: "paddleQueue" },
			{ id: "four-off", key: "fourOff" },
			{ id: "winners-stay", key: "winnersStay" },
			{ id: "ask", key: "ask" },
		],
	},
	{
		id: "play",
		title: "playTitle",
		intro: null,
		items: [
			{ id: "say-hi", key: "sayHi" },
			{ id: "call-score", key: "callScore" },
			{ id: "line-calls", key: "lineCalls" },
			{ id: "stray-ball", key: "strayBall" },
			{ id: "walk-past", key: "walkPast" },
			{ id: "mixed-levels", key: "mixedLevels" },
		],
	},
	{
		id: "after",
		title: "afterTitle",
		intro: null,
		items: [
			{ id: "paddle-tap", key: "paddleTap" },
			{ id: "clear-court", key: "clearCourt" },
			{ id: "requeue", key: "requeue" },
		],
	},
] as const;
