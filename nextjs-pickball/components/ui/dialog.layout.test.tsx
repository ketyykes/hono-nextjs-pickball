import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
} from "./alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

// 對話框、確認框與下拉選單的共用外觀契約：基底 class 是本專案改過的，
// 重跑 shadcn add 會覆寫，由這裡守住。實際版面由 dialog-small-viewport.spec.ts 驗收。

const VIEWPORT_MAX_HEIGHT = "max-h-[calc(100dvh-2rem)]";

function renderDialog(className?: string) {
	render(
		<Dialog open>
			<DialogContent className={className}>
				<DialogTitle>Title</DialogTitle>
				<DialogDescription>Description</DialogDescription>
			</DialogContent>
		</Dialog>,
	);
}

function renderAlertDialog() {
	render(
		<AlertDialog open>
			<AlertDialogContent>
				<AlertDialogTitle>Title</AlertDialogTitle>
				<AlertDialogDescription>Description</AlertDialogDescription>
			</AlertDialogContent>
		</AlertDialog>,
	);
}

function renderSelect() {
	render(
		<Select open value="a">
			<SelectTrigger aria-label="Select">
				<SelectValue />
			</SelectTrigger>
			<SelectContent position="popper">
				<SelectItem value="a">A</SelectItem>
			</SelectContent>
		</Select>,
	);
}

function slot(name: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
	if (element === null) throw new Error(`找不到 data-slot="${name}"`);
	return element;
}

/** class 字串內的 `z-[n]`；沒有時回傳 null */
function layerOf(className: string): number | null {
	const match = /(?:^|\s)z-\[(\d+)\](?:\s|$)/.exec(className);
	return match === null ? null : Number(match[1]);
}

/** 原始碼中固定定位元素的層級：只看同一個字串內同時有 fixed 與 z-[n] 的 class，不會讀到註解 */
function fixedLayersInSource(relativePath: string): number[] {
	const source = readFileSync(join(process.cwd(), relativePath), "utf8");
	return [...source.matchAll(/"([^"\n]*)"/g)]
		.map((match) => match[1])
		.filter((value) => /(?:^|\s)fixed(?:\s|$)/.test(value))
		.map(layerOf)
		.filter((layer) => layer !== null);
}

describe("對話框、確認框與下拉選單的共用外觀", () => {
	it("對話框與確認框都有視窗高度上限並可在框內捲動", () => {
		renderDialog();
		renderAlertDialog();

		for (const element of [
			screen.getByRole("dialog", { hidden: true }),
			screen.getByRole("alertdialog", { hidden: true }),
		]) {
			const classes = [...element.classList];
			expect(classes).toContain(VIEWPORT_MAX_HEIGHT);
			expect(classes).toContain("overflow-y-auto");
		}
	});

	it("對話框、確認框與下拉選單的層級高於導覽列與換發提示", () => {
		renderDialog();
		renderAlertDialog();
		renderSelect();

		const layers = [
			"dialog-overlay",
			"dialog-content",
			"alert-dialog-overlay",
			"alert-dialog-content",
			"select-content",
		].map((name) => layerOf(slot(name).className));
		expect(layers).not.toContain(null);
		expect(new Set(layers).size).toBe(1);

		for (const file of ["components/layout/SiteNavbar.tsx", "components/scoreboard/Scoreboard.tsx"]) {
			const fixedLayers = fixedLayersInSource(file);
			expect(fixedLayers, `${file} 應恰有一個以 z-[n] 固定定位的元素`).toHaveLength(1);
			expect(layers[0]).toBeGreaterThan(fixedLayers[0]);
		}
	});

	it("對話框關閉鈕的點擊範圍至少 44px", () => {
		renderDialog();

		// 圖示 16px，四邊各外擴 14px，合計 44px；圖示大小與位置不變
		const classes = [...slot("dialog-close").classList];
		expect(classes).toEqual(
			expect.arrayContaining([
				"after:absolute",
				"after:-inset-3.5",
				"top-4",
				"right-4",
				"[&_svg:not([class*='size-'])]:size-4",
			]),
		);
	});

	it("自訂高度上限的對話框維持自己的設定", () => {
		renderDialog("flex max-h-[90dvh] flex-col");

		const classes = [...screen.getByRole("dialog").classList];
		expect(classes).toContain("max-h-[90dvh]");
		expect(classes).toContain("flex");
		expect(classes).not.toContain(VIEWPORT_MAX_HEIGHT);
		expect(classes).not.toContain("grid");
	});
});
