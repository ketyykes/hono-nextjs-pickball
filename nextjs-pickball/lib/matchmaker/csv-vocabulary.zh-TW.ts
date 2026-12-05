// 中文 CSV 的檔案格式詞彙。匯入名單時在任何介面語系都要辨識中文標題與性別寫法，
// 屬資料而非介面文案，與 labels.ts 同屬中文參考值，所以不放進翻譯檔。
// 儲存格標籤直接取自核心的 labels.ts，不另寫一份中文。

import {
	DOUBLES_COMPOSITION_LABEL,
	DRAW_LABEL,
	FORMAT_LABEL,
	TEAM_LABELS,
} from "@pickball/core/matchmaker/labels";
import type { CsvVocabulary } from "./csv-vocabulary";

export const ZH_TW_CSV_VOCABULARY: CsvVocabulary = {
	rosterHeaders: {
		name: "名稱",
		gender: "性別",
		rating: "強度分數",
		colorFrom: "顏色起點",
		colorTo: "顏色終點",
	},
	genderWords: {
		male: ["男"],
		female: ["女"],
		other: ["其他", "不指定"],
	},
	historyHeaders: {
		date: "日期",
		time: "時間",
		format: "對戰方式",
		doublesComposition: "雙打組成",
		court: "場地",
		teamAPlayers: "第一隊球員",
		teamBPlayers: "第二隊球員",
		score: "比分",
		winner: "勝方",
		ratingBefore: "賽前分數",
		ratingAfter: "賽後分數",
	},
	cells: {
		format: FORMAT_LABEL,
		doublesComposition: DOUBLES_COMPOSITION_LABEL,
		teams: TEAM_LABELS,
		draw: DRAW_LABEL,
	},
	multiValueSeparator: "、",
	scoreSeparator: "：",
};
