import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MatchBindingNotice } from "./MatchBindingNotice";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import en from "@/messages/en.json";

describe("MatchBindingNotice 英文語系", () => {
	it("英文語系的綁定失效說明與兩個出口為英文", () => {
		setTestLocale("en");
		const view = render(<MatchBindingNotice />);
		const notice = en.scoreboard.bindingNotice;

		expect(screen.getByText(notice.title)).toBeTruthy();
		expect(screen.getByText(notice.description)).toBeTruthy();
		expect(screen.getByRole("link", { name: "Back to matches" })).toBeTruthy();
		expect(screen.getByRole("link", { name: "Use standalone scoreboard" })).toBeTruthy();
		expect(screen.getByRole("link", { name: notice.backToMatchmaker })).toBeTruthy();
		expect(screen.getByRole("link", { name: notice.useStandalone })).toBeTruthy();
		expect(view.container.textContent).not.toMatch(CJK_PATTERN);
	});

	it("中文語系的綁定失效說明與變更前逐字相同", () => {
		render(<MatchBindingNotice />);

		expect(screen.getByText("這場比賽目前無法計分")).toBeTruthy();
		expect(
			screen.getByText(
				"可能是本輪已重新配對，或該場次已被刪除。請回到對戰頁確認，或改用不綁定場次的獨立計分板繼續計分。",
			),
		).toBeTruthy();
		expect(screen.getByRole("link", { name: "回到對戰頁" })).toBeTruthy();
		expect(screen.getByRole("link", { name: "改用獨立計分板" })).toBeTruthy();
	});
});
