import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";

import { setTestLocale } from "@/tests/i18n-mock";
import { CJK_PATTERN } from "@/tests/cjk";
import NotFound from "./not-found";

describe("全站 404 頁（英文語系）", () => {
	it("英文語系的 404 頁顯示英文標題、說明與兩個導回連結", () => {
		setTestLocale("en");
		render(<NotFound />);

		const heading = screen.getByRole("heading", {
			level: 1,
			name: "Page not found",
		});
		expect(heading).toBeTruthy();

		const main = screen.getByRole("main");
		const paragraphs = Array.from(main.querySelectorAll("p"));
		expect(paragraphs.length).toBeGreaterThan(0);
		for (const paragraph of paragraphs) {
			expect(CJK_PATTERN.test(paragraph.textContent ?? "")).toBe(false);
		}

		const home = within(main).getByRole("link", { name: "Back to home" });
		expect(home.getAttribute("data-slot")).toBe("button");

		const matchmaker = within(main).getByRole("link", { name: "Go to Matchmaker" });
		expect(matchmaker.getAttribute("data-slot")).toBe("button");
	});
});
