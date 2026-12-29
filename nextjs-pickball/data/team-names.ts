// 隊名靈感頁的分類與順序；隊名在 messages 的 `teamNames` namespace，兩個語系各自取名，不是互相翻譯。

/** id 是網址錨點，不可改名，同時是 `teamNames` 下放隊名的 key。 */
export const TEAM_NAME_GROUPS = [
	{ id: "fun", title: "funTitle" },
	{ id: "bold", title: "boldTitle" },
	{ id: "cute", title: "cuteTitle" },
	{ id: "pair", title: "pairTitle" },
] as const;

/** 每一類的隊名數量固定，改動時頁面說明的總數要一起改。 */
export const TEAM_NAME_KEYS = ["n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8", "n9", "n10", "n11", "n12"] as const;
