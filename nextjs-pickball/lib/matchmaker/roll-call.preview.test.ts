import { describe, expect, it } from "vitest";
import type { Player } from "@pickball/core/matchmaker/types";
import { parseRollCall, previewRollCall, rollCallChanges } from "./roll-call";
import type {
	ParsedRollCall,
	RollCallAbsent,
	RollCallNewName,
	RollCallPresent,
	RollCallPreview,
} from "./roll-call";
import { addPlayer, updatePlayer } from "./roster";
import type { AddPlayerInput } from "./roster";

const NOW = "2026-12-12T00:00:00.000Z";

function makePlayer(id: string, name: string, overrides: Partial<Player> = {}): Player {
	return {
		id,
		name,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: NOW,
		...overrides,
	};
}

/** 比對夾具：八位參賽者（出場中／暫停、同名、大小寫相近各有代表）。 */
function fixtureRoster(): Player[] {
	return [
		makePlayer("p1", "王小明", { restCount: 4 }),
		makePlayer("p2", "李大華", { isActive: false, restCount: 1 }),
		makePlayer("p3", "Amy", { restCount: 6 }),
		makePlayer("p4", "陳一", { restCount: 2 }),
		makePlayer("p5", "林二", { isActive: false, restCount: 0 }),
		makePlayer("p6", "張三", { restCount: 5 }),
		makePlayer("p7", "張三", { isActive: false, restCount: 3 }),
		makePlayer("p8", "Bob", { restCount: 3 }),
	];
}

const FIXTURE_TEXT = ["1. 王小明", "2. 李大華 +1", "3. 張三", "4. bob", "5. 新人甲", "6. Amy"].join("\n");

function parseOk(text: string): ParsedRollCall {
	const result = parseRollCall(text);
	if (!result.ok) {
		throw new Error(`預期解析成功，實際失敗：${JSON.stringify(result.reason)}`);
	}
	return result;
}

function previewOf(roster: readonly Player[], text: string): RollCallPreview {
	return previewRollCall(roster, parseOk(text));
}

/** 休息次數基準的夾具：A4、B6、C2（出場中），D1、E9（暫停）。 */
function restRoster(): Player[] {
	return [
		makePlayer("A", "A", { restCount: 4 }),
		makePlayer("B", "B", { restCount: 6 }),
		makePlayer("C", "C", { restCount: 2 }),
		makePlayer("D", "D", { isActive: false, restCount: 1 }),
		makePlayer("E", "E", { isActive: false, restCount: 9 }),
	];
}

const REST_TEXT = ["1. A", "2. B", "3. D", "4. E", "5. N"].join("\n");
const REST_TEXT_REVERSED = ["1. N", "2. E", "3. D", "4. B", "5. A"].join("\n");

const EXPECTED_REST_CHANGES = {
	updates: [
		{ id: "C", patch: { isActive: false } },
		{ id: "D", patch: { isActive: true, restCount: 4 } },
		{ id: "E", patch: { isActive: true, restCount: 9 } },
	],
	additions: [{ name: "N", gender: "other", rating: 3 }],
};

describe("previewRollCall", () => {
	it("完全相符者列為到場，原為暫停者標記恢復出場", () => {
		const preview = previewOf(fixtureRoster(), FIXTURE_TEXT);

		expect(preview.present.map((item: RollCallPresent) => [item.id, item.restoring, item.companions])).toEqual([
			["p1", false, 0],
			["p2", true, 1],
			["p3", false, 0],
		]);
	});

	it("未列在接龍上的出場中參賽者列為未到，已暫停者不列入", () => {
		const preview = previewOf(fixtureRoster(), FIXTURE_TEXT);

		expect(preview.absent.map((item: RollCallAbsent) => item.id)).toEqual(["p4"]);
		expect(preview.present.map((item: RollCallPresent) => item.id)).not.toContain("p5");
		expect(JSON.stringify(preview.uncertain)).not.toContain("林二");
	});

	it("名單上沒有的名字列為新名字並預設勾選", () => {
		const preview = previewOf(fixtureRoster(), FIXTURE_TEXT);

		expect(preview.newNames).toMatchObject([
			{ name: "bob", similarTo: "Bob", selected: false },
			{ name: "新人甲", similarTo: null, selected: true },
		]);
	});

	it("名單上同名多人時列入需要確認且不列為到場或未到", () => {
		const preview = previewOf(fixtureRoster(), FIXTURE_TEXT);

		expect(preview.uncertain).toContainEqual({ kind: "sameName", name: "張三", count: 2 });
		const settled = [...preview.present, ...preview.absent].map((item: RollCallPresent | RollCallAbsent) => item.id);
		expect(settled).not.toContain("p6");
		expect(settled).not.toContain("p7");
	});

	it("只是寫法相近時列入需要確認，新名字預設不勾選", () => {
		const preview = previewOf(fixtureRoster(), FIXTURE_TEXT);

		expect(preview.uncertain).toContainEqual({ kind: "similar", name: "Bob", pasted: "bob" });
		expect(preview.absent.map((item: RollCallAbsent) => item.id)).not.toContain("p8");
		expect(preview.newNames.find((item: RollCallNewName) => item.name === "bob")?.selected).toBe(false);
	});

	it("接龍同時有完全相符與寫法相近的名字時，相近的新名字預設不勾選", () => {
		const amyPreview = previewOf([makePlayer("a", "Amy")], "1. Amy\n2. amy");

		expect(amyPreview.present.map((item: RollCallPresent) => item.id)).toEqual(["a"]);
		expect(amyPreview.newNames).toMatchObject([{ name: "amy", similarTo: "Amy", selected: false }]);
		expect(amyPreview.uncertain.filter((item) => item.kind === "similar")).toEqual([]);

		const bobPreview = previewOf([makePlayer("b1", "Bob"), makePlayer("b2", "Bob")], "1. Bob\n2. bob");

		expect(bobPreview.newNames).toMatchObject([{ name: "bob", similarTo: "Bob", selected: false }]);
		expect(bobPreview.uncertain).toEqual([{ kind: "sameName", name: "Bob", count: 2 }]);
	});

	it("同名的多位成員遇到寫法相近的名字時，需要確認只列一筆", () => {
		const preview = previewOf([makePlayer("b1", "Bob"), makePlayer("b2", "Bob")], "1. bob");

		expect(preview.uncertain).toEqual([{ kind: "similar", name: "Bob", pasted: "bob" }]);
		expect(preview.newNames).toMatchObject([{ name: "bob", similarTo: "Bob", selected: false }]);
		expect(preview.absent).toEqual([]);
	});

	it("預覽帶出同行者總數、空號、重複與未採用的行", () => {
		const parsed: ParsedRollCall = {
			ok: true,
			mode: "numbered",
			names: [{ name: "王小明", line: 2, companions: 1 }],
			duplicates: [{ name: "王小明", line: 4 }],
			emptySlots: 1,
			ignored: [
				{ line: 1, text: "標題", reason: { key: "rollCall.reasonUnnumbered" } },
				{ line: 5, text: "19:00", reason: { key: "rollCall.reasonNotName", params: { max: 20 } } },
			],
			companionsTotal: 3,
		};

		const preview = previewRollCall(fixtureRoster(), parsed);

		expect(preview.companionsTotal).toBe(3);
		expect(preview.emptySlots).toBe(1);
		expect(preview.duplicates).toEqual(parsed.duplicates);
		expect(preview.ignored).toEqual(parsed.ignored);
	});

	it("名字最後帶數字的參賽者列為到場，不與沒有數字的同名者混淆", () => {
		const roster = [makePlayer("a1", "Amy"), makePlayer("a2", "Amy2")];

		const preview = previewOf(roster, "1. Amy2\n2. 小明2");

		expect(preview.present.map((item) => item.id)).toEqual(["a2"]);
		expect(preview.absent.map((item) => item.id)).toEqual(["a1"]);
		expect(preview.newNames).toEqual([{ name: "小明2", companions: 0, similarTo: null, selected: true }]);
		expect(preview.uncertain).toEqual([]);
	});
});

describe("rollCallChanges", () => {
	it("恢復出場的休息次數以點名前後皆出場者的最小值為基準", () => {
		const roster = restRoster();
		const preview = previewOf(roster, REST_TEXT);

		const changes = rollCallChanges(roster, preview, { pauseAbsent: true, addNames: ["N"] });

		expect(changes).toEqual(EXPECTED_REST_CHANGES);
	});

	// regression guard：stable 本來就含需要確認而狀態不變的出場中者，此 it 固定該行為，不是紅燈。
	it("需要確認且原本出場中的成員仍計入持續出場者", () => {
		const roster = [
			makePlayer("z1", "Z", { restCount: 0 }),
			makePlayer("z2", "Z", { restCount: 0 }),
			makePlayer("a", "A", { restCount: 5 }),
			makePlayer("d", "D", { isActive: false, restCount: 1 }),
		];
		const preview = previewOf(roster, "1. Z\n2. A\n3. D");

		expect(preview.uncertain).toEqual([{ kind: "sameName", name: "Z", count: 2 }]);

		const changes = rollCallChanges(roster, preview, { pauseAbsent: true, addNames: [] });

		// 若 z1、z2 不計入基準，持續出場者只剩 A（5），D 會被抬到 5
		expect(changes.updates).toEqual([{ id: "d", patch: { isActive: true, restCount: 1 } }]);
	});

	it("名字順序不同時點名的變更完全相同", () => {
		const roster = restRoster();

		const forward = rollCallChanges(roster, previewOf(roster, REST_TEXT), { pauseAbsent: true, addNames: ["N"] });
		const reversed = rollCallChanges(roster, previewOf(roster, REST_TEXT_REVERSED), {
			pauseAbsent: true,
			addNames: ["N"],
		});

		expect(reversed).toEqual(forward);
		expect(reversed).toEqual(EXPECTED_REST_CHANGES);
	});

	it("沒有點名前後皆出場者時恢復出場保留本人的休息次數", () => {
		const roster = [
			makePlayer("A", "A", { restCount: 3 }),
			makePlayer("D", "D", { isActive: false, restCount: 1 }),
			makePlayer("E", "E", { isActive: false, restCount: 5 }),
		];
		const preview = previewOf(roster, "1. D\n2. E");

		const changes = rollCallChanges(roster, preview, { pauseAbsent: true, addNames: [] });

		expect(changes.updates).toEqual([
			{ id: "A", patch: { isActive: false } },
			{ id: "D", patch: { isActive: true, restCount: 1 } },
			{ id: "E", patch: { isActive: true, restCount: 5 } },
		]);
	});

	it("關閉未到者設為暫停時不產生暫停的變更", () => {
		const roster = restRoster();
		const preview = previewOf(roster, REST_TEXT);

		const changes = rollCallChanges(roster, preview, { pauseAbsent: false, addNames: ["N"] });

		expect(changes.updates).toEqual([
			{ id: "D", patch: { isActive: true, restCount: 2 } },
			{ id: "E", patch: { isActive: true, restCount: 9 } },
		]);
	});

	it("只新增勾選的新名字並帶預設性別與強度", () => {
		const roster = [makePlayer("A", "A")];
		const preview = previewOf(roster, "1. A\n2. 新人甲\n3. 新人乙");

		const changes = rollCallChanges(roster, preview, { pauseAbsent: true, addNames: ["新人乙"] });

		expect(changes.additions).toEqual([{ name: "新人乙", gender: "other", rating: 3 }]);
		expect(Object.keys(changes.additions[0]).sort()).toEqual(["gender", "name", "rating"]);
	});

	it("套用變更後以同一段文字再點名沒有任何變更", () => {
		const roster = restRoster();
		const first = rollCallChanges(roster, previewOf(roster, REST_TEXT), { pauseAbsent: true, addNames: ["N"] });

		// 與頁面相同的順序：先套用所有狀態變更，再逐一新增
		let applied = roster;
		for (const { id, patch } of first.updates) applied = updatePlayer(applied, id, patch);
		first.additions.forEach((input: AddPlayerInput, index: number) => {
			applied = addPlayer(applied, input, { id: `new-${index}`, now: NOW });
		});

		const again = previewOf(applied, REST_TEXT);
		const changes = rollCallChanges(applied, again, {
			pauseAbsent: true,
			addNames: again.newNames.map((item: RollCallNewName) => item.name),
		});

		expect(changes).toEqual({ updates: [], additions: [] });
	});

	it("名單與接龍一致時變更為空", () => {
		const roster = [makePlayer("A", "A"), makePlayer("B", "B", { restCount: 2 })];
		const preview = previewOf(roster, "1. A\n2. B");

		const changes = rollCallChanges(roster, preview, { pauseAbsent: true, addNames: [] });

		expect(changes).toEqual({ updates: [], additions: [] });
	});
});
