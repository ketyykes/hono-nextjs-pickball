import { afterEach, describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import enMessages from "@/messages/en.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { Hero } from "./Hero";

const home = (enMessages as unknown as { home: Record<string, string> }).home;

// 三組統計的 key 前綴；逐組比對 value 與 label，才抓得到兩組之間內容對調。
const STAT_KEYS = ["statPlayers", "statCourt", "statPoints"] as const;

describe("Hero（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系的 Hero 顯示英文標章、標題、統計與 CTA", () => {
		setTestLocale("en");
		render(<Hero />);

		expect(screen.getByText(home.heroBadge)).toBeTruthy();

		// heroTitle 含 <accent>，純文字部分在 h1 的 textContent 內
		const heading = screen.getByRole("heading", { level: 1 });
		expect(heading.textContent).toBe("Pickleball for Beginners");
		expect(screen.getByText(home.heroSubtitle)).toBeTruthy();

		for (const key of STAT_KEYS) {
			const value = home[`${key}Value`];
			const label = home[`${key}Label`];
			const valueElement = screen.getByText(value);
			// value 的下一個兄弟節點必須是同組的 label
			expect(valueElement.nextElementSibling?.textContent, `${key} 的標籤`).toBe(label);
		}

		expect(screen.getByText(home.tourCtaPrompt)).toBeTruthy();
		const cta = screen.getByRole("link", { name: home.tourCta });
		expect(cta.getAttribute("href")).toBe("/tour");
	});
});
