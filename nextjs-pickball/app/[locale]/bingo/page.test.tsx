import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import OpenPlayPage from "../open-play/page";
import BingoPage, { generateMetadata } from "./page";

vi.mock("./BingoClient", () => ({ BingoClient: () => <div data-testid="bingo-card" /> }));

const LOCALES = [
	["zh-TW", zh, "https://nextjs-pickball.wedsatcoming.workers.dev/bingo"],
	["en", en, "https://nextjs-pickball.wedsatcoming.workers.dev/en/bingo"],
] as const;

describe("賓果頁", () => {
	afterEach(() => {
		cleanup();
		// 刪掉實例上的替身，露出原型上的原本屬性
		Reflect.deleteProperty(navigator, "share");
		resetTestLocale();
	});

	it("說明玩法，分享的是邀請文字與固定網址", async () => {
		for (const [locale, { bingo: text }, url] of LOCALES) {
			const share = vi.fn(async () => {});
			Object.defineProperty(navigator, "share", { configurable: true, value: share });
			setTestLocale(locale);
			const { container } = render(await BingoPage({ params: Promise.resolve({ locale }) }));
			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			expect(screen.getByText(text.howTo)).not.toBeNull();
			expect(screen.getByTestId("bingo-card")).not.toBeNull();
			await act(async () => {
				fireEvent.click(screen.getByRole("button", { name: text.shareLabel }));
			});
			expect(share.mock.calls).toEqual([[{ text: text.shareText, url }]]);
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, { bingo: text }, url] of LOCALES) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(text.metaTitle);
			expect(metadata.description).toBe(text.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("第一次去臨打頁有前往這一頁的連結", async () => {
		for (const [locale, { bingo: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await OpenPlayPage({ params: Promise.resolve({ locale }) }));
			const links = container.querySelectorAll('a[href="/bingo"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			cleanup();
		}
	});
});
