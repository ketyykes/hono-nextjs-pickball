// 賓果卡的題目；文字在 messages 的 `bingo.items`。數量與順序都參與抽卡，改動後同一個種子會抽出不同的卡，玩到一半的記號會對不上。

export const BINGO_ITEMS = [
	"forgotScore",
	"askServer",
	"strayBall",
	"kitchenCall",
	"netCord",
	"bothCall",
	"nobodyGoes",
	"longDinks",
	"lastGame",
	"oneMore",
	"newFace",
	"newPartner",
	"lobOver",
	"tenAll",
	"lineTalk",
	"paddleTap",
	"snacks",
	"newPaddle",
	"checkBall",
	"serveNet",
	"twoWins",
	"niceShot",
	"nextTime",
	"stillChatting",
] as const;

export type BingoItem = (typeof BINGO_ITEMS)[number];
