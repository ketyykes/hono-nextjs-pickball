import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { MatchSlot } from "@pickball/core/api/round";
import { fetchRemoteSlot, putRemoteSlot } from "@/lib/sync/round-api";
import { ensureRemoteMatchSlot } from "./remote-slot-entry";

vi.mock("@/lib/sync/round-api", () => ({
	putRemoteSlot: vi.fn(),
	fetchRemoteSlot: vi.fn(),
}));

const USER_ID = "user-a";
const MATCH_ID = "match-1";

// 本輪目前的設定：15 分制、落地得分制
const seed: MatchSlot = {
	...createInitialState({ mode: "singles", targetScore: 15, scoringMode: "rally" }),
	matchId: MATCH_ID,
};

// 先前進入時留下的舊設定：11 分制、發球得分制、先發球方為對方
function buildStaleSlot(overrides: Partial<MatchSlot> = {}): MatchSlot {
	return {
		...createInitialState({
			mode: "singles",
			targetScore: 11,
			scoringMode: "sideOut",
			firstServer: "them",
		}),
		matchId: MATCH_ID,
		...overrides,
	};
}

afterEach(() => {
	vi.mocked(putRemoteSlot).mockReset();
	vi.mocked(fetchRemoteSlot).mockReset();
});

describe("ensureRemoteMatchSlot", () => {
	it("分槽建立成功時不再讀取並回報可導向", async () => {
		vi.mocked(putRemoteSlot).mockResolvedValueOnce({
			kind: "ok",
			value: { data: seed, version: 1 },
		});

		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("ready");

		expect(putRemoteSlot).toHaveBeenCalledTimes(1);
		expect(putRemoteSlot).toHaveBeenCalledWith(USER_ID, MATCH_ID, seed, 0);
		expect(fetchRemoteSlot).not.toHaveBeenCalled();
	});

	it("分槽已存在且尚未開打時以讀回的版本寫入對齊後的分槽", async () => {
		vi.mocked(putRemoteSlot)
			.mockResolvedValueOnce({ kind: "conflict" })
			.mockResolvedValueOnce({ kind: "ok", value: { data: seed, version: 4 } });
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({
			kind: "ok",
			value: { data: buildStaleSlot(), version: 3 },
		});

		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("ready");

		expect(fetchRemoteSlot).toHaveBeenCalledTimes(1);
		expect(fetchRemoteSlot).toHaveBeenCalledWith(USER_ID, MATCH_ID);
		expect(putRemoteSlot).toHaveBeenCalledTimes(2);
		const [userId, matchId, aligned, version] = vi.mocked(putRemoteSlot).mock.calls[1];
		expect(userId).toBe(USER_ID);
		expect(matchId).toBe(MATCH_ID);
		expect(version).toBe(3);
		expect(aligned.targetScore).toBe(15);
		expect(aligned.scoringMode).toBe("rally");
		expect(aligned.firstServer).toBe("them");
	});

	it("分槽已存在且已開打或設定相同時不寫入直接可導向", async () => {
		vi.mocked(putRemoteSlot).mockResolvedValue({ kind: "conflict" });

		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({
			kind: "ok",
			value: { data: buildStaleSlot({ status: "playing" }), version: 3 },
		});
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("ready");
		expect(putRemoteSlot).toHaveBeenCalledTimes(1);

		vi.mocked(putRemoteSlot).mockClear();
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({
			kind: "ok",
			value: { data: seed, version: 3 },
		});
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("ready");
		expect(putRemoteSlot).toHaveBeenCalledTimes(1);
	});

	it("分槽已不存在時仍可導向由計分板頁說明失效", async () => {
		vi.mocked(putRemoteSlot).mockResolvedValueOnce({ kind: "conflict" });
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({
			kind: "ok",
			value: { data: null, version: 0 },
		});

		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("ready");

		expect(putRemoteSlot).toHaveBeenCalledTimes(1);
	});

	it("對齊寫入遇到版本衝突時仍可導向", async () => {
		vi.mocked(putRemoteSlot)
			.mockResolvedValueOnce({ kind: "conflict" })
			.mockResolvedValueOnce({ kind: "conflict" });
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({
			kind: "ok",
			value: { data: buildStaleSlot(), version: 3 },
		});

		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("ready");
		expect(putRemoteSlot).toHaveBeenCalledTimes(2);
	});

	it("任一步驟未授權時回報未授權，其他失敗回報失敗", async () => {
		const staleOk = { kind: "ok", value: { data: buildStaleSlot(), version: 3 } } as const;

		// 第一次 PUT 未授權
		vi.mocked(putRemoteSlot).mockResolvedValueOnce({ kind: "unauthorized" });
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("unauthorized");

		// GET 未授權
		vi.mocked(putRemoteSlot).mockResolvedValueOnce({ kind: "conflict" });
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({ kind: "unauthorized" });
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("unauthorized");

		// GET 失敗
		vi.mocked(putRemoteSlot).mockResolvedValueOnce({ kind: "conflict" });
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({ kind: "failed" });
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("failed");

		// 對齊寫入失敗
		vi.mocked(putRemoteSlot)
			.mockResolvedValueOnce({ kind: "conflict" })
			.mockResolvedValueOnce({ kind: "failed" });
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce(staleOk);
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("failed");

		// 第一次 PUT 被拒絕
		vi.mocked(putRemoteSlot).mockResolvedValueOnce({ kind: "rejected", status: 400 });
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("failed");
	});

	it("對齊寫入未授權時回報未授權，讀回結果缺少內容時回報失敗", async () => {
		// 對齊用的第二次 PUT 未授權
		vi.mocked(putRemoteSlot)
			.mockResolvedValueOnce({ kind: "conflict" })
			.mockResolvedValueOnce({ kind: "unauthorized" });
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({
			kind: "ok",
			value: { data: buildStaleSlot(), version: 3 },
		});
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("unauthorized");
		expect(putRemoteSlot).toHaveBeenCalledTimes(2);

		// GET 成功但沒有內容：不可發出對齊寫入
		vi.mocked(putRemoteSlot).mockClear();
		vi.mocked(fetchRemoteSlot).mockClear();
		vi.mocked(putRemoteSlot).mockResolvedValueOnce({ kind: "conflict" });
		vi.mocked(fetchRemoteSlot).mockResolvedValueOnce({ kind: "ok", value: undefined });
		await expect(ensureRemoteMatchSlot(USER_ID, seed)).resolves.toBe("failed");
		expect(putRemoteSlot).toHaveBeenCalledTimes(1);
	});
});
