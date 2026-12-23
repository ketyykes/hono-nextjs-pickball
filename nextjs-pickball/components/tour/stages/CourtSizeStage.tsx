"use client";

import { useRef } from "react";
import {
	motion,
	useMotionValue,
	useTransform,
	type MotionValue,
} from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { TourStage } from "@/components/tour/TourStage";
import { useStageProgress } from "@/components/tour/shared/ScrollTimelineProvider";

// stage 1：球場大小對比。捲動進度 0→1 期間，匹克球場輪廓淡入，
// 計數器從 260 跑到 81；計數器永遠走 motion（不依 CSS scroll-timeline path）。
export function CourtSizeStage() {
	const t = useTranslations("tour");
	const locale = useLocale();
	// 英文名稱一行放不進球場框，依空格分行；中文沒有空格，維持一行
	const pickleballNameLines = t("pickleballCourt").split(" ");
	const areaUnitText = t("areaUnit");
	// 計數列是 Bebas Neue（只有大寫字形），英文 m² 的 m 會顯示成 M，改用無襯線字型；
	// 中文 ㎡ 本來就由後備字型顯示，維持原本的純文字節點
	const areaUnit =
		locale === "en" ? <span className="font-sans">{areaUnitText}</span> : areaUnitText;
	const ref = useRef<HTMLElement>(null);
	const progress = useStageProgress(ref);

	// fallback 設為動畫終點 (1) 而非起點 (0)，讓 reduced-motion 使用者直接看到
	// 動畫終點狀態（counter=81、匹克球場 opacity=1）而非空白起點
	const fallback = useMotionValue(1);
	const source = progress ?? fallback;

	const counter = useTransform(source, [0, 1], [260, 81]);
	const pickleOpacity = useTransform(source, [0.3, 1], [0, 1]);

	return (
		<TourStage id="court-size" ariaLabel={t("courtSizeLabel")} stageRef={ref}>
			<div className="flex h-full w-full items-center justify-center bg-slate-900 text-white max-md:pb-14 max-[375px]:px-4 short:items-start short:pt-2 short:pr-6 short:pb-14 short:pl-10">
				<div className="flex flex-col items-center gap-10 compact:gap-6 short:my-auto short:grid short:w-full short:max-w-[860px] short:grid-cols-[minmax(0,1fr)_auto] short:gap-x-6 short:gap-y-3">
					<h2 className="text-center text-[clamp(2rem,5vw,4rem)] font-black compact:text-[1.75rem] compact:text-balance short:self-end short:text-2xl">
						{t.rich("courtSizeTitle", {
							accent: (chunks) => <span className="text-lime-400">{chunks}</span>,
						})}
					</h2>

					<div className="relative h-[300px] w-[600px] max-md:h-[200px] max-md:w-[360px] compact:h-[160px]! compact:w-[288px]! short:col-start-2 short:row-span-2 short:row-start-1 short:self-start short:h-[170px] short:w-[340px]">
						{/* 網球場（大，lime 綠） */}
						<svg
							viewBox="0 0 600 300"
							className="absolute inset-0"
						>
							<rect x="20" y="20" width="560" height="260" fill="none" stroke="#a3e635" strokeWidth="3" />
							<line x1="300" y1="20" x2="300" y2="280" stroke="#a3e635" strokeWidth="2" />
							<text x="50" y="55" fill="#a3e635" fontSize="22" fontWeight="bold" fontFamily="sans-serif">
								{t("tennisCourt")}
							</text>
							<text x="50" y="84" fill="#a3e635" fontSize="21" fontFamily="sans-serif">
								260 {areaUnitText}
							</text>
						</svg>

						{/* 匹克球場（小，橙色）：捲動才淡入 */}
						<motion.svg
							style={{ opacity: pickleOpacity }}
							viewBox="0 0 600 300"
							className="absolute inset-0"
						>
							<rect x="215" y="90" width="170" height="120" fill="none" stroke="#fb923c" strokeWidth="3" />
							<line x1="300" y1="90" x2="300" y2="210" stroke="#fb923c" strokeWidth="2" />
							{/* 名稱必然跨過中線，以背景色外框讓中線在文字後面中斷 */}
							<text
								className="stroke-slate-900"
								fill="#fb923c"
								strokeWidth="12"
								paintOrder="stroke"
								fontSize="22"
								fontWeight="bold"
								textAnchor="middle"
								fontFamily="sans-serif"
							>
								{pickleballNameLines.map((line, index) => (
									<tspan key={line} x="300" y={158 + (index - (pickleballNameLines.length - 1) / 2) * 26}>
										{index > 0 && " "}
										{line}
									</tspan>
								))}
							</text>
						</motion.svg>
					</div>

					{/* 計數器永遠走 motion，顯示 260→81 的動態變化；mobile 折兩行避免擠擠到 Skip 按鈕 */}
					<div className="flex items-center gap-3 font-bebas text-4xl max-md:flex-col max-md:gap-1 max-md:text-3xl short:flex-col short:gap-1 short:self-start short:text-2xl">
						<span className="flex items-baseline gap-2">
							<span className="text-white/70">{t("tennisCourt")}</span>
							<span className="text-2xl text-white/60 max-md:text-xl">
								260 {areaUnit}
							</span>
						</span>
						<span className="text-white/60 max-md:rotate-90 short:rotate-90">→</span>
						<span className="flex items-baseline gap-2">
							<span className="text-white/70">{t("pickleballCourt")}</span>
							<Counter value={counter} />
							<span className="text-base text-white/60">{areaUnit}</span>
						</span>
					</div>
				</div>
			</div>
		</TourStage>
	);
}

function Counter({ value }: { value: MotionValue<number> }) {
	const display = useTransform(value, (v) => Math.round(v).toString());
	return <motion.span className="text-lime-400">{display}</motion.span>;
}
