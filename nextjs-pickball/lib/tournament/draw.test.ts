import { describe, expect, it } from "vitest";
import { drawOrder, drawRounds, parseTeams } from "./draw";

const TEAMS = ["A", "B", "C", "D", "E"];

describe("隊伍抽籤", () => {
	it("一行一隊，去掉空行與行首編號", () => {
		const pasted = ["1. 小明／小華 ", "", "2、阿福／阿德", "3)Amy & Bob", "4：Cara & Dan", "5.", "   ", "3.5 俱樂部", "7 號隊"];
		expect(parseTeams(pasted.join("\r\n"))).toEqual([
			"小明／小華",
			"阿福／阿德",
			"Amy & Bob",
			"Cara & Dan",
			"3.5 俱樂部",
			"7 號隊",
		]);
		expect(parseTeams("")).toEqual([]);

		const styles = ["１．甲", "２、乙", "(3) 丙", "（4）丁", "⑤ 戊", "6️⃣ 己", "1️⃣2️⃣庚", "🔟 辛", "9。壬", "10 . 癸"];
		expect(parseTeams(styles.join("\n")).join("")).toBe("甲乙丙丁戊己庚辛壬癸");
		// 只有編號加空白時，整份從 1 連續編號才視為編號；「1 號隊」去掉編號會全部同名，保持原樣
		expect(parseTeams("1 小明\n\n2 小華\n3 阿福")).toEqual(["小明", "小華", "阿福"]);
		expect(parseTeams("1 號隊\n2 號隊\n3 號隊")).toEqual(["1 號隊", "2 號隊", "3 號隊"]);
		expect(parseTeams("3 Dinks\n2 Lobs")).toEqual(["3 Dinks", "2 Lobs"]);
	});

	it("抽籤結果為全部隊伍各一次，每種順序都可能出現", () => {
		const teams = ["A", "B", "C"];
		const seen = new Set<string>();
		// 漏掉任一種順序的機率約為 6 × (5/6)^300，不會偶發失敗
		for (let index = 0; index < 300; index += 1) {
			const order = drawOrder(teams);
			expect([...order].sort()).toEqual(teams);
			seen.add(order.join(""));
		}
		expect([...seen].sort()).toEqual(["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"]);
		expect(teams).toEqual(["A", "B", "C"]);
	});

	it("把賽程的號碼換成隊名，保留輪空與晉級來源", () => {
		expect(drawRounds("round-robin", TEAMS)).toEqual([
			{ matches: [{ sides: ["B", "E"] }, { sides: ["C", "D"] }], byes: ["A"] },
			{ matches: [{ sides: ["A", "E"] }, { sides: ["B", "C"] }], byes: ["D"] },
			{ matches: [{ sides: ["A", "D"] }, { sides: ["C", "E"] }], byes: ["B"] },
			{ matches: [{ sides: ["A", "C"] }, { sides: ["B", "D"] }], byes: ["E"] },
			{ matches: [{ sides: ["A", "B"] }, { sides: ["D", "E"] }], byes: ["C"] },
		]);
		expect(drawRounds("knockout", TEAMS)).toEqual([
			{ matches: [{ number: 1, sides: ["D", "E"] }], byes: ["A", "B", "C"] },
			{
				matches: [
					{ number: 2, sides: ["A", { winnerOf: 1 }] },
					{ number: 3, sides: ["B", "C"] },
				],
				byes: [],
			},
			{ matches: [{ number: 4, sides: [{ winnerOf: 2 }, { winnerOf: 3 }] }], byes: [] },
		]);
	});
});
