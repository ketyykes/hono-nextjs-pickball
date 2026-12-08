import { describe, it, expect } from "vitest";
import { createTranslator } from "next-intl";
import zhTW from "@/messages/zh-TW.json";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { CORE_ERROR_CODES } from "@pickball/core/api/errors";
import type { CoreErrorParams } from "@pickball/core/api/errors";
import {
	createRound,
	resetIncompleteMatches,
	setTargetScore,
	setTimerDuration,
	startTimer,
	submitScore,
	swapMatchPlayer,
	validateScoreInput,
} from "@pickball/core/matchmaker/round";
import {
	TRANSFER_ERROR_CODE,
	TRANSFER_MESSAGES,
	missingRosterCsvHeadersParams,
} from "@pickball/core/matchmaker/transfer-types";
import type { Player } from "@pickball/core/matchmaker/types";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import { describeError, type DescribableError } from "./describe-error";

const NOW = "2026-12-05T00:00:00.000Z";

function makePlayer(overrides: Partial<Player> = {}): Player {
	return {
		id: "p1",
		name: "小明",
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-15T00:00:00.000Z",
		...overrides,
	};
}

function makePendingMatch(overrides: Partial<RoundMatch> = {}): RoundMatch {
	return {
		id: "m-1",
		courtNumber: 1,
		format: "singles",
		teams: [
			{ playerIds: ["p1"], rating: 3 },
			{ playerIds: ["p2"], rating: 3 },
		],
		status: "pending",
		scores: null,
		winner: null,
		completedAt: null,
		playerRatings: [
			{ playerId: "p1", before: 3, after: null },
			{ playerId: "p2", before: 3, after: null },
		],
		...overrides,
	};
}

function makeCompletedMatch(): RoundMatch {
	return makePendingMatch({
		status: "completed",
		scores: { teamA: 11, teamB: 7 },
		winner: "teamA",
		completedAt: NOW,
		playerRatings: [
			{ playerId: "p1", before: 3, after: 3.1 },
			{ playerId: "p2", before: 3, after: 2.9 },
		],
	});
}

function makeRound(overrides: Partial<Round> = {}): Round {
	return {
		roundNumber: 1,
		createdAt: NOW,
		format: "singles",
		courtCount: 2,
		targetScore: 11,
		scoringMode: "sideOut",
		matches: [makePendingMatch()],
		restingPlayerIds: ["p3"],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		timer: null,
		...overrides,
	};
}

const TWO_PLAYERS = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
const THREE_PLAYERS = [...TWO_PLAYERS, makePlayer({ id: "p3" })];

function newMatchId(): string {
	return "new-match";
}

function createRoundInput(players: readonly Player[], format: "singles" | "doubles", courtCount: number) {
	return { players, format, courtCount, previousRound: null, now: NOW, newMatchId };
}

/** 核心失敗結果的共同形狀；成功結果沒有 message，不屬於樣本。 */
type CoreResult = { readonly ok: boolean } & Partial<DescribableError>;

/**
 * 把核心失敗結果轉成樣本；索引對應 roundSamples 的 results 陣列順序，供拋錯時定位。
 * @param result 核心回傳的結果
 * @param index 結果在 results 陣列中的 0 起算位置
 */
function toSample(result: CoreResult, index: number): DescribableError {
	if (result.ok || result.message === undefined) {
		throw new Error(`第 ${index} 則樣本必須是核心的失敗結果`);
	}
	return { message: result.message, errorCode: result.errorCode, errorParams: result.errorParams };
}

/** 23 條失敗路徑各觸發一次，round.insufficientPlayers 另加雙打一則，共 24 則。 */
function roundSamples(): DescribableError[] {
	const results: CoreResult[] = [
		createRound(createRoundInput([], "singles", 1)),
		createRound(createRoundInput([makePlayer({ isActive: false })], "singles", 1)),
		createRound(createRoundInput([makePlayer()], "singles", 1)),
		createRound(createRoundInput(THREE_PLAYERS, "doubles", 1)),
		createRound(createRoundInput(TWO_PLAYERS, "singles", 0)),
		setTargetScore(makeRound({ matches: [makeCompletedMatch()] }), 15),
		setTimerDuration(makeRound({ matches: [makeCompletedMatch()] }), 10),
		startTimer(makeRound({ timer: null }), NOW),
		startTimer(makeRound({ timer: { durationMinutes: 10, startedAt: NOW } }), NOW),
		resetIncompleteMatches(null, THREE_PLAYERS, { newMatchId }),
		resetIncompleteMatches(makeRound({ matches: [makeCompletedMatch()] }), THREE_PLAYERS, { newMatchId }),
		// 場次數多於場地數的跨欄位損壞資料，走到 round.invalidCourtCount 的另一條路徑
		resetIncompleteMatches(
			makeRound({
				courtCount: 1,
				matches: [makeCompletedMatch(), makePendingMatch({ id: "m-2", courtNumber: 2 })],
			}),
			THREE_PLAYERS,
			{ newMatchId },
		),
		validateScoreInput(makePendingMatch(), "", "3", false),
		validateScoreInput(makePendingMatch(), "abc", "3", false),
		validateScoreInput(makePendingMatch(), "-1", "3", false),
		validateScoreInput(makePendingMatch(), "5", "5", false),
		validateScoreInput(makeCompletedMatch(), "11", "7", false),
		submitScore({ round: makeRound(), players: THREE_PLAYERS, matchId: "missing", rawScoreA: "11", rawScoreB: "7", now: NOW }),
		// 名單缺一位該場球員，評分計算拋錯後被轉為失敗結果
		submitScore({ round: makeRound(), players: [makePlayer()], matchId: "m-1", rawScoreA: "11", rawScoreB: "7", now: NOW }),
		swapMatchPlayer(makeRound(), "missing", "p1", "p3", THREE_PLAYERS),
		swapMatchPlayer(makeRound({ matches: [makeCompletedMatch()] }), "m-1", "p1", "p3", THREE_PLAYERS),
		swapMatchPlayer(makeRound(), "m-1", "p9", "p3", THREE_PLAYERS),
		swapMatchPlayer(makeRound(), "m-1", "p1", "p9", THREE_PLAYERS),
		swapMatchPlayer(makeRound(), "m-1", "p1", "p3", [...TWO_PLAYERS, makePlayer({ id: "p3", isActive: false })]),
	];
	return results.map(toSample);
}

/** 匯入匯出的 6 則訊息；CSV 缺欄的參數由呼叫端指定，中英文各自傳入。 */
function transferSamples(csvHeadersParams: CoreErrorParams): DescribableError[] {
	const fixedKeys = [
		"invalidJson",
		"unsupportedVersion",
		"invalidStructure",
		"localStorageUnavailable",
		"quotaExceeded",
	] as const;
	const fixed = fixedKeys.map((key) => ({
		errorCode: TRANSFER_ERROR_CODE[key],
		message: TRANSFER_MESSAGES[key],
	}));
	const csv = {
		errorCode: TRANSFER_ERROR_CODE.missingRosterCsvHeaders,
		errorParams: csvHeadersParams,
		message: TRANSFER_MESSAGES.missingRosterCsvHeaders(["名稱", "性別"]),
	};
	return [...fixed, csv];
}

function allSamples(csvHeadersParams: CoreErrorParams): DescribableError[] {
	return [...roundSamples(), ...transferSamples(csvHeadersParams)];
}

/** 攤平 errors namespace，回傳葉節點路徑（round.emptyRoster 形式）。 */
function flattenKeys(node: Record<string, unknown>, prefix = ""): string[] {
	return Object.entries(node).flatMap(([key, value]) => {
		const path = prefix === "" ? key : `${prefix}.${key}`;
		if (typeof value === "object" && value !== null) {
			return flattenKeys(value as Record<string, unknown>, path);
		}
		return [path];
	});
}

function assertSamplesCoverAllCodes(samples: readonly DescribableError[]): void {
	const sampleCodes = [...new Set(samples.map((sample) => sample.errorCode))].sort();
	expect(sampleCodes).toEqual([...CORE_ERROR_CODES].sort());
}

describe("核心錯誤碼與 errors 翻譯", () => {
	it("每個核心錯誤碼在兩個翻譯檔都有 key 且沒有多餘的 key", () => {
		const expected = [...CORE_ERROR_CODES].sort();

		expect(flattenKeys(zhTW.errors).sort()).toEqual(expected);
		expect(flattenKeys(en.errors).sort()).toEqual(expected);
	});

	it("中文翻譯以參數渲染後與核心訊息逐字相同", () => {
		const samples = allSamples(missingRosterCsvHeadersParams(["名稱", "性別"]));
		assertSamplesCoverAllCodes(samples);
		const t = createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "errors" });

		for (const sample of samples) {
			const errorCode = sample.errorCode;
			expect(errorCode, "樣本必須帶錯誤碼").toBeDefined();
			if (errorCode === undefined) {
				continue;
			}
			expect(t.has(errorCode), `${errorCode}：zh-TW 查不到翻譯`).toBe(true);
			expect(describeError(t, sample), errorCode).toBe(sample.message);
		}
	});

	it("英文翻譯以參數渲染後不含中日韓字元", () => {
		const samples = allSamples({ headers: "Name" });
		assertSamplesCoverAllCodes(samples);
		const t = createTranslator({ locale: "en", messages: en, namespace: "errors" });

		for (const sample of samples) {
			const errorCode = sample.errorCode;
			expect(errorCode, "樣本必須帶錯誤碼").toBeDefined();
			if (errorCode === undefined) {
				continue;
			}
			expect(t.has(errorCode), `${errorCode}：en 查不到翻譯`).toBe(true);
			const rendered = describeError(t, sample);
			expect(rendered, `${errorCode}：英文含中日韓字元`).not.toMatch(CJK_PATTERN);
			expect(rendered, `${errorCode}：英文與中文 message 相同`).not.toBe(sample.message);
		}
	});
});
