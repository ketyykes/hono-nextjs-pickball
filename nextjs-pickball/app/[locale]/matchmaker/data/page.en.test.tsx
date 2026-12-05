import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { useSession } from "@/hooks/useSession";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import MatchmakerDataPage from "./page";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const data = enMessages.matchmakerData;

beforeEach(() => {
	setTestLocale("en");
	localStorage.clear();
	vi.mocked(useSession).mockReturnValue({ status: "ready", authEnabled: true, user: null, refresh: vi.fn() });
});

afterEach(() => {
	cleanup();
	localStorage.clear();
});

describe("資料頁 英文語系", () => {
	it("英文語系的資料頁標題、說明與各區塊標題為英文", async () => {
		render(await MatchmakerDataPage({ params: Promise.resolve({ locale: "en" }) }));

		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(data.page.title);
		expect(screen.getByRole("main").textContent).toContain(data.page.description);
		// 訪客：匯入本機資料到雲端的區塊不渲染
		expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
			data.json.title,
			data.historyCsv.title,
			data.rosterCsv.title,
			data.clear.title,
		]);
		expect(screen.getByRole("main").textContent).not.toMatch(CJK_PATTERN);
	});
});
