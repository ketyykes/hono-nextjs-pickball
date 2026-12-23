import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { EmptyStage } from "./EmptyStage";

describe("空白球場的輪轉表入口", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("沒有可出場參賽者時提供輪轉表連結", () => {
		const cases = [
			{ locale: "zh-TW", hasActivePlayers: false, expected: ["不想輸入名字？看雙打輪轉表"] },
			{ locale: "en", hasActivePlayers: false, expected: ["Don't want to enter names? See the round-robin tables"] },
			{ locale: "zh-TW", hasActivePlayers: true, expected: [] },
		] as const;
		for (const { locale, hasActivePlayers, expected } of cases) {
			setTestLocale(locale);
			const { container } = render(
				<EmptyStage players={[]} hasActivePlayers={hasActivePlayers} onRollCallApply={vi.fn()} onGenerate={vi.fn()} />,
			);
			const links = Array.from(container.querySelectorAll('a[href="/rotation"]'), (link) => link.textContent);
			expect(links).toEqual(expected);
			cleanup();
		}
	});
});
