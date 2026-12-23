import { useTranslations } from "next-intl";
import { COURT_METERS } from "@/data/court-setup";

const UNITS_PER_METER = 50;
const LEFT = 14;
const TOP = 32;

const x = (metersFromLeft: number) => LEFT + metersFromLeft * UNITS_PER_METER;
const y = (metersFromNet: number) => TOP + metersFromNet * UNITS_PER_METER;

const LINE_STYLES = {
	tape: { className: "stroke-emerald-600", strokeWidth: 5 },
	reuse: { className: "stroke-foreground", strokeWidth: 2.5 },
	ignore: { className: "stroke-muted-foreground", strokeWidth: 1.5, strokeDasharray: "6 5" },
} as const;

const LEGEND = [
	{ kind: "tape", label: "diagramTape" },
	{ kind: "reuse", label: "diagramReuse" },
	{ kind: "ignore", label: "diagramIgnore" },
] as const;

const { width, halfLength, kitchen, shortService, longServiceToBaseline, singlesInset } = COURT_METERS;
const longService = halfLength - longServiceToBaseline;

/** 每條線以 [名稱, 種類, x1, y1, x2, y2] 表示，單位為公尺；原點在球網與左邊線的交點 */
const COURT_LINES = [
	["singles-left", "ignore", singlesInset, 0, singlesInset, halfLength],
	["singles-right", "ignore", width - singlesInset, 0, width - singlesInset, halfLength],
	["short-service", "ignore", 0, shortService, width, shortService],
	["long-service", "ignore", 0, longService, width, longService],
	["left-sideline", "reuse", 0, 0, 0, halfLength],
	["right-sideline", "reuse", width, 0, width, halfLength],
	["baseline", "reuse", 0, halfLength, width, halfLength],
	["center", "reuse", width / 2, kitchen, width / 2, halfLength],
	["kitchen", "tape", 0, kitchen, width, kitchen],
] as const;

/** 羽球場改匹克球場的半場俯視圖：要貼的線加粗，沿用的線為實線，不算的線為虛線。 */
export function BadmintonCourtDiagram() {
	const t = useTranslations("courtSetup");

	return (
		<figure className="mt-4 rounded-lg border p-4">
			<svg
				viewBox={`0 0 ${LEFT * 2 + width * UNITS_PER_METER} ${y(halfLength) + 10}`}
				role="img"
				aria-label={t("diagramLabel")}
				className="mx-auto h-auto w-full max-w-[420px]"
			>
				<rect
					x={x(0)}
					y={y(0)}
					width={width * UNITS_PER_METER}
					height={kitchen * UNITS_PER_METER}
					className="fill-emerald-500/15"
				/>
				{COURT_LINES.map(([name, kind, x1, y1, x2, y2]) => (
					<line key={name} data-name={name} data-line={kind} x1={x(x1)} y1={y(y1)} x2={x(x2)} y2={y(y2)} {...LINE_STYLES[kind]} />
				))}
				<line data-name="net" data-line="net" x1={x(0) - 12} y1={y(0)} x2={x(width) + 12} y2={y(0)} className="stroke-foreground" strokeWidth="5" />
				{/* 距離寫在場內，左右不留空白，窄螢幕的字才夠大 */}
				<g className="fill-foreground text-[18px]">
					<text x={x(width / 2)} y={TOP - 11} textAnchor="middle">
						{t("diagramNet")}
					</text>
					<text x={x(singlesInset) + 8} y={y(shortService) - 9}>
						{t("diagramServiceDistance")}
					</text>
					<text x={x(width / 2) + 8} y={y(kitchen) + 24} className="font-bold">
						{t("diagramKitchenDistance")}
					</text>
				</g>
			</svg>
			<figcaption className="mt-3 text-center text-sm text-muted-foreground">
				{t("diagramCaption")}
			</figcaption>
			<ul aria-label={t("diagramLegend")} className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
				{LEGEND.map(({ kind, label }) => (
					<li key={kind} className="inline-flex items-center gap-2">
						<svg viewBox="0 0 32 8" aria-hidden="true" className="h-2 w-8 shrink-0">
							<line x1="0" y1="4" x2="32" y2="4" {...LINE_STYLES[kind]} />
						</svg>
						{t(label)}
					</li>
				))}
			</ul>
		</figure>
	);
}
