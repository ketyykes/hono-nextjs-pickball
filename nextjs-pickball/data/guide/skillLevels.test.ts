import { describe, it, expect } from "vitest";
import { skillLevels } from "./skillLevels";

describe("skillLevels", () => {
	it("實力分級恰為 10 級，級別由低到高且分類名稱符合規格", () => {
		expect(skillLevels.map((skill) => skill.level)).toEqual([
			"1.0",
			"1.5",
			"2.0",
			"2.5",
			"3.0",
			"3.5",
			"4.0",
			"4.5",
			"5.0",
			"5.5+",
		]);
		expect(skillLevels.map((skill) => skill.name)).toEqual([
			"新手",
			"新手",
			"初學者",
			"入門級",
			"初中階",
			"中階",
			"進階",
			"菁英",
			"半職業",
			"職業選手",
		]);
		for (const skill of skillLevels) {
			expect(skill.description.trim(), `${skill.level} 的說明`).not.toBe("");
		}
	});
});
