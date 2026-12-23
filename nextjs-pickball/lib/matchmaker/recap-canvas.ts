// lib/matchmaker/recap-canvas.ts
//
// 【例外層】不走「先紅燈單元測試」，理由與 scene-canvas.ts 相同：內容與版面都已在
// recap-scene.ts 決定，happy-dom 沒有 2D context。以 tests/e2e/specs/session-recap.spec.ts
// 與 tests/e2e/i18n/{session-recap,player-recap}.spec.ts 驗收。新增判斷 MUST 放進 recap-scene.ts
// 或 player-recap-scene.ts。
// 瀏覽器 API 只在函式內使用，模組層級不得碰觸。

import { waitAtMost } from "@/lib/wait-at-most";
import type { PlayerRecap } from "./player-recap";
import { buildPlayerRecapScene } from "./player-recap-scene";
import type { PlayerRecapText } from "./player-recap-scene";
import { ELLIPSIS, buildRecapScene } from "./recap-scene";
import type { MeasureText, RecapScene, RecapText } from "./recap-scene";
import type { SessionRecap } from "./session-recap";

/** 球場網路不穩時，字型可能一直沒有回應；超過這個時間就以當下可用的字型繪製 */
const FONT_WAIT_MS = 5000;

/** 把今日戰報畫成 PNG。 */
export function renderRecapPng(recap: SessionRecap, text: RecapText, hideNames: boolean): Promise<Blob> {
	return renderScenePng((measure) => buildRecapScene(recap, { text, hideNames, measure }));
}

/** 把個人戰績畫成 PNG。 */
export function renderPlayerRecapPng(recap: PlayerRecap, text: PlayerRecapText, hideNames: boolean): Promise<Blob> {
	return renderScenePng((measure) => buildPlayerRecapScene(recap, { text, hideNames, measure }));
}

/** 字型載入失敗或逾時時以系統字型繪製；無法繪製或編碼時丟出錯誤。 */
async function renderScenePng(buildScene: (measure: MeasureText) => RecapScene): Promise<Blob> {
	const canvas = document.createElement("canvas");
	const ctx = canvas.getContext("2d");
	if (ctx === null) {
		throw new Error("2D canvas is not supported, cannot draw the recap");
	}

	const fontFamily = getComputedStyle(document.body).fontFamily;
	const fontOf = (sizePx: number, weight: number): string => `${weight} ${sizePx}px ${fontFamily}`;

	// 字型依字元分檔，頁面沒出現過的字要先載入，量到的寬度才正確。
	// 寬度一律當成 0 即不會截斷，取得的是圖上可能用到的全部文字
	const untruncated = buildScene(() => 0);
	const loadFonts = async (): Promise<void> => {
		await Promise.allSettled(
			untruncated.texts.map((item) => document.fonts.load(fontOf(item.sizePx, item.weight), item.text + ELLIPSIS)),
		);
		// 後備字型來自 local("Arial")，裝置沒有 Arial 時 load() 會提早 reject，要再等其餘分片下載完
		await document.fonts.ready;
	};
	await waitAtMost(loadFonts(), FONT_WAIT_MS);

	const scene = buildScene((value, sizePx, weight) => {
		ctx.font = fontOf(sizePx, weight);
		return ctx.measureText(value).width;
	});

	canvas.width = scene.width;
	canvas.height = scene.height;
	for (const rect of scene.rects) {
		ctx.fillStyle = rect.color;
		ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
	}
	ctx.textBaseline = "middle";
	for (const item of scene.texts) {
		ctx.font = fontOf(item.sizePx, item.weight);
		ctx.textAlign = item.align;
		ctx.fillStyle = item.color;
		ctx.fillText(item.text, item.x, item.y);
	}

	const blob = await new Promise<Blob | null>((resolve) => {
		canvas.toBlob(resolve, "image/png");
	});
	if (blob === null) {
		throw new Error("Failed to encode the recap as PNG");
	}
	return blob;
}
