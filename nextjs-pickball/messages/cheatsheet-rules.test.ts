import { describe, expect, it } from "vitest";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";

// 速查表由首頁指南濃縮而來，濃縮後最容易失準的幾句以片段固定
const REQUIRED_PARTS = {
	serveVolley: {
		zh: ["球不落地", "由下往上", "擊球瞬間", "不高於腰部", "不高於手腕"],
		en: ["Volley serve", "upward", "at contact", "no higher than your waist", "no higher than your wrist"],
	},
	// 只免除揮拍、腰部與手腕，站位與落點照舊；不可寫成「上面三項」，會被讀成上面三個條列
	serveDrop: {
		zh: ["自然落下", "彈地後再打", "沒有揮拍方向、腰部與手腕的限制", "站位與落點規定相同"],
		en: ["let the ball drop", "after it bounces", "upward-swing, waist, and wrist limits don't apply", "foot and target rules still do"],
	},
	serveRotation: { zh: ["換對方發球"], en: ["side out"] },
	scoringPoint: { zh: ["只有發球方能得分", "11 分", "領先 2 分"], en: ["Only the serving side scores", "11", "win by 2"] },
	scoringDoubles: { zh: ["0-0-2", "只有一人發球"], en: ["0-0-2", "only one server"] },
	scoringRally: { zh: ["選用", "換對方發球"], en: ["optional", "loses the serve"] },
	bounceAfter: { zh: ["第四拍"], en: ["fourth shot"] },
	faultsTouch: { zh: ["自己被球打到"], en: ["being hit by the ball"] },
	kitchenMomentum: { zh: ["犯規", "衝力", "已經結束"], en: ["Fault", "momentum", "even if the rally is over"] },
} as const;

describe("規則速查表的文案", () => {
	it("速查表的關鍵規則敘述正確", () => {
		const texts = { zh: zhMessages.cheatsheet, en: enMessages.cheatsheet };
		for (const key of Object.keys(REQUIRED_PARTS) as (keyof typeof REQUIRED_PARTS)[]) {
			for (const lang of ["zh", "en"] as const) {
				const value = texts[lang][key];
				for (const part of REQUIRED_PARTS[key][lang]) {
					expect(value.includes(part), `cheatsheet.${key}（${lang}）應含「${part}」：${value}`).toBe(true);
				}
			}
		}
	});

	it("速查表依 2027 年版規則書，沒有報分就發球不算犯規", () => {
		for (const [text, faultParts] of [
			[zhMessages.cheatsheet, ["邊報分邊發球", "完全沒報不算犯規", "對方回發球前，任何球員都可喊停重打"]],
			[enMessages.cheatsheet, ["while the score is still being called", "not a fault", "before the return, any player can stop play for a replay"]],
		] as const) {
			expect(text.intro).toContain("2027");
			expect(text.intro).not.toContain("2026");
			for (const part of faultParts) expect(text.faultsCall).toContain(part);
		}
	});
});
