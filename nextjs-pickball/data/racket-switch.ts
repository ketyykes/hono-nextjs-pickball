// 從其他球類轉打匹克球頁的內容與順序。id 是網址錨點，不可改名；其餘為 messages 的 `racketSwitch` namespace 下的 key。

export const RACKET_SPORTS = [
	{
		id: "badminton",
		name: "badminton.name",
		keep: "badminton.keep",
		rules: [
			{ label: "rules.serve", theirs: "badminton.ruleServe", ours: "ours.serve" },
			{ label: "rules.bounce", theirs: "badminton.ruleBounce", ours: "ours.bounce" },
			{ label: "rules.kitchen", theirs: "badminton.ruleKitchen", ours: "ours.kitchen" },
			{ label: "rules.net", theirs: "badminton.ruleNet", ours: "ours.net" },
			{ label: "rules.scoring", theirs: "badminton.ruleScoring", ours: "ours.scoring" },
		],
		changes: [
			{ name: "badminton.bounceName", text: "badminton.bounceText" },
			{ name: "badminton.wristName", text: "badminton.wristText" },
			{ name: "badminton.lobName", text: "badminton.lobText" },
			{ name: "badminton.serveName", text: "badminton.serveText" },
		],
	},
	{
		id: "tennis",
		name: "tennis.name",
		keep: "tennis.keep",
		rules: [
			{ label: "rules.serve", theirs: "tennis.ruleServe", ours: "ours.serve" },
			{ label: "rules.bounce", theirs: "tennis.ruleBounce", ours: "ours.bounce" },
			{ label: "rules.kitchen", theirs: "tennis.ruleKitchen", ours: "ours.kitchen" },
			{ label: "rules.net", theirs: "tennis.ruleNet", ours: "ours.net" },
			{ label: "rules.scoring", theirs: "tennis.ruleScoring", ours: "ours.scoring" },
		],
		changes: [
			{ name: "tennis.serveName", text: "tennis.serveText" },
			{ name: "tennis.swingName", text: "tennis.swingText" },
			{ name: "tennis.positionName", text: "tennis.positionText" },
			{ name: "tennis.kitchenName", text: "tennis.kitchenText" },
			{ name: "tennis.powerName", text: "tennis.powerText" },
		],
	},
	{
		id: "table-tennis",
		name: "tableTennis.name",
		keep: "tableTennis.keep",
		rules: [
			{ label: "rules.serve", theirs: "tableTennis.ruleServe", ours: "ours.serve" },
			{ label: "rules.bounce", theirs: "tableTennis.ruleBounce", ours: "ours.bounce" },
			{ label: "rules.net", theirs: "tableTennis.ruleNet", ours: "ours.net" },
			{ label: "rules.scoring", theirs: "tableTennis.ruleScoring", ours: "ours.scoring" },
			{ label: "rules.doubles", theirs: "tableTennis.ruleDoubles", ours: "ours.doubles" },
		],
		changes: [
			{ name: "tableTennis.volleyName", text: "tableTennis.volleyText" },
			{ name: "tableTennis.outBallName", text: "tableTennis.outBallText" },
			{ name: "tableTennis.overheadName", text: "tableTennis.overheadText" },
			{ name: "tableTennis.moveName", text: "tableTennis.moveText" },
		],
	},
] as const;
