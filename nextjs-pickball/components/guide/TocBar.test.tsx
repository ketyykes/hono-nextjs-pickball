import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("@/hooks/useScrolledPast", () => ({
	useScrolledPast: vi.fn(),
}));

vi.mock("@/hooks/useScrollSpy", () => ({
	useScrollSpy: vi.fn(),
}));

const reducedMotion = vi.hoisted(() => ({ current: false }));
vi.mock("@/hooks/useReducedMotion", () => ({
	useReducedMotion: () => reducedMotion.current,
}));

import { TocBar } from "./TocBar";

async function setScrolledPast(value: boolean) {
	const { useScrolledPast } = await import("@/hooks/useScrolledPast");
	(
		useScrolledPast as unknown as { mockReturnValue: (v: boolean) => void }
	).mockReturnValue(value);
}

async function setActiveSection(id: string | null) {
	const { useScrollSpy } = await import("@/hooks/useScrollSpy");
	(
		useScrollSpy as unknown as { mockReturnValue: (v: string | null) => void }
	).mockReturnValue(id);
}

function tocRoot(container: HTMLElement): HTMLElement {
	const nav = container.querySelector("nav");
	if (!nav) throw new Error("TocBar 未渲染 nav 根元素");
	return nav as HTMLElement;
}

describe("TocBar", () => {
	beforeEach(async () => {
		await setActiveSection(null);
	});

	it("TocBar 在 Hero 範圍內為透明底且不帶 shadow", async () => {
		await setScrolledPast(false);

		const { container } = render(<TocBar />);
		const className = tocRoot(container).className;

		expect(className).toContain("bg-slate-900/30");
		expect(className).toContain("backdrop-blur-sm");
		expect(className).not.toMatch(/shadow-/);
	});

	it("TocBar 在捲離 Hero 後為白底加 shadow-sm", async () => {
		await setScrolledPast(true);

		const { container } = render(<TocBar />);
		const className = tocRoot(container).className;

		expect(className).toContain("bg-background/90");
		expect(className).toContain("shadow-sm");
		expect(className).toContain("backdrop-blur-md");
	});

	it("目錄列有自己的名稱，讀屏分得出它與網站導覽列", async () => {
		await setScrolledPast(false);
		render(<TocBar />);
		expect(screen.getByRole("navigation", { name: "目錄" }).tagName).toBe("NAV");
	});

	it("TOC link 在對應 section 進入視窗時高亮", async () => {
		await setScrolledPast(false);
		await setActiveSection("kitchen");

		render(<TocBar />);
		const activeLink = screen.getByRole("link", { name: "廚房" });
		const inactiveLink = screen.getByRole("link", { name: "場地" });

		expect(activeLink.className).toContain("border-b-lime-400");
		expect(inactiveLink.className).toContain("border-transparent");
		// 高亮只有顏色，讀屏要靠 aria-current 才知道目前在哪一段
		expect(activeLink.getAttribute("aria-current")).toBe("location");
		expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
	});

	describe("跟著目前的段落捲動", () => {
		const scrollTo = vi.fn();
		let scrollLeft = 0;

		beforeEach(async () => {
			await setScrolledPast(true);
			reducedMotion.current = false;
			scrollLeft = 50;
			// 目錄列寬 300、已捲動 50；目前段落的連結在右側畫面外，寬 100
			vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
				return this.tagName === "A" ? new DOMRect(700, 0, 100, 48) : new DOMRect(0, 0, 300, 48);
			});
			vi.spyOn(HTMLElement.prototype, "scrollLeft", "get").mockImplementation(() => scrollLeft);
			vi.spyOn(HTMLElement.prototype, "scrollTo").mockImplementation(scrollTo);
		});

		afterEach(() => {
			cleanup();
			vi.restoreAllMocks();
			scrollTo.mockClear();
		});

		it("目前段落改變時，把它的連結捲到目錄列中間", async () => {
			const { rerender } = render(<TocBar />);
			scrollTo.mockClear();


			await setActiveSection("kitchen");
			rerender(<TocBar />);
			// 連結中心 750 加上已捲動的 50，減去目錄列的一半 150
			expect(scrollTo.mock.calls).toEqual([[{ left: 650, behavior: "smooth" }]]);

			rerender(<TocBar />);
			expect(scrollTo).toHaveBeenCalledTimes(1);
		});

		it("回到首屏時捲回開頭", async () => {
			await setActiveSection("kitchen");
			const { rerender } = render(<TocBar />);
			scrollTo.mockClear();
			await setActiveSection(null);
			rerender(<TocBar />);
			expect(scrollTo.mock.calls).toEqual([[{ left: 0, behavior: "instant" }]]);
		});

		it("平滑捲動還沒離開開頭就回到首屏時，也要取消捲動", async () => {
			scrollLeft = 0;
			await setActiveSection("kitchen");
			const { rerender } = render(<TocBar />);
			scrollTo.mockClear();
			// 捲動已開始但位置還是 0，不取消的話會繼續捲到廚房
			await setActiveSection(null);
			rerender(<TocBar />);
			expect(scrollTo.mock.calls).toEqual([[{ left: 0, behavior: "instant" }]]);
		});

		it("使用者要求減少動態時直接到位", async () => {
			reducedMotion.current = true;
			await setActiveSection("kitchen");
			render(<TocBar />);
			expect(scrollTo.mock.calls).toEqual([[{ left: 650, behavior: "instant" }]]);
		});
	});
});
