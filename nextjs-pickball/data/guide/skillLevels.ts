export interface SkillLevel {
	level: string;
	name: string;
	description: string;
}

export const skillLevels: readonly SkillLevel[] = [
	{
		level: "1.0",
		name: "新手",
		description:
			"完全新手，無規則與擊球概念，需要從握拍、發球、基本規則開始教起。",
	},
	{
		level: "1.5",
		name: "新手",
		description:
			"初步了解規則，能嘗試發球與揮拍，但擊球成功率不高，移動與站位混亂。",
	},
	{
		level: "2.0",
		name: "初學者",
		description:
			"能穩定完成發球與回擊，但球速慢、控制差，不會刻意製造角度與落點。",
	},
	{
		level: "2.5",
		name: "入門級",
		description:
			"可進行雙打來回、有初步擊球與走位概念，能參與基礎對打；開始理解簡單戰術（例如：上網）。",
	},
	{
		level: "3.0",
		name: "初中階",
		description:
			"擁有穩定正手與反手，能控制球落點與球速，懂得 dink、小吊球的基本應用，能進行節奏變換。",
	},
	{
		level: "3.5",
		name: "中階",
		description:
			"能進行快節奏對打與攻防轉換；開始有 drop shot 與攻擊挑球的穩定應用；雙打站位與分工漸趨成熟。",
	},
	{
		level: "4.0",
		name: "進階",
		description:
			"可主導 dink、drive、drop 節奏，熟悉雙打站位策略與壓迫打法；可在中高強度比賽中穩定輸出表現。",
	},
	{
		level: "4.5",
		name: "菁英",
		description:
			"可快速轉換攻防節奏，懂得預判與誘敵；球速快、命中率高；善用「站位壓迫」、「快手反應」與「擊球設局」。",
	},
	{
		level: "5.0",
		name: "半職業",
		description:
			"技術與心理皆趨近職業級，打法穩定、戰術多變、極少失誤；在高等級比賽中可保持競爭力，具備全面控場與搭檔默契能力。",
	},
	{
		level: "5.5+",
		name: "職業選手",
		description:
			"國際級或巡迴職業選手，具備極高的擊球速度、反應與預判能力；完全掌控比賽節奏與局勢；參與 APP/PPA/MLP 等巡迴賽事。",
	},
] as const;
