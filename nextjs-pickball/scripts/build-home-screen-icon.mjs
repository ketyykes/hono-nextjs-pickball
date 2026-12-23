// 產生手機主畫面圖示 public/apple-touch-icon.png（180×180，不透明；圓角由系統裁切）。
// 用法：在 nextjs-pickball/ 執行 node scripts/build-home-screen-icon.mjs（不需要網路）。
// 產出的 PNG 要 commit，建置流程不會執行這支腳本；改了 public/icon.svg 就重跑。
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const PUBLIC_DIR = path.resolve(import.meta.dirname, "../public");
const SIZE = 180;
// 部分手機會裁成圓形，球的四周要留白
const BALL_SIZE = 128;

const icon = await readFile(path.join(PUBLIC_DIR, "icon.svg"), "utf-8");
const browser = await chromium.launch();
try {
	const page = await browser.newPage({
		viewport: { width: SIZE, height: SIZE },
		deviceScaleFactor: 1,
		offline: true,
	});
	await page.setContent(`<!doctype html>
<style>
body { margin: 0; width: ${SIZE}px; height: ${SIZE}px; display: grid; place-items: center; background: #0f172a; }
svg { display: block; width: ${BALL_SIZE}px; height: ${BALL_SIZE}px; }
</style>
<body>${icon}</body>`);
	const file = path.join(PUBLIC_DIR, "apple-touch-icon.png");
	await writeFile(file, await page.screenshot());
	console.log(file);
} finally {
	await browser.close();
}
