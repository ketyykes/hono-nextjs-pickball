import { cleanup, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import PlayerTypePage, { dynamicParams, generateMetadata, generateStaticParams } from "./page";

const LOCALES = [["zh-TW", zh], ["en", en]] as const;
const ORIGIN = "https://nextjs-pickball.wedsatcoming.workers.dev";

// 代號、搭檔與指南段落都寫死，資料寫錯時測試才不會跟著錯
const CASES = [
	{ slug: "slow-cooker", type: "slowCooker", partner: "blowtorch", partnerSlug: "blowtorch", guide: "/#kitchen", guideKey: "guideKitchen" },
	{ slug: "blowtorch", type: "blowtorch", partner: "slowCooker", partnerSlug: "slow-cooker", guide: "/#habits", guideKey: "guideHabits" },
	{ slug: "pizza-tosser", type: "pizzaTosser", partner: "dishwasher", partnerSlug: "dishwasher", guide: "/#shots", guideKey: "guideShots" },
	{ slug: "secret-sauce", type: "secretSauce", partner: "headChef", partnerSlug: "head-chef", guide: "/#shots", guideKey: "guideShots" },
	{ slug: "dishwasher", type: "dishwasher", partner: "pizzaTosser", partnerSlug: "pizza-tosser", guide: "/#habits", guideKey: "guideHabits" },
	{ slug: "head-chef", type: "headChef", partner: "secretSauce", partnerSlug: "secret-sauce", guide: "/#habits", guideKey: "guideHabits" },
] as const;

function propsFor(locale: "zh-TW" | "en", slug: string) {
	return { params: Promise.resolve({ locale, slug }) };
}

describe("球友類型結果頁", () => {
	it("六型的結果頁顯示特徵、強項、可加強處、最佳搭檔與趣味說明", async () => {
		for (const [locale, { typeQuiz, playerTypes, quiz }] of LOCALES) {
			setTestLocale(locale);
			for (const { slug, type, partner, partnerSlug, guide, guideKey } of CASES) {
				const label = `${locale} ${slug}`;
				const { container } = render(await PlayerTypePage(propsFor(locale, slug)));

				const mains = screen.getAllByRole("main");
				expect(mains, label).toHaveLength(1);
				const main = within(mains[0]);
				const profile = playerTypes[type];
				expect(main.getByRole("heading", { level: 1 }).textContent, label).toBe(profile.name);
				expect(main.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent), label).toEqual([
					typeQuiz.styleHeading,
					typeQuiz.strengthHeading,
					typeQuiz.improveHeading,
					typeQuiz.partnerHeading,
				]);
				for (const text of [
					profile.tagline,
					profile.style,
					profile.strength,
					profile.improve,
					profile.partner,
					typeQuiz.disclaimer,
				]) {
					expect(main.getByText(text), `${label}：${text}`).toBeTruthy();
				}
				expect(main.getByRole("link", { name: playerTypes[partner].name }).getAttribute("href"), label).toBe(
					`/quiz/type/${partnerSlug}`,
				);
				expect(main.getByRole("link", { name: typeQuiz[guideKey] }).getAttribute("href"), label).toBe(guide);
				expect(main.getByRole("button", { name: quiz.type.share }), label).toBeTruthy();
				expect(main.getByRole("link", { name: quiz.type.takeQuiz }).getAttribute("href"), label).toBe("/quiz/type");
				if (locale === "en") {
					expect(container.textContent, label).not.toMatch(CJK_PATTERN);
				}
				cleanup();
			}
		}
	});

	it("結果頁只預產六型，未知代號為找不到頁面", async () => {
		expect(generateStaticParams()).toEqual(CASES.map(({ slug }) => ({ slug })));
		expect(dynamicParams).toBe(false);

		const notFoundError = "NEXT_HTTP_ERROR_FALLBACK;404";
		await expect(generateMetadata(propsFor("zh-TW", "no-such-type"))).rejects.toThrow(notFoundError);
		await expect(PlayerTypePage(propsFor("zh-TW", "no-such-type"))).rejects.toThrow(notFoundError);
	});

	it("結果頁的標題、描述與主要網址依語系與型別產生且開放索引", async () => {
		const titles = new Set<unknown>();
		for (const [locale, { playerTypes }] of LOCALES) {
			const prefix = locale === "en" ? "/en" : "";
			for (const { slug, type } of CASES) {
				const label = `${locale} ${slug}`;
				const metadata = await generateMetadata(propsFor(locale, slug));
				const title = String(metadata.title);
				const description = metadata.description ?? "";

				titles.add(title);
				expect(title.startsWith(playerTypes[type].name), `${label}：${title}`).toBe(true);
				expect(description.startsWith(playerTypes[type].tagline), `${label}：${description}`).toBe(true);
				expect(metadata.alternates, label).toEqual({ canonical: `${ORIGIN}${prefix}/quiz/type/${slug}` });
				expect("robots" in metadata, label).toBe(false);
				expect("openGraph" in metadata, label).toBe(false);
				if (locale === "en") {
					expect(`${title} ${description}`, label).not.toMatch(CJK_PATTERN);
				}
			}
		}
		expect(titles.size).toBe(12);
	});
});
