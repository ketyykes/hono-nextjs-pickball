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

const home = enMessages.home;

// 錨點 id 對應的英文標籤；資料模組內標籤與 id 的配對被對調時，只比對模組自己抓不到。
const EXPECTED_LABEL_BY_ID: Record<string, string> = {
	court: "Court",
	serve: "Serve",
	scoring: "Scoring",
	fouls: "Faults",
	kitchen: "Kitchen",
	materials: "Materials",
	specs: "Specs",
	brands: "Brands",
	"tw-market": "Taiwan Market",
	starter: "Starter Sets",
	shots: "Shot Terms",
	habits: "Good Habits",
	levels: "Skill Levels",
};

describe("TocBar（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系的目錄列出 13 個英文錨點連結且 href 不變", () => {
		setTestLocale("en");
		render(<TocBar />);

		expect(screen.getByText(home.tocLabel)).toBeTruthy();
		expect(screen.getByRole("navigation", { name: home.tocLabel })).toBeTruthy();

		const links = screen.getAllByRole("link");
		expect(links).toHaveLength(13);
		expect(tocItemsEn).toHaveLength(13);

		// 逐索引比對，順序或標籤與錨點對調都會抓到
		links.forEach((link, index) => {
			expect(link.textContent, `第 ${index} 個連結名稱`).toBe(tocItemsEn[index].label);
			expect(link.getAttribute("href"), `第 ${index} 個連結 href`).toBe(`#${tocItems[index].id}`);
			expect(link.textContent, `#${tocItems[index].id} 的英文標籤`).toBe(
				EXPECTED_LABEL_BY_ID[tocItems[index].id],
			);
		});
	});
});
