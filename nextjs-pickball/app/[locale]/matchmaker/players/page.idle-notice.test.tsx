// app/[locale]/matchmaker/players/page.idle-notice.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { Player } from "@pickball/core/matchmaker/types";
import { useSession } from "@/hooks/useSession";
import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { setTestLocale } from "@/tests/i18n-mock";
import PlayersPage from "./page";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const IPHONE =
	"Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const ANDROID =
	"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";

const PLAYER: Player = {
	id: "p1",
	name: "Amy",
	gender: "female",
	colorFrom: "#0E6B63",
	colorTo: "#134E4A",
	rating: 3,
	restCount: 0,
	gamesPlayed: 0,
	isActive: true,
	createdAt: "2026-12-24T00:00:00.000Z",
};

const guest = { status: "ready", authEnabled: true, user: null, refresh: vi.fn() } as const;

function seedRoster(players: Player[]) {
	localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify({ version: 1, players }));
}

function hrefOf(name: string): string | null {
	return screen.getByRole("link", { name }).getAttribute("href");
}

beforeEach(() => {
	localStorage.clear();
	seedRoster([PLAYER]);
	vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPHONE);
	vi.mocked(useSession).mockReturnValue(guest);
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	localStorage.clear();
});

describe("訪客名單可能被瀏覽器清掉的提示", () => {
	it("訪客在 iPhone 上看到資料可能被清掉的提示", async () => {
		for (const [locale, { idleStorage: text }] of [
			["zh-TW", zh.players],
			["en", en.players],
		] as const) {
			setTestLocale(locale);
			render(<PlayersPage />);
			expect(await screen.findByText(text.message), locale).not.toBeNull();
			expect(hrefOf(text.signIn), locale).toBe("/login");
			expect(hrefOf(text.backup), locale).toBe("/matchmaker/data");
			cleanup();
		}
	});

	it("不能登入的環境只提供匯出備份", async () => {
		vi.mocked(useSession).mockReturnValue({ ...guest, authEnabled: false });
		render(<PlayersPage />);
		expect(await screen.findByText(zh.players.idleStorage.message)).not.toBeNull();
		expect(hrefOf(zh.players.idleStorage.backup)).toBe("/matchmaker/data");
		expect(screen.queryByRole("link", { name: zh.players.idleStorage.signIn })).toBeNull();
	});

	it("名單為空、已登入、本機備援或其他瀏覽器時不顯示", async () => {
		const expectHidden = async (label: string, ready: () => Promise<unknown>) => {
			render(<PlayersPage />);
			await ready();
			expect(screen.queryByRole("link", { name: zh.players.idleStorage.backup }), label).toBeNull();
			cleanup();
		};
		const rosterShown = () => screen.findByText(PLAYER.name);

		vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ANDROID);
		await expectHidden("Android", rosterShown);

		vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPHONE);
		vi.mocked(useSession).mockReturnValue({ status: "loading", localFallback: true, refresh: vi.fn() });
		await expectHidden("本機備援", rosterShown);

		vi.mocked(useSession).mockReturnValue(guest);
		seedRoster([]);
		await expectHidden("名單為空", () => screen.findByText(zh.players.empty.title));

		seedRoster([PLAYER]);
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => Response.json({ players: [{ ...PLAYER, version: 1 }], droppedCount: 0 })),
		);
		vi.mocked(useSession).mockReturnValue({ ...guest, user: { id: "u1", name: "Amy", email: "a@example.com" } });
		await expectHidden("已登入", rosterShown);
	});
});
