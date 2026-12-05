import { afterEach, describe, it, expect, vi } from "vitest";
import { TRANSFER_ERROR_CODE, TRANSFER_MESSAGES } from "@pickball/core/matchmaker/transfer-types";
import type { Backup } from "@pickball/core/matchmaker/transfer-types";
import { parseBackup } from "./backup";
import { writeBackup, writeRosterPlayers } from "./transfer-storage";

afterEach(() => {
	vi.restoreAllMocks();
});

const EMPTY_BACKUP: Backup = { version: 1, players: [], currentRound: null, history: [] };

describe("備份與寫入失敗的錯誤碼", () => {
	it("備份解析與寫入的失敗結果帶對應的 transfer 錯誤碼且訊息不變", () => {
		expect(parseBackup("{")).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.invalidJson,
			errorCode: TRANSFER_ERROR_CODE.invalidJson,
		});
		expect(parseBackup(JSON.stringify({ ...EMPTY_BACKUP, version: 2 }))).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.unsupportedVersion,
			errorCode: TRANSFER_ERROR_CODE.unsupportedVersion,
		});
		expect(parseBackup(JSON.stringify({ ...EMPTY_BACKUP, players: [{ id: "x" }] }))).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.invalidStructure,
			errorCode: TRANSFER_ERROR_CODE.invalidStructure,
		});

		const setItemSpy = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
			throw new DOMException("超出配額", "QuotaExceededError");
		});
		expect(writeBackup(EMPTY_BACKUP)).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.quotaExceeded,
			errorCode: TRANSFER_ERROR_CODE.quotaExceeded,
		});
		expect(writeRosterPlayers([])).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.quotaExceeded,
			errorCode: TRANSFER_ERROR_CODE.quotaExceeded,
		});
		setItemSpy.mockRestore();

		vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
			throw new Error("localStorage unavailable");
		});
		expect(writeBackup(EMPTY_BACKUP)).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.localStorageUnavailable,
			errorCode: TRANSFER_ERROR_CODE.localStorageUnavailable,
		});
		expect(writeRosterPlayers([])).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.localStorageUnavailable,
			errorCode: TRANSFER_ERROR_CODE.localStorageUnavailable,
		});
	});
});
