import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { DurationEstimator } from "./DurationEstimator";

const text = zh.tournamentDuration;
const field = (label: string) => screen.getByLabelText<HTMLSelectElement>(label);
const select = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const result = () => screen.getByRole("status").textContent;

describe("比賽時間估算元件", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("選賽制、隊數、場地與每場時間，算出總時數", () => {
		render(<DurationEstimator />);
		expect(within(screen.getByRole("group", { name: text.title })).getByText(text.note)).not.toBeNull();
		// 預設 6 隊循環賽、2 面場、每場 25 分鐘（含換人的時間）
		expect(result()).toBe("共 15 場，大約要 4 小時 10 分鐘。");
		select(text.courts, "3");
		expect(result()).toBe("共 15 場，大約要 2 小時 5 分鐘。");
		select(text.minutes, "30");
		select(text.teams, "4");
		select(text.courts, "2");
		expect(result()).toBe("共 6 場，大約要 1 小時 30 分鐘。");
		select(text.minutes, "20");
		select(text.teams, "3");
		expect(result()).toBe("共 3 場，大約要 1 小時。");
		// 三戰兩勝的時間也選得到
		select(text.minutes, "75");
		expect(result()).toBe("共 3 場，大約要 3 小時 45 分鐘。");
	});

	it("換賽制時隊數留在該賽制的範圍內", () => {
		render(<DurationEstimator />);
		select(text.format, "knockout");
		select(text.teams, "16");
		expect(result()).toBe("共 15 場，大約要 3 小時 20 分鐘。");
		select(text.format, "roundRobin");
		expect(field(text.teams).value).toBe("8");
		select(text.teams, "3");
		select(text.format, "knockout");
		expect(field(text.teams).value).toBe("4");
		select(text.minutes, "15");
		expect(result()).toBe("共 3 場，大約要 30 分鐘。");
	});

	it("英文語系沒有中文", () => {
		setTestLocale("en");
		const { container } = render(<DurationEstimator />);
		expect(result()).toBe("15 matches, about 4 hours 10 minutes.");
		fireEvent.change(screen.getByLabelText(en.tournamentDuration.teams), { target: { value: "3" } });
		fireEvent.change(screen.getByLabelText(en.tournamentDuration.minutes), { target: { value: "20" } });
		expect(result()).toBe("3 matches, about 1 hour.");
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
