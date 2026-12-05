import { afterEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/hooks/useScrolledPast", () => ({
	useScrolledPast: vi.fn(() => false),
}));

vi.mock("@/hooks/useScrollSpy", () => ({
	useScrollSpy: vi.fn(() => null),
}));

import { tocItems } from "@/data/guide/tocItems";
import { tocItemsEn } from "@/data/guide/tocItems.en";
import enMessages from "@/messages/en.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { TocBar } from "./TocBar";

const home = (enMessages as unknown as { home: Record<string, string> }).home;

describe("TocBar（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系的目錄列出 13 個英文錨點連結且 href 不變", () => {
		setTestLocale("en");
		render(<TocBar />);

		expect(screen.getByText(home.tocLabel)).toBeTruthy();

		const links = screen.getAllByRole("link");
		expect(links).toHaveLength(13);
		expect(tocItemsEn).toHaveLength(13);

		// 逐索引比對，順序或標籤與錨點對調都會抓到
		links.forEach((link, index) => {
			expect(link.textContent, `第 ${index} 個連結名稱`).toBe(tocItemsEn[index].label);
			expect(link.getAttribute("href"), `第 ${index} 個連結 href`).toBe(`#${tocItems[index].id}`);
		});
	});
});
