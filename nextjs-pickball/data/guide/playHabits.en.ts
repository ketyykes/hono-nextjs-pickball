import type { PlayHabits } from "./playHabits";

// 「不該做」每條以 Don't 開頭，結構一致性測試靠這點抓出該做與不該做整組對調。
// 只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const playHabitsEn: PlayHabits = {
	dos: [
		"Move up to the Kitchen line early, except right after you serve",
		"Use soft dinks to control the rally",
		"Swing with your arm, not your wrist",
		"Keep your paddle up in front of your chest, ready to hit",
		"Focus on consistency and control, not just power",
		"Aim at your opponent's weaker side",
		"Stay low in a half-crouched ready position",
		"Hit your serves and returns deep",
		"Get your feet in position first, then hit with good form and watch your paddle face",
		"Know the volley rules",
	],
	donts: [
		"Don't pop the ball up for your opponents",
		"Don't linger at the baseline; after serving, wait a moment, then move in",
		"Don't rely on power alone",
		"Don't stay put after popping the ball up; back up and defend",
		"Don't crowd your partner's space",
		"Don't reach for balls too far from your body",
		"Don't hit to your opponent's strengths",
		"Don't stand upright with a high center of gravity",
		"Don't neglect footwork and positioning",
		"Don't let your contact point fall behind your body",
	],
} as const;
