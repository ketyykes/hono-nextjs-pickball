import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/matchmaker/colors";
import { themeColor } from "@/tests/helpers/theme-colors";
import { KITCHEN_BAND, kitchenFlashOpacity } from "./stages/kitchenScene";

// 路徑以 process.cwd() 為基準，原因見 app/globals.print.test.ts
const TOUR_DIR = join(process.cwd(), "components", "tour");
const MIN_ALPHA = 0.5;

const blend = (top: string, bottom: string, alpha: number) =>
	`#${[1, 3, 5]
		.map((start) => {
			const channel = (hex: string) => Number.parseInt(hex.slice(start, start + 2), 16);
			return Math.round(channel(top) * alpha + channel(bottom) * (1 - alpha))
				.toString(16)
				.padStart(2, "0");
		})
		.join("")}`;

describe("互動體驗的文字對比", () => {
	it("白色文字的不透明度至少 50%", () => {
		const files = readdirSync(TOUR_DIR, { recursive: true, encoding: "utf-8" }).filter(
			(file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"),
		);
		const alphas = files.flatMap((file) => {
			const source = readFileSync(join(TOUR_DIR, file), "utf-8");
			return [
				// 任意值（text-white/[…]）換算成 NaN，會被下面當成不合格
				...Array.from(source.matchAll(/(?:text|fill)-white\/([^\s"'`]+)/g), ([match, alpha]) => ({ file, match, alpha: Number(alpha) / 100 })),
				...Array.from(source.matchAll(/<(?:motion\.)?text\b[^>]*?fill="rgba\(255,\s*255,\s*255,\s*([\d.]+)\)"/g), ([, alpha]) => ({
					file,
					match: "<text>",
					alpha: Number(alpha),
				})),
			];
		});
		expect(alphas.length).toBeGreaterThan(5);
		expect(alphas.filter(({ alpha }) => !(alpha >= MIN_ALPHA))).toEqual([]);
		expect(contrastRatio(blend("#ffffff", themeColor("slate-900"), MIN_ALPHA), themeColor("slate-900"))).toBeGreaterThanOrEqual(4.5);
	});

	it("廚房色帶上的文字對警戒紅至少 4.5:1", () => {
		const { base, baseOpacity, alert, alertOpacity, label, notBounced } = KITCHEN_BAND;
		const floor = blend(base, themeColor("slate-900"), baseOpacity);
		for (let progress = 0.5; progress <= 1; progress += 0.01) {
			// 警戒紅的不透明度隨動畫進度變化
			const band = blend(alert, floor, alertOpacity * kitchenFlashOpacity(progress));
			for (const color of [label, notBounced]) {
				expect(contrastRatio(color, band), `${color}，進度 ${progress.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
			}
		}
	});
});
