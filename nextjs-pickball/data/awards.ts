// 獎狀的獎項與順序；名稱與賀詞為 messages 的 `award.<獎項>Title`、`award.<獎項>Line`。獎項要善意，不取笑得獎人。

export const AWARDS = [
	"champion",
	"runnerUp",
	"third",
	"partners",
	"kitchen",
	"sport",
	"rally",
	"save",
	"improved",
	"score",
	"ballFinder",
	"laughs",
] as const;

export type Award = (typeof AWARDS)[number];
