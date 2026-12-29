import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALE_NATIVE_NAMES } from "@/i18n/locale-names";
import { collectSiteCodePoints, LOCALE_NAME_CHARS, parseFontFaceRanges } from "@/scripts/site-font-chars";

const APP_DIR = join(process.cwd(), "app");
const SITE_FONTS_DIR = join(APP_DIR, "site-fonts");
/** 新文案帶來的少數新字由套件分片補上，不必每次重做；超過這個數量才需要。 */
const MAX_MISSING = 30;
const readSiteCss = () => readFileSync(join(SITE_FONTS_DIR, "site-fonts.css"), "utf-8");
const toText = (codes: Iterable<number>) => String.fromCodePoint(...codes);

describe("本站用字的字型", () => {
	it("宣告在套件分片之後，家族、字重與顯示方式相同", () => {
		// 範圍重疊時瀏覽器取後宣告的那一條，順序反了就會照舊下載套件分片
		const imports = [...readFileSync(join(APP_DIR, "fonts.ts"), "utf-8").matchAll(/^import "([^"]+\.css)";$/gm)].map(
			([, specifier]) => specifier,
		);
		expect(imports.indexOf("./site-fonts/site-fonts.css")).toBeGreaterThan(
			imports.indexOf("@fontsource-variable/noto-sans-tc/wght.css"),
		);

		const css = readSiteCss();
		for (const [descriptor, value] of [
			["font-family", '"Noto Sans TC Variable"'],
			["font-weight", "100 900"],
			["font-style", "normal"],
			["font-display", "swap"],
		]) {
			expect([...css.matchAll(new RegExp(`${descriptor}: ([^;]+);`, "g"))].map(([, found]) => found)).toEqual([
				value,
				value,
			]);
		}
	});

	it("語言名稱獨立一檔，與本站用字不重疊", () => {
		expect(LOCALE_NAME_CHARS).toBe(LOCALE_NATIVE_NAMES["zh-TW"]);
		const [site, localeName] = parseFontFaceRanges(readSiteCss());
		expect(toText([...localeName.codePoints].sort((a, b) => a - b))).toBe(
			toText([...LOCALE_NAME_CHARS].map((char) => char.codePointAt(0)!).sort((a, b) => a - b)),
		);
		expect([...localeName.codePoints].filter((code) => site.codePoints.has(code))).toEqual([]);
		// 英文頁只需要語言名稱，這個檔必須很小
		expect(statSync(join(SITE_FONTS_DIR, localeName.file)).size).toBeLessThan(5 * 1024);
	});

	it("涵蓋中文版幾乎所有的字", () => {
		const [site] = parseFontFaceRanges(readSiteCss());
		const missing = collectSiteCodePoints().filter((code) => !site.codePoints.has(code));
		expect(
			missing.length,
			`缺 ${toText(missing)}；在 nextjs-pickball/ 執行 node scripts/build-site-fonts.mjs 重新產生`,
		).toBeLessThanOrEqual(MAX_MISSING);
		// 比任何一頁原本下載的分片總量都小才有意義
		expect(statSync(join(SITE_FONTS_DIR, site.file)).size).toBeLessThan(420 * 1024);
	});
});
