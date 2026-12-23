import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { tocItems } from "@/data/guide/tocItems";
import { qrMatrix } from "@/lib/live-board/qr";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import CheatsheetPage, { generateMetadata } from "./page";

const LOCALES = [
	{
		locale: "zh-TW",
		text: zh.cheatsheet,
		title: "匹克球規則速查表 | 匹克球指南",
		url: "https://nextjs-pickball.wedsatcoming.workers.dev/cheatsheet",
		sections: ["球場", "發球", "計分與報分", "雙彈跳規則", "廚房", "常見犯規", "擊球術語"],
	},
	{
		locale: "en",
		text: en.cheatsheet,
		title: "Pickleball Rules Cheat Sheet | Pickleball Guide",
		url: "https://nextjs-pickball.wedsatcoming.workers.dev/en/cheatsheet",
		sections: ["Court", "Serving", "Scoring", "Two-Bounce Rule", "Kitchen", "Common Faults", "Shot Terms"],
	},
] as const;
const ANCHORS = ["court", "serve", "scoring", "fouls", "kitchen", "fouls", "shots"];

async function renderPage(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	return render(await CheatsheetPage({ params: Promise.resolve({ locale }) }));
}

describe("規則速查表頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("速查表依序列出七個區塊，並各連回指南的對應段落", async () => {
		const tocIds: readonly string[] = tocItems.map(({ id }) => id);
		expect(ANCHORS.filter((anchor) => !tocIds.includes(anchor))).toEqual([]);

		for (const { locale, text, sections } of LOCALES) {
			const { container } = await renderPage(locale);

			const mains = screen.getAllByRole("main");
			expect(mains, locale).toHaveLength(1);
			const main = within(mains[0]);
			expect(main.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual([text.heading]);
			expect(main.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(sections);

			const links = main.getAllByRole("link");
			expect(links.map((link) => link.getAttribute("href")), locale).toEqual(ANCHORS.map((anchor) => `/#${anchor}`));
			for (const [index, link] of links.entries()) {
				expect(link.textContent, locale).toBe(text.more.replace("{topic}", sections[index]));
			}
			expect(container.querySelectorAll("dt"), locale).toHaveLength(10);
			expect(main.getByRole("button", { name: text.print })).not.toBeNull();
			cleanup();
		}
	});

	it("英文速查表不含中日韓字元", async () => {
		const { container } = await renderPage("en");

		const labels = Array.from(container.querySelectorAll("[aria-label]"), (element) => element.getAttribute("aria-label"));
		expect(labels.length).toBeGreaterThan(0);
		expect([container.textContent, ...labels].join(" ")).not.toMatch(CJK_PATTERN);
	});

	it("速查表的標題、描述與主要網址依語系產生且開放索引", async () => {
		for (const { locale, text, title, url } of LOCALES) {
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title, locale).toBe(title);
			expect(metadata.description, locale).toBe(text.metaDescription);
			expect(metadata.alternates, locale).toEqual({ canonical: url });
			expect("robots" in metadata, locale).toBe(false);
			expect("openGraph" in metadata, locale).toBe(false);
		}
	});

	it("紙本頁尾有本頁的正式站網址與 QR code", async () => {
		for (const { locale, text, url } of LOCALES) {
			const { container } = await renderPage(locale);

			const footer = container.querySelector<HTMLElement>('[data-print="cheatsheet-footer"]')!;
			expect(footer.textContent, locale).toBe(url);
			const qrCode = within(footer).getByRole("img", { name: text.qrLabel });
			const drawn = Array.from(
				(qrCode.querySelector("path")?.getAttribute("d") ?? "").matchAll(/M(\d+) (\d+)h1v1h-1z/g),
				([, x, y]) => `${x},${y}`,
			);
			const expected = qrMatrix(url).flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`${x},${y}`] : [])));
			expect(drawn, locale).toEqual(expected);
			cleanup();
		}
	});
});
