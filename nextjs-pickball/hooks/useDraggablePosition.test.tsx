import { useRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDraggablePosition } from "./useDraggablePosition";

const BOX = { left: 100, top: 100, width: 200, height: 100 };

function DraggableBox() {
	const boxRef = useRef<HTMLDivElement>(null);
	const { position, dragHandlers } = useDraggablePosition({ boxRef });
	return (
		<div
			ref={boxRef}
			data-testid="box"
			data-x={position?.x ?? ""}
			data-y={position?.y ?? ""}
			{...dragHandlers}
		>
			<span data-testid="blank">空白處</span>
			<button type="button">按鈕</button>
		</div>
	);
}

function setViewport(width: number, height: number): void {
	Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
	Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
}

function readPosition(): { x: string | undefined; y: string | undefined } {
	const box = screen.getByTestId("box");
	return { x: box.dataset.x, y: box.dataset.y };
}

let setPointerCapture: ReturnType<typeof vi.fn>;

beforeEach(() => {
	setViewport(1000, 800);
	setPointerCapture = vi.fn();
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
		() =>
			({
				...BOX,
				x: BOX.left,
				y: BOX.top,
				right: BOX.left + BOX.width,
				bottom: BOX.top + BOX.height,
				toJSON: () => ({}),
			}) as DOMRect,
	);
	HTMLElement.prototype.setPointerCapture = setPointerCapture as unknown as (id: number) => void;
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
});

function drag(target: Element, dx: number, dy: number): void {
	fireEvent.pointerDown(target, { pointerId: 1, button: 0, clientX: 150, clientY: 150 });
	fireEvent.pointerMove(target, { pointerId: 1, clientX: 150 + dx, clientY: 150 + dy });
	fireEvent.pointerUp(target, { pointerId: 1, clientX: 150 + dx, clientY: 150 + dy });
}

describe("useDraggablePosition", () => {
	it("按住空白處拖曳會移動懸浮框，按在按鈕上不會開始拖曳", () => {
		render(<DraggableBox />);
		expect(readPosition()).toEqual({ x: "", y: "" });

		drag(screen.getByRole("button"), 40, 30);
		expect(readPosition()).toEqual({ x: "", y: "" });
		expect(setPointerCapture).not.toHaveBeenCalled();

		drag(screen.getByTestId("blank"), 40, 30);
		expect(readPosition()).toEqual({ x: "140", y: "130" });
		expect(setPointerCapture).toHaveBeenCalledWith(1);

		// 放開後的移動不再拖曳
		fireEvent.pointerMove(screen.getByTestId("blank"), { pointerId: 1, clientX: 400, clientY: 400 });
		expect(readPosition()).toEqual({ x: "140", y: "130" });

		// 非主要按鍵（右鍵）不開始拖曳
		fireEvent.pointerDown(screen.getByTestId("blank"), {
			pointerId: 2,
			button: 2,
			clientX: 150,
			clientY: 150,
		});
		fireEvent.pointerMove(screen.getByTestId("blank"), { pointerId: 2, clientX: 400, clientY: 400 });
		expect(readPosition()).toEqual({ x: "140", y: "130" });
	});

	it("視窗尺寸改變時重新限制位置", () => {
		// 收合後拖到視窗底部，再展開或停止錄影換成更高的存檔畫面：視窗沒變，只有框的尺寸變了
		const resizeCallbacks: Array<() => void> = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor(callback: () => void) {
					resizeCallbacks.push(callback);
				}
				observe(): void {}
				disconnect(): void {}
			},
		);
		render(<DraggableBox />);
		drag(screen.getByTestId("blank"), 40, 30);
		expect(readPosition()).toEqual({ x: "140", y: "130" });

		// 手機轉向後視窗變小：懸浮框（200×100）必須整個留在畫面內
		setViewport(300, 200);
		act(() => {
			window.dispatchEvent(new Event("resize"));
		});

		expect(readPosition()).toEqual({ x: "100", y: "100" });

		// 轉向事件同樣要重新限制
		setViewport(180, 150);
		act(() => {
			window.dispatchEvent(new Event("orientationchange"));
		});

		expect(readPosition()).toEqual({ x: "0", y: "50" });

		// 視窗沒變、只有框自己變高（收合後拖到底部再展開，或停止錄影換成存檔畫面）
		setViewport(1000, 800);
		drag(screen.getByTestId("blank"), 40, 500);
		expect(readPosition()).toEqual({ x: "140", y: "600" });

		vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockImplementation(
			() =>
				({
					left: 140,
					top: 600,
					x: 140,
					y: 600,
					width: 200,
					height: 300,
					right: 340,
					bottom: 900,
					toJSON: () => ({}),
				}) as DOMRect,
		);
		act(() => {
			for (const callback of resizeCallbacks) callback();
		});

		expect(readPosition()).toEqual({ x: "140", y: "500" });
	});

});
