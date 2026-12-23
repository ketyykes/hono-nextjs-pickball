// lib/scoreboard/recording/overlay-compositor.ts
//
// 【例外層】本檔是本 workspace TDD 規則的例外層，不走「先紅燈單元測試」——原因：
// 比分條的內容與版面（score-overlay.ts）、畫布尺寸、縮放與節流（overlay-frame.ts）都是已有
// 單元測試的純函式，何時建立、釋放與失敗退回則在 session-store.ts 以假合成器測試；
// 本檔只把這些結果接到 video、canvas 與畫格迴圈。happy-dom 沒有 2D context 與 captureStream，
// 硬測只會驗證「我呼叫了我自己寫的呼叫」，沒有意義。
// 改以 E2E 驗收（tests/e2e/recording/scoreboard-recording.spec.ts 取樣預覽與下載影片的像素）。
// 要新增任何尺寸、版面或內容的判斷，請放進上述純函式，不要寫在這裡。
//
// Cloudflare Workers（OpenNext）部署注意：本檔所有瀏覽器 API 呼叫 MUST 只在函式內部觸發，
// 模組層級零觸碰，否則 SSR／prerender 階段會在 workerd 內炸掉。

import {
	OVERLAY_FRAME_RATE,
	fitContain,
	isOverlayFrameDue,
	resolveCanvasSize,
	type FrameSize,
} from "./overlay-frame";
import { buildOverlayScene, type OverlayScene, type ScoreOverlayContent } from "./score-overlay";
import type { CompositorLike } from "./session-store";

/** 讀不到相機解析度時的初始畫布尺寸；第一個畫格送達後就改用影像的實際尺寸 */
const FALLBACK_CANVAS_SIZE: FrameSize = { width: 1280, height: 720 };

/** 影像沒蓋滿畫布時（例如錄影中旋轉手機）露出的黑邊 */
const LETTERBOX_COLOR = "#000000";

function fontOf(sizePx: number, weight: number): string {
	return `${weight} ${sizePx}px sans-serif`;
}

function readInitialSize(cameraStream: MediaStream): FrameSize {
	const settings = cameraStream.getVideoTracks()[0]?.getSettings();
	const size = resolveCanvasSize(false, null, {
		width: settings?.width ?? 0,
		height: settings?.height ?? 0,
	});
	return size ?? FALLBACK_CANVAS_SIZE;
}

function require2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
	// 每格都整張塗黑，不需要透明；宣告不透明可免去擷取時的 alpha 處理
	const ctx = canvas.getContext("2d", { alpha: false });
	if (!ctx) throw new Error("2D canvas context is unavailable");
	return ctx;
}

function drawScene(ctx: CanvasRenderingContext2D, scene: OverlayScene): void {
	for (const rect of scene.rects) {
		ctx.fillStyle = rect.color;
		ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
	}
	for (const circle of scene.circles) {
		ctx.fillStyle = circle.color;
		ctx.beginPath();
		ctx.arc(circle.cx, circle.cy, circle.radius, 0, Math.PI * 2);
		ctx.fill();
	}
	// scene 的 y 是垂直中心
	ctx.textBaseline = "middle";
	for (const item of scene.texts) {
		ctx.fillStyle = item.color;
		ctx.font = fontOf(item.sizePx, item.weight);
		ctx.textAlign = item.align;
		ctx.fillText(item.text, item.x, item.y);
	}
}

/**
 * 把相機畫面與比分條畫進 canvas，輸出「canvas 影像軌＋相機音軌」的串流。
 * video 與 canvas 都不掛進 DOM，懸浮框收合或卸載時錄影才不會中斷。
 * 無法建立時丟出例外，由呼叫端退回相機串流。
 */
export function createOverlayCompositor(cameraStream: MediaStream): CompositorLike {
	// 會失敗的步驟（取 context、擷取串流）都排在接上相機與啟動畫格迴圈之前，
	// 中途丟出例外時才不會留下仍持有相機的 video 或在背景執行的迴圈
	const canvas = document.createElement("canvas");
	const initialSize = readInitialSize(cameraStream);
	canvas.width = initialSize.width;
	canvas.height = initialSize.height;
	const ctx = require2dContext(canvas);
	const canvasTracks = canvas.captureStream(OVERLAY_FRAME_RATE).getVideoTracks();
	const stream = new MediaStream([...canvasTracks, ...cameraStream.getAudioTracks()]);

	const video = document.createElement("video");
	video.muted = true;
	video.playsInline = true;
	video.srcObject = cameraStream;
	// 因釋放而中止的 rejection 不需要處理；播放被拒時沒有畫格可畫，
	// 輸出會停在空白畫面，不會退回相機串流
	video.play().catch(() => {});

	let content: ScoreOverlayContent | null = null;
	let sizeLocked = false;
	let lastDrawnAt: number | null = null;
	// 不拿畫布目前的寬高當作「上次的尺寸」：初始寬高來自 getSettings()，不一定是影像的實際方向
	let adoptedSize: FrameSize | null = null;
	let cachedScene: { content: ScoreOverlayContent; size: FrameSize; scene: OverlayScene } | null =
		null;

	const measure = (text: string, sizePx: number, weight: number): number => {
		ctx.font = fontOf(sizePx, weight);
		return ctx.measureText(text).width;
	};

	/** 內容與畫布尺寸沒變就沿用上次的版面，不必每格重新量文字寬度。 */
	function sceneFor(current: ScoreOverlayContent): OverlayScene {
		const { width, height } = canvas;
		if (
			cachedScene?.content !== current ||
			cachedScene.size.width !== width ||
			cachedScene.size.height !== height
		) {
			const size = { width, height };
			cachedScene = { content: current, size, scene: buildOverlayScene(current, size, measure) };
		}
		return cachedScene.scene;
	}

	function draw(): void {
		const source = { width: video.videoWidth, height: video.videoHeight };
		const size = resolveCanvasSize(sizeLocked, adoptedSize, source);
		if (!size) return;
		adoptedSize = size;
		// 寫入寬高會清空並重設畫布，即使值相同，所以有變才寫
		if (size.width !== canvas.width) canvas.width = size.width;
		if (size.height !== canvas.height) canvas.height = size.height;

		ctx.fillStyle = LETTERBOX_COLOR;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		const box = fitContain(source, size);
		if (box) ctx.drawImage(video, box.x, box.y, box.width, box.height);
		if (content) drawScene(ctx, sceneFor(content));
	}

	function onFrame(now: number): void {
		// 先排下一格再畫：單一畫格繪製失敗時，畫面不會從此停住
		frameHandle = requestAnimationFrame(onFrame);
		if (!isOverlayFrameDue(now, lastDrawnAt)) return;
		lastDrawnAt = now;
		draw();
	}

	let frameHandle = requestAnimationFrame(onFrame);

	return {
		stream,
		setContent(next) {
			content = next;
		},
		setSizeLocked(locked) {
			sizeLocked = locked;
		},
		/** 可重複呼叫。不停相機的音軌：它屬於相機串流，由工作階段釋放。 */
		dispose() {
			cancelAnimationFrame(frameHandle);
			for (const track of canvasTracks) track.stop();
			video.srcObject = null;
		},
	};
}
