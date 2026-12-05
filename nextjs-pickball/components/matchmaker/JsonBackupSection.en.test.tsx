// components/matchmaker/JsonBackupSection.en.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTranslator } from "next-intl";
import { useSession } from "@/hooks/useSession";
import type { UseSessionResult } from "@/hooks/useSession";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { JsonBackupSection } from "./JsonBackupSection";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const refresh = vi.fn<() => Promise<void>>();
const translateData = createTranslator({ locale: "en", messages: enMessages, namespace: "matchmakerData" });

function mockGuestSession(): void {
	const session: UseSessionResult = { status: "ready", authEnabled: true, user: null, refresh };
	vi.mocked(useSession).mockReturnValue(session);
}

function mockRemoteSession(userId: string): void {
	const session: UseSessionResult = {
		status: "ready",
		authEnabled: true,
		user: { id: userId, email: `${userId}@example.com`, name: userId },
		refresh,
	};
	vi.mocked(useSession).mockReturnValue(session);
}

function makePlayer(id: string, name: string) {
	return {
		id,
		name,
		gender: "other",
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-01-01T00:00:00.000Z",
	};
}

function makeHistoryEntry(matchId: string, playerA: { id: string; name: string }, playerB: { id: string; name: string }) {
	return {
		format: "singles",
		matchId,
		courtNumber: 1,
		playedAt: "2026-01-02T00:00:00.000Z",
		teamA: { rating: 3, players: [{ ...playerA, ratingBefore: 3, ratingAfter: 3.2 }] },
		teamB: { rating: 3, players: [{ ...playerB, ratingBefore: 3, ratingAfter: 2.8 }] },
		scoreA: 11,
		scoreB: 4,
		winner: "teamA",
	};
}

function jsonResponse(status: number, body: unknown): Response {
	return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
	setTestLocale("en");
	localStorage.clear();
	refresh.mockResolvedValue(undefined);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	vi.clearAllMocks();
	localStorage.clear();
});

describe("JsonBackupSection 英文語系", () => {
	it("英文語系還原不合法的 JSON 備份時依錯誤碼顯示英文錯誤", async () => {
		const user = userEvent.setup();
		mockGuestSession();
		render(<JsonBackupSection />);

		await user.upload(
			screen.getByTestId("json-backup-import-input"),
			new File(["{"], "bad.json", { type: "application/json" }),
		);

		const alert = await screen.findByRole("alert");
		expect(alert.textContent).toBe(enMessages.errors.transfer.invalidJson);
		expect(alert.textContent).not.toMatch(CJK_PATTERN);
	});

	it("英文語系的雲端附加確認依筆數使用單複數且按鈕為英文", async () => {
		const user = userEvent.setup();
		const amy = makePlayer("b1", "Amy");
		const bob = { id: "b9", name: "Bob" };
		// 備份 1 位參賽者與 2 筆歷史；雲端只有另一位，所以 Amy 會新增
		const backup = {
			version: 1,
			players: [amy],
			currentRound: null,
			history: [makeHistoryEntry("bh1", amy, bob), makeHistoryEntry("bh2", amy, bob)],
		};
		const fetchMock = vi.fn<typeof fetch>();
		fetchMock.mockImplementation(async (input) => {
			if (input === "/api/import") return jsonResponse(409, { error: "VERSION_CONFLICT" });
			return jsonResponse(200, { items: [{ data: makePlayer("c1", "Zed"), version: 1 }] });
		});
		vi.stubGlobal("fetch", fetchMock);
		mockRemoteSession("user-a");
		render(<JsonBackupSection />);

		await user.upload(
			screen.getByTestId("json-backup-cloud-import-input"),
			new File([JSON.stringify(backup)], "backup.json", { type: "application/json" }),
		);

		const confirm = await screen.findByTestId("json-backup-append-confirm");
		const text = confirm.textContent ?? "";
		expect(text).toContain(translateData("appendPreview", { players: 1, history: 2 }));
		expect(text).toContain("1 player");
		expect(text).not.toContain("1 players");
		expect(text).toContain("2 match records");
		expect(text).toContain(translateData("appendNewPlayers", { count: 1 }));
		expect(text).not.toMatch(CJK_PATTERN);
		expect(screen.getByRole("button", { name: "Append to cloud" })).not.toBeNull();
		expect(screen.getByRole("button", { name: "Cancel" })).not.toBeNull();
	});

	// regression guard：登入分支改用另一組選檔按鈕與說明，訪客分支的測試涵蓋不到；行為已實作
	it("英文語系登入時的雲端匯入說明與選檔按鈕為英文", () => {
		mockRemoteSession("user-a");
		render(<JsonBackupSection />);

		expect(screen.getByRole("button", { name: enMessages.matchmakerData.json.chooseCloudFile })).not.toBeNull();
		const card = screen.getByTestId("json-backup-cloud-import-input").closest("[data-slot='card']");
		expect(card).not.toBeNull();
		const cardText = card?.textContent ?? "";
		expect(cardText).toContain(enMessages.matchmakerData.jsonCloudImportHint);
		expect(cardText).not.toMatch(CJK_PATTERN);
	});

	// regression guard：實作已存在；附加確認在備份的參賽者雲端都已有時走 appendNoNewPlayers，原本沒有英文守門
	it("英文語系的雲端附加確認在沒有會新增的參賽者時為英文", async () => {
		const user = userEvent.setup();
		const amy = makePlayer("b1", "Amy");
		const bob = { id: "b9", name: "Bob" };
		const backup = { version: 1, players: [amy], currentRound: null, history: [makeHistoryEntry("bh1", amy, bob)] };
		const fetchMock = vi.fn<typeof fetch>();
		fetchMock.mockImplementation(async (input) => {
			if (input === "/api/import") return jsonResponse(409, { error: "VERSION_CONFLICT" });
			// 雲端已有同名的 Amy，所以沒有任何會新增的參賽者
			return jsonResponse(200, { items: [{ data: makePlayer("c1", "Amy"), version: 1 }] });
		});
		vi.stubGlobal("fetch", fetchMock);
		mockRemoteSession("user-a");
		render(<JsonBackupSection />);

		await user.upload(
			screen.getByTestId("json-backup-cloud-import-input"),
			new File([JSON.stringify(backup)], "backup.json", { type: "application/json" }),
		);

		const confirm = await screen.findByTestId("json-backup-append-confirm");
		expect(screen.getByTestId("json-backup-append-no-new-players").textContent).toBe(
			enMessages.matchmakerData.appendNoNewPlayers,
		);
		expect(confirm.textContent).not.toMatch(CJK_PATTERN);
	});

	// regression guard：實作已存在，補上錯誤碼接線的其餘兩條路徑（雲端選檔解析、寫入配額）
	it("regression guard：英文語系的雲端選檔解析失敗與本機寫入配額超出皆依錯誤碼顯示英文", async () => {
		const user = userEvent.setup();
		mockRemoteSession("user-a");
		const { unmount } = render(<JsonBackupSection />);
		await user.upload(
			screen.getByTestId("json-backup-cloud-import-input"),
			new File(["{"], "bad.json", { type: "application/json" }),
		);
		expect((await screen.findByRole("alert")).textContent).toBe(enMessages.errors.transfer.invalidJson);
		unmount();

		mockGuestSession();
		render(<JsonBackupSection />);
		const backup = { version: 1, players: [makePlayer("b1", "Amy")], currentRound: null, history: [] };
		const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new DOMException("full", "QuotaExceededError");
		});
		await user.upload(
			screen.getByTestId("json-backup-import-input"),
			new File([JSON.stringify(backup)], "backup.json", { type: "application/json" }),
		);
		expect((await screen.findByRole("alert")).textContent).toBe(enMessages.errors.transfer.quotaExceeded);
		setItem.mockRestore();
	});

	// regression guard：實作已存在（加入即綠）；雲端 JSON 匯出失敗走 REMOTE_TRANSFER_DESCRIPTORS.backupFetchFailed，原本沒有英文守門
	it("regression guard：英文語系的雲端 JSON 匯出在後端失敗時顯示英文訊息", async () => {
		const user = userEvent.setup();
		const fetchMock = vi.fn<typeof fetch>();
		fetchMock.mockImplementation(async () => jsonResponse(500, { error: "INTERNAL" }));
		vi.stubGlobal("fetch", fetchMock);
		mockRemoteSession("user-a");
		render(<JsonBackupSection />);

		await user.click(screen.getByRole("button", { name: enMessages.matchmakerData.json.export }));

		const alert = await screen.findByRole("alert");
		expect(alert.textContent).toBe(enMessages.matchmakerData.transfer.backupFetchFailed);
		expect(alert.textContent).not.toMatch(CJK_PATTERN);
		expect(fetchMock).toHaveBeenCalled();
		// 500 不是未授權，不應刷新 session
		expect(refresh).not.toHaveBeenCalled();
	});
});
