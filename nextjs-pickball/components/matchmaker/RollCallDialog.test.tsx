// components/matchmaker/RollCallDialog.test.tsx
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTranslator } from "next-intl";
import type { Player } from "@pickball/core/matchmaker/types";
import zhTW from "@/messages/zh-TW.json";
import { parseRollCall, previewRollCall, rollCallChanges } from "@/lib/matchmaker/roll-call";
import { RollCallDialog } from "./RollCallDialog";

const text = zhTW.players.rollCall;
// 帶 ICU 參數的文案以同一份翻譯檔算出期望值
const t = createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "players" });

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

// 在比對夾具的接龍前後加上標題、空號與重複的行，讓說明列各區都出現
const FULL_TEXT = ["週六球聚", FIXTURE_TEXT, "7.", "8. 王小明"].join("\n");

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
	await user.click(screen.getByRole("button", { name: text.trigger }));
	return screen.findByRole("dialog");
}

function pasteText(value: string) {
	fireEvent.change(screen.getByLabelText(text.textLabel), { target: { value } });
}

async function openAndPreview(user: ReturnType<typeof userEvent.setup>, value: string) {
	await openDialog(user);
	pasteText(value);
	await user.click(screen.getByRole("button", { name: text.preview }));
}

function regionOf(heading: string) {
	return screen.getByRole("region", { name: heading });
}

describe("RollCallDialog", () => {
	it("貼上接龍後預覽列出到場、未到、新名字、需要確認、同行者與未採用的行", async () => {
		const user = userEvent.setup();
		render(<RollCallDialog players={fixtureRoster()} onApply={vi.fn()} />);

		await openAndPreview(user, FULL_TEXT);

		const present = regionOf(t("rollCall.presentHeading", { count: 3 }));
		const absent = regionOf(t("rollCall.absentHeading", { count: 1 }));
		const newNames = regionOf(t("rollCall.newHeading", { count: 2 }));
		const uncertain = regionOf(t("rollCall.uncertainHeading", { count: 2 }));

		// 四區依序出現
		const sections = [present, absent, newNames, uncertain];
		sections.slice(1).forEach((section, index) => {
			expect(sections[index].compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		});

		// 到場：恢復出場者附標籤，同行者以 nameWithCompanions 顯示
		expect(within(present).getByText("王小明")).not.toBeNull();
		expect(within(present).getByText(t("rollCall.nameWithCompanions", { name: "李大華", count: 1 }))).not.toBeNull();
		expect(within(present).getByText("Amy")).not.toBeNull();
		expect(within(present).getAllByText(text.restoreTag)).toHaveLength(1);

		// 未到：預設勾選「將他們設為暫停出場」
		expect(within(absent).getByText("陳一")).not.toBeNull();
		expect((within(absent).getByRole("checkbox", { name: text.pauseAbsent }) as HTMLInputElement).checked).toBe(true);

		// 新名字：相近者預設不勾，並附提示；末尾為預設值說明
		expect((within(newNames).getByRole("checkbox", { name: "新人甲" }) as HTMLInputElement).checked).toBe(true);
		expect((within(newNames).getByRole("checkbox", { name: "bob" }) as HTMLInputElement).checked).toBe(false);
		expect(within(newNames).getByText(t("rollCall.similarHint", { name: "Bob" }))).not.toBeNull();
		const defaults = t("rollCall.newDefaults", { gender: "other", rating: "3.00" });
		expect(defaults).toContain("3.00");
		expect(within(newNames).getByText(defaults)).not.toBeNull();

		// 需要確認
		expect(within(uncertain).getByText(t("rollCall.uncertainSameName", { name: "張三", count: 2 }))).not.toBeNull();
		expect(within(uncertain).getByText(t("rollCall.uncertainSimilar", { name: "Bob", pasted: "bob" }))).not.toBeNull();

		// 說明列：同行者、空號、重複
		expect(screen.getAllByText(t("rollCall.companions", { count: 1 }))).toHaveLength(1);
		expect(screen.getAllByText(t("rollCall.emptySlots", { count: 1 }))).toHaveLength(1);
		expect(within(regionOf(text.duplicatesHeading)).getByText("王小明")).not.toBeNull();

		// 未採用的行
		expect(screen.getAllByText(t("rollCall.ignoredHeading", { count: 1 }))).toHaveLength(1);
		expect(
			screen.getByText(t("rollCall.ignoredLine", { line: 1, text: "週六球聚", reason: text.reasonUnnumbered })),
		).not.toBeNull();

		expect((screen.getByRole("button", { name: text.confirm }) as HTMLButtonElement).disabled).toBe(false);
	});

	it("確認點名依勾選與開關把變更交給 onApply", async () => {
		const user = userEvent.setup();
		const onApply = vi.fn();
		const roster = fixtureRoster();
		render(<RollCallDialog players={roster} onApply={onApply} />);

		await openAndPreview(user, FIXTURE_TEXT);
		await user.click(screen.getByRole("checkbox", { name: "新人甲" }));
		await user.click(screen.getByRole("checkbox", { name: text.pauseAbsent }));
		await user.click(screen.getByRole("button", { name: text.confirm }));

		const parsed = parseRollCall(FIXTURE_TEXT);
		if (!parsed.ok) throw new Error("夾具接龍應可解析");
		const expected = rollCallChanges(roster, previewRollCall(roster, parsed), { pauseAbsent: false, addNames: [] });
		// 夾具本身要能分辨選項：只剩恢復出場一筆，沒有新增也沒有暫停
		expect(expected.updates.map((update) => update.id)).toEqual(["p2"]);
		expect(expected.additions).toEqual([]);

		expect(onApply).toHaveBeenCalledTimes(1);
		expect(onApply.mock.calls[0][0]).toEqual(expected);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	});

	it("取消、關閉或返回修改都不呼叫 onApply", async () => {
		const user = userEvent.setup();
		const onApply = vi.fn();
		render(<RollCallDialog players={fixtureRoster()} onApply={onApply} />);

		// 取消
		await openAndPreview(user, FIXTURE_TEXT);
		await user.click(screen.getByRole("button", { name: text.cancel }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		// 關閉（Esc）；重開時狀態已清空
		await openDialog(user);
		expect((screen.getByLabelText(text.textLabel) as HTMLTextAreaElement).value).toBe("");
		pasteText(FIXTURE_TEXT);
		await user.click(screen.getByRole("button", { name: text.preview }));
		expect(screen.getByRole("button", { name: text.confirm })).not.toBeNull();
		await user.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		// 返回修改：回到輸入並保留原文字
		await openAndPreview(user, FIXTURE_TEXT);
		await user.click(screen.getByRole("button", { name: text.back }));
		expect((screen.getByLabelText(text.textLabel) as HTMLTextAreaElement).value).toBe(FIXTURE_TEXT);
		expect(screen.queryByRole("button", { name: text.confirm })).toBeNull();

		expect(onApply).not.toHaveBeenCalled();
	});

	it("沒有任何變更時確認點名停用並顯示說明", async () => {
		const user = userEvent.setup();
		const roster = fixtureRoster().filter((player) => player.id === "p1" || player.id === "p3");
		render(<RollCallDialog players={roster} onApply={vi.fn()} />);

		await openAndPreview(user, ["1. 王小明", "2. Amy"].join("\n"));

		expect((screen.getByRole("button", { name: text.confirm }) as HTMLButtonElement).disabled).toBe(true);
		expect(screen.getByText(text.noChanges)).not.toBeNull();
	});

	it("找不到名字或超過上限時顯示訊息且不進入預覽", async () => {
		const user = userEvent.setup();
		render(<RollCallDialog players={fixtureRoster()} onApply={vi.fn()} />);

		await openDialog(user);
		// 文字為空時不能預覽
		expect((screen.getByRole("button", { name: text.preview }) as HTMLButtonElement).disabled).toBe(true);

		pasteText(["#接龍", "地點：大安"].join("\n"));
		await user.click(screen.getByRole("button", { name: text.preview }));
		expect(screen.getByRole("alert").textContent).toBe(text.noNames);
		expect(screen.getByLabelText(text.textLabel)).not.toBeNull();
		expect(screen.queryByRole("button", { name: text.confirm })).toBeNull();

		const letters = "abcdefghijklmnopqrstuvwxyz";
		const nameAt = (index: number) =>
			letters[Math.floor(index / 676) % 26] + letters[Math.floor(index / 26) % 26] + letters[index % 26];
		pasteText(Array.from({ length: 501 }, (_, index) => `${index + 1}. ${nameAt(index)}`).join("\n"));
		await user.click(screen.getByRole("button", { name: text.preview }));
		expect(screen.getByRole("alert").textContent).toBe(t("rollCall.tooManyNames", { max: 500 }));
		expect(screen.getByLabelText(text.textLabel)).not.toBeNull();
		expect(screen.queryByRole("button", { name: text.confirm })).toBeNull();
		expect(screen.queryByRole("region")).toBeNull();
	});
});
