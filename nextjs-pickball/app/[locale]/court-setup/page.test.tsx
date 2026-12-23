import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { CourtSection } from "@/components/guide/CourtSection";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import CourtSetupPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh.courtSetup],
	["en", en.courtSetup],
] as const;

const SECTIONS = [
	["badminton", "badmintonTitle", "badmintonTape", ["ask", "outline", "kitchenLines", "centerLine", "ignoreLines"]],
	["blank", "blankTitle", "blankTape", ["baseline", "corners", "square", "marks", "tapeDown"]],
	["finish", "finishTitle", null, ["netHeight", "space", "cleanUp"]],
] as const;

const textsOf = (root: Element, selector: string) =>
	Array.from(root.querySelectorAll(selector), (element) => element.textContent);

const renderPage = async (locale: "zh-TW" | "en") => {
	setTestLocale(locale);
	return render(await CourtSetupPage({ params: Promise.resolve({ locale }) }));
};

const FOOT = 0.3048;
const INCH = 2.54;
const meters = (feet: number) => (feet * FOOT).toFixed(2);

describe("場地貼線教學頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依序列出羽球場、空地與收尾三段步驟", async () => {
		for (const [locale, text] of LOCALES) {
			const { container } = await renderPage(locale);
			expect(textsOf(container, "h1")).toEqual([text.heading]);
			expect(screen.getByText(text.intro)).not.toBeNull();
			expect(screen.getByText(text.source)).not.toBeNull();

			const sections = Array.from(container.querySelectorAll("section"));
			expect(sections.map(({ id }) => id)).toEqual(SECTIONS.map(([id]) => id));
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumps.map((link) => link.getAttribute("href"))).toEqual(SECTIONS.map(([id]) => `#${id}`));

			for (const [index, [id, title, tape, steps]] of SECTIONS.entries()) {
				const section = sections[index];
				expect(textsOf(section, "h2"), id).toEqual([text[title]]);
				if (tape) expect(within(section).getByText(text[tape])).not.toBeNull();
				// 前兩段有先後順序，用有序清單；收尾三件事沒有順序
				const items = section.querySelectorAll(tape ? "ol > li" : "ul[data-steps] > li");
				expect(Array.from(items, (item) => textsOf(item, "h3, p")), id).toEqual(
					steps.map((step) => [text[step].name, text[step].text]),
				);
			}
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("文案中的尺寸等於規則書英尺換算的結果", () => {
		const diagonal = (Math.hypot(20, 44) * FOOT).toFixed(2);
		for (const [locale, text] of LOCALES) {
			for (const [key, values] of [
				["kitchenLines", [meters(7)]],
				["baseline", [meters(20)]],
				["corners", [meters(44), diagonal]],
				["square", [meters(20), diagonal]],
				["marks", [meters(22 - 7), meters(22), meters(10)]],
				["netHeight", [(36 * INCH).toFixed(1), (34 * INCH).toFixed(1)]],
				[
					"space",
					[
						`${meters(30)} × ${meters(60)}`,
						`${meters(34)} × ${meters(64)}`,
						(((30 - 20) / 2) * FOOT).toFixed(1),
						(((60 - 44) / 2) * FOOT).toFixed(1),
					],
				],
			] as const) {
				for (const value of values) expect(text[key].text, `${locale} ${key}`).toContain(value);
			}
			// 羽球場只要兩條廚房線；空地是外框、兩條廚房線與兩段 15 英尺的中線
			expect(text.badmintonTape, locale).toContain((2 * 20 * FOOT).toFixed(1));
			expect(text.blankTape, locale).toContain(((2 * (20 + 44) + 2 * 20 + 2 * 15) * FOOT).toFixed(1));
		}
	});

	it("示意圖依比例畫出要貼、沿用與不算的線", async () => {
		for (const [locale, text] of LOCALES) {
			await renderPage(locale);
			const diagram = screen.getByRole("img", { name: text.diagramLabel });
			const linesOf = (kind: string) => Array.from(diagram.querySelectorAll(`[data-line="${kind}"]`));
			expect(linesOf("tape")).toHaveLength(1);
			expect(linesOf("reuse")).toHaveLength(4);
			expect(linesOf("ignore")).toHaveLength(4);
			for (const line of linesOf("ignore")) expect(line.getAttribute("stroke-dasharray")).toBeTruthy();
			for (const line of [...linesOf("tape"), ...linesOf("reuse")]) {
				expect(line.getAttribute("stroke-dasharray")).toBeNull();
			}

			const yOf = (line: Element | null) => Number(line?.getAttribute("y1"));
			const net = yOf(diagram.querySelector('[data-line="net"]'));
			const fromNet = (selector: string) => yOf(diagram.querySelector(selector)) - net;
			const baseline = fromNet('[data-name="baseline"]');
			expect(fromNet('[data-line="tape"]') / baseline).toBeCloseTo(7 / 22, 3);
			expect(fromNet('[data-name="short-service"]') / baseline).toBeCloseTo(1.98 / (22 * FOOT), 3);

			const legend = screen.getByRole("list", { name: text.diagramCaption });
			expect(within(legend).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
				text.diagramTape,
				text.diagramReuse,
				text.diagramIgnore,
			]);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, description, url] of [
			[
				"zh-TW",
				"羽球場改匹克球場：貼線步驟與尺寸 | 匹克球指南",
				zh.courtSetup.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/court-setup",
			],
			[
				"en",
				"Turn a Badminton Court into a Pickleball Court: Lines and Measurements | Pickleball Guide",
				en.courtSetup.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/court-setup",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe(description);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("首頁場地段落有前往貼線教學的連結，列印時不顯示", () => {
		for (const [locale, text] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(<CourtSection />);
			const links = container.querySelectorAll('a[href="/court-setup"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
