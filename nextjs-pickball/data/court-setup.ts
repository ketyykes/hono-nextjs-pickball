/** 場地貼線教學的段落與步驟順序，文字在翻譯檔的 `courtSetup`。`ordered` 為有先後順序的步驟。 */
export const COURT_SETUP_SECTIONS = [
	{
		id: "badminton",
		title: "badmintonTitle",
		tape: "badmintonTape",
		ordered: true,
		steps: ["ask", "outline", "kitchenLines", "centerLine", "ignoreLines"],
	},
	{
		id: "blank",
		title: "blankTitle",
		tape: "blankTape",
		ordered: true,
		steps: ["baseline", "corners", "square", "marks", "tapeDown"],
	},
	{
		id: "finish",
		title: "finishTitle",
		tape: null,
		ordered: false,
		steps: ["netHeight", "space", "cleanUp"],
	},
] as const;

/** 半場示意圖用的公尺數。匹克球依 USA Pickleball 2027 年版規則書 3.A，羽球依 BWF 雙打場。 */
export const COURT_METERS = {
	width: 6.096,
	halfLength: 6.7056,
	kitchen: 2.1336,
	shortService: 1.98,
	/** 雙打後發球線到底線 */
	longServiceToBaseline: 0.76,
	/** 單打邊線到雙打邊線：(6.10 − 5.18) ÷ 2 */
	singlesInset: 0.46,
} as const;
