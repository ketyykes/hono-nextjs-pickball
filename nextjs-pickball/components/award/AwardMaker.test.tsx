import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AWARDS } from "@/data/awards";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { AwardMaker } from "./AwardMaker";

const text = zh.award;
const sheet = () => screen.getByRole("region", { name: text.previewLabel });
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("獎狀產生器", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("可選全部獎項，獎狀顯示該獎項的名稱與賀詞", () => {
		render(<AwardMaker />);
		const options = within(screen.getByLabelText(text.award)).getAllByRole("option");
		expect(options.map((option) => option.textContent)).toEqual([
			...AWARDS.map((award) => text.awards[award].title),
			text.custom,
		]);
		expect(within(sheet()).getByRole("heading", { level: 2 }).textContent).toBe(text.awards.champion.title);
		expect(within(sheet()).getByText(text.awards.champion.line)).not.toBeNull();

		type(text.award, "ballFinder");
		expect(within(sheet()).getByRole("heading", { level: 2 }).textContent).toBe(text.awards.ballFinder.title);
		expect(within(sheet()).getByText(text.awards.ballFinder.line)).not.toBeNull();
	});

	it("填得獎人、活動與日期後顯示在獎狀上，留空時不佔位", () => {
		render(<AwardMaker />);
		expect(within(sheet()).queryByTestId("award-event")).toBeNull();
		// 沒有名字時留一條可手寫的底線
		expect(within(sheet()).getByTestId("award-recipient").textContent).toBe("");

		type(text.recipient, "  小明／小華 ");
		type(text.event, "週三夜間團年終賽");
		type(text.date, "2026-12-30");
		expect(within(sheet()).getByTestId("award-recipient").textContent).toBe("小明／小華");
		expect(within(sheet()).getByTestId("award-event").textContent).toBe("週三夜間團年終賽2026年12月30日");
	});

	it("自己寫獎項時用輸入的名稱，沒有賀詞", () => {
		render(<AwardMaker />);
		expect(screen.queryByLabelText(text.customTitle)).toBeNull();
		type(text.award, "custom");
		type(text.customTitle, "最佳開球獎");
		expect(within(sheet()).getByRole("heading", { level: 2 }).textContent).toBe("最佳開球獎");
		expect(within(sheet()).queryByTestId("award-line")).toBeNull();
		// 太長會印到第二張紙
		for (const label of [text.customTitle, text.recipient, text.event]) {
			expect(screen.getByLabelText<HTMLInputElement>(label).maxLength).toBe(40);
		}
	});

	it("列印時只留下獎狀", () => {
		render(<AwardMaker />);
		expect(sheet().closest('[data-print="hide"]')).toBeNull();
		for (const control of [screen.getByLabelText(text.award), screen.getByRole("button", { name: text.print })]) {
			expect(control.closest('[data-print="hide"]')).not.toBeNull();
		}
	});

	it("英文語系沒有中文，日期依語系顯示", () => {
		setTestLocale("en");
		const { container } = render(<AwardMaker />);
		type(en.award.date, "2026-12-30");
		expect(container.textContent).toContain("December 30, 2026");
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
