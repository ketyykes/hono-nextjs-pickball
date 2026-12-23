import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cssBlock } from "./compile-globals";

// 路徑以 process.cwd() 為基準，原因見 app/globals.print.test.ts
const TAILWIND_THEME = readFileSync(join(process.cwd(), "node_modules", "tailwindcss", "theme.css"), "utf-8");
// 只取 :root，其他區塊（如 focus-on-dark）會覆寫同名變數
const ROOT_VARIABLES = cssBlock(readFileSync(join(process.cwd(), "app", "globals.css"), "utf-8"), ":root");

const OKLCH_PATTERN = /^oklch\(([\d.]+)(%?) ([\d.]+) ([\d.]+)\)$/;
// 顏色名稱只有小寫英數與連字號；clamp(…) 等任意值不是顏色名稱
const COLOR_NAME_PATTERN = /^[a-z\d-]+$/;
const HEX_PATTERN = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

function toHexChannel(linear: number): string {
	const clamped = Math.min(1, Math.max(0, linear));
	const encoded = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * clamped ** (1 / 2.4) - 0.055;
	return Math.round(encoded * 255)
		.toString(16)
		.padStart(2, "0");
}

/** OKLCH 換算為 sRGB；L 為 0～1，hue 為角度。 */
function oklchToHex(L: number, C: number, hue: number): string {
	const H = (hue * Math.PI) / 180;
	const a = C * Math.cos(H);
	const b = C * Math.sin(H);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const linear = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	];
	return `#${linear.map(toHexChannel).join("")}`;
}

function toHex(value: string): string {
	if (HEX_PATTERN.test(value)) {
		const digits = value.slice(1).toLowerCase();
		return digits.length === 6 ? `#${digits}` : `#${[...digits].map((digit) => digit + digit).join("")}`;
	}
	const oklch = OKLCH_PATTERN.exec(value);
	if (!oklch) throw new Error(`無法換算的顏色 ${value}`);
	const lightness = Number(oklch[1]) / (oklch[2] === "%" ? 100 : 1);
	return oklchToHex(lightness, Number(oklch[3]), Number(oklch[4]));
}

/** 找出顏色的原始值：Tailwind 調色盤優先，其次為 globals.css 的 :root；都沒有則為 null。 */
function findColor(name: string): string | null {
	if (!COLOR_NAME_PATTERN.test(name)) return null;
	for (const [source, property] of [
		[TAILWIND_THEME, `--color-${name}`],
		[ROOT_VARIABLES, `--${name}`],
	]) {
		const match = new RegExp(`^\\s*${property}: ([^;]+);`, "m").exec(source);
		if (match) return match[1];
	}
	return null;
}

/** Tailwind 調色盤（如 "orange-700"）或 globals.css :root（如 "ring"）的顏色，換算成 #rrggbb；找不到就拋錯。 */
export function themeColor(name: string): string {
	const value = findColor(name);
	if (value === null) throw new Error(`找不到顏色 ${name}`);
	return toHex(value);
}

/** 元素自己的 class 中，指定前綴（text、bg、inset-ring）的第一個顏色；沒有則為 null。半透明的顏色無法單獨算對比，直接拋錯。 */
export function classColor(element: Element, prefix: string): string | null {
	for (const className of element.classList) {
		if (!className.startsWith(`${prefix}-`)) continue;
		const [name, alpha] = className.slice(prefix.length + 1).split("/");
		const value = findColor(name);
		if (value === null) continue;
		if (alpha !== undefined) throw new Error(`${className} 是半透明的顏色`);
		return toHex(value);
	}
	return null;
}

/** 往上找第一個有 bg-<顏色> 的元素，都沒有則為 --background。 */
export function effectiveBackground(element: Element): string {
	for (let current: Element | null = element; current; current = current.parentElement) {
		const color = classColor(current, "bg");
		if (color !== null) return color;
	}
	return themeColor("background");
}
