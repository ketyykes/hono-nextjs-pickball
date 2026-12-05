// components/matchmaker/PlayerList.en.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTranslator } from "next-intl";
import type { Player } from "@pickball/core/matchmaker/types";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { PlayerList } from "./PlayerList";

const tList = createTranslator({ locale: "en", messages: en, namespace: "players.list" });

const ALEX: Player = {
	id: "p1",
	name: "Alex",
	gender: "male",
	colorFrom: "#0E6B63",
	colorTo: "#134E4A",
	rating: 3,
	restCount: 0,
	gamesPlayed: 0,
	isActive: true,
	createdAt: "2026-08-23T00:00:00.000Z",
};

describe("PlayerList 英文語系", () => {
	it("英文語系下刪除確認對話框為英文並帶入參賽者姓名", async () => {
		setTestLocale("en");
		const user = userEvent.setup();
		const onRemove = vi.fn();
		render(
			<PlayerList
				players={[ALEX]}
				onEdit={vi.fn()}
				onRemove={onRemove}
				onToggleActive={vi.fn()}
			/>,
		);

		await user.click(screen.getByRole("button", { name: en.players.card.delete }));

		const dialog = await screen.findByRole("alertdialog");
		expect(within(dialog).getByText(en.players.list.deleteTitle)).toBeTruthy();
		const description = within(dialog).getByText(tList("deleteConfirm", { name: "Alex" }));
		// 期望值由同一份翻譯檔算出，翻譯漏掉 {name} 時兩邊同樣缺姓名，所以另外直接斷言姓名
		expect(description.textContent).toContain("Alex");
		expect(within(dialog).getByRole("button", { name: en.players.list.cancel })).toBeTruthy();
		expect(
			within(dialog).getByRole("button", { name: en.players.list.confirmDelete }),
		).toBeTruthy();
		expect(dialog.textContent ?? "").not.toMatch(CJK_PATTERN);

		// 確定刪除仍把該位參賽者的 id 交給 onRemove
		await user.click(within(dialog).getByRole("button", { name: en.players.list.confirmDelete }));
		expect(onRemove).toHaveBeenCalledWith("p1");
	});
});
