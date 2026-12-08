import { afterEach, describe, expect, it, vi } from "vitest";
import type { Round } from "@pickball/core/matchmaker/round-types";
import { fetchRemoteRound } from "@/lib/sync/round-api";
import { createRemoteRoundReader, subscribePageRevisit } from "./slot-round-recheck";

vi.mock("@/lib/sync/round-api", () => ({
	fetchRemoteRound: vi.fn(),
}));

const USER_ID = "user-a";

// 讀取器只轉交回合，不檢視內容，用固定的替身物件即可
const round = { id: "round-1" } as unknown as Round;

let visibility: "visible" | "hidden" = "visible";

// 斷言中途失敗時也要移除監聽，避免殘留到後面的 it
const cleanups: Array<() => void> = [];

function track(unsubscribe: () => void): () => void {
	cleanups.push(unsubscribe);
	return unsubscribe;
}

function setVisibility(next: "visible" | "hidden"): void {
	visibility = next;
	Object.defineProperty(document, "visibilityState", {
		configurable: true,
		get: () => visibility,
	});
}

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) {
		cleanup();
	}
	Reflect.deleteProperty(document, "visibilityState");
	visibility = "visible";
	vi.mocked(fetchRemoteRound).mockReset();
});

/** 讓請求完成後的微任務跑完。 */
async function flush(): Promise<void> {
	await Promise.resolve();
	await Promise.resolve();
}

function buildHandlers() {
	return { onRound: vi.fn(), onUnauthorized: vi.fn() };
}

describe("subscribePageRevisit", () => {
	it("頁面重新可見或取得焦點時通知重讀，隱藏或取消訂閱後不通知", () => {
		const onRevisit = vi.fn();
		const unsubscribe = track(subscribePageRevisit(onRevisit, { watchLocalRound: false }));

		setVisibility("visible");
		document.dispatchEvent(new Event("visibilitychange"));
		expect(onRevisit).toHaveBeenCalledTimes(1);

		setVisibility("hidden");
		document.dispatchEvent(new Event("visibilitychange"));
		expect(onRevisit).toHaveBeenCalledTimes(1);

		window.dispatchEvent(new Event("focus"));
		expect(onRevisit).toHaveBeenCalledTimes(2);

		unsubscribe();
		window.dispatchEvent(new Event("focus"));
		expect(onRevisit).toHaveBeenCalledTimes(2);
	});

	it("只在監看本機回合時回應回合 key 的 storage 事件", () => {
		const watching = vi.fn();
		const unsubscribeWatching = track(subscribePageRevisit(watching, { watchLocalRound: true }));
		window.dispatchEvent(new StorageEvent("storage", { key: "matchmaker:round:v1" }));
		expect(watching).toHaveBeenCalledTimes(1);
		window.dispatchEvent(new StorageEvent("storage", { key: "scoreboard:matches:v1" }));
		expect(watching).toHaveBeenCalledTimes(1);
		unsubscribeWatching();

		const notWatching = vi.fn();
		const unsubscribeNotWatching = track(
			subscribePageRevisit(notWatching, { watchLocalRound: false }),
		);
		window.dispatchEvent(new StorageEvent("storage", { key: "matchmaker:round:v1" }));
		window.dispatchEvent(new StorageEvent("storage", { key: "scoreboard:matches:v1" }));
		expect(notWatching).toHaveBeenCalledTimes(0);
		unsubscribeNotWatching();
	});
});

describe("createRemoteRoundReader", () => {
	it("雲端回合讀取同一時間只有一個在途請求", async () => {
		let finish: (value: Awaited<ReturnType<typeof fetchRemoteRound>>) => void = () => {};
		vi.mocked(fetchRemoteRound).mockImplementation(
			() =>
				new Promise((resolve) => {
					finish = resolve;
				}),
		);
		const reader = createRemoteRoundReader(USER_ID, buildHandlers());

		reader.read();
		reader.read();
		expect(fetchRemoteRound).toHaveBeenCalledTimes(1);
		expect(fetchRemoteRound).toHaveBeenCalledWith(USER_ID);

		finish({ kind: "failed" });
		await flush();
		reader.read();
		expect(fetchRemoteRound).toHaveBeenCalledTimes(2);
		reader.dispose();
	});

	it("雲端回合讀取成功才交出回合，失敗不交出，未授權時通知", async () => {
		const handlers = buildHandlers();
		const reader = createRemoteRoundReader(USER_ID, handlers);

		vi.mocked(fetchRemoteRound).mockResolvedValueOnce({
			kind: "ok",
			value: { data: round, version: 3 },
		});
		reader.read();
		await flush();
		expect(handlers.onRound).toHaveBeenCalledTimes(1);
		expect(handlers.onRound).toHaveBeenCalledWith(round);

		vi.mocked(fetchRemoteRound).mockResolvedValueOnce({
			kind: "ok",
			value: { data: null, version: 0 },
		});
		reader.read();
		await flush();
		vi.mocked(fetchRemoteRound).mockResolvedValueOnce({ kind: "ok", value: undefined });
		reader.read();
		await flush();
		vi.mocked(fetchRemoteRound).mockResolvedValueOnce({ kind: "failed" });
		reader.read();
		await flush();
		vi.mocked(fetchRemoteRound).mockResolvedValueOnce({ kind: "rejected", status: 500 });
		reader.read();
		await flush();
		vi.mocked(fetchRemoteRound).mockRejectedValueOnce(new Error("network"));
		reader.read();
		await flush();
		expect(handlers.onRound).toHaveBeenCalledTimes(1);
		expect(handlers.onUnauthorized).not.toHaveBeenCalled();
		expect(fetchRemoteRound).toHaveBeenCalledTimes(6);

		vi.mocked(fetchRemoteRound).mockResolvedValueOnce({ kind: "unauthorized" });
		reader.read();
		await flush();
		expect(handlers.onUnauthorized).toHaveBeenCalledTimes(1);
		expect(handlers.onRound).toHaveBeenCalledTimes(1);
		expect(fetchRemoteRound).toHaveBeenCalledTimes(7);
		reader.dispose();
	});

	it("釋放後才到達的雲端回合讀取結果被忽略", async () => {
		let finish: (value: Awaited<ReturnType<typeof fetchRemoteRound>>) => void = () => {};
		vi.mocked(fetchRemoteRound).mockImplementation(
			() =>
				new Promise((resolve) => {
					finish = resolve;
				}),
		);
		const handlers = buildHandlers();
		const reader = createRemoteRoundReader(USER_ID, handlers);

		reader.read();
		expect(fetchRemoteRound).toHaveBeenCalledTimes(1);
		reader.dispose();
		finish({ kind: "ok", value: { data: round, version: 1 } });
		await flush();
		expect(handlers.onRound).not.toHaveBeenCalled();

		reader.read();
		expect(fetchRemoteRound).toHaveBeenCalledTimes(1);
	});
});
