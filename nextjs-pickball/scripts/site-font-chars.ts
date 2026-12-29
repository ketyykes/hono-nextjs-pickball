// 本站用字的字型要收哪些字。產生腳本與單元測試共用，兩邊的定義才會一致。
// 由 Node 直接執行，不能使用路徑別名。
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const WEB_ROOT = path.resolve(import.meta.dirname, "..");

/** 語言切換鈕上的中文。獨立成一個小檔，英文頁才不必為這四個字下載整份中文字型。 */
export const LOCALE_NAME_CHARS = "繁體中文";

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

/** 中文版畫面會用到的文字：翻譯檔與資料檔（不含註解）。 */
function readSiteText(): string {
	const messages: unknown = JSON.parse(readFileSync(path.join(WEB_ROOT, "messages/zh-TW.json"), "utf-8"));
	const dataDir = path.join(WEB_ROOT, "data");
	const dataText = readdirSync(dataDir, { recursive: true, encoding: "utf-8" })
		.filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
		.map((file) => readFileSync(path.join(dataDir, file), "utf-8").replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, ""));
	return [collectStrings(messages), ...dataText].join("");
}

/**
 * 本站用字，依碼位排序。只收套件的中文分片有的字：
 * 拉丁字集已有預先載入的檔案，字型沒有的符號（例如旗幟）交給系統字型。
 */
export function collectSiteCodePoints(): number[] {
	const packageCss = createRequire(path.join(WEB_ROOT, "package.json")).resolve("@fontsource-variable/noto-sans-tc/wght.css");
	const latin = new Set<number>();
	const cjk = new Set<number>();
	for (const { file, codePoints } of parseFontFaceRanges(readFileSync(packageCss, "utf-8"))) {
		// 中文分片的檔名以數字編號，其餘為 latin 等拉丁字集
		const target = /-\d+-wght-/.test(file) ? cjk : latin;
		for (const code of codePoints) target.add(code);
	}
	const used = new Set([...readSiteText()].map((char) => char.codePointAt(0)!));
	return [...used]
		.filter((code) => cjk.has(code) && !latin.has(code) && !LOCALE_NAME_CHARS.includes(String.fromCodePoint(code)))
		.sort((a, b) => a - b);
}
