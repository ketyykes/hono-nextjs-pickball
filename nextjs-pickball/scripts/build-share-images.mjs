// 產生分享預覽圖 public/share-preview-<語系>.png（1200×630）。
// 用法：在 nextjs-pickball/ 執行 node scripts/build-share-images.mjs（不需要網路）。
// 產出的 PNG 要 commit，建置流程不會執行這支腳本。文字取自翻譯檔，改文案後重跑即可。
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, "..");
const VIEWPORT = { width: 1200, height: 630 };
// 球的左緣為 810px，文字右緣不得超過這條線
const TEXT_RIGHT_LIMIT = 800;

// 樣式表與 app/fonts.ts 匯入的相同，圖上的字型才會與網站一致
const VARIANTS = [
	{
		locale: "zh-TW",
		lang: "zh-Hant",
		stylesheet: "@fontsource-variable/noto-sans-tc/wght.css",
		family: "Noto Sans TC Variable",
		titlePx: 132,
		subtitlePx: 46,
	},
	{
		locale: "en",
		lang: "en",
		stylesheet: "@fontsource-variable/outfit/wght.css",
		family: "Outfit Variable",
		titlePx: 88,
		subtitlePx: 40,
	},
];

/** 讀出字型套件的樣式表，並把字型檔內嵌成 data URL，頁面才不必連線或讀取本機檔案。 */
async function readInlinedFontCss(stylesheet) {
	const cssUrl = new URL(import.meta.resolve(stylesheet));
	const css = await readFile(cssUrl, "utf-8");
	const files = [...new Set([...css.matchAll(/url\(([^)]+)\)/g)].map((match) => match[1]))];
	const dataUrls = new Map(
		await Promise.all(
			files.map(async (file) => {
				const font = await readFile(fileURLToPath(new URL(file, cssUrl)));
				return [file, `data:font/woff2;base64,${font.toString("base64")}`];
			}),
		),
	);
	return css.replace(/url\(([^)]+)\)/g, (_, file) => `url(${dataUrls.get(file)})`);
}

function pageHtml({ lang, family, titlePx, subtitlePx }, { fontCss, title, subtitle, icon }) {
	return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<style>${fontCss}</style>
<style>
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #0f172a; color: #fff; font-family: "${family}"; }
.court { position: absolute; top: -90px; right: -190px; width: 520px; height: 810px; border: 4px solid rgba(255,255,255,.14); transform: rotate(12deg); }
.court::before { content: ""; position: absolute; inset: 35% 0 auto; border-top: 4px solid rgba(255,255,255,.14); }
.court::after { content: ""; position: absolute; top: 35%; bottom: 0; left: 50%; border-left: 4px solid rgba(255,255,255,.14); }
.ball { position: absolute; top: 175px; right: 110px; width: 280px; height: 280px; }
.text { position: absolute; top: 0; bottom: 0; left: 80px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; }
h1 { font-size: ${titlePx}px; font-weight: 900; line-height: 1.15; white-space: nowrap; }
p { margin-top: 28px; font-size: ${subtitlePx}px; font-weight: 500; line-height: 1.4; color: #a3e635; max-width: 700px; text-wrap: balance; }
</style>
</head>
<body><div class="court"></div><div class="ball">${icon}</div><div class="text"><h1>${title}</h1><p>${subtitle}</p></div></body>
</html>`;
}

const icon = await readFile(path.join(WORKSPACE_ROOT, "public/icon.svg"), "utf-8");
const browser = await chromium.launch();
const outputs = [];
try {
	const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1, offline: true });
	for (const variant of VARIANTS) {
		const messagesPath = path.join(WORKSPACE_ROOT, `messages/${variant.locale}.json`);
		const messages = JSON.parse(await readFile(messagesPath, "utf-8"));
		const title = messages.navbar.brand;
		const subtitle = messages.site.shareImageAlt;
		const fontCss = await readInlinedFontCss(variant.stylesheet);
		await page.setContent(pageHtml(variant, { fontCss, title, subtitle, icon }), { waitUntil: "load" });

		const { missingCharacters, textRight } = await page.evaluate(
			async ({ family, titleText, subtitleText }) => {
				// 字型依字元範圍分成許多檔案，沒有任何檔案涵蓋的字會以系統字型顯示而不丟錯。
				// document.fonts.check() 在這種情況也回傳 true，所以逐字確認有載入的字型
				const missing = [];
				for (const [font, text] of [
					[`900 100px "${family}"`, titleText],
					[`500 40px "${family}"`, subtitleText],
				]) {
					for (const character of new Set(text)) {
						const faces = await document.fonts.load(font, character);
						if (!faces.some((face) => face.status === "loaded")) {
							missing.push(character);
						}
					}
				}
				await document.fonts.ready;
				const rights = [...document.querySelectorAll("h1, p")].map(
					(element) => element.getBoundingClientRect().right,
				);
				return { missingCharacters: missing, textRight: Math.max(...rights) };
			},
			{ family: variant.family, titleText: title, subtitleText: subtitle },
		);
		if (missingCharacters.length > 0) {
			throw new Error(`${variant.family} 沒有載入這些字：${missingCharacters.join("")}`);
		}
		if (textRight > TEXT_RIGHT_LIMIT) {
			throw new Error(`${variant.locale} 的文字會與球重疊（右緣 ${textRight}px）`);
		}

		const file = path.join(WORKSPACE_ROOT, `public/share-preview-${variant.locale}.png`);
		outputs.push({ file, image: await page.screenshot() });
	}
} finally {
	await browser.close();
}

// 兩個語系都通過檢查才寫檔，任一語系失敗時不會只更新其中一張
for (const { file, image } of outputs) {
	await writeFile(file, image);
	console.log(file);
}
