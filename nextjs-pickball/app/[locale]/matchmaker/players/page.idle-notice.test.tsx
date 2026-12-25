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
vi.mock("next/navigation", async (importOriginal) => ({
	...(await importOriginal<typeof import("next/navigation")>()),
	usePathname: () => "/matchmaker/players",
}));

const IPHONE =
	"Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const ANDROID =
	"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";

const LINE =
	"Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari Line/15.12.1";
/** 以電腦版網站顯示的 iPad 內嵌瀏覽器：沒有 `Version/`，只能靠觸控點數分辨 */
const IPAD_DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)";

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
			// 備份在前：登入連結等 session 回應才出現，不能推動已經顯示的連結
			const links = [text.backup, text.signIn].map((name) => screen.getByRole("link", { name }));
			expect(links.map((link) => link.getAttribute("href")), locale).toEqual(["/matchmaker/data", "/login?from=/matchmaker/players"]);
			expect(links[0].compareDocumentPosition(links[1]), locale).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
			cleanup();
		}
	});

	it("不能登入或登入後找不到名單的環境只提供匯出備份", async () => {
		const { idleStorage: text } = zh.players;
		const expectBackupOnly = async (label: string) => {
			render(<PlayersPage />);
			expect(await screen.findByText(text.message), label).not.toBeNull();
			expect(hrefOf(text.backup), label).toBe("/matchmaker/data");
			expect(screen.queryByRole("link", { name: text.signIn }), label).toBeNull();
			cleanup();
		};

		vi.mocked(useSession).mockReturnValue({ ...guest, authEnabled: false });
		await expectBackupOnly("沒有開放登入");
		vi.mocked(useSession).mockReturnValue({ status: "loading", refresh: vi.fn() });
		await expectBackupOnly("登入狀態讀取中");

		// LINE 裡要改用手機瀏覽器才能登入，那裡沒有這份名單
		vi.mocked(useSession).mockReturnValue(guest);
		vi.spyOn(navigator, "userAgent", "get").mockReturnValue(LINE);
		await expectBackupOnly("LINE 內建的瀏覽器");
	});

	it("以電腦版網站顯示的 iPad 也看到提示", async () => {
		vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPAD_DESKTOP);
		vi.spyOn(navigator, "maxTouchPoints", "get").mockReturnValue(5);
		render(<PlayersPage />);
		expect(await screen.findByText(zh.players.idleStorage.message)).not.toBeNull();
	});

	it("名單為空、等待資料、已登入、本機備援、主畫面 App 或其他瀏覽器時不顯示", async () => {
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

		vi.mocked(useSession).mockReturnValue({ status: "loading", signedInHint: true, refresh: vi.fn() });
		await expectHidden("等待資料", () => screen.findByText(zh.sync.dataPending));

		vi.mocked(useSession).mockReturnValue(guest);
		const { matchMedia } = window;
		vi.stubGlobal("matchMedia", (query: string) =>
			query === "(display-mode: standalone)" ? { ...matchMedia(query), matches: true } : matchMedia(query),
		);
		await expectHidden("主畫面 App", rosterShown);
		vi.unstubAllGlobals();
		// 沒有 manifest 時 display-mode 仍是 browser，只有 navigator.standalone 為 true
		Object.defineProperty(navigator, "standalone", { value: true, configurable: true });
		await expectHidden("沒有 manifest 的主畫面 App", rosterShown);
		Reflect.deleteProperty(navigator, "standalone");

		seedRoster([]);
		await expectHidden("名單為空", () => screen.findByText(zh.players.empty.title));

		seedRoster([PLAYER]);
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => Response.json({ items: [{ data: PLAYER, version: 1 }] })),
		);
		vi.mocked(useSession).mockReturnValue({ ...guest, user: { id: "u1", name: "Amy", email: "a@example.com" } });
		await expectHidden("已登入", rosterShown);
	});
});
