import { describe, it, expect } from "vitest";
import {
	DEFAULT_FORMAT,
	DEFAULT_COURT_COUNT,
	MIN_COURT_COUNT,
	MAX_COURT_COUNT,
} from "@pickball/core/matchmaker/allocation-types";
import { DEFAULT_TARGET_SCORE } from "@pickball/core/matchmaker/round-types";
import type { Round } from "@pickball/core/matchmaker/round-types";
import type { RoundSettings } from "./round-settings";
import {
	createRoundSettings,
	changeCourtCount,
	courtCountBounds,
	resolveRoundSettings,
} from "./round-settings";

// 型別層防線：timerDurationMinutes 為必要欄位（非 optional）。物件字面量在「必要且值為
// null」與「optional 但仍賦值為 null」兩種宣告下，執行期回傳值完全相同，
// toEqual／toBeNull 這類執行期斷言測不出兩者差異；若該欄位被誤改為 optional，
// 下面這行會在 tsc --noEmit 階段編譯失敗（`undefined extends ...` 成立，
// RequiredTimerDuration 收斂為 never，無法指派 true）。
type RequiredTimerDuration = undefined extends RoundSettings["timerDurationMinutes"]
	? never
	: true;
const _timerDurationMinutesIsRequired: RequiredTimerDuration = true;
void _timerDurationMinutesIsRequired;

// 本輪設定的預設值與場地數夾值——純函式，元件層（RoundControls 的加減按鈕）以 useState
// 消費而非 hook。
describe("createRoundSettings", () => {
	it("預設為單打與 1 個場地且取用分配引擎匯出的常數", () => {
		// 直接比對 import 進來的常數而非字面量，避免本檔與 round-settings.ts
		// 各自寫死 "singles"／1 卻同時通過測試。
		expect(createRoundSettings()).toEqual({
			format: DEFAULT_FORMAT,
			courtCount: DEFAULT_COURT_COUNT,
			targetScore: DEFAULT_TARGET_SCORE,
			timerDurationMinutes: null,
			scoringMode: "sideOut",
		});
	});

	it("每輪設定預設計時為不計時", () => {
		expect(createRoundSettings().timerDurationMinutes).toBeNull();
	});

	it("每輪設定預設計分方式為發球得分制", () => {
		expect(createRoundSettings()).toMatchObject({ scoringMode: "sideOut" });
	});
});

describe("changeCourtCount", () => {
	it("場地數加減夾在 1～8 並回報是否已達邊界", () => {
		const atMax = changeCourtCount(
			{ ...createRoundSettings(), courtCount: MAX_COURT_COUNT },
			1,
		);
		expect(atMax.settings.courtCount).toBe(MAX_COURT_COUNT);
		expect(atMax.canIncrement).toBe(false);
		// 上限時仍可再減，避免 canDecrement 被誤寫死為 false。
		expect(atMax.canDecrement).toBe(true);

		const atMin = changeCourtCount(
			{ ...createRoundSettings(), courtCount: MIN_COURT_COUNT },
			-1,
		);
		expect(atMin.settings.courtCount).toBe(MIN_COURT_COUNT);
		expect(atMin.canDecrement).toBe(false);
		// 下限時仍可再加，避免 canIncrement 被誤寫死為 false或邊界判定寫反。
		expect(atMin.canIncrement).toBe(true);

		const incremented = changeCourtCount(
			{ ...createRoundSettings(), courtCount: 4 },
			1,
		);
		expect(incremented.settings.courtCount).toBe(5);

		const decremented = changeCourtCount(
			{ ...createRoundSettings(), courtCount: 4 },
			-1,
		);
		expect(decremented.settings.courtCount).toBe(3);
	});

	// 變動前後的場地數不同（7→8、2→1）：既有案例都是「加減前後同值」（8→8、1→1），
	// 這種測資看不出「用變動前的值判定邊界」這種錯誤，這裡補上真的會變動的案例。
	it("場地數從邊界前一格加減至邊界時，回報的是變動後的邊界", () => {
		const toMax = changeCourtCount(
			// timerDurationMinutes 刻意給非預設值：它的預設就是 null，若沿用預設值，
			// 「原樣帶出」與「被重設為 null」兩種實作的回傳值完全相同，斷言等於沒寫。
			{
				...createRoundSettings(),
				courtCount: MAX_COURT_COUNT - 1,
				timerDurationMinutes: 15,
			},
			1,
		);
		expect(toMax.settings.courtCount).toBe(MAX_COURT_COUNT);
		expect(toMax.canIncrement).toBe(false);
		expect(toMax.canDecrement).toBe(true);
		// settings 的其餘欄位須原樣帶出，而非被夾值後的物件蓋掉。
		expect(toMax.settings.format).toBe(DEFAULT_FORMAT);
		expect(toMax.settings.targetScore).toBe(DEFAULT_TARGET_SCORE);
		expect(toMax.settings.timerDurationMinutes).toBe(15);

		const toMin = changeCourtCount(
			{ ...createRoundSettings(), courtCount: MIN_COURT_COUNT + 1 },
			-1,
		);
		expect(toMin.settings.courtCount).toBe(MIN_COURT_COUNT);
		expect(toMin.canDecrement).toBe(false);
		expect(toMin.canIncrement).toBe(true);
	});
});

// courtCountBounds 是具名函式（讓 RoundControls 初次渲染時
// 不必呼叫 changeCourtCount(settings, 0) 這種怪寫法就能算出 disabled 狀態）。
// 行為在抽出當下已經確定，這裡的測試是 regression guard，寫入當下即為綠燈。
describe("courtCountBounds", () => {
	it("合法範圍內兩個方向皆可操作，觸及上下限時各自回報不可再加或不可再減", () => {
		expect(courtCountBounds(4)).toEqual({
			canIncrement: true,
			canDecrement: true,
		});
		expect(courtCountBounds(MAX_COURT_COUNT)).toEqual({
			canIncrement: false,
			canDecrement: true,
		});
		expect(courtCountBounds(MIN_COURT_COUNT)).toEqual({
			canIncrement: true,
			canDecrement: false,
		});
	});
});

// 只有 format／courtCount／targetScore／timer 四欄影響解析結果，其餘欄位給最小合法值。
function buildRound(
	fields: Pick<Round, "format" | "courtCount" | "targetScore" | "timer">,
): Round {
	return {
		roundNumber: 1,
		createdAt: "2026-01-01T00:00:00.000Z",
		matches: [],
		restingPlayerIds: [],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		scoringMode: "sideOut",
		...fields,
	};
}

describe("resolveRoundSettings", () => {
	it("回合存在且未變更過設定時取回合的對戰方式、場地數、目標分數與計時", () => {
		const round = buildRound({
			format: "doubles",
			courtCount: 3,
			targetScore: 21,
			timer: { durationMinutes: 15, startedAt: null },
		});

		expect(resolveRoundSettings(null, round)).toEqual({
			format: "doubles",
			courtCount: 3,
			targetScore: 21,
			timerDurationMinutes: 15,
			scoringMode: "sideOut",
		});
	});

	it("回合不計時時解析出的計時為不計時，不論變更過的設定為何", () => {
		const draft: RoundSettings = {
			format: "singles",
			courtCount: 1,
			targetScore: 11,
			timerDurationMinutes: 10,
			scoringMode: "sideOut",
		};
		const round = buildRound({
			format: "singles",
			courtCount: 1,
			targetScore: 11,
			timer: null,
		});

		expect(resolveRoundSettings(draft, round)).toEqual({
			format: "singles",
			courtCount: 1,
			targetScore: 11,
			timerDurationMinutes: null,
			scoringMode: "sideOut",
		});
	});

	it("變更過設定時對戰方式與場地數取變更值，目標分數與計時仍取回合", () => {
		const draft: RoundSettings = {
			format: "doubles",
			courtCount: 2,
			targetScore: 15,
			timerDurationMinutes: null,
			scoringMode: "sideOut",
		};
		const round = buildRound({
			format: "singles",
			courtCount: 1,
			targetScore: 21,
			timer: { durationMinutes: 20, startedAt: "2026-01-01T00:00:00.000Z" },
		});

		expect(resolveRoundSettings(draft, round)).toEqual({
			format: "doubles",
			courtCount: 2,
			targetScore: 21,
			timerDurationMinutes: 20,
			scoringMode: "sideOut",
		});
	});

	it("沒有回合時取變更過的設定，未變更過則為預設值", () => {
		expect(resolveRoundSettings(null, null)).toEqual(createRoundSettings());

		const draft: RoundSettings = {
			format: "doubles",
			courtCount: 2,
			targetScore: 15,
			timerDurationMinutes: 10,
			scoringMode: "sideOut",
		};
		expect(resolveRoundSettings(draft, null)).toEqual(draft);
	});

	it("回合存在時計分方式取回合，沒有回合時取變更過的設定", () => {
		const sideOutDraft: RoundSettings = { ...createRoundSettings(), scoringMode: "sideOut" };
		const rallyRound: Round = {
			...buildRound({ format: "singles", courtCount: 1, targetScore: 11, timer: null }),
			scoringMode: "rally",
		};
		expect(resolveRoundSettings(sideOutDraft, rallyRound)).toMatchObject({ scoringMode: "rally" });

		const rallyDraft: RoundSettings = { ...createRoundSettings(), scoringMode: "rally" };
		expect(resolveRoundSettings(rallyDraft, null)).toMatchObject({ scoringMode: "rally" });
	});
});
