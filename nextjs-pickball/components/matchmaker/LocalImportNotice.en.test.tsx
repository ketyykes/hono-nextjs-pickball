// components/matchmaker/LocalImportNotice.en.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { LOCAL_IMPORT_HREF } from "./local-import-view";
import { LocalImportNotice } from "./LocalImportNotice";

beforeEach(() => {
	setTestLocale("en");
	localStorage.clear();
});

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
	localStorage.clear();
});

describe("LocalImportNotice 英文語系", () => {
	it("英文語系的參賽者頁匯入提示為英文", async () => {
		const player = {
			id: "p1",
			name: "Amy",
			gender: "other",
			colorFrom: "#4f46e5",
			colorTo: "#818cf8",
			rating: 3,
			restCount: 0,
			gamesPlayed: 0,
			isActive: true,
			createdAt: "2026-01-01T00:00:00.000Z",
		};
		localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify({ version: 1, players: [player] }));

		render(<LocalImportNotice />);

		const notice = await screen.findByTestId("local-import-notice");
		expect(notice.textContent).toContain(enMessages.matchmakerData.notice.message);
		const link = screen.getByRole("link", { name: enMessages.matchmakerData.notice.link });
		expect(link.getAttribute("href")).toBe(LOCAL_IMPORT_HREF);
		expect(notice.textContent).not.toMatch(CJK_PATTERN);
	});
});
