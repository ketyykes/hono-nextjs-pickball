import type { SkillLevel } from "./skillLevels";

// 英文版與中文版 level 逐筆相同。只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const skillLevelsEn: readonly SkillLevel[] = [
	{
		level: "1.0",
		name: "Beginner",
		description:
			"Brand new to the game, with no grasp of the rules or strokes. Needs to start from the grip, the serve, and the basic rules.",
	},
	{
		level: "1.5",
		name: "Beginner",
		description:
			"Understands the basic rules and can attempt a serve and a swing, but rarely makes clean contact. Movement and positioning are still scattered.",
	},
	{
		level: "2.0",
		name: "Novice",
		description:
			"Can serve and return consistently, but with slow pace and little control. Does not yet create angles or aim for specific landing spots on purpose.",
	},
	{
		level: "2.5",
		name: "Advanced Beginner",
		description:
			"Can sustain a doubles rally and has an early sense of strokes and court movement, enough to join basic games. Starts to grasp simple tactics (for example, moving up to the net).",
	},
	{
		level: "3.0",
		name: "Lower Intermediate",
		description:
			"Has a steady forehand and backhand and can control where the ball lands and how fast it travels. Knows the basics of dinks and drop shots and can change the rhythm of play.",
	},
	{
		level: "3.5",
		name: "Intermediate",
		description:
			"Can play fast-paced rallies and switch between defense and offense. Starts to use drop shots and attacking lobs reliably; doubles positioning and teamwork are becoming mature.",
	},
	{
		level: "4.0",
		name: "Advanced",
		description:
			"Can lead the rhythm of dinks, drives, and drops, and knows doubles positioning strategy and pressure play. Performs steadily in medium- to high-intensity matches.",
	},
	{
		level: "4.5",
		name: "Elite",
		description:
			"Can quickly switch between defensive and offensive rhythm, reads the opponent, and sets traps. Hits fast with high accuracy, and makes good use of positional pressure, quick-hands reactions, and shot setups.",
	},
	{
		level: "5.0",
		name: "Semi-Pro",
		description:
			"Skill and mindset are close to professional level, with steady play, varied tactics, and very few errors. Stays competitive in high-level matches, with full control of the court and strong chemistry with a partner.",
	},
	{
		level: "5.5+",
		name: "Pro",
		description:
			"International or touring professional with very high ball speed, reflexes, and anticipation. Fully controls the pace and flow of a match, and competes in tours such as APP, PPA, and MLP.",
	},
] as const;
