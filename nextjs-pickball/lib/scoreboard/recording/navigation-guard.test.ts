import { describe, it, expect } from "vitest";
import { shouldConfirmLeave, type LeaveClick } from "./navigation-guard";

const baseClick: LeaveClick = {
	button: 0,
	ctrlKey: false,
	metaKey: false,
	shiftKey: false,
	altKey: false,
	href: "/matchmaker",
	target: null,
	download: false,
};

describe("shouldConfirmLeave", () => {
	it("站內不同頁面的連結需要確認", () => {
		const current = "http://localhost:3005/scoreboard?match=m1";

		expect(shouldConfirmLeave(baseClick, current)).toBe(true);
		expect(shouldConfirmLeave({ ...baseClick, href: "https://example.com/" }, current)).toBe(true);
		// 同一頁但 query 不同（換場次）也算離開
		expect(shouldConfirmLeave({ ...baseClick, href: "/scoreboard?match=m2" }, current)).toBe(true);
	});

	it("新分頁、下載、按住修飾鍵或只改錨點的連結不攔截", () => {
		const current = "http://localhost:3005/scoreboard";

		expect(shouldConfirmLeave({ ...baseClick, target: "_blank" }, current)).toBe(false);
		expect(shouldConfirmLeave({ ...baseClick, download: true }, current)).toBe(false);
		expect(shouldConfirmLeave({ ...baseClick, metaKey: true }, current)).toBe(false);
		expect(shouldConfirmLeave({ ...baseClick, ctrlKey: true }, current)).toBe(false);
		expect(shouldConfirmLeave({ ...baseClick, shiftKey: true }, current)).toBe(false);
		expect(shouldConfirmLeave({ ...baseClick, altKey: true }, current)).toBe(false);
		expect(shouldConfirmLeave({ ...baseClick, button: 1 }, current)).toBe(false);
		expect(shouldConfirmLeave({ ...baseClick, href: "#top" }, current)).toBe(false);
		// 網址與目前頁面相同、只多了錨點
		expect(shouldConfirmLeave({ ...baseClick, href: "/scoreboard#top" }, current)).toBe(false);
		// mailto 等非網頁連結不會離開頁面
		expect(shouldConfirmLeave({ ...baseClick, href: "mailto:a@example.com" }, current)).toBe(false);
		// 無法解析的網址不攔截，避免卡住使用者
		expect(shouldConfirmLeave({ ...baseClick, href: "http://[" }, current)).toBe(false);
	});
});
