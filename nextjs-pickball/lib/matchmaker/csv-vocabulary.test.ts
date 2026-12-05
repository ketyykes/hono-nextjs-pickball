import { describe, it, expect } from "vitest";
import {
	DOUBLES_COMPOSITION_LABEL,
	DRAW_LABEL,
	FORMAT_LABEL,
	TEAM_LABELS,
} from "@pickball/core/matchmaker/labels";
import { routing } from "@/i18n/routing";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { CSV_VOCABULARY } from "./csv-vocabulary";

/** 走訪詞彙內所有字串（含巢狀物件與陣列），用來檢查英文詞彙不含中日韓字元。 */
function collectStrings(value: unknown): string[] {
	if (typeof value === "string") {
		return [value];
	}
	if (Array.isArray(value)) {
		return value.flatMap(collectStrings);
	}
	if (typeof value === "object" && value !== null) {
		return Object.values(value).flatMap(collectStrings);
	}
	return [];
}

function sortedKeys(value: object): string[] {
	return Object.keys(value).sort();
}

describe("csv-vocabulary", () => {
	it("兩個語系的 CSV 詞彙欄位齊全且英文標籤與翻譯檔一致", () => {
		const zh = CSV_VOCABULARY["zh-TW"];
		const en = CSV_VOCABULARY.en;

		// 語系集合與 routing 一致，新增語系時不會漏補詞彙
		expect(Object.keys(CSV_VOCABULARY).sort()).toEqual([...routing.locales].sort());

		// 欄位集合：名單標題 5 鍵、歷史標題 11 項、性別寫法與儲存格標籤鍵集合相同
		expect(sortedKeys(en.rosterHeaders)).toHaveLength(5);
		expect(sortedKeys(zh.rosterHeaders)).toEqual(sortedKeys(en.rosterHeaders));
		expect(sortedKeys(en.historyHeaders)).toHaveLength(11);
		expect(sortedKeys(zh.historyHeaders)).toEqual(sortedKeys(en.historyHeaders));
		expect(sortedKeys(zh.genderWords)).toEqual(sortedKeys(en.genderWords));
		expect(sortedKeys(zh.cells)).toEqual(sortedKeys(en.cells));
		expect(sortedKeys(zh.cells.format)).toEqual(sortedKeys(en.cells.format));
		expect(sortedKeys(zh.cells.doublesComposition)).toEqual(sortedKeys(en.cells.doublesComposition));
		expect(zh.cells.teams).toHaveLength(en.cells.teams.length);

		// en 的儲存格標籤與 messages/en.json 的 matchmakerLabels 相同，兩處不得漂移
		const labels = enMessages.matchmakerLabels;
		expect(en.cells.format).toEqual({
			singles: labels.format.singles,
			doubles: labels.format.doubles,
		});
		expect(en.cells.doublesComposition).toEqual({
			mixed: labels.doublesComposition.mixed,
			mens: labels.doublesComposition.mens,
			womens: labels.doublesComposition.womens,
			general: labels.doublesComposition.general,
		});
		expect(en.cells.teams).toEqual([labels.team.teamA, labels.team.teamB]);
		expect(en.cells.draw).toBe(labels.draw);

		// 英文比分分隔符為 en dash（U+2013），不是半形冒號、連字號或全形冒號
		expect(en.scoreSeparator).toBe("–");
		expect(en.multiValueSeparator).toBe("; ");

		// 英文詞彙的所有字串都不含中日韓字元
		for (const text of collectStrings(en)) {
			expect(CJK_PATTERN.test(text), `「${text}」含中日韓字元`).toBe(false);
		}

		// zh-TW 的儲存格標籤直接等於核心 labels.ts，不另寫一份中文
		expect(zh.cells.format).toEqual(FORMAT_LABEL);
		expect(zh.cells.doublesComposition).toEqual(DOUBLES_COMPOSITION_LABEL);
		expect(zh.cells.teams).toEqual(TEAM_LABELS);
		expect(zh.cells.draw).toBe(DRAW_LABEL);
		expect(zh.scoreSeparator).toBe("：");
		expect(zh.multiValueSeparator).toBe("、");
	});
});
