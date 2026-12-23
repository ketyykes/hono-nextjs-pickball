// 球友類型測驗的型別、題目權重與計分；題目與說明文字在翻譯檔的 typeQuiz、playerTypes。

export const PLAYER_TYPES = [
	"slowCooker",
	"blowtorch",
	"pizzaTosser",
	"secretSauce",
	"dishwasher",
	"headChef",
] as const;

export type PlayerType = (typeof PLAYER_TYPES)[number];

/** 結果頁網址的代號。連結會被分享出去，上線後不可改名。 */
export const PLAYER_TYPE_SLUGS = {
	slowCooker: "slow-cooker",
	blowtorch: "blowtorch",
	pizzaTosser: "pizza-tosser",
	secretSauce: "secret-sauce",
	dishwasher: "dishwasher",
	headChef: "head-chef",
} as const satisfies Record<PlayerType, string>;

export type PlayerTypeSlug = (typeof PLAYER_TYPE_SLUGS)[PlayerType];

export function playerTypeFromSlug(slug: string): PlayerType | null {
	return PLAYER_TYPES.find((type) => PLAYER_TYPE_SLUGS[type] === slug) ?? null;
}

interface PlayerTypeProfile {
	/** 最佳搭檔，兩兩互為搭檔 */
	partner: PlayerType;
	/** 指南首頁的段落 id */
	guideAnchor: "kitchen" | "shots" | "habits";
}

export const PLAYER_TYPE_PROFILES: Record<PlayerType, PlayerTypeProfile> = {
	slowCooker: { partner: "blowtorch", guideAnchor: "kitchen" },
	blowtorch: { partner: "slowCooker", guideAnchor: "habits" },
	pizzaTosser: { partner: "dishwasher", guideAnchor: "shots" },
	secretSauce: { partner: "headChef", guideAnchor: "shots" },
	dishwasher: { partner: "pizzaTosser", guideAnchor: "habits" },
	headChef: { partner: "secretSauce", guideAnchor: "habits" },
};

/** 選項的 [主要傾向, 次要傾向]，分別得 2 分與 1 分 */
type TypeOption = readonly [PlayerType, PlayerType];

interface TypeQuestion {
	key: string;
	/** 依序對應翻譯檔的 a、b、c */
	options: readonly [TypeOption, TypeOption, TypeOption];
}

export const TYPE_OPTION_KEYS = ["a", "b", "c"] as const;

// 每題的三個選項合起來，六型各出現一次；8 題下來，每一型都有 4 次主要、4 次次要，
// 機會才會平均。改動任何一格都要重看 player-type.test.ts 的占比。
export const TYPE_QUESTIONS = [
	{ key: "q1", options: [["blowtorch", "pizzaTosser"], ["slowCooker", "secretSauce"], ["headChef", "dishwasher"]] },
	{ key: "q2", options: [["secretSauce", "slowCooker"], ["pizzaTosser", "headChef"], ["dishwasher", "blowtorch"]] },
	{ key: "q3", options: [["dishwasher", "slowCooker"], ["secretSauce", "pizzaTosser"], ["blowtorch", "headChef"]] },
	{ key: "q4", options: [["pizzaTosser", "blowtorch"], ["headChef", "secretSauce"], ["slowCooker", "dishwasher"]] },
	{ key: "q5", options: [["blowtorch", "pizzaTosser"], ["slowCooker", "headChef"], ["secretSauce", "dishwasher"]] },
	{ key: "q6", options: [["pizzaTosser", "slowCooker"], ["headChef", "blowtorch"], ["dishwasher", "secretSauce"]] },
	{ key: "q7", options: [["blowtorch", "secretSauce"], ["dishwasher", "headChef"], ["pizzaTosser", "slowCooker"]] },
	{ key: "q8", options: [["headChef", "pizzaTosser"], ["secretSauce", "blowtorch"], ["slowCooker", "dishwasher"]] },
] as const satisfies readonly TypeQuestion[];

function pointsFor(type: PlayerType, [primary, secondary]: TypeOption): number {
	if (type === primary) return 2;
	if (type === secondary) return 1;
	return 0;
}

function keepHighest(types: readonly PlayerType[], pointsOf: (type: PlayerType) => number): readonly PlayerType[] {
	const highest = Math.max(...types.map(pointsOf));
	return types.filter((type) => pointsOf(type) === highest);
}

/**
 * 由每題所選的選項索引（0～2）算出型別。
 * 同分時從最後一題往前比，留下在該題得分較高的型別。同一個選項給兩型的分數不同，
 * 得分最高的型別不可能每題都相同，所以最後一定只剩一個。
 */
export function resolvePlayerType(answers: readonly number[]): PlayerType {
	const chosen: TypeOption[] = TYPE_QUESTIONS.map((question, index) => question.options[answers[index]]);
	let candidates = keepHighest(PLAYER_TYPES, (type) =>
		chosen.reduce((sum, option) => sum + pointsFor(type, option), 0),
	);
	for (const option of [...chosen].reverse()) {
		candidates = keepHighest(candidates, (type) => pointsFor(type, option));
	}
	return candidates[0];
}
