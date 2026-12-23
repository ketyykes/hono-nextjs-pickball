import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { preload } = vi.hoisted(() => ({ preload: vi.fn() }));
vi.mock("react-dom", async (importOriginal) => ({
	...(await importOriginal<typeof import("react-dom")>()),
	preload,
}));

const WEB_ROOT = process.cwd();
const APP_DIR = join(WEB_ROOT, "app");
const SOURCE_DIRS = ["app", "components", "hooks", "i18n", "lib"];
const LATIN_RANGE_START = "U+0000-00FF";
const requireFromWeb = createRequire(join(WEB_ROOT, "package.json"));

interface FontFace {
	family: string;
	weight: string;
	display: string;
	file: string;
	unicodeRange: string;
	descriptors: Map<string, string>;
}

/** 讀出 @font-face 的各項描述；單元測試不經打包，直接解析樣式表文字。 */
function parseFontFaces(css: string): FontFace[] {
	return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
		const descriptors = new Map(
			body
				.split(";")
				.filter((line) => line.includes(":"))
				.map((line) => {
					const separator = line.indexOf(":");
					return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()] as const;
				}),
		);
		return {
			family: (descriptors.get("font-family") ?? "").replace(/["']/g, ""),
			weight: descriptors.get("font-weight") ?? "",
			display: descriptors.get("font-display") ?? "",
			file: /url\(([^)]+)\)/.exec(descriptors.get("src") ?? "")?.[1] ?? "",
			unicodeRange: descriptors.get("unicode-range") ?? "",
			descriptors,
		};
	});
}

/** fonts.ts 從套件匯入的樣式表所宣告的 @font-face。 */
function readPackageFontFaces(): FontFace[] {
	const source = readFileSync(join(APP_DIR, "fonts.ts"), "utf-8");
	return [...source.matchAll(/^import "(@[^"]+\.css)";$/gm)].flatMap(([, specifier]) =>
		parseFontFaces(readFileSync(requireFromWeb.resolve(specifier), "utf-8")),
	);
}

function readFontsCss(): string {
	return readFileSync(join(APP_DIR, "fonts.css"), "utf-8");
}

describe("字型載入設定", () => {
	beforeEach(() => {
		preload.mockClear();
	});

	it("前端程式碼不從 Google 載入字型", () => {
		const offending = SOURCE_DIRS.flatMap((dir) =>
			readdirSync(join(WEB_ROOT, dir), { recursive: true, encoding: "utf-8" })
				.filter((file) => /\.(ts|tsx|css)$/.test(file) && !/\.test\.tsx?$/.test(file))
				.map((file) => join(dir, file)),
		).filter((file) =>
			/next\/font\/google|fonts\.(googleapis|gstatic)\.com/.test(readFileSync(join(WEB_ROOT, file), "utf-8")),
		);
		expect(offending).toEqual([]);
	});

	it("中文字型以單一可變字重載入", () => {
		const faces = readPackageFontFaces().filter((face) => face.family === "Noto Sans TC Variable");
		expect(faces.length).toBeGreaterThan(0);
		expect(new Set(faces.map((face) => face.file)).size).toBe(faces.length);
		expect([...new Set(faces.map((face) => face.weight))]).toEqual(["100 900"]);
	});

	it("三套字型的 CSS 變數名稱、字集與顯示方式不變", () => {
		// 少了這行匯入或變數不在 :root，<html> 就沒有這三個變數，全站會失去網頁字型
		expect(readFileSync(join(APP_DIR, "fonts.ts"), "utf-8")).toMatch(/^import "\.\/fonts\.css";$/m);
		const rootBlock = /:root\s*\{([^}]*)\}/.exec(readFontsCss())?.[1] ?? "";
		const variables = [...rootBlock.matchAll(/(--font-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]);
		expect(Object.fromEntries(variables)).toEqual({
			"--font-noto-sans-tc": '"Noto Sans TC Variable", "Noto Sans TC Fallback"',
			"--font-bebas-neue": '"Bebas Neue", "Bebas Neue Fallback"',
			"--font-outfit": '"Outfit Variable", "Outfit Fallback"',
		});

		const faces = readPackageFontFaces();
		expect([...new Set(faces.map((face) => face.display))]).toEqual(["swap"]);
		// 家族名稱由套件決定，升級後改名會讓變數指向不存在的字型
		const latinFamilies = faces
			.filter((face) => face.unicodeRange.startsWith(LATIN_RANGE_START))
			.map((face) => face.family);
		expect(latinFamilies.sort()).toEqual(["Bebas Neue", "Noto Sans TC Variable", "Outfit Variable"]);
	});

	it("後備字型以 Arial 調整成網頁字型的度量", () => {
		const adjustments = parseFontFaces(readFontsCss()).map(({ family, descriptors }) => [
			family,
			...["src", "ascent-override", "descent-override", "line-gap-override", "size-adjust"].map((name) =>
				descriptors.get(name),
			),
		]);
		expect(adjustments).toEqual([
			["Noto Sans TC Fallback", 'local("Arial")', "110.73%", "27.49%", "0%", "104.76%"],
			["Bebas Neue Fallback", 'local("Arial")', "117.32%", "39.11%", "0%", "76.72%"],
			["Outfit Fallback", 'local("Arial")', "100.18%", "26.05%", "0%", "99.82%"],
		]);
	});

	it("預先載入三套字型宣告的拉丁字集檔案", async () => {
		const { preloadFonts } = await import("./fonts");
		preloadFonts();

		const latinFiles = readPackageFontFaces()
			.filter((face) => face.unicodeRange.startsWith(LATIN_RANGE_START))
			.map((face) => basename(face.file));
		expect(preload.mock.calls.map(([href]) => basename(href))).toEqual(latinFiles);
		expect(latinFiles).toHaveLength(3);
		for (const [, options] of preload.mock.calls) {
			expect(options).toEqual({ as: "font", type: "font/woff2", crossOrigin: "anonymous" });
		}
	});
});
