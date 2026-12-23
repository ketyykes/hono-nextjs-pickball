import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { ServeRotationDemo } from "./ServeRotationDemo";

const zh = zhMessages.home.rotation;
const en = enMessages.home.rotation;

const A_WINS = zh.teamWins.replace("{team}", "A");
const B_WINS = zh.teamWins.replace("{team}", "B");

function button(name: string): HTMLButtonElement {
	return screen.getByRole<HTMLButtonElement>("button", { name });
}

function press(...names: string[]): void {
	for (const name of names) fireEvent.click(button(name));
}

function statusText(): string {
	return screen.getByRole("status").textContent ?? "";
}

function courtLabel(): string | null {
	return screen.getByRole("img").getAttribute("aria-label");
}

function player(name: string): SVGGElement {
	return document.querySelector<SVGGElement>(`[data-player="${name}"]`)!;
}

/** 圖上四個人的位置、角色標示與落點區塊 */
function courtState() {
	const entries = ["A1", "A2", "B1", "B2"].map((name) => {
		const [x, y] = /translate\((\d+)px, (\d+)px\)/.exec(player(name).style.transform)!.slice(1).map(Number);
		const role = [zh.serving, zh.receiving].filter((label) => player(name).textContent?.includes(label)).join();
		return [name, [x, y, role]] as const;
	});
	const target = document.querySelector('[data-part="target"]');
	return {
		...Object.fromEntries(entries),
		target: [Number(target?.getAttribute("x")), Number(target?.getAttribute("y"))],
	};
}

describe("雙打發球輪轉互動", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("初始畫面就是 0-0-2 的完整站位", () => {
		render(<ServeRotationDemo />);

		expect(statusText()).toContain("0-0-2");
		expect(statusText()).toContain(zh.start);
		// 讀法放在狀態區外，報讀器才不會每球重讀
		expect(statusText()).not.toContain(zh.intro);
		expect(screen.getByText(zh.intro)).not.toBeNull();

		expect(courtLabel()).toBe("球場站位：A 隊右側 A1、左側 A2；B 隊右側 B1、左側 B2。 A1 發球給 B1。");
		expect(player("A1").style.transform).toBe("translate(230px, 236px)");
		expect(player("A1").textContent).toContain(zh.serving);
		expect(player("B1").style.transform).toBe("translate(90px, 64px)");
		expect(player("B1").textContent).toContain(zh.receiving);
		const target = document.querySelector('[data-part="target"]');
		expect([target?.getAttribute("x"), target?.getAttribute("y")]).toEqual(["20", "10"]);

		const disabledStates = [zh.undo, zh.reset, A_WINS, B_WINS].map((name) =>
			button(name).getAttribute("aria-disabled"),
		);
		expect(disabledStates).toEqual(["true", "true", "false", "false"]);
	});

	it("按下哪隊贏球後更新報分、說明與站位", () => {
		render(<ServeRotationDemo />);
		const status = screen.getByRole("status");

		press(A_WINS);
		expect(statusText()).toContain("1-0-2");
		expect(statusText()).toContain("A1 和 A2 互換左右");
		// B 隊面向另一邊，所以右側畫在畫面左邊
		expect(courtState()).toEqual({
			A1: [90, 236, zh.serving],
			A2: [230, 236, ""],
			B1: [90, 64, ""],
			B2: [230, 64, zh.receiving],
			target: [160, 10],
		});

		press(B_WINS);
		expect(statusText()).toContain("0-1-1");
		expect(statusText()).toContain("B1 先發");
		expect(courtState()).toEqual({
			A1: [90, 236, ""],
			A2: [230, 236, zh.receiving],
			B1: [90, 64, zh.serving],
			B2: [230, 64, ""],
			target: [160, 194],
		});

		press(A_WINS);
		expect(statusText()).toContain("0-1-2");
		expect(statusText()).toContain("第二發球員 B2 從左側發");
		expect(courtLabel()?.endsWith("B2 發球給 A1。")).toBe(true);
		expect(courtState()).toEqual({
			A1: [90, 236, zh.receiving],
			A2: [230, 236, ""],
			B1: [90, 64, ""],
			B2: [230, 64, zh.serving],
			target: [20, 194],
		});
		// 換掉整個元素的話，報讀器不會播報更新
		expect(screen.getByRole("status")).toBe(status);
	});

	it("上一步回到前一個局面，重來回到開局", () => {
		render(<ServeRotationDemo />);
		const initial = statusText();

		press(A_WINS, B_WINS);
		const afterSecondRally = statusText();
		press(A_WINS, zh.undo);
		expect(statusText()).toBe(afterSecondRally);

		press(zh.reset);
		expect(statusText()).toBe(initial);
		expect([zh.undo, zh.reset].map((name) => button(name).getAttribute("aria-disabled"))).toEqual(["true", "true"]);
	});

	it("這局結束後不能再計分，仍可回上一步", () => {
		render(<ServeRotationDemo />);
		press(...Array.from({ length: 11 }, () => A_WINS));

		const finished = statusText();
		expect(finished).toContain(zh.finalCaption);
		expect(finished).toContain("11-0");
		const court = screen.getByRole("img");
		expect(court.textContent).not.toContain(zh.serving);
		expect(court.textContent).not.toContain(zh.receiving);
		expect(court.querySelector('[data-part="target"]')).toBeNull();

		const bWins = button(B_WINS);
		bWins.focus();
		press(B_WINS);
		expect(statusText()).toBe(finished);
		expect(document.activeElement).toBe(bWins);
		expect([bWins.disabled, bWins.getAttribute("aria-disabled")]).toEqual([false, "true"]);

		press(zh.undo);
		expect(statusText()).toContain("10-0-2");
	});

	it("英文語系的畫面文字與無障礙名稱為英文", () => {
		setTestLocale("en");
		const { container } = render(<ServeRotationDemo />);
		const aWins = en.teamWins.replace("{team}", "A");
		const bWins = en.teamWins.replace("{team}", "B");
		expect(courtLabel()).toBe(
			"Court positions: Team A has A1 on the right and A2 on the left; Team B has B1 on the right and B2 on the left. A1 serves to B1.",
		);

		const rounds = [[], [aWins], [bWins], [aWins], [en.reset, ...Array.from({ length: 11 }, () => aWins)]];
		for (const names of rounds) {
			press(...names);
			expect(`${container.textContent} ${courtLabel()}`).not.toMatch(CJK_PATTERN);
		}
		expect(statusText()).toContain(en.finalCaption);
	});

	it("移動過場在減少動態時關閉，列印時整塊隱藏", () => {
		render(<ServeRotationDemo />);

		const players = Array.from(document.querySelectorAll("[data-player]"));
		expect(players).toHaveLength(4);
		for (const element of players) {
			expect(element.classList.contains("transition-transform")).toBe(true);
			expect(element.classList.contains("motion-reduce:transition-none")).toBe(true);
		}
		expect(screen.getByRole("group", { name: zh.title }).getAttribute("data-print")).toBe("hide");
	});
});
