import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { CourtSign } from "./CourtSign";

const text = zh.courtSign;
const URL_TEXT = "example.com/open-play";
const KING_URL_TEXT = "example.com/king-of-the-court";
const renderSign = () =>
	render(
		<CourtSign
			openPlayGuide={{ url: URL_TEXT, qrCode: <svg aria-label="QR" role="img" /> }}
			kingCourtGuide={{ url: KING_URL_TEXT, qrCode: <svg aria-label="King QR" role="img" /> }}
		/>,
	);
const sign = () => screen.getByRole("region", { name: text.previewLabel });
const steps = () =>
	within(sign())
		.getAllByRole("listitem")
		.map((item) => item.textContent);
const choose = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("臨打告示", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("預設為四上四下、打到 11 分，附網址與 QR code", () => {
		renderSign();
		expect(within(sign()).getByRole("heading", { level: 2 }).textContent).toBe(text.signTitle);
		expect(steps()).toEqual([
			text.stepQueue,
			text.stepEnter,
			"一局打到 11 分，要贏 2 分。",
			text.stepFourOff,
			text.stepAgain,
			text.stepNoWait,
		]);
		expect(within(sign()).getByText(text.scan)).not.toBeNull();
		expect(within(sign()).getByText(URL_TEXT)).not.toBeNull();
		expect(within(sign()).getByRole("img", { name: "QR" })).not.toBeNull();
		// 只有贏的留場才需要限制連打的局數
		expect(screen.queryByLabelText(text.maxGames)).toBeNull();
	});

	it("改選贏的留場、局數與分數時，告示跟著改", () => {
		renderSign();
		choose(text.rotation, "winnersStay");
		expect(steps()[3]).toBe("輸的兩個人下場，換下兩個人。贏的留下來，拆開搭檔；連打滿 2 局也要下場。");
		choose(text.maxGames, "3");
		choose(text.points, "15");
		expect(steps()[2]).toBe("一局打到 15 分，要贏 2 分。");
		expect(steps()[3]).toBe("輸的兩個人下場，換下兩個人。贏的留下來，拆開搭檔；連打滿 3 局也要下場。");
	});

	it("選升降場時換成升降場的標題、步驟與 QR code，以時間取代分數", () => {
		renderSign();
		choose(text.rotation, "kingCourt");
		expect(within(sign()).getByRole("heading", { level: 2 }).textContent).toBe(text.kingTitle);
		expect(steps()).toEqual([
			"每面場 4 個人，一起開始。12 分鐘到就停，分數高的贏；同分再打一球，贏這球的算贏。",
			text.stepKingUp,
			text.stepKingDown,
			text.stepKingSplit,
			text.stepKingWait,
		]);
		choose(text.minutes, "10");
		expect(steps()[0]).toContain("10 分鐘到就停");
		expect(within(sign()).getByText(text.kingScan)).not.toBeNull();
		expect(within(sign()).getByText(KING_URL_TEXT)).not.toBeNull();
		expect(within(sign()).getByRole("img", { name: "King QR" })).not.toBeNull();
		expect(within(sign()).queryByRole("img", { name: "QR" })).toBeNull();
		for (const label of [text.points, text.maxGames]) expect(screen.queryByLabelText(label)).toBeNull();

		choose(text.rotation, "fourOff");
		expect(screen.queryByLabelText(text.minutes)).toBeNull();
		expect(within(sign()).getByText(URL_TEXT)).not.toBeNull();
	});

	it("有填補充時顯示在告示上，只有空白時不顯示", () => {
		renderSign();
		const note = screen.getByLabelText<HTMLInputElement>(text.note);
		fireEvent.change(note, { target: { value: "  週三晚上是新手場  " } });
		expect(within(sign()).getByText("週三晚上是新手場")).not.toBeNull();
		fireEvent.change(note, { target: { value: "   " } });
		expect(within(sign()).queryByTestId("sign-note")).toBeNull();
		// 太長會印到第二張紙
		expect(note.maxLength).toBe(60);
	});

	it("列印時只留下告示", () => {
		renderSign();
		expect(sign().closest('[data-print="hide"]')).toBeNull();
		for (const control of [screen.getByLabelText(text.rotation), screen.getByRole("button", { name: text.print })]) {
			expect(control.closest('[data-print="hide"]')).not.toBeNull();
		}
	});

	it("英文語系沒有中文", () => {
		setTestLocale("en");
		const { container } = renderSign();
		fireEvent.change(screen.getByLabelText(en.courtSign.rotation), { target: { value: "winnersStay" } });
		expect(container.textContent).toContain("After 2 games in a row, come off too.");
		fireEvent.change(screen.getByLabelText(en.courtSign.rotation), { target: { value: "kingCourt" } });
		expect(container.textContent).toContain("Stop at 12 minutes.");
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
