// 本站用字的字型要收哪些字。產生腳本與單元測試共用，兩邊的定義才會一致。
// 由 Node 直接執行，不能使用路徑別名；E2E 以 CommonJS 轉譯，也不能使用 import.meta。
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

/** 腳本、單元測試與 E2E 都在 nextjs-pickball/ 執行 */
const WEB_ROOT = process.cwd();

/** 語言切換鈕上的中文，也會出現在英文頁。 */
export const LOCALE_NAME_CHARS = "繁體中文";
/** 寫在程式裡、不在翻譯檔的符號：每日挑戰結果的方塊 */
const SYMBOLS_IN_CODE = "■□";

export interface FontFaceRange {
	file: string;
	codePoints: Set<number>;
}

/** 讀出樣式表每條 @font-face 的檔名與 unicode-range。 */
export function parseFontFaceRanges(css: string): FontFaceRange[] {
	return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
		const codePoints = new Set<number>();
		const ranges = /unicode-range:\s*([^;]+);/.exec(body)?.[1] ?? "";
		for (const [, start, end = start] of ranges.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)) {
			for (let code = Number.parseInt(start, 16); code <= Number.parseInt(end, 16); code++) codePoints.add(code);
		}
		return { file: path.basename(/url\(["']?([^"')]+)/.exec(body)?.[1] ?? ""), codePoints };
	});
}

function collectStrings(value: unknown): string {
	if (typeof value === "string") return value;
	return typeof value === "object" && value !== null ? Object.values(value).map(collectStrings).join("") : "";
}

/** 某語系畫面會用到的文字：翻譯檔與資料檔（不含註解）。英文資料放在 `*.en.ts`。 */
function readSiteText(locale: "zh-TW" | "en"): string {
	const messages: unknown = JSON.parse(readFileSync(path.join(WEB_ROOT, `messages/${locale}.json`), "utf-8"));
	const dataDir = path.join(WEB_ROOT, "data");
	const dataText = readdirSync(dataDir, { recursive: true, encoding: "utf-8" })
		.filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
		.filter((file) => locale === "zh-TW" || file.endsWith(".en.ts"))
		.map((file) => readFileSync(path.join(dataDir, file), "utf-8").replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, ""));
	return [collectStrings(messages), ...dataText].join("");
}

/** 國旗由兩個區域指示符組成。套件的分片宣告了它們卻沒有字形，由系統字型顯示。 */
const isRegionalIndicator = (code: number) => code >= 0x1f1e6 && code <= 0x1f1ff;

/**
 * 兩個字型檔各要收的字，依碼位排序，彼此不重疊。只收套件的中文分片有的字：
 * 拉丁字集已有預先載入的檔案。
 * - shared：語言名稱與英文頁也會用到的符號（例如箭頭）。獨立成小檔，英文頁才不必下載整份中文字型。
 * - site：其餘中文版用得到的字。
 */
export function collectSiteCodePoints(): { shared: number[]; site: number[] } {
	const packageCss = createRequire(path.join(WEB_ROOT, "package.json")).resolve("@fontsource-variable/noto-sans-tc/wght.css");
	const latin = new Set<number>();
	const cjk = new Set<number>();
	for (const { file, codePoints } of parseFontFaceRanges(readFileSync(packageCss, "utf-8"))) {
		// 中文分片的檔名以數字編號，其餘為 latin 等拉丁字集
		const target = /-\d+-wght-/.test(file) ? cjk : latin;
		for (const code of codePoints) target.add(code);
	}
	const select = (text: string) =>
		new Set([...text].map((char) => char.codePointAt(0)!).filter((code) => cjk.has(code) && !latin.has(code) && !isRegionalIndicator(code)));
	const ascending = (a: number, b: number) => a - b;

	const shared = select(LOCALE_NAME_CHARS + readSiteText("en"));
	const site = select(SYMBOLS_IN_CODE + readSiteText("zh-TW"));
	return {
		shared: [...shared].sort(ascending),
		site: [...site].filter((code) => !shared.has(code)).sort(ascending),
	};
}
