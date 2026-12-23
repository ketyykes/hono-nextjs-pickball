import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { CourtSection } from "@/components/guide/CourtSection";
import { COURT_METERS } from "@/data/court-setup";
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
const centimeters = (inches: number) => (inches * INCH).toFixed(1);
const DIAGONAL_FEET = Math.hypot(20, 44);

/** 英尺加英寸的寫法，四捨五入到整數英寸 */
const feetAndInches = (feet: number) => {
	const inches = Math.round(feet * 12);
	return inches % 12 === 0 ? `${inches / 12} ft` : `${Math.floor(inches / 12)} ft ${inches % 12} in`;
};

/** 中文只寫公制，英文先寫英制再寫公制 */
const length = (feet: number) => ({ "zh-TW": `${meters(feet)} 公尺`, en: `${feetAndInches(feet)} (${meters(feet)} m)` });
const height = (inches: number) => ({ "zh-TW": `${centimeters(inches)} 公分`, en: `${inches} in (${centimeters(inches)} cm)` });
const area = (width: number, long: number) => ({
	"zh-TW": `${meters(width)} × ${meters(long)} 公尺`,
	en: `${width} × ${long} ft (${meters(width)} × ${meters(long)} m)`,
});
const margin = (feet: number) => ({
	"zh-TW": `${(feet * FOOT).toFixed(1)} 公尺`,
	en: `${feet} ft (${(feet * FOOT).toFixed(1)} m)`,
});

/** 每段文字依序出現的尺寸。順序也要對，例如兩條捲尺的長度對調會貼出錯的場地。 */
const MEASUREMENTS = [
	["kitchenLines", [length(22 - 7), length(7), length(COURT_METERS.shortService / FOOT)]],
	["baseline", [area(30, 60), length(20)]],
	["corners", [length(44), length(DIAGONAL_FEET)]],
	["square", [length(20)]],
	["marks", [length(22 - 7), length(22), length(10)]],
	["netHeight", [height(36), height(34), length(1.55 / FOOT)]],
	["space", [area(30, 60), margin((30 - 20) / 2), margin((60 - 44) / 2), area(34, 64)]],
] as const;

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
		for (const [locale, text] of LOCALES) {
			for (const [key, values] of MEASUREMENTS) {
				let from = 0;
				for (const value of values) {
					const index = text[key].text.indexOf(value[locale], from);
					expect(index, `${locale} ${key} 應依序寫出「${value[locale]}」`).toBeGreaterThanOrEqual(0);
					from = index + value[locale].length;
				}
			}
			expect(text.diagramKitchenDistance).toBe(length(7)[locale]);
			expect(text.diagramServiceDistance).toBe(length(COURT_METERS.shortService / FOOT)[locale]);
		}
		// 羽球場只要兩條廚房線；空地是外框、兩條廚房線與兩段 15 英尺的中線
		for (const [key, feet] of [
			["badmintonTape", 2 * 20],
			["blankTape", 2 * (20 + 44) + 2 * 20 + 2 * 15],
		] as const) {
			expect(zh.courtSetup[key]).toContain(margin(feet)["zh-TW"]);
			expect(en.courtSetup[key]).toContain(margin(feet).en);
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

			const line = (name: string) => {
				const element = diagram.querySelector(`[data-name="${name}"]`);
				return (attribute: string) => Number(element?.getAttribute(attribute));
			};
			const left = line("left-sideline")("x1");
			const width = line("right-sideline")("x1") - left;
			const net = line("net")("y1");
			const halfLength = line("baseline")("y1") - net;
			expect(halfLength / width).toBeCloseTo(22 / 20, 3);
			expect((line("kitchen")("y1") - net) / halfLength).toBeCloseTo(7 / 22, 3);
			expect((line("short-service")("y1") - net) / halfLength).toBeCloseTo(1.98 / (22 * FOOT), 3);
			expect((line("long-service")("y1") - net) / halfLength).toBeCloseTo(1 - 0.76 / (22 * FOOT), 3);
			expect((line("singles-left")("x1") - left) / width).toBeCloseTo(0.46 / (20 * FOOT), 3);
			expect((line("singles-right")("x1") - left) / width).toBeCloseTo(1 - 0.46 / (20 * FOOT), 3);
			expect((line("center")("x1") - left) / width).toBeCloseTo(0.5, 3);
			expect(line("center")("y1")).toBe(line("kitchen")("y1"));
			expect(line("center")("y2")).toBe(line("baseline")("y1"));
			expect(textsOf(diagram, "text")).toEqual([text.diagramNet, text.diagramServiceDistance, text.diagramKitchenDistance]);

			const legend = screen.getByRole("list", { name: text.diagramLegend });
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
				"Badminton to Pickleball Court: Lines and Measurements | Pickleball Guide",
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
