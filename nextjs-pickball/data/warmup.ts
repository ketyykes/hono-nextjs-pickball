// 暖身頁的動作順序與秒數；文字在 messages 的 `warmup` namespace。改動秒數或數量時，標題與說明裡的「5 分鐘」「10 個」「30 秒」要一起改。

export const MOVE_SECONDS = 30;

/** 由全身、下半身到上半身。值為 `warmup` namespace 下的名稱。 */
export const WARMUP_MOVES = [
	"jog",
	"highKnees",
	"buttKicks",
	"straightKicks",
	"sideBends",
	"heelRaises",
	"sideLunges",
	"lunges",
	"armCircles",
	"wrists",
] as const;
