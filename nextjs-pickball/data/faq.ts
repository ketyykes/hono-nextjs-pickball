// 新手常見問題頁的分類與順序；文字在 messages 的 `faq` namespace。

/** id 是網址錨點，不可改名，問題的 id 同時是 `faq` 下的 key；more 為前往詳細說明的站內路徑，沒有就不顯示連結。 */
export const FAQ_GROUPS = [
	{
		id: "about",
		title: "aboutTitle",
		questions: [
			{ id: "what", question: "what.question", answer: "what.answer", more: { href: "/tour", label: "what.more" } },
			{ id: "name", question: "name.question", answer: "name.answer", more: null },
			{ id: "players", question: "players.question", answer: "players.answer", more: { href: "/rotation", label: "players.more" } },
			{ id: "length", question: "length.question", answer: "length.answer", more: null },
			{ id: "difference", question: "difference.question", answer: "difference.answer", more: { href: "/from-other-sports", label: "difference.more" } },
		],
	},
	{
		id: "start",
		title: "startTitle",
		questions: [
			{ id: "hard", question: "hard.question", answer: "hard.answer", more: { href: "/open-play", label: "hard.more" } },
			{ id: "gear", question: "gear.question", answer: "gear.answer", more: null },
			{ id: "shoes", question: "shoes.question", answer: "shoes.answer", more: null },
			{ id: "paddle", question: "paddle.question", answer: "paddle.answer", more: { href: "/#starter", label: "paddle.more" } },
			{ id: "balls", question: "balls.question", answer: "balls.answer", more: null },
			{ id: "age", question: "age.question", answer: "age.answer", more: { href: "/warmup", label: "age.more" } },
		],
	},
	{
		id: "rules",
		title: "rulesTitle",
		questions: [
			{ id: "bounce", question: "bounce.question", answer: "bounce.answer", more: null },
			{ id: "kitchen", question: "kitchen.question", answer: "kitchen.answer", more: { href: "/cheatsheet", label: "kitchen.more" } },
			{ id: "score", question: "score.question", answer: "score.answer", more: { href: "/quiz/score-call", label: "score.more" } },
			{ id: "line", question: "line.question", answer: "line.answer", more: { href: "/rulings", label: "line.more" } },
		],
	},
] as const;
