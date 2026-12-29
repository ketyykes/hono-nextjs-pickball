// 產生分享預覽圖（1200×630）：全站的 public/share-preview-<語系>.png，與各頁自己的 public/share/<頁面>-<語系>.jpg。
// 用法：在 nextjs-pickball/ 執行 node scripts/build-share-images.mjs（不需要網路）。
// 產出的圖片要 commit，建置流程不會執行這支腳本。文字取自翻譯檔，改文案後重跑即可。
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { SHARE_PAGES, shareImageFile, shareImageText } from "../i18n/share-images.ts";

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
		pageTitlePx: 116,
	},
	{
		locale: "en",
		lang: "en",
		stylesheet: "@fontsource-variable/outfit/wght.css",
		family: "Outfit Variable",
		titlePx: 88,
		subtitlePx: 40,
		pageTitlePx: 96,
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

const escapeHtml = (text) =>
	text.replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character]);

/** 帶連字號的英文字不拆開換行，例如 round-robin。 */
const keepHyphenated = (html) => html.replace(/[A-Za-z]+-[A-Za-z]+/g, (word) => `<span style="white-space:nowrap">${word}</span>`);

/** 中文裡的空格只出現在數字前後，換成不換行的空格，數字才不會和單位分開。 */
const keepNumbers = (html) => html.replaceAll(" ", "&nbsp;");

/** 各頁的圖：標題可折成兩行，左下角是站名。 */
function sharePageHtml({ lang, family, pageTitlePx, subtitlePx }, { fontCss, icon, background, text }) {
	const eyebrow = text.eyebrow ? `<p class="eyebrow">${escapeHtml(text.eyebrow)}</p>` : "";
	const base = pageHtml(
		{ lang, family, titlePx: pageTitlePx, subtitlePx },
		{ fontCss, icon, title: keepHyphenated(escapeHtml(text.title)), subtitle: lang === "en" ? escapeHtml(text.subtitle) : keepNumbers(escapeHtml(text.subtitle)) },
	);
	const extraCss = `h1, p { word-break: keep-all; }
h1 { max-width: 700px; white-space: normal; text-wrap: balance; }
.text { padding-bottom: 60px; }
.brand { position: absolute; left: 80px; bottom: 56px; font-size: 32px; font-weight: 700; color: rgba(255,255,255,.75); }
.eyebrow { margin: 0 0 16px; font-size: 36px; font-weight: 700; color: rgba(255,255,255,.85); }
${background ? `body { background: ${background}; }` : ""}`;
	// 以函式取代，文字裡的 $ 才不會被當成樣式
	return base
		.replace("</style>\n</head>\n<body>", () => `${extraCss}\n</style>\n</head>\n<body><div class="brand">${escapeHtml(text.brand)}</div>`)
		.replace("<h1>", () => `${eyebrow}<h1>`);
}

/**
 * 在頁面內執行：回傳沒有字型涵蓋的字。
 * 字型依字元範圍分成許多檔案，沒有任何檔案涵蓋的字會以系統字型顯示而不丟錯。
 * document.fonts.check() 在這種情況也回傳 true，所以逐字確認有載入的字型。
 */
async function findMissingCharacters(texts) {
	const missing = [];
	for (const [font, text] of texts) {
		for (const character of new Set(text)) {
			const faces = await document.fonts.load(font, character);
			if (!faces.some((face) => face.status === "loaded")) missing.push(character);
		}
	}
	await document.fonts.ready;
	return missing;
}

const icon = await readFile(path.join(WORKSPACE_ROOT, "public/icon.svg"), "utf-8");
const browser = await chromium.launch();
const outputs = [];
// 記下圖上的文字，單元測試才能發現文案改了而圖沒有重做
const renderedText = {};
try {
	const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1, offline: true });
	for (const variant of VARIANTS) {
		const messagesPath = path.join(WORKSPACE_ROOT, `messages/${variant.locale}.json`);
		const messages = JSON.parse(await readFile(messagesPath, "utf-8"));
		const title = messages.navbar.brand;
		const subtitle = messages.site.shareImageAlt;
		const fontCss = await readInlinedFontCss(variant.stylesheet);
		await page.setContent(pageHtml(variant, { fontCss, title, subtitle, icon }), { waitUntil: "load" });

		const missingCharacters = await page.evaluate(findMissingCharacters, [
			[`900 100px "${variant.family}"`, title],
			[`500 40px "${variant.family}"`, subtitle],
		]);
		const textRight = await page.evaluate(() =>
			Math.max(...[...document.querySelectorAll("h1, p")].map((element) => element.getBoundingClientRect().right)),
		);
		if (missingCharacters.length > 0) {
			throw new Error(`${variant.family} 沒有載入這些字：${missingCharacters.join("")}`);
		}
		if (textRight > TEXT_RIGHT_LIMIT) {
			throw new Error(`${variant.locale} 的文字會與球重疊（右緣 ${textRight}px）`);
		}

		const file = path.join(WORKSPACE_ROOT, `public/share-preview-${variant.locale}.png`);
		outputs.push({ file, image: await page.screenshot() });

		for (const sharePage of Object.values(SHARE_PAGES)) {
			const text = shareImageText(messages, sharePage);
			await page.setContent(sharePageHtml(variant, { fontCss, icon, background: sharePage.background, text }), { waitUntil: "load" });
			const problem = await page.evaluate(async ({ textRightLimit, isChinese }) => {
				const [heading, paragraph, brand] = ["h1", "h1 + p", ".brand"].map((selector) => document.querySelector(selector));
				await document.fonts.ready;
				const box = (element) => element.getBoundingClientRect();
				const initialSize = Number.parseFloat(getComputedStyle(heading).fontSize);
				/** 由原本的字級逐步縮小到指定行數以內；縮到下限仍放不下時還原並回傳 false。 */
				const fitLines = (lines, minSize) => {
					for (let size = initialSize; size >= minSize; size -= 4) {
						heading.style.fontSize = `${size}px`;
						if (box(heading).height <= size * 1.15 * lines + 1 && heading.scrollWidth <= heading.clientWidth) return true;
					}
					heading.style.fontSize = `${initialSize}px`;
					return false;
				};
				// 中文折行會斷在詞的中間，寧可縮小一點放在同一行
				if (!(isChinese && fitLines(1, 80)) && !fitLines(2, 60)) return "標題放不下";
				// 說明只在標點與空格換行，一句太長時縮小字級，句號才不會單獨掉到下一行
				for (let size = Number.parseFloat(getComputedStyle(paragraph).fontSize); paragraph.scrollWidth > paragraph.clientWidth; size -= 2) {
					if (size < 36) return "說明放不下";
					paragraph.style.fontSize = `${size}px`;
				}
				await document.fonts.ready;
				// 文字溢出時外框寬度不變，要以內容寬度計算
				const textRight = (element) => box(element).left + element.scrollWidth;
				if (Math.max(textRight(heading), textRight(paragraph)) > textRightLimit) return "文字會與球重疊";
				if (box(heading.previousElementSibling ?? heading).top < 40 || box(paragraph).bottom > box(brand).top - 16) return "文字太高";
				return null;
			}, { textRightLimit: TEXT_RIGHT_LIMIT, isChinese: variant.locale === "zh-TW" });
			const url = shareImageFile(sharePage.slug, variant.locale);
			if (problem !== null) throw new Error(`${url}：${problem}`);
			const missing = await page.evaluate(findMissingCharacters, [
				[`900 100px "${variant.family}"`, text.title],
				[`500 40px "${variant.family}"`, text.subtitle],
				[`700 32px "${variant.family}"`, text.brand + (text.eyebrow ?? "")],
			]);
			if (missing.length > 0) throw new Error(`${url} 沒有載入這些字：${missing.join("")}`);
			renderedText[url] = text;
			outputs.push({
				file: path.join(WORKSPACE_ROOT, "public", url),
				image: await page.screenshot({ type: "jpeg", quality: 82 }),
			});
		}
	}
} finally {
	await browser.close();
}

// 全部通過檢查才寫檔，任何一張失敗時不會只更新一部分
await rm(path.join(WORKSPACE_ROOT, "public/share"), { recursive: true, force: true });
await mkdir(path.join(WORKSPACE_ROOT, "public/share"), { recursive: true });
for (const { file, image } of outputs) {
	await writeFile(file, image);
	console.log(file);
}
// 圖片都寫完才更新紀錄，中途失敗時單元測試會擋下
await writeFile(
	path.join(WORKSPACE_ROOT, "i18n/share-images.generated.json"),
	`${JSON.stringify(renderedText, null, 2)}\n`,
);
