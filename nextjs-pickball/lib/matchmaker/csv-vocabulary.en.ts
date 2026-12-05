// 英文 CSV 的檔案格式詞彙。儲存格標籤與 messages/en.json 的 matchmakerLabels 相同
// （csv-vocabulary.test.ts 鎖住兩處一致）；本檔不能匯入翻譯檔，所以以字面量維護。

import type { CsvVocabulary } from "./csv-vocabulary";

export const EN_CSV_VOCABULARY: CsvVocabulary = {
	rosterHeaders: {
		name: "Name",
		gender: "Gender",
		rating: "Rating",
		colorFrom: "Color start",
		colorTo: "Color end",
	},
	genderWords: {
		male: ["male", "m"],
		female: ["female", "f"],
		other: ["other"],
	},
	historyHeaders: {
		date: "Date",
		time: "Time",
		format: "Format",
		doublesComposition: "Doubles type",
		court: "Court",
		teamAPlayers: "Team 1 players",
		teamBPlayers: "Team 2 players",
		score: "Score",
		winner: "Winner",
		ratingBefore: "Rating before",
		ratingAfter: "Rating after",
	},
	cells: {
		format: { singles: "Singles", doubles: "Doubles" },
		doublesComposition: {
			mixed: "Mixed doubles",
			mens: "Men's doubles",
			womens: "Women's doubles",
			general: "Open doubles",
		},
		teams: ["Team 1", "Team 2"],
		draw: "Draw",
	},
	multiValueSeparator: "; ",
	scoreSeparator: "–",
};
