import { useTranslations } from "next-intl";

// 對應原型 .court-diagram：球場俯視 SVG，emerald 底色 + 廚房 lime 半透明區。
// 場地底色夠深，白字疊在廚房區上仍有 4.5:1；字級以 375px 寬的手機仍有 11px 為準。
export function CourtDiagram() {
	const t = useTranslations("guide");

	return (
		<div
			data-print="guide-figure"
			className="relative my-10 overflow-hidden rounded-2xl bg-emerald-900 px-4 py-10 sm:px-10"
		>
			<div className="mx-auto max-w-[500px]">
				<svg
					viewBox="-6 -12 412 704"
					xmlns="http://www.w3.org/2000/svg"
					className="h-auto w-full"
					role="img"
					aria-label={t("court.diagramLabel")}
				>
					{/* 場地外框 */}
					<rect
						x="30"
						y="20"
						width="340"
						height="640"
						rx="4"
						fill="#17635a"
						stroke="white"
						strokeWidth="3"
					/>
					{/* 球網 */}
					<line
						x1="30"
						y1="340"
						x2="370"
						y2="340"
						stroke="white"
						strokeWidth="4"
						strokeDasharray="8 4"
					/>
					{/* 廚房 */}
					<rect
						x="30"
						y="235"
						width="340"
						height="105"
						fill="rgba(163,230,53,0.18)"
						stroke="white"
						strokeWidth="2"
					/>
					<rect
						x="30"
						y="340"
						width="340"
						height="105"
						fill="rgba(163,230,53,0.18)"
						stroke="white"
						strokeWidth="2"
					/>
					{/* 畫在廚房色塊之後，否則會被蓋上一層綠色 */}
					<text x="42" y="330" fill="white" fontSize="17">
						{t("court.diagramNet")}
					</text>
					<text
						x="200"
						y="287"
						fill="white"
						fontSize="20"
						textAnchor="middle"
						fontWeight="700"
					>
						{t("court.diagramKitchen")}
					</text>
					<text
						x="200"
						y="318"
						fill="white"
						fontSize="17"
						textAnchor="middle"
					>
						7 ft / 2.13m
					</text>
					<text
						x="200"
						y="387"
						fill="white"
						fontSize="20"
						textAnchor="middle"
						fontWeight="700"
					>
						{t("court.diagramKitchen")}
					</text>
					<text
						x="200"
						y="418"
						fill="white"
						fontSize="17"
						textAnchor="middle"
					>
						7 ft / 2.13m
					</text>
					{/* 中線 */}
					<line x1="200" y1="20" x2="200" y2="235" stroke="white" strokeWidth="2" />
					<line x1="200" y1="445" x2="200" y2="660" stroke="white" strokeWidth="2" />
					{/* 發球區標籤：左右以該半場球員面向球網的方向為準（規則書圖 3-1） */}
					<text
						x="285"
						y="140"
						fill="white"
						fontSize="17"
						textAnchor="middle"
					>
						{t("court.diagramLeftServiceCourt")}
					</text>
					<text
						x="115"
						y="140"
						fill="white"
						fontSize="17"
						textAnchor="middle"
					>
						{t("court.diagramRightServiceCourt")}
					</text>
					<text
						x="285"
						y="555"
						fill="white"
						fontSize="17"
						textAnchor="middle"
					>
						{t("court.diagramRightServiceCourt")}
					</text>
					<text
						x="115"
						y="555"
						fill="white"
						fontSize="17"
						textAnchor="middle"
					>
						{t("court.diagramLeftServiceCourt")}
					</text>
					{/* 尺寸 */}
					<text
						x="200"
						y="12"
						fill="white"
						fontSize="17"
						textAnchor="middle"
					>
						20 ft (6.10m)
					</text>
					<text
						x="18"
						y="340"
						fill="white"
						fontSize="17"
						textAnchor="middle"
						transform="rotate(-90,18,340)"
					>
						44 ft (13.41m)
					</text>
					<text
						x="200"
						y="680"
						fill="white"
						fontSize="17"
						textAnchor="middle"
					>
						{t("court.diagramBaseline")}
					</text>
				</svg>
			</div>
			<div className="mt-4 text-center text-xs text-white">
				{t("court.diagramCaption")}
			</div>
		</div>
	);
}
