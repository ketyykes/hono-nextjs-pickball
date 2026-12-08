import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { CLEAR_ALL_KEYS, clearAllLocalData, readSnapshot, writeBackup, writeRosterPlayers } from "./transfer-storage";
import { SIGNED_IN_HINT_STORAGE_KEY } from "../auth/session-hint";
import { ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY, HISTORY_STORAGE_KEY } from "./storage-keys";
// 取 scoreboard 實際匯出的 key 而非硬編碼字面值——比照 storage.test.ts 既有慣例
// （見 player-roster delta 的「單一來源」條款：日後 scoreboard 改 key 名，硬編碼的測試
// 會繼續綠燈但保護的是不存在的 key；跨模組 import 則會編譯失敗、強迫同步更新）。
import { STORAGE_KEY as SCOREBOARD_STORAGE_KEY } from "../scoreboard/storage";
import { MATCH_SLOTS_KEY } from "../scoreboard/match-slots";
import { TRANSFER_ERROR_CODE, TRANSFER_MESSAGES } from "@pickball/core/matchmaker/transfer-types";
import type { Backup } from "@pickball/core/matchmaker/transfer-types";
import { parseBackup } from "./backup";
import { readRoster } from "./storage";
import { readRound, readHistory } from "./round-storage";
import type { Player } from "@pickball/core/matchmaker/types";
import type { Round } from "@pickball/core/matchmaker/round-types";
import type { MatchHistoryEntry, HistoryTeam } from "@pickball/core/matchmaker/history";

/** 建立一份合法的測試用 Player，可透過 overrides 覆寫特定欄位（沿用 backup.test.ts 的樣板）。 */
function makePlayer(overrides: Partial<Player> = {}): Player {
	return {
		id: "p1",
		name: "Alice",
		gender: "female",
		colorFrom: "#ff0000",
		colorTo: "#00ff00",
		rating: 5,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-16T00:00:00.000Z",
		...overrides,
	};
}

/** 建立一份合法的測試用 Round，可透過 overrides 覆寫特定欄位（沿用 backup.test.ts 的樣板）。 */
function makeRound(overrides: Partial<Round> = {}): Round {
	return {
		roundNumber: 1,
		createdAt: "2026-08-16T00:00:00.000Z",
		format: "singles",
		courtCount: 1,
		targetScore: 11,
		scoringMode: "sideOut",
		matches: [
			{
				id: "match-1",
				courtNumber: 1,
				format: "singles",
				teams: [
					{ playerIds: ["p1"], rating: 5 },
					{ playerIds: ["p2"], rating: 6 },
				],
				status: "pending",
				scores: null,
				winner: null,
				completedAt: null,
				playerRatings: [
					{ playerId: "p1", before: 5, after: null },
					{ playerId: "p2", before: 6, after: null },
				],
			},
		],
		restingPlayerIds: [],
		seenSignatures: {
			teammateKeys: [],
			opponentKeys: [],
			fullMatchKeys: [],
		},
		// Round 有 timer 欄位（null 代表不計時）；本檔既有案例都不涉及計時，
		// 一律給不計時，避免既有斷言被無關的計時狀態干擾。
		timer: null,
		...overrides,
	};
}

/** 建立一支隊伍快照，可透過 overrides 覆寫特定欄位（沿用 backup.test.ts 的樣板）。 */
function makeTeam(overrides: Partial<HistoryTeam> = {}): HistoryTeam {
	return {
		rating: 5,
		players: [{ id: "p1", name: "Alice", ratingBefore: 5, ratingAfter: 5.2 }],
		...overrides,
	};
}

type HistoryEntryOverrides = Partial<Omit<Extract<MatchHistoryEntry, { format: "singles" }>, "format">>;

/** 建立一筆合法的單打測試用歷史紀錄，可透過 overrides 覆寫特定欄位（沿用 backup.test.ts 的樣板）。 */
function makeHistoryEntry(overrides: HistoryEntryOverrides = {}): MatchHistoryEntry {
	return {
		format: "singles",
		matchId: "match-1",
		courtNumber: 1,
		playedAt: "2026-08-16T01:00:00.000Z",
		teamA: makeTeam(),
		teamB: makeTeam({
			rating: 4,
			players: [{ id: "p2", name: "Bob", ratingBefore: 4, ratingAfter: 3.8 }],
		}),
		scoreA: 11,
		scoreB: 7,
		winner: "teamA",
		...overrides,
	};
}

/** 建立一份合法的測試用 Backup，可透過 overrides 覆寫特定欄位。 */
function makeBackup(overrides: Partial<Backup> = {}): Backup {
	return {
		version: 1,
		players: [makePlayer()],
		currentRound: makeRound(),
		history: [makeHistoryEntry()],
		...overrides,
	};
}

describe("transfer-storage", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	afterEach(() => {
		// vi.spyOn(window, "localStorage" / "setItem", ...) 用過就必須還原，
		// 否則會污染同檔後續測試。
		vi.restoreAllMocks();
		localStorage.clear();
	});

	it("clearAllLocalData 移除本 app 寫入的全部 LocalStorage key", () => {
		// expectedKeys 由來源模組 import 組成，SHALL NOT 在測試內抄字面值
		// （涵蓋全部 5 個 key）。
		const expectedKeys = [
			ROSTER_STORAGE_KEY,
			ROUND_STORAGE_KEY,
			HISTORY_STORAGE_KEY,
			SCOREBOARD_STORAGE_KEY,
			MATCH_SLOTS_KEY,
		];

		for (const key of expectedKeys) {
			localStorage.setItem(key, "有內容");
		}

		clearAllLocalData();

		for (const key of expectedKeys) {
			expect(localStorage.getItem(key)).toBeNull();
		}
		// 集合相等，SHALL NOT 斷言固定筆數——寫死筆數會讓日後新增資料域卻漏列
		// 的情況仍然是綠燈。
		expect(new Set(CLEAR_ALL_KEYS)).toEqual(new Set(expectedKeys));
	});

	it("regression guard：clearAllLocalData 不移除上次登入提示", () => {
		localStorage.setItem(SIGNED_IN_HINT_STORAGE_KEY, "1");
		localStorage.setItem(ROSTER_STORAGE_KEY, "[]");

		clearAllLocalData();

		expect(localStorage.getItem(ROSTER_STORAGE_KEY)).toBeNull();
		expect(localStorage.getItem(SIGNED_IN_HINT_STORAGE_KEY)).toBe("1");
		expect((CLEAR_ALL_KEYS as readonly string[]).includes(SIGNED_IN_HINT_STORAGE_KEY)).toBe(false);
	});

	it("clearAllLocalData 不呼叫 clear，列舉範圍外的 key 完全不受影響", () => {
		const outOfScopeKey = "some-other-app:unrelated:v1";
		localStorage.setItem(outOfScopeKey, "維持不變");

		clearAllLocalData();

		expect(localStorage.getItem(outOfScopeKey)).toBe("維持不變");
	});

	it("匯入驗證失敗時三個 key 的內容完全不變", () => {
		localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify({ version: 1, players: [makePlayer()] }));
		localStorage.setItem(ROUND_STORAGE_KEY, JSON.stringify({ version: 1, round: makeRound() }));
		localStorage.setItem(
			HISTORY_STORAGE_KEY,
			JSON.stringify({ version: 1, entries: [makeHistoryEntry()] }),
		);

		const rosterBefore = localStorage.getItem(ROSTER_STORAGE_KEY);
		const roundBefore = localStorage.getItem(ROUND_STORAGE_KEY);
		const historyBefore = localStorage.getItem(HISTORY_STORAGE_KEY);

		// 監看 setItem 從此刻起是否被呼叫過——讓「驗證失敗時沒有寫入路徑可走」這件事
		// 從「型別系統保證但測試沒觀察到」變成可被斷言觀察到的事實（驗證失敗時 `if (parsed.ok)` 恆為 false，
		// `writeBackup` 不會被呼叫，需要有斷言明確指出這件事）。
		const setItemSpy = vi.spyOn(window.localStorage, "setItem");

		const parsed = parseBackup("{ 不是合法 JSON");
		// 明確斷言驗證失敗——這個分支不再是「靜默略過」，而是本測試的核心錨點。
		expect(parsed.ok).toBe(false);
		// 型別上就無法對驗證失敗的結果呼叫 writeBackup（原子性由
		// 型別強制）：parsed.ok 為 false 時 parsed 沒有 backup 欄位，下面這段
		// 不會執行，三個 key 因此原封不動。
		if (parsed.ok) {
			writeBackup(parsed.backup);
		}

		// 明確斷言「沒有寫入路徑可走」：整段流程中 setItem 一次都沒被呼叫過。
		expect(setItemSpy).not.toHaveBeenCalled();
		expect(localStorage.getItem(ROSTER_STORAGE_KEY)).toBe(rosterBefore);
		expect(localStorage.getItem(ROUND_STORAGE_KEY)).toBe(roundBefore);
		expect(localStorage.getItem(HISTORY_STORAGE_KEY)).toBe(historyBefore);
	});

	it("localStorage 不可用時讀寫皆不拋出例外並回報可判讀結果", () => {
		vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
			throw new Error("localStorage 不可用（例如私密模式）");
		});

		expect(() => readSnapshot()).not.toThrow();
		expect(readSnapshot()).toEqual({ players: [], currentRound: null, history: [] });

		expect(() => writeBackup(makeBackup())).not.toThrow();
		expect(writeBackup(makeBackup())).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.localStorageUnavailable,
			errorCode: TRANSFER_ERROR_CODE.localStorageUnavailable,
		});
	});

	it("寫入超出配額時回報失敗並提供繁體中文的修正建議", () => {
		const setItemSpy = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
			throw new DOMException("超出配額", "QuotaExceededError");
		});

		expect(() => writeBackup(makeBackup())).not.toThrow();
		expect(writeBackup(makeBackup())).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.quotaExceeded,
			errorCode: TRANSFER_ERROR_CODE.quotaExceeded,
		});

		// 明確 mockRestore：實測發現 happy-dom 環境下對 window.localStorage 實例方法的
		// spy，afterEach 的 vi.restoreAllMocks() 無法可靠還原（會殘留到下一條 it），
		// 只還原 window 的 "localStorage" getter 本身不受影響。此處明確還原以避免污染
		// 後續 it（見本輪新增的 readSnapshot／writeBackup happy-path it）。
		setItemSpy.mockRestore();
	});

	it("readSnapshot 在 localStorage 可用時回傳名單／回合／歷史的真實內容", () => {
		// readSnapshot 的 happy path（storage 可用時真正
		// 讀出資料）需要覆蓋，否則 guard 條件反轉、拿掉任一來源函式、entries→history
		// 欄位改名錯置皆不會被發現。本測試以真實 localStorage 內容（非 mock）逐欄位鎖住。
		const player = makePlayer();
		const round = makeRound();
		const entryA = makeHistoryEntry();
		const entryB = makeHistoryEntry({ matchId: "match-2" });

		localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify({ version: 1, players: [player] }));
		localStorage.setItem(ROUND_STORAGE_KEY, JSON.stringify({ version: 1, round }));
		localStorage.setItem(
			HISTORY_STORAGE_KEY,
			JSON.stringify({ version: 1, entries: [entryA, entryB] }),
		);

		const snapshot = readSnapshot();

		expect(snapshot.players).toEqual([player]);
		expect(snapshot.currentRound).toEqual(round);
		// 特別鎖住「entries → history」的欄位改名對應，且用兩筆非空資料排除
		// 「巧合地都是空陣列」的情況。
		expect(snapshot.history).toHaveLength(2);
		expect(snapshot.history).toEqual([entryA, entryB]);
	});

	it("writeBackup 成功寫入後可用既有讀取函式還原名單／回合／歷史（round-trip）", () => {
		// writeBackup 的 happy path 需要覆蓋，否則
		// 移除任一 setItem、容器 version／欄位名改壞皆不會被發現（寫入端與
		// readRoster／readRound／readHistory 的讀取端 schema 是否對齊，只有透過
		// round-trip 才能同時鎖住兩端）。
		const backup = makeBackup();

		const result = writeBackup(backup);

		expect(result).toEqual({ ok: true });
		expect(readRoster().players).toEqual(backup.players);
		expect(readRound()).toEqual(backup.currentRound);
		expect(readHistory().entries).toEqual(backup.history);
	});

	it("clearAllLocalData 對單一 key 的 removeItem 拋例外時仍不拋出且其餘 key 正常清除", () => {
		// 逐 key 的 try/catch 需要覆蓋，否則拿掉這層防護
		// 仍全綠。本測試讓其中一個 key（ROUND_STORAGE_KEY）的 removeItem 拋例外，
		// 驗證例外被靜默吞掉、不中斷迴圈，其餘 key 依然被正確清除。
		for (const key of CLEAR_ALL_KEYS) {
			localStorage.setItem(key, "有內容");
		}

		const originalRemoveItem = window.localStorage.removeItem.bind(window.localStorage);
		const removeItemSpy = vi.spyOn(window.localStorage, "removeItem").mockImplementation((key: string) => {
			if (key === ROUND_STORAGE_KEY) {
				throw new Error("模擬 removeItem 拋出例外");
			}
			originalRemoveItem(key);
		});

		expect(() => clearAllLocalData()).not.toThrow();

		expect(localStorage.getItem(ROSTER_STORAGE_KEY)).toBeNull();
		expect(localStorage.getItem(HISTORY_STORAGE_KEY)).toBeNull();
		expect(localStorage.getItem(SCOREBOARD_STORAGE_KEY)).toBeNull();
		expect(localStorage.getItem(MATCH_SLOTS_KEY)).toBeNull();
		// ROUND_STORAGE_KEY 因例外被吞掉而未被移除——證明例外沒有中斷整個迴圈，
		// 其餘 key 仍正確清除。
		expect(localStorage.getItem(ROUND_STORAGE_KEY)).toBe("有內容");

		// 明確 mockRestore（見上方「寫入超出配額」it 的說明：afterEach 的
		// restoreAllMocks 對 window.localStorage 實例方法不可靠）。
		removeItemSpy.mockRestore();
	});

	it("clearAllLocalData 在 localStorage 不可用時不拋出例外", () => {
		// localStorage 不可用時的 no-op 分支。
		vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
			throw new Error("localStorage 不可用（例如私密模式）");
		});

		expect(() => clearAllLocalData()).not.toThrow();
	});

	// 已知取捨：「三個 key
	// 的寫入不是真正的原子操作」——第二次 setItem 撞到配額時，第一次已成功寫入的
	// 資料不會被回滾（回滾本身也是寫入，同樣可能失敗）。這是已知且已記錄的取捨，
	// SHALL NOT 因此修改 writeBackup 加回滾機制；本測試把這個行為轉成明確標註意圖
	// 的 regression guard，避免日後被誤判為缺陷而擅自「修正」。
	it("writeBackup 於第二個 setItem 撞到配額時第一個已寫入的資料不會被回滾（design.md 已記錄的取捨，非缺陷）", () => {
		localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify({ version: 1, players: [] }));
		localStorage.setItem(ROUND_STORAGE_KEY, JSON.stringify({ version: 1, round: null }));

		const originalSetItem = window.localStorage.setItem.bind(window.localStorage);
		let callCount = 0;
		const setItemSpy = vi.spyOn(window.localStorage, "setItem").mockImplementation((key: string, value: string) => {
			callCount++;
			if (callCount === 2) {
				throw new DOMException("超出配額", "QuotaExceededError");
			}
			originalSetItem(key, value);
		});

		const backup = makeBackup();
		const result = writeBackup(backup);

		expect(result).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.quotaExceeded,
			errorCode: TRANSFER_ERROR_CODE.quotaExceeded,
		});
		// roster（第一次 setItem）已被覆寫成匯入的新資料。
		expect(readRoster().players).toEqual(backup.players);
		// round（第二次 setItem 撞到配額）維持呼叫前的舊值，未被寫入新資料。
		expect(readRound()).toBeNull();

		// 明確 mockRestore（見前述「寫入超出配額」it 的說明）。
		setItemSpy.mockRestore();
	});

	// RosterCsvImportSection.tsx 原本用 storage.ts 的 writeRoster()
	// 寫入 CSV 匯入結果，但該函式靜默吞掉例外且回傳 void，元件卻無條件 location.reload()——
	// 配額滿／localStorage 不可用時使用者看不到任何錯誤訊息。writeRosterPlayers 比照
	// writeBackup，自行 setItem + try/catch 並回傳同一個 WriteBackupResult 形狀，
	// 讓呼叫端可以檢查 .ok 後才決定是否 reload。以下三則測試比照 writeBackup 既有測試樣板。
	describe("writeRosterPlayers", () => {
		it("localStorage 不可用時回傳可判讀的失敗訊息且不拋出例外", () => {
			vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
				throw new Error("localStorage 不可用（例如私密模式）");
			});

			expect(() => writeRosterPlayers([makePlayer()])).not.toThrow();
			expect(writeRosterPlayers([makePlayer()])).toEqual({
				ok: false,
				message: TRANSFER_MESSAGES.localStorageUnavailable,
				errorCode: TRANSFER_ERROR_CODE.localStorageUnavailable,
			});
		});

		it("寫入超出配額時回傳失敗並提供繁體中文的修正建議", () => {
			const setItemSpy = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
				throw new DOMException("超出配額", "QuotaExceededError");
			});

			expect(() => writeRosterPlayers([makePlayer()])).not.toThrow();
			expect(writeRosterPlayers([makePlayer()])).toEqual({
				ok: false,
				message: TRANSFER_MESSAGES.quotaExceeded,
				errorCode: TRANSFER_ERROR_CODE.quotaExceeded,
			});

			// 明確 mockRestore（見前述「寫入超出配額」it 的說明：afterEach 的
			// restoreAllMocks 對 window.localStorage 實例方法不可靠）。
			setItemSpy.mockRestore();
		});

		it("成功寫入後可用既有 readRoster 讀回相同名單（round-trip）", () => {
			const players = [makePlayer(), makePlayer({ id: "p2", name: "Bob" })];

			const result = writeRosterPlayers(players);

			expect(result).toEqual({ ok: true });
			expect(readRoster().players).toEqual(players);
		});
	});
});
