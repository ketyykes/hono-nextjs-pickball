import type { ShotTerm } from "./shotTerms";

// 英文版沒有「中文名稱」欄位，所以型別省略 chinese；元件以 "chinese" in term 判斷是否顯示那一列。
// 只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const shotTermsEn: readonly Omit<ShotTerm, "chinese">[] = [
	{
		english: "Volley",
		description: "Hitting the ball before it bounces; not allowed while standing in the Kitchen.",
	},
	{
		english: "Dink",
		description:
			"A soft shot that arcs into your opponent's Kitchen, making it hard to attack.",
	},
	{
		english: "Drop Shot",
		description:
			"A soft shot from deep in the court that lands in your opponent's Kitchen and draws them forward.",
	},
	{
		english: "Lob",
		description:
			"A high shot that lands deep in your opponent's court, often used to defend or change the pace.",
	},
	{
		english: "Smash",
		description: "A powerful overhead shot, usually hit when your opponent's return is high.",
	},
	{
		english: "Drive",
		description: "A fast, flat, aggressive shot, usually hit from the back of the court.",
	},
	{
		english: "Third Shot Drop",
		description:
			"A soft shot by the serving side on the third shot of the rally (after the serve and return) that lands in your opponent's Kitchen, used to turn defense into offense.",
	},
	{
		english: "Groundstroke",
		description: "Hitting the ball after it bounces, usually with a forehand or backhand.",
	},
	{
		english: "Topspin",
		description: "Spin that rotates the ball forward so it dips down faster.",
	},
	{
		english: "Backspin",
		description: "Spin that rotates the ball backward, slowing it down or changing how it bounces.",
	},
] as const;
