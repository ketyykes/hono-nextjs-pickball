import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { ScoringSection } from "./ScoringSection";

function isBefore(first: Node, second: Node): boolean {
	return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

describe("計分段落的報分練習入口", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("計分段落在唱報說明之後提供報分練習的連結，列印時不顯示", () => {
		const cases = [
			{ locale: "zh-TW", scoring: zhMessages.guide.scoring, linkName: "練習報分：看這球誰贏，選下一球怎麼報", target: "11 分" },
			{ locale: "en", scoring: enMessages.guide.scoring, linkName: "Practice calling the score", target: "11 points" },
		] as const;
		for (const { locale, scoring, linkName, target } of cases) {
			setTestLocale(locale);
			const { container } = render(<ScoringSection />);

			const links = screen.queryAllByRole("link");
			expect(links.map((link) => link.textContent), locale).toEqual([linkName]);
			expect(links[0].getAttribute("href"), locale).toBe("/quiz/score-call");
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();

			const winningScore = Array.from(container.querySelectorAll("strong")).find(
				(element) => element.textContent === target,
			);
			expect(isBefore(screen.getByText(scoring.calloutRule), links[0]), locale).toBe(true);
			expect(isBefore(links[0], winningScore!), locale).toBe(true);
			cleanup();
		}
	});
});
