// app/[locale]/matchmaker/players/page.focus.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Player } from "@pickball/core/matchmaker/types";
import { useSession } from "@/hooks/useSession";
import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zhTW from "@/messages/zh-TW.json";
import PlayersPage from "./page";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const text = zhTW.players;
const NOW = "2026-12-23T00:00:00.000Z";

function makePlayer(id: string): Player {
	return {
		id,
		name: id,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: NOW,
	};
}

const guestSession = {
	status: "ready",
	authEnabled: false,
	user: null,
	refresh: vi.fn(),
} as const;

function seedRoster(...ids: string[]) {
	localStorage.setItem(
		ROSTER_STORAGE_KEY,
		JSON.stringify({ version: 1, players: ids.map(makePlayer) }),
	);
}

// 對話框開啟時頁面其他內容被設為 aria-hidden，所以關閉後才查得到頁面上的按鈕
function pageButton(name: string): HTMLElement {
	return screen.getByRole("button", { name });
}

/** 焦點在對話框卸載後的下一個計時器才還原；每次重新查詢，不與關閉前的節點比對 */
async function expectFocus(query: () => HTMLElement) {
	await waitFor(() => expect(document.activeElement).toBe(query()));
}

function pageTitle(): HTMLElement {
	return screen.getByRole("heading", { level: 1, name: text.page.title });
}

beforeEach(() => {
	localStorage.clear();
	vi.mocked(useSession).mockReturnValue(guestSession);
});

afterEach(() => {
	localStorage.clear();
});

describe("參賽者頁對話框關閉後的焦點", () => {
	it("取消新增參賽者後焦點回到頁首的新增按鈕", async () => {
		const user = userEvent.setup();
		seedRoster("A");
		render(<PlayersPage />);
		await screen.findByText("A");

		await user.click(pageButton(text.page.add));
		screen.getByRole("dialog", { name: text.dialog.addTitle });
		await user.keyboard("{Escape}");

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await expectFocus(() => pageButton(text.page.add));
	});

	it("由空名單入口取消時焦點回到入口，新增成功後移到名單標題", async () => {
		const user = userEvent.setup();
		render(<PlayersPage />);

		await user.click(await screen.findByRole("button", { name: text.empty.addFirst }));
		await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: text.form.cancel }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await expectFocus(() => pageButton(text.empty.addFirst));

		await user.click(pageButton(text.empty.addFirst));
		const dialog = within(screen.getByRole("dialog"));
		await user.type(dialog.getByLabelText(text.form.name), "小明");
		await user.click(dialog.getByRole("button", { name: `${text.form.presetBeginner} 1.00` }));
		await user.click(dialog.getByRole("button", { name: text.form.submitAdd }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(screen.getByText("小明")).not.toBeNull();
		expect(screen.queryByRole("button", { name: text.empty.addFirst })).toBeNull();
		await expectFocus(pageTitle);
	});

	it("編輯參賽者後焦點回到該列的編輯按鈕", async () => {
		const user = userEvent.setup();
		seedRoster("A", "B");
		render(<PlayersPage />);
		await screen.findByText("B");

		await user.click(screen.getAllByRole("button", { name: text.card.edit })[1]);
		const dialog = within(screen.getByRole("dialog", { name: text.dialog.editTitle }));
		await user.click(dialog.getByRole("button", { name: text.form.submitEdit }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await expectFocus(() => screen.getAllByRole("button", { name: text.card.edit })[1]);
	});

	it("取消刪除後焦點回到刪除按鈕，確認刪除後移到名單標題", async () => {
		const user = userEvent.setup();
		seedRoster("A");
		render(<PlayersPage />);
		await screen.findByText("A");

		await user.click(pageButton(text.card.delete));
		await user.click(
			within(screen.getByRole("alertdialog")).getByRole("button", { name: text.list.cancel }),
		);
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		await expectFocus(() => pageButton(text.card.delete));

		await user.click(pageButton(text.card.delete));
		await user.click(
			within(screen.getByRole("alertdialog")).getByRole("button", { name: text.list.confirmDelete }),
		);
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(screen.getByText(text.empty.title)).not.toBeNull();
		await expectFocus(pageTitle);
	});

	it("點擊未讓按鈕取得焦點時仍能還原", async () => {
		const user = userEvent.setup();
		seedRoster("A");
		render(<PlayersPage />);
		await screen.findByText("A");

		// fireEvent 只送出 click、不移動焦點，等同 Safari 以指標點擊按鈕
		const opener = pageButton(text.page.add);
		expect(document.activeElement).toBe(document.body);
		fireEvent.click(opener);
		screen.getByRole("dialog", { name: text.dialog.addTitle });
		await user.keyboard("{Escape}");

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await expectFocus(() => pageButton(text.page.add));
	});
});
