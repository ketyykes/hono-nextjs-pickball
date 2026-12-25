// app/[locale]/matchmaker/players/page.home-screen-notice.test.tsx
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
vi.mock("next/navigation", async (importOriginal) => ({
	...(await importOriginal<typeof import("next/navigation")>()),
	usePathname: () => "/matchmaker/players",
}));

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

/** 本站沒有 manifest，由主畫面開啟時 display-mode 仍是 browser，只有 navigator.standalone 為 true */
function openFrom(place: "homeScreen" | "browser") {
	Object.defineProperty(navigator, "standalone", { value: place === "homeScreen", configurable: true });
}

function linkHrefs(names: string[]) {
	return names.map((name) => screen.queryByRole("link", { name })?.getAttribute("href") ?? null);
}

beforeEach(() => {
	localStorage.clear();
	vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPHONE);
	vi.mocked(useSession).mockReturnValue(guest);
	openFrom("homeScreen");
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	Reflect.deleteProperty(navigator, "standalone");
	localStorage.clear();
});

describe("由主畫面開啟而名單為空時的說明", () => {
	it("由主畫面開啟且名單為空時說明原名單在瀏覽器裡", async () => {
		for (const [locale, { homeScreen: text }] of [
			["zh-TW", zh.players],
			["en", en.players],
		] as const) {
			setTestLocale(locale);
			render(<PlayersPage />);
			expect(await screen.findByText(text.message), locale).not.toBeNull();
			expect(linkHrefs([text.restore, text.signIn]), locale).toEqual([
				"/matchmaker/data",
				"/login?from=/matchmaker/players",
			]);
			const [restore, signIn] = [text.restore, text.signIn].map((name) => screen.getByRole("link", { name }));
			expect(restore.compareDocumentPosition(signIn), locale).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
			cleanup();
		}

		setTestLocale("zh-TW");
		vi.mocked(useSession).mockReturnValue({ ...guest, authEnabled: false });
		render(<PlayersPage />);
		expect(await screen.findByText(zh.players.homeScreen.message)).not.toBeNull();
		expect(linkHrefs([zh.players.homeScreen.restore, zh.players.homeScreen.signIn])).toEqual([
			"/matchmaker/data",
			null,
		]);
	});

	it("名單不為空、以瀏覽器開啟、Android、登入狀態未確認、本機備援或已登入時不顯示", async () => {
		const expectHidden = async (label: string, readyText: string) => {
			render(<PlayersPage />);
			await screen.findByText(readyText);
			expect(screen.queryByText(zh.players.homeScreen.message), label).toBeNull();
			cleanup();
		};
		const emptyTitle = zh.players.empty.title;

		openFrom("browser");
		await expectHidden("以瀏覽器開啟", emptyTitle);
		openFrom("homeScreen");

		vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ANDROID);
		await expectHidden("Android", emptyTitle);
		vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPHONE);

		// 加到主畫面時會複製登入狀態但沒有提示：先當成訪客，確認後才切成雲端名單
		vi.mocked(useSession).mockReturnValue({ status: "loading", refresh: vi.fn() });
		await expectHidden("登入狀態讀取中", emptyTitle);
		vi.mocked(useSession).mockReturnValue({ status: "loading", signedInHint: true, refresh: vi.fn() });
		await expectHidden("等待資料", zh.sync.dataPending);
		vi.mocked(useSession).mockReturnValue({ status: "loading", localFallback: true, refresh: vi.fn() });
		await expectHidden("本機備援", emptyTitle);

		vi.stubGlobal(
			"fetch",
			vi.fn(async () => Response.json({ items: [] })),
		);
		vi.mocked(useSession).mockReturnValue({ ...guest, user: { id: "u1", name: "Amy", email: "a@example.com" } });
		await expectHidden("已登入", emptyTitle);

		vi.mocked(useSession).mockReturnValue(guest);
		localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify({ version: 1, players: [PLAYER] }));
		await expectHidden("名單不為空", PLAYER.name);
	});
});
