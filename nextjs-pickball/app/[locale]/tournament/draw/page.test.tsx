import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import TournamentPage from "../page";
import TeamDrawPage, { generateMetadata } from "./page";

describe("隊伍抽籤頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("抽籤頁依語系呈現，賽程表頁有入口且列印時不顯示", async () => {
		for (const { locale, text, title, url } of [
			{
				locale: "zh-TW",
				text: zh.tournamentDraw,
				title: "匹克球隊伍抽籤：抽號碼、排對戰 | 匹克球指南",
				url: "https://nextjs-pickball.wedsatcoming.workers.dev/tournament/draw",
			},
			{
				locale: "en",
				text: en.tournamentDraw,
				title: "Pickleball Team Draw and Matchups | Pickleball Guide",
				url: "https://nextjs-pickball.wedsatcoming.workers.dev/en/tournament/draw",
			},
		] as const) {
			setTestLocale(locale);
			const params = Promise.resolve({ locale });
			const { container } = render(await TeamDrawPage({ params }));
			expect(screen.getAllByRole("main")).toHaveLength(1);
			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			expect(screen.getByText(text.privacy)).not.toBeNull();
			expect(screen.getByRole("link", { name: text.scheduleLink }).getAttribute("href")).toBe("/tournament");
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();

			const metadata = await generateMetadata({ params });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe(text.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);

			const { container: schedules } = render(await TournamentPage({ params }));
			const entries = schedules.querySelectorAll('a[href="/tournament/draw"]');
			expect(entries).toHaveLength(1);
			expect(entries[0].textContent).toBe(text.entryLink);
			expect(entries[0].closest('[data-print="hide"]')).not.toBeNull();
			cleanup();
		}
	});
});
