// components/matchmaker/PlayerForm.en.test.tsx
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Player } from "@pickball/core/matchmaker/types";
import { skillLevelsEn } from "@/data/guide/skillLevels.en";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { PlayerForm } from "./PlayerForm";

const form = en.players.form;
const gender = en.matchmakerLabels.gender;

const createDefaultProps = () => ({
	mode: "add" as const,
	onSubmit: vi.fn(),
	onCancel: vi.fn(),
});

const EDIT_PLAYER: Player = {
	id: "test-id",
	name: "Alex",
	gender: "male",
	colorFrom: "#0E6B63",
	colorTo: "#134E4A",
	rating: 4.37,
	restCount: 0,
	gamesPlayed: 10,
	isActive: true,
	createdAt: "2026-08-15T00:00:00.000Z",
};

describe("PlayerForm 英文語系", () => {
	it("英文語系下表單欄位、性別選項與送出按鈕為英文", async () => {
		setTestLocale("en");
		const user = userEvent.setup();
		const add = render(<PlayerForm {...createDefaultProps()} />);

		expect(screen.getByLabelText(form.name)).toBeTruthy();
		expect(screen.getByLabelText(form.gender)).toBeTruthy();
		// 兩個色彩欄位以預設色區分，標籤互換時會轉紅
		const colorFrom = screen.getByLabelText(form.colorFrom) as HTMLInputElement;
		const colorTo = screen.getByLabelText(form.colorTo) as HTMLInputElement;
		expect(colorFrom.value.toLowerCase()).toBe("#0e6b63");
		expect(colorTo.value.toLowerCase()).toBe("#134e4a");
		expect(screen.getByLabelText(form.rating)).toBeTruthy();
		expect(screen.getByPlaceholderText(form.namePlaceholder)).toBeTruthy();
		expect(screen.getByRole("button", { name: form.cancel })).toBeTruthy();
		expect(screen.getByRole("button", { name: form.submitAdd })).toBeTruthy();
		expect(screen.queryByRole("button", { name: form.submitEdit })).toBeNull();

		// 展開性別選單：三個選項依序為男、女、其他
		await user.click(screen.getByRole("combobox", { name: form.gender }));
		const options = (await screen.findAllByRole("option")).map((item) => item.textContent);
		expect(options).toEqual([gender.male, gender.female, gender.other]);
		expect(add.container.textContent ?? "").not.toMatch(CJK_PATTERN);
		add.unmount();

		// 編輯模式：送出按鈕為儲存變更，而非新增
		const edit = render(
			<PlayerForm {...createDefaultProps()} mode="edit" initialPlayer={EDIT_PLAYER} />,
		);
		expect(screen.getByRole("button", { name: form.submitEdit })).toBeTruthy();
		expect(screen.queryByRole("button", { name: form.submitAdd })).toBeNull();
		expect(edit.container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});

	it("英文語系下驗證錯誤訊息為英文", () => {
		setTestLocale("en");
		const { container } = render(<PlayerForm {...createDefaultProps()} />);

		const nameInput = screen.getByLabelText(form.name) as HTMLInputElement;
		const ratingInput = screen.getByLabelText(form.rating) as HTMLInputElement;
		const formElement = container.querySelector("form") as HTMLFormElement;

		const alertText = () => screen.getByRole("alert").textContent ?? "";

		// 姓名留空、強度合法：只出現姓名錯誤
		fireEvent.change(ratingInput, { target: { value: "3.00" } });
		fireEvent.submit(formElement);
		expect(alertText()).toBe(form.errorName);
		expect(alertText()).not.toMatch(CJK_PATTERN);

		// 填姓名、強度 9：只出現範圍錯誤
		fireEvent.change(nameInput, { target: { value: "Alex" } });
		fireEvent.change(ratingInput, { target: { value: "9" } });
		fireEvent.submit(formElement);
		expect(alertText()).toBe(form.errorRatingRange);
		expect(alertText()).not.toMatch(CJK_PATTERN);

		// number 輸入框會把非數字內容清成空字串，改成 text 才能讓非數字內容進到元件狀態
		ratingInput.type = "text";
		fireEvent.change(ratingInput, { target: { value: "abc" } });
		fireEvent.submit(formElement);
		expect(alertText()).toBe(form.errorRatingNotNumber);
		expect(alertText()).not.toMatch(CJK_PATTERN);
	});

	it("英文語系下新增模式的分級表提示與連結為英文且另開分頁", () => {
		setTestLocale("en");
		render(<PlayerForm {...createDefaultProps()} />);

		// levelsHint 中 <link> 與 <srOnly> 之間的文字是連結文字，<srOnly> 內是另開分頁提示
		const parts = /<link>(.*)<srOnly>(.*)<\/srOnly><\/link>/.exec(form.levelsHint);
		expect(parts).not.toBeNull();
		const linkText = parts?.[1] ?? "";
		const srOnlyText = parts?.[2] ?? "";

		const hint = screen.getByText((_, element) => {
			return element?.tagName === "P" && (element.textContent ?? "").includes(linkText);
		});
		expect(hint.textContent ?? "").not.toMatch(CJK_PATTERN);

		const link = screen.getByRole("link");
		expect(hint.contains(link)).toBe(true);
		const accessibleName = (link.textContent ?? "").replace(/\s+/g, " ").trim();
		expect(accessibleName.startsWith(linkText)).toBe(true);
		expect(accessibleName).toContain(srOnlyText.trim());
		expect(link.querySelector(".sr-only")?.textContent).toBe(srOnlyText);
		expect(link.getAttribute("href")).toBe("/#levels");
		expect(link.getAttribute("target")).toBe("_blank");
		expect(link.getAttribute("rel")).toContain("noopener");
	});

	it("英文語系下快速帶入的級別名稱與英文實力分級表同分數的分類名稱一致", () => {
		setTestLocale("en");
		render(<PlayerForm {...createDefaultProps()} />);

		const presetButtons = screen
			.getAllByRole("button")
			.filter((button) => /\s\d\.\d{2}$/.test(button.textContent ?? ""));
		expect(presetButtons).toHaveLength(3);

		// 名稱可含空白（Lower Intermediate），以正規式拆出最後的分數
		const parsed = presetButtons.map((button) => {
			const text = button.textContent ?? "";
			const match = /^(.*) (\d\.\d{2})$/.exec(text);
			expect(match, `按鈕文字 ${text}`).not.toBeNull();
			expect(text).not.toMatch(CJK_PATTERN);
			return { name: match?.[1], score: match?.[2] };
		});

		// 三顆逐一對應：分數依序 1.00、3.00、5.00，名稱各自等於同分數那筆的 name
		expect(parsed.map((item) => item.score)).toEqual(["1.00", "3.00", "5.00"]);
		for (const item of parsed) {
			const levelKey = Number(item.score).toFixed(1);
			const guideLevel = skillLevelsEn.find((level) => level.level === levelKey);
			expect(guideLevel).toBeDefined();
			expect(item.name).toBe(guideLevel?.name);
		}
		expect(parsed.map((item) => item.name)).toEqual([
			form.presetBeginner,
			form.presetLowerIntermediate,
			form.presetSemiPro,
		]);
	});
});
