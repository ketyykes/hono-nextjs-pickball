"use client";

import { useMemo } from "react";
import { qrMatrix } from "@/lib/live-board/qr";
import { cn } from "@/lib/utils";

interface LiveShareQrProps {
	/** 要編進 QR code 的看板網址。 */
	url: string;
	/** 給讀屏的名稱。 */
	label: string;
	className?: string;
}

// 以 SVG 元素逐格繪製，不經字串注入。矩陣已含靜區，viewBox 邊長直接取矩陣大小。
// 底色與深色格固定為白與黑：掃描器依賴亮暗對比，不能跟著深色模式反轉。
export function LiveShareQr({ url, label, className }: LiveShareQrProps) {
	const matrix = useMemo(() => qrMatrix(url), [url]);
	const size = matrix.length;

	return (
		<svg
			role="img"
			aria-label={label}
			viewBox={`0 0 ${size} ${size}`}
			shapeRendering="crispEdges"
			className={cn("size-48 max-w-full rounded-md border bg-white", className)}
		>
			<rect width={size} height={size} fill="#ffffff" />
			{matrix.flatMap((row, y) =>
				row.map((dark, x) =>
					dark ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#000000" /> : null,
				),
			)}
		</svg>
	);
}
