import { qrMatrix } from "@/lib/live-board/qr";

interface PageQrCodeProps {
	url: string;
	label: string;
}

/** 在伺服器端產生的 QR code，合成單一路徑以減少 HTML 大小；矩陣已含靜區。 */
export function PageQrCode({ url, label }: PageQrCodeProps) {
	const matrix = qrMatrix(url);
	const size = matrix.length;
	const path = matrix
		.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
		.join("");

	return (
		<svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="size-24">
			<rect width={size} height={size} fill="#ffffff" />
			<path d={path} fill="#000000" />
		</svg>
	);
}
