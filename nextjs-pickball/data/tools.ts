// 工具總覽頁的分類與順序；文字在 messages 的 `tools` namespace。新增公開頁時要加進來，由 app/[locale]/tools/page.test.tsx 守住。

/** id 為頁內錨點；key 為 `tools` namespace 下的名稱。 */
export const TOOL_GROUPS = [
	{
		id: "play-day",
		title: "playDayTitle",
		tools: [
			{ href: "/signup-post", key: "signupPost" },
			{ href: "/matchmaker", key: "matchmaker" },
			{ href: "/rotation", key: "rotation" },
			{ href: "/king-of-the-court", key: "kingCourt" },
			{ href: "/scoreboard", key: "scoreboard" },
			{ href: "/court-setup", key: "courtSetup" },
			{ href: "/court-sign", key: "courtSign" },
			{ href: "/bingo", key: "bingo" },
		],
	},
	{
		id: "tournament",
		title: "tournamentTitle",
		tools: [
			{ href: "/tournament", key: "schedules" },
			{ href: "/tournament/draw", key: "teamDraw" },
			{ href: "/team-names", key: "teamNames" },
			{ href: "/award", key: "award" },
		],
	},
	{
		id: "rules",
		title: "rulesTitle",
		tools: [
			{ href: "/cheatsheet", key: "cheatsheet" },
			{ href: "/rulings", key: "rulings" },
			{ href: "/rule-changes", key: "ruleChanges" },
			{ href: "/glossary", key: "glossary" },
		],
	},
	{
		id: "beginner",
		title: "beginnerTitle",
		tools: [
			{ href: "/faq", key: "faq" },
			{ href: "/open-play", key: "openPlay" },
			{ href: "/from-other-sports", key: "racketSwitch" },
			{ href: "/paddle-size", key: "paddleSize" },
			{ href: "/tour", key: "tour" },
		],
	},
	{
		id: "practice",
		title: "practiceTitle",
		tools: [
			{ href: "/warmup", key: "warmup" },
			{ href: "/drills", key: "drills" },
			{ href: "/quiz/score-call", key: "scoreCall" },
			{ href: "/quiz", key: "quiz" },
			{ href: "/quiz/daily", key: "daily" },
			{ href: "/quiz/type", key: "playerType" },
		],
	},
] as const;
