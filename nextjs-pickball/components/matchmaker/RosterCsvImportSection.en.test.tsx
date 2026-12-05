// components/matchmaker/RosterCsvImportSection.en.test.tsx
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTranslator } from "next-intl";
import { TRANSFER_MESSAGES } from "@pickball/core/matchmaker/transfer-types";
import { useSession } from "@/hooks/useSession";
import type { UseSessionResult } from "@/hooks/useSession";
import en from "@/messages/en.json";
import { setTestLocale } from "@/tests/i18n-mock";
import { RosterCsvImportSection } from "./RosterCsvImportSection";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const refresh = vi.fn<() => Promise<void>>();

function mockGuestSession(): void {
	const session: UseSessionResult = { status: "ready", authEnabled: true, user: null, refresh };
	vi.mocked(useSession).mockReturnValue(session);
}

async function uploadCsv(text: string): Promise<void> {
	const user = userEvent.setup();
	const input = screen.getByTestId("roster-csv-import-input");
	await user.upload(input, new File([text], "roster.csv", { type: "text/csv" }));
}

beforeEach(() => {
	refresh.mockResolvedValue(undefined);
	localStorage.clear();
	mockGuestSession();
});

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
	localStorage.clear();
});

describe("RosterCsvImportSection 雙語系", () => {
	it("英文語系可匯入中文標題的名單 CSV 並以英文顯示預覽與錯誤", async () => {
		setTestLocale("en");
		const enMatchmakerData = createTranslator({
			locale: "en",
			messages: en,
			namespace: "matchmakerData",
		});
		const enErrors = createTranslator({ locale: "en", messages: en, namespace: "errors" });
		render(<RosterCsvImportSection />);

		await uploadCsv(
			["名稱,性別,強度分數", "Amy,女,4.5", "Bob,男,3", "Cat,貓,4"].join("\n"),
		);

		const preview = await screen.findByTestId("roster-csv-preview");
		// 複數形：2 人走 other 分支。
		expect(preview.textContent).toContain(enMatchmakerData("rosterCsv.count", { count: 2 }));
		expect(preview.textContent).toContain("2 players can be added");
		const errorList = screen.getByTestId("roster-csv-errors");
		expect(errorList.textContent).toBe(
			`Row 4 · 性別: ${enMatchmakerData("rosterCsv.reasonGender")}`,
		);
		expect(screen.getByRole("button", { name: "Confirm import" })).toHaveProperty("disabled", true);

		// 只有 1 人時走 plural 的 one 分支，並以英文標題欄名比對（Rating）。
		await uploadCsv(["名稱,性別,強度分數", "Amy,女,4.5"].join("\n"));
		expect((await screen.findByTestId("roster-csv-preview")).textContent).toContain(
			"1 player can be added",
		);

		await uploadCsv(["名稱,性別", "Amy,女"].join("\n"));
		const alert = await screen.findByRole("alert");
		expect(alert.textContent).toBe(
			enErrors("transfer.missingRosterCsvHeaders", { headers: "Rating" }),
		);
		expect(alert.textContent).toContain("Rating");
		expect(alert.textContent).not.toContain("強度分數");
	});

	it("英文語系缺少多個標題欄時以英文欄名與英文分隔符組成 headers", async () => {
		setTestLocale("en");
		const enErrors = createTranslator({ locale: "en", messages: en, namespace: "errors" });
		render(<RosterCsvImportSection />);

		await uploadCsv("名稱\nAmy");

		const alert = await screen.findByRole("alert");
		expect(alert.textContent).toBe(
			enErrors("transfer.missingRosterCsvHeaders", { headers: "Gender, Rating" }),
		);
	});

	// regression guard：行為已實作，此測試守住英文介面寫入失敗時不會直接顯示核心的中文訊息。
	it("英文語系寫入本機失敗時以英文顯示錯誤", async () => {
		setTestLocale("en");
		const enErrors = createTranslator({ locale: "en", messages: en, namespace: "errors" });
		render(<RosterCsvImportSection />);

		await uploadCsv(["Name,Gender,Rating", "Amy,F,4.5"].join("\n"));
		const confirmButton = await screen.findByRole("button", { name: "Confirm import" });

		const setItemSpy = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
			throw new DOMException("quota", "QuotaExceededError");
		});
		try {
			const user = userEvent.setup();
			await user.click(confirmButton);

			const alert = await screen.findByRole("alert");
			expect(alert.textContent).toBe(enErrors("transfer.quotaExceeded"));
		} finally {
			setItemSpy.mockRestore();
		}
	});

	it("中文語系缺少標題欄時的訊息與核心訊息逐字相同", async () => {
		setTestLocale("zh-TW");
		render(<RosterCsvImportSection />);

		await uploadCsv(["名稱", "Amy"].join("\n"));

		const alert = await screen.findByRole("alert");
		expect(alert.textContent).toBe(TRANSFER_MESSAGES.missingRosterCsvHeaders(["性別", "強度分數"]));
	});

	it("中文語系的預覽人數與逐列錯誤逐字維持原句", async () => {
		setTestLocale("zh-TW");
		render(<RosterCsvImportSection />);

		await uploadCsv(
			[
				"名稱,性別,強度分數,顏色起點,顏色終點",
				"Amy,女,4.5,,",
				"Bob,貓,3,,",
				"Cat,男,9,red,blue",
			].join("\n"),
		);

		const preview = await screen.findByTestId("roster-csv-preview");
		expect(preview.textContent).toContain("可新增 1 人");
		const items = Array.from(screen.getByTestId("roster-csv-errors").querySelectorAll("li")).map(
			(item) => item.textContent,
		);
		expect(items).toEqual([
			"第 3 列．性別：性別無法辨識，請填入常見寫法（男／女／其他等）",
			"第 4 列．強度分數：強度分數需介於 1.00 至 8.00 之間",
			"第 4 列．顏色起點：顏色起點格式錯誤，須為 #RRGGBB",
			"第 4 列．顏色終點：顏色終點格式錯誤，須為 #RRGGBB",
		]);
	});
});
