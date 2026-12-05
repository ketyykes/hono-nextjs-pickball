import { afterEach, describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { PriceStars } from "./PriceStars";

describe("PriceStars（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系以 aria-label 表達台灣價位星級", () => {
		setTestLocale("en");

		const { unmount } = render(<PriceStars stars={7} />);
		expect(screen.getByRole("img", { name: "Taiwan price level: 7/10 stars" })).toBeTruthy();
		unmount();

		// NaN 與中文版一樣收斂至最小值，不產生 NaN 標籤
		render(<PriceStars stars={Number.NaN} />);
		expect(screen.getByRole("img", { name: "Taiwan price level: 1/10 stars" })).toBeTruthy();
	});
});
