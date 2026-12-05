// components/matchmaker/PlayerRoster.zh.test.tsx
// 參賽者表單、卡片、列表的中文文案搬進翻譯檔後的逐字守門。
// 期望值為搬移前原始碼的字面量，不從 messages 取，才能抓到翻譯檔的誤改。
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Player } from "@pickball/core/matchmaker/types";
import { PlayerCard } from "./PlayerCard";
import { PlayerForm } from "./PlayerForm";
import { PlayerList } from "./PlayerList";

function buildPlayer(overrides: Partial<Player> = {}): Player {
	return {
		id: "p1",
		name: "王小明",
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3.25,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-23T00:00:00.000Z",
		...overrides,
	};
}

function renderCard(player: Player) {
	return render(
		<PlayerCard
			player={player}
			onEdit={vi.fn()}
			onToggleActive={vi.fn()}
			onDeleteRequest={vi.fn()}
		/>,
	);
}

describe("參賽者元件中文語系", () => {
	it("中文語系下參賽者卡片的性別摘要與操作按鈕各分支與變更前逐字相同", () => {
		const expectedSummary = {
			male: "男 · 強度 3.25",
			female: "女 · 強度 3.25",
			other: "其他 · 強度 3.25",
		} as const;

		for (const gender of ["male", "female", "other"] as const) {
			const { unmount } = renderCard(buildPlayer({ gender }));
			expect(screen.getByText(expectedSummary[gender]), `性別 ${gender}`).toBeTruthy();
			unmount();
		}

		const active = renderCard(buildPlayer({ isActive: true }));
		expect(screen.getByRole("button", { name: "設為暫停" })).toBeTruthy();
		expect(screen.queryByRole("button", { name: "恢復出場" })).toBeNull();
		expect(screen.queryByText("暫停出場")).toBeNull();
		expect(screen.getByRole("button", { name: "編輯" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "刪除" })).toBeTruthy();
		active.unmount();

		renderCard(buildPlayer({ isActive: false }));
		expect(screen.getByRole("button", { name: "恢復出場" })).toBeTruthy();
		expect(screen.queryByRole("button", { name: "設為暫停" })).toBeNull();
		expect(screen.getByText("暫停出場")).toBeTruthy();
	});

	it("中文語系下刪除確認對話框與變更前逐字相同", async () => {
		const user = userEvent.setup();
		render(
			<PlayerList
				players={[buildPlayer()]}
				onEdit={vi.fn()}
				onRemove={vi.fn()}
				onToggleActive={vi.fn()}
			/>,
		);

		await user.click(screen.getByRole("button", { name: "刪除" }));
		const dialog = await screen.findByRole("alertdialog");
		expect(within(dialog).getByText("刪除參賽者")).toBeTruthy();
		expect(within(dialog).getByText("確定要刪除「王小明」嗎？此操作無法復原。")).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "取消" })).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "確定刪除" })).toBeTruthy();
	});

	it("中文語系下表單欄位、性別選項與驗證錯誤各分支與變更前逐字相同", async () => {
		const user = userEvent.setup();
		const { container } = render(
			<PlayerForm mode="add" onSubmit={vi.fn()} onCancel={vi.fn()} />,
		);

		expect(screen.getByLabelText("姓名")).toBeTruthy();
		expect(screen.getByPlaceholderText("輸入參賽者姓名")).toBeTruthy();
		// 兩個色彩欄位以預設色區分，標籤互換時會轉紅
		const colorFrom = screen.getByLabelText("漸層起始色") as HTMLInputElement;
		const colorTo = screen.getByLabelText("漸層結束色") as HTMLInputElement;
		expect(colorFrom.value.toLowerCase()).toBe("#0e6b63");
		expect(colorTo.value.toLowerCase()).toBe("#134e4a");
		expect(screen.getByLabelText("強度分數")).toBeTruthy();
		expect(screen.getByRole("button", { name: "取消" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "新增參賽者" })).toBeTruthy();

		await user.click(screen.getByRole("combobox", { name: "性別" }));
		const options = (await screen.findAllByRole("option")).map((item) => item.textContent);
		expect(options).toEqual(["男", "女", "其他"]);
		await user.keyboard("{Escape}");

		const nameInput = screen.getByLabelText("姓名");
		const ratingInput = screen.getByLabelText("強度分數") as HTMLInputElement;
		const formElement = container.querySelector("form") as HTMLFormElement;
		const alertText = () => screen.getByRole("alert").textContent;

		fireEvent.change(ratingInput, { target: { value: "3.00" } });
		fireEvent.submit(formElement);
		expect(alertText()).toBe("請輸入姓名，不可留空或僅有空白字元");

		fireEvent.change(nameInput, { target: { value: "王小明" } });
		fireEvent.change(ratingInput, { target: { value: "9" } });
		fireEvent.submit(formElement);
		expect(alertText()).toBe("強度分數需介於 1.00 至 8.00 之間，請重新輸入");

		// number 輸入框會把非數字內容清成空字串，改成 text 才能讓非數字內容進到元件狀態
		ratingInput.type = "text";
		fireEvent.change(ratingInput, { target: { value: "abc" } });
		fireEvent.submit(formElement);
		expect(alertText()).toBe("強度分數需為數字，請重新輸入");
	});

	it("中文語系下編輯模式的送出按鈕為儲存變更", () => {
		render(
			<PlayerForm
				mode="edit"
				initialPlayer={buildPlayer()}
				onSubmit={vi.fn()}
				onCancel={vi.fn()}
			/>,
		);
		expect(screen.getByRole("button", { name: "儲存變更" })).toBeTruthy();
		expect(screen.queryByRole("button", { name: "新增參賽者" })).toBeNull();
	});
});
