import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { qrMatrix } from "@/lib/live-board/qr";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import SignupPostPage from "../signup-post/page";
import CourtSignPage, { generateMetadata } from "./page";

const ORIGIN = "https://nextjs-pickball.wedsatcoming.workers.dev";
const LOCALES = [
	["zh-TW", zh, `${ORIGIN}/court-sign`, `${ORIGIN}/open-play`],
	["en", en, `${ORIGIN}/en/court-sign`, `${ORIGIN}/en/open-play`],
] as const;

describe("臨打告示頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("告示上的網址與 QR code 指向該語系的第一次去臨打頁", async () => {
		for (const [locale, { courtSign: text }, , openPlayUrl] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await CourtSignPage({ params: Promise.resolve({ locale }) }));
			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			// 紙上的網址要手打，不印 https://
			expect(screen.getByText(openPlayUrl.replace("https://", ""))).not.toBeNull();
			const path = screen.getByRole("img", { name: text.qrLabel }).querySelector("path")?.getAttribute("d") ?? "";
			const drawn = Array.from(path.matchAll(/M(\d+) (\d+)h1v1h-1z/g), ([, x, y]) => `${x},${y}`);
			const expected = qrMatrix(openPlayUrl).flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`${x},${y}`] : [])));
			expect(drawn, locale).toEqual(expected);
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("選升降場時網址與 QR code 改指向該語系的升降場玩法頁", async () => {
		for (const [locale, { courtSign: text }, , openPlayUrl] of LOCALES) {
			setTestLocale(locale);
			render(await CourtSignPage({ params: Promise.resolve({ locale }) }));
			fireEvent.change(screen.getByLabelText(text.rotation), { target: { value: "kingCourt" } });
			const kingCourtUrl = openPlayUrl.replace("open-play", "king-of-the-court");
			expect(screen.getByText(kingCourtUrl.replace("https://", "")), locale).not.toBeNull();
			const path = screen.getByRole("img", { name: text.kingQrLabel }).querySelector("path")?.getAttribute("d") ?? "";
			expect(path.match(/h1v1h-1z/g)?.length, locale).toBe(qrMatrix(kingCourtUrl).flat().filter(Boolean).length);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, { courtSign: text }, url] of LOCALES) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(text.metaTitle);
			expect(metadata.description).toBe(text.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("開團文產生器頁有前往這一頁的連結", async () => {
		for (const [locale, { courtSign: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await SignupPostPage({ params: Promise.resolve({ locale }) }));
			const links = container.querySelectorAll('a[href="/court-sign"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			cleanup();
		}
	});
});
