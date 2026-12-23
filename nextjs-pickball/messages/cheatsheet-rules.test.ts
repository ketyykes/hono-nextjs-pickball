import { describe, expect, it } from "vitest";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";

// 速查表由首頁指南濃縮而來，濃縮後最容易失準的幾句以片段固定
const REQUIRED_PARTS = {
	serveVolley: {
		zh: ["球不落地", "由下往上", "不高於腰部", "不高於手腕"],
		en: ["Volley serve", "upward", "no higher than your waist", "no higher than your wrist"],
	},
	serveDrop: { zh: ["彈地後再打", "沒有上面三項限制"], en: ["after it bounces", "don't apply"] },
	scoringPoint: { zh: ["只有發球方能得分", "11 分", "領先 2 分"], en: ["Only the serving side scores", "11", "win by 2"] },
	scoringDoubles: { zh: ["0-0-2"], en: ["0-0-2"] },
	scoringRally: { zh: ["選用"], en: ["optional"] },
	bounceAfter: { zh: ["第四拍"], en: ["fourth shot"] },
	kitchenMomentum: { zh: ["犯規", "衝力", "已經結束"], en: ["Fault", "momentum", "even if the rally is over"] },
} as const;

describe("規則速查表的文案", () => {
	it("速查表的關鍵規則敘述正確", () => {
		const texts: Record<"zh" | "en", Record<string, string> | undefined> = {
			zh: (zhMessages as Record<string, unknown>).cheatsheet as Record<string, string> | undefined,
			en: (enMessages as Record<string, unknown>).cheatsheet as Record<string, string> | undefined,
		};
		for (const [key, parts] of Object.entries(REQUIRED_PARTS)) {
			for (const lang of ["zh", "en"] as const) {
				const value = texts[lang]?.[key] ?? "";
				for (const part of parts[lang]) {
					expect(value.includes(part), `cheatsheet.${key}（${lang}）應含「${part}」：${value}`).toBe(true);
				}
			}
		}
	});
});
