export interface ShotTerm {
	english: string;
	chinese: string;
	description: string;
}

export const shotTerms: readonly ShotTerm[] = [
	{
		english: "Volley",
		chinese: "截擊",
		description: "在球落地前直接擊球，但不得在廚房（Kitchen）內進行。",
	},
	{
		english: "Dink",
		chinese: "短吊球/丁克",
		description: "一種輕柔的擊球，將球以弧線擊到對方的廚房，難以進攻。",
	},
	{
		english: "Drop Shot",
		chinese: "放短球/長丁克",
		description: "從場地後方擊出一個軟球，落在對方廚房內，迫使對方上前。",
	},
	{
		english: "Lob",
		chinese: "高吊球",
		description: "將球高高擊起，落在對方場地後方，通常用於防守或改變節奏。",
	},
	{
		english: "Smash",
		chinese: "扣殺",
		description: "強力的空中擊球，通常在對方回球較高時使用。",
	},
	{
		english: "Drive",
		chinese: "平擊球",
		description: "快速、平直的擊球，通常從場地後方發出，帶有進攻性。",
	},
	{
		english: "Third Shot Drop",
		chinese: "第三拍放短",
		description:
			"發球方在比賽開始的第三拍（發球、回發球後）擊出一個落在對方廚房的軟球，用於轉守為攻。",
	},
	{
		english: "Groundstroke",
		chinese: "地面擊球",
		description: "球落地後再擊球，通常是正手或反手擊球。",
	},
	{
		english: "Topspin",
		chinese: "上旋",
		description: "擊球時使球向前旋轉，增加下壓效果。",
	},
	{
		english: "Backspin",
		chinese: "下旋",
		description: "擊球時使球向後旋轉，減緩球速或改變彈跳方向。",
	},
] as const;
