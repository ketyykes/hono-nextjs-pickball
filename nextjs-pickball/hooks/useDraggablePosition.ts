"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { clampPosition, type Point } from "@/lib/scoreboard/recording/drag-bounds";

// 這些元素上的按下是操作，不是拖曳；否則拖曳會吃掉按鈕的點擊
const INTERACTIVE_SELECTOR = 'button, input, select, a, [role="radio"]';

interface DragSession {
	pointerId: number;
	pointerStart: Point;
	boxOrigin: Point;
}

interface UseDraggablePositionOptions {
	/** 被拖曳的懸浮框；尺寸與起點都量它 */
	boxRef: RefObject<HTMLElement | null>;
}

interface DragHandlers {
	onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
	onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
	onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
	onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
}

interface UseDraggablePositionResult {
	/**
	 * 懸浮框左上角的視窗座標（`position: fixed` 的 left／top）。
	 * 尚未被拖曳過為 null，此時由呼叫端的預設版位決定位置。
	 */
	position: Point | null;
	/** 展開在懸浮框容器上 */
	dragHandlers: DragHandlers;
}

function measureBox(box: HTMLElement): { origin: Point; size: { width: number; height: number } } {
	const rect = box.getBoundingClientRect();
	return { origin: { x: rect.left, y: rect.top }, size: { width: rect.width, height: rect.height } };
}

function readViewport(): { width: number; height: number } {
	return { width: window.innerWidth, height: window.innerHeight };
}

// 拖曳與邊界限制。以 Pointer Events 同時涵蓋滑鼠與觸控；邊界數學在 drag-bounds。
export function useDraggablePosition({ boxRef }: UseDraggablePositionOptions): UseDraggablePositionResult {
	const [position, setPosition] = useState<Point | null>(null);
	const dragRef = useRef<DragSession | null>(null);

	const reclamp = useCallback((): void => {
		const box = boxRef.current;
		if (!box) return;
		const { size } = measureBox(box);
		setPosition((current) => (current ? clampPosition(current, size, readViewport()) : current));
	}, [boxRef]);

	// 視窗縮小或手機轉向後，原本合法的位置可能已在畫面外
	useEffect(() => {
		window.addEventListener("resize", reclamp);
		window.addEventListener("orientationchange", reclamp);
		return () => {
			window.removeEventListener("resize", reclamp);
			window.removeEventListener("orientationchange", reclamp);
		};
	}, [reclamp]);

	// 視窗沒變、只有框自己變高也會超出畫面（收合後拖到底部再展開，或停止錄影換成存檔畫面）。
	// 不支援 ResizeObserver 的環境就略過，行為退回只看視窗尺寸
	useEffect(() => {
		const box = boxRef.current;
		if (!box || typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(reclamp);
		observer.observe(box);
		return () => {
			observer.disconnect();
		};
	}, [boxRef, reclamp]);

	const onPointerDown = useCallback(
		(event: ReactPointerEvent<HTMLElement>) => {
			if (event.button !== 0) return;
			if (event.target instanceof Element && event.target.closest(INTERACTIVE_SELECTOR)) return;
			const box = boxRef.current;
			if (!box) return;

			dragRef.current = {
				pointerId: event.pointerId,
				pointerStart: { x: event.clientX, y: event.clientY },
				boxOrigin: measureBox(box).origin,
			};
			// 手指或滑鼠移出懸浮框範圍後仍持續收到 move
			event.currentTarget.setPointerCapture(event.pointerId);
		},
		[boxRef],
	);

	const onPointerMove = useCallback(
		(event: ReactPointerEvent<HTMLElement>) => {
			const drag = dragRef.current;
			const box = boxRef.current;
			if (!drag || !box || drag.pointerId !== event.pointerId) return;

			const { size } = measureBox(box);
			setPosition(
				clampPosition(
					{
						x: drag.boxOrigin.x + event.clientX - drag.pointerStart.x,
						y: drag.boxOrigin.y + event.clientY - drag.pointerStart.y,
					},
					size,
					readViewport(),
				),
			);
		},
		[boxRef],
	);

	const endDrag = useCallback((event: ReactPointerEvent<HTMLElement>) => {
		if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
	}, []);

	return {
		position,
		dragHandlers: {
			onPointerDown,
			onPointerMove,
			onPointerUp: endDrag,
			onPointerCancel: endDrag,
		},
	};
}
