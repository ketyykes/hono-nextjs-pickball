// 產生本站用字的中文字型 app/site-fonts/*.woff2 與宣告它們的 site-fonts.css。
// 用法：在 nextjs-pickball/ 執行 node scripts/build-site-fonts.mjs [已下載的 NotoSansTC[wght].ttf]；沒給檔案時由 GitHub 下載（約 12 MB）。
// 產出要 commit，建置流程不會執行這支腳本；app/site-fonts/site-fonts.test.ts 提示缺字太多，或升級 @fontsource-variable/noto-sans-tc 時重跑。
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import subsetFont from "subset-font";
import { collectSiteCodePoints, LOCALE_NAME_CHARS } from "./site-font-chars.ts";

// 與套件同一版（2.004-H2），字形與度量相同，換檔不會改變版面。升級套件時要一起換。
const SOURCE_URL =
	"https://raw.githubusercontent.com/google/fonts/3be1884c48c3e45b52ecc725676a08f87776373e/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf";
const SOURCE_SHA256 = "864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f";
const OUTPUT_DIR = path.resolve(import.meta.dirname, "../app/site-fonts");
// 只留套件分片有的排版特性；多留 halt 等特性，Chromium 會壓縮相鄰的全形標點，斷行就會改變
const KEEP_FEATURES = ["kern", "locl"];

async function readSource(localFile) {
	let source;
	if (localFile) {
		source = await readFile(localFile);
	} else {
		const response = await fetch(SOURCE_URL);
		if (!response.ok) throw new Error(`下載字型失敗：${response.status}`);
		source = Buffer.from(await response.arrayBuffer());
	}
	const digest = createHash("sha256").update(source).digest("hex");
	if (digest !== SOURCE_SHA256) throw new Error(`字型檔與預期的版本不同：${digest}`);
	return source;
}

/** 把排序過的碼位併成 unicode-range 的寫法。 */
function toUnicodeRange(codePoints) {
	const hex = (code) => code.toString(16).toUpperCase();
	const ranges = [];
	for (const code of codePoints) {
		const last = ranges.at(-1);
		if (last && last[1] === code - 1) last[1] = code;
		else ranges.push([code, code]);
	}
	return ranges.map(([start, end]) => (start === end ? `U+${hex(start)}` : `U+${hex(start)}-${hex(end)}`)).join(", ");
}

const source = await readSource(process.argv[2]);
const localeNameCodes = [...LOCALE_NAME_CHARS].map((char) => char.codePointAt(0)).sort((a, b) => a - b);
await mkdir(OUTPUT_DIR, { recursive: true });

const rules = [];
for (const [file, codePoints] of [
	["noto-sans-tc-site.woff2", collectSiteCodePoints()],
	["noto-sans-tc-locale-name.woff2", localeNameCodes],
]) {
	const font = await subsetFont(source, String.fromCodePoint(...codePoints), {
		targetFormat: "woff2",
		keepFeatures: KEEP_FEATURES,
	});
	await writeFile(path.join(OUTPUT_DIR, file), font);
	rules.push(`@font-face {
  font-family: "Noto Sans TC Variable";
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url(./${file}) format("woff2-variations");
  unicode-range: ${toUnicodeRange(codePoints)};
}
`);
	console.log(`${file}：${codePoints.length} 字，${Math.round(font.length / 1024)} KB`);
}

await writeFile(
	path.join(OUTPUT_DIR, "site-fonts.css"),
	`/* 由 scripts/build-site-fonts.mjs 產生，不要手改。家族名稱與套件相同，宣告在套件之後，範圍重疊時以這裡為準。 */\n${rules.join("\n")}`,
);
