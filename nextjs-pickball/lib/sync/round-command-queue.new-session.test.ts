import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NewSessionResponse } from "@pickball/core/api/round";
import type { Round } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";
import type { RequestResult } from "./api-client";
import type { SaverEvent } from "./latest-wins-saver";
import type { putRemoteRound } from "./round-api";
import {
	createRoundCommandQueue,
	type RoundCommand,
	type RoundCommandQueue,
	type RoundCommandQueueOptions,
} from "./round-command-queue";

// 佇列只搬運回合，不解讀其內容；測試用最小的假回合，以 log 記錄套用過哪些命令
interface FakeRound {
	log: string[];
}

function asRound(fake: FakeRound): Round {
	return fake as unknown as Round;
}

function asFake(round: Round | null): FakeRound {
	return round as unknown as FakeRound;
}

function step(name: string): RoundCommand {
	return {
		kind: "transform",
		apply: (round) => {
			const base = asFake(round);
			return { round: asRound({ ...base, log: [...base.log, name] }) };
		},
	};
}

interface Deferred<T> {
	promise: Promise<T>;
	resolve: (value: T) => void;
}

function deferred<T>(): Deferred<T> {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((r) => {
		resolve = r;
	});
	return { promise, resolve };
}

type PutResult = Awaited<ReturnType<typeof putRemoteRound>>;
type NewSessionResult = RequestResult<NewSessionResponse>;

function putOk(round: FakeRound, version: number): PutResult {
	return { kind: "ok", value: { data: asRound(round), version } };
}

const RESPONSE: NewSessionResponse = { players: [] };
const PLAYERS = [{ id: "p1" }] as unknown as Player[];

interface Harness {
	queue: RoundCommandQueue;
	putRound: ReturnType<typeof vi.fn<RoundCommandQueueOptions["putRound"]>>;
	events: SaverEvent[];
	onCommitted: ReturnType<typeof vi.fn<(response: NewSessionResponse) => void>>;
	send: ReturnType<typeof vi.fn<() => Promise<NewSessionResult>>>;
	newSession: () => RoundCommand;
}

function setup(initial: FakeRound, version: number): Harness {
	const putRound = vi.fn<RoundCommandQueueOptions["putRound"]>();
	const submitScore = vi.fn<RoundCommandQueueOptions["submitScore"]>();
	const events: SaverEvent[] = [];
	const onCommitted = vi.fn<(response: NewSessionResponse) => void>();
	const send = vi.fn<() => Promise<NewSessionResult>>();
	const queue = createRoundCommandQueue({
		initial: { round: asRound(initial), version },
		getPlayers: () => PLAYERS,
		putRound,
		submitScore,
		onEvent: (event) => events.push(event),
		onConfirmed: vi.fn(),
		onSubmitted: vi.fn(),
	});
	return {
		queue,
		putRound,
		events,
		onCommitted,
		send,
		newSession: () => ({ kind: "newSession", send, onCommitted }),
	};
}

async function settle(): Promise<void> {
	await vi.advanceTimersByTimeAsync(0);
}

describe("round-command-queue 的開新球聚命令", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("開新球聚命令在先前命令完成後才送出，成功後已確認回合為 null、版本為 0", async () => {
		const h = setup({ log: [] }, 3);
		const put = deferred<PutResult>();
		h.putRound.mockReturnValueOnce(put.promise);
		const sent = deferred<NewSessionResult>();
		h.send.mockReturnValueOnce(sent.promise);

		h.queue.enqueue(step("A"));
		h.queue.enqueue(h.newSession());
		await settle();

		// 先前的 PUT 在途時，開新球聚不得送出
		expect(h.putRound).toHaveBeenCalledTimes(1);
		expect(h.send).not.toHaveBeenCalled();

		put.resolve(putOk({ log: ["A"] }, 4));
		await settle();
		expect(h.send).toHaveBeenCalledTimes(1);
		expect(h.onCommitted).not.toHaveBeenCalled();

		sent.resolve({ kind: "ok", value: RESPONSE });
		await settle();

		expect(h.queue.getConfirmed()).toEqual({ round: null, version: 0 });
		expect(h.onCommitted).toHaveBeenCalledTimes(1);
		expect(h.onCommitted).toHaveBeenCalledWith(RESPONSE);
		expect(h.events.at(-1)).toBe("saved");
	});

	it("開新球聚之後的產生回合命令以沒有回合為基礎並以版本 0 送出", async () => {
		const h = setup({ log: ["old"] }, 5);
		h.send.mockResolvedValueOnce({ kind: "ok", value: RESPONSE });
		h.putRound.mockResolvedValueOnce(putOk({ log: ["fresh"] }, 1));
		const received: Array<Round | null> = [];

		h.queue.enqueue(h.newSession());
		h.queue.enqueue({
			kind: "transform",
			apply: (round) => {
				received.push(round);
				return { round: asRound({ log: ["fresh"] }) };
			},
		});
		await settle();

		expect(received[0]).toBeNull();
		expect(h.putRound).toHaveBeenCalledTimes(1);
		expect(h.putRound.mock.calls[0][1]).toBe(0);
	});

	it("開新球聚請求衝突時停止佇列並回報 conflict", async () => {
		const h = setup({ log: [] }, 2);
		h.send.mockResolvedValueOnce({ kind: "conflict" });

		h.queue.enqueue(h.newSession());
		await settle();

		expect(h.events).toContain("conflict");
		expect(h.queue.getPending()).toEqual([]);
		expect(h.onCommitted).not.toHaveBeenCalled();
	});
});
