import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import SignupPostPage, { generateMetadata } from "./page";

// 表單以 dynamic({ ssr: false }) 載入，這裡只驗頁面自己輸出的結構
vi.mock("./SignupPostClient", () => ({ SignupPostClient: () => null }));

const LOCALES = [
	{
		locale: "zh-TW",
		text: zh.signupPost,
		title: "匹克球開團文產生器：接龍報名文字 | 匹克球指南",
		url: "https://nextjs-pickball.wedsatcoming.workers.dev/signup-post",
	},
	{
		locale: "en",
		text: en.signupPost,
		title: "Pickleball Sign-Up Post Maker | Pickleball Guide",
		url: "https://nextjs-pickball.wedsatcoming.workers.dev/en/signup-post",
	},
] as const;

describe("開團文產生器頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("以 main 包住標題、用法與保存方式，下一步前往參賽者頁", async () => {
		for (const { locale, text } of LOCALES) {
			setTestLocale(locale);
			render(await SignupPostPage({ params: Promise.resolve({ locale }) }));

			const mains = screen.getAllByRole("main");
			expect(mains, locale).toHaveLength(1);
			expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual([text.heading]);
			for (const sentence of [text.intro, text.privacy, text.nextStep]) {
				expect(screen.getByText(sentence), locale).not.toBeNull();
			}
			expect(screen.getByRole("link", { name: text.nextStepLink }).getAttribute("href"), locale).toBe("/matchmaker/players");
			if (locale === "en") expect(mains[0].textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("開團文產生器的標題、描述與主要網址依語系產生且開放索引", async () => {
		for (const { locale, text, title, url } of LOCALES) {
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title, locale).toBe(title);
			expect(metadata.description, locale).toBe(text.metaDescription);
			expect(metadata.alternates, locale).toEqual({ canonical: url });
			expect("robots" in metadata, locale).toBe(false);
			expect("openGraph" in metadata, locale).toBe(false);
		}
	});
});
