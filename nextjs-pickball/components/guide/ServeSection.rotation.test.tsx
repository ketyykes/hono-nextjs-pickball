import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import zhMessages from "@/messages/zh-TW.json";
import { ServeSection } from "./ServeSection";

describe("發球段落的輪轉互動", () => {
	it("輪轉互動位於雙打輪轉說明之後、單打說明之前", () => {
		const { container } = render(<ServeSection />);

		const demo = screen.getByRole("group", { name: zhMessages.home.rotation.title });
		const findStrong = (text: string) =>
			Array.from(container.querySelectorAll("strong")).find((element) => element.textContent?.includes(text))!;
		const isBefore = (first: Element, second: Element) =>
			(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

		expect(isBefore(findStrong("雙打發球輪轉"), demo)).toBe(true);
		expect(isBefore(demo, findStrong("單打"))).toBe(true);
	});
});
