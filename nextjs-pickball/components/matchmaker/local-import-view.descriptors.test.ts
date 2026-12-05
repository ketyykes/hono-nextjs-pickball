// components/matchmaker/local-import-view.descriptors.test.ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTranslator } from "next-intl";
import { MAX_PLAYERS_PER_IMPORT } from "@pickball/core/api/players";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { REMOTE_TRANSFER_DESCRIPTORS, importRemoteRoster } from "@/lib/matchmaker/remote-transfer";
import { parseRosterCsv } from "@/lib/matchmaker/roster-csv";
import type { ParseRosterCsvResult } from "@/lib/matchmaker/roster-csv";
import { describeAppendOutcome, describeImportOutcome } from "./local-import-view";

// 依「點分路徑」確認 key 真的存在於 matchmakerData，避免 descriptor 指向不存在的翻譯。
function existsInMatchmakerData(key: string): boolean {
	let node: unknown = zhMessages.matchmakerData;
	for (const part of key.split(".")) {
		if (typeof node !== "object" || node === null || !(part in node)) return false;
		node = (node as Record<string, unknown>)[part];
	}
	return typeof node === "string";
}

const translateEn = createTranslator({ locale: "en", messages: enMessages, namespace: "matchmakerData" });

function parseOk(text: string): Extract<ParseRosterCsvResult, { ok: true }> {
	const parsed = parseRosterCsv(text);
	if (!parsed.ok) throw new Error("測試用 CSV 應可解析");
	return parsed;
}

describe("local-import-view descriptors", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("匯入結果與雲端失敗回傳 matchmakerData 的翻譯 key 與筆數參數", async () => {
		const imported = describeImportOutcome({
			kind: "imported",
			imported: { players: 3, history: 5, round: true, slots: 0, scoreboardCurrent: "none" },
		});
		expect(typeof imported.text).toBe("object");
		expect(existsInMatchmakerData(imported.text.key)).toBe(true);
		// 兩個筆數各自對應自己的參數名，對調時要抓得到
		expect(imported.text.params).toMatchObject({ players: 3, history: 5, rounds: 1, slots: 0, current: "none" });
		expect(translateEn(imported.text.key, imported.text.params)).toContain("5 match records");
		expect(translateEn(imported.text.key, imported.text.params)).toContain("3 players");

		const unauthorized = describeImportOutcome({ kind: "unauthorized" });
		expect(unauthorized.text.key).toBe("transfer.unauthorized");
		expect(existsInMatchmakerData(unauthorized.text.key)).toBe(true);

		const tooLarge = describeImportOutcome({ kind: "too-large" });
		expect(tooLarge.text.key).toBe("localImport.tooLarge");
		expect(existsInMatchmakerData(tooLarge.text.key)).toBe(true);

		const appended = describeAppendOutcome({
			kind: "appended",
			appended: { players: { added: 3, skipped: 2 }, history: { added: 4, skipped: 1 } },
		});
		expect(appended.text.key).toBe("appendDone");
		expect(appended.text.params).toEqual({ players: 3, history: 4 });
		expect(appended.note?.key).toBe("appendSkippedBoth");
		expect(appended.note?.params).toEqual({ players: 2, history: 1 });

		// 雲端匯入收到 401：失敗訊息是 descriptor，且仍帶不可列舉的 unauthorized
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x", { status: 401 })));
		const remote = await importRemoteRoster("user-a", parseOk("名稱,性別,強度分數\nCarol,女,4"), {
			ids: ["new-1"],
			now: "2026-09-01T00:00:00.000Z",
		});
		expect(remote.ok).toBe(false);
		if (remote.ok) return;
		expect(remote.message.key).toBe("transfer.unauthorized");
		expect(existsInMatchmakerData(remote.message.key)).toBe(true);
		expect(remote.unauthorized).toBe(true);
		// unauthorized 必須是不可列舉屬性，結果的列舉形狀才維持 ok、message
		expect(Object.prototype.propertyIsEnumerable.call(remote, "unauthorized")).toBe(false);
	});

	it("匯入結果的 current 參數依核心列舉值決定句尾是否加獨立計分板", () => {
		const render = (scoreboardCurrent: "imported" | "skipped" | "none") => {
			const { text } = describeImportOutcome({
				kind: "imported",
				imported: { players: 1, history: 2, round: false, slots: 1, scoreboardCurrent },
			});
			return translateEn(text.key, text.params);
		};
		expect(render("imported")).toBe(
			"Imported 1 player, 2 match records, 0 rounds, 1 match scoreboard, 1 standalone scoreboard.",
		);
		expect(render("skipped")).toBe("Imported 1 player, 2 match records, 0 rounds, 1 match scoreboard.");
		expect(render("none")).toBe("Imported 1 player, 2 match records, 0 rounds, 1 match scoreboard.");
	});

	// regression guard：實作已存在，鎖住每個失敗名稱與翻譯 key 一一對應（包裝與正式實作共用 descriptor，其他測試看不出錯指）
	it("regression guard：雲端轉移的 8 個 descriptor 各自指向同名的 transfer key", () => {
		const entries = Object.entries(REMOTE_TRANSFER_DESCRIPTORS);
		expect(entries).toHaveLength(8);
		for (const [name, descriptor] of entries) {
			expect(descriptor.key).toBe(`transfer.${name}`);
			expect(existsInMatchmakerData(descriptor.key)).toBe(true);
		}
		expect(REMOTE_TRANSFER_DESCRIPTORS.importTooLarge.params).toEqual({ max: MAX_PLAYERS_PER_IMPORT });
	});
});
