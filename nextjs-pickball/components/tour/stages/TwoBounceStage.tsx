"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useTranslations } from "next-intl";
import { TourStage } from "@/components/tour/TourStage";
import { useStageProgress } from "@/components/tour/shared/ScrollTimelineProvider";
import {
	BALL_RADIUS,
	BOUNCE_MARKS,
	EARLY_VOLLEY_AT,
	EARLY_VOLLEY_SERVER_X,
	GROUND_Y,
	NET_TOP_Y,
	NET_X,
	SHOT_MARKS,
	TRAIL_DOTS,
	ballPosition,
	markOpacity,
	receiverX,
	serverX,
} from "@/components/tour/stages/twoBounceScene";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// 一個來回的四拍要看得清楚，比其他 stage 的 1.5 秒長；仍在 5 秒內，不需要另外提供暫停（WCAG 2.2.2）。
const RALLY_ANIMATION = { duration: 4.8, ease: "linear" } as const;

// 窄螢幕的文字避開左側固定的進度條（x 24～28px）；橫放版面的外層已留內距
const RAIL_CLEARANCE_CLASS = "max-[375px]:px-4 min-[375px]:max-md:px-10 short:px-0";

/** 圖外的四拍文字，順序對應 SHOT_MARKS */
const SHOT_KEYS = ["stepServe", "stepReturn", "stepThirdShot", "stepFourthShot"] as const;

const CAPTION_CLASS = "col-start-1 row-start-1 max-w-xl text-center text-sm text-white/80";

interface MarkViewProps {
	kind: "shot" | "bounce" | "trail";
	source: MotionValue<number>;
	appearAt: number;
	children: ReactNode;
}

function MarkView({ kind, source, appearAt, children }: MarkViewProps) {
	const opacity = useTransform(source, (p) => markOpacity(p, appearAt));
	return (
		<motion.g data-mark={kind} style={{ opacity }}>
			{children}
		</motion.g>
	);
}

interface PlayerProps {
	/** 1 面向右、-1 面向左 */
	facing: 1 | -1;
	/** 球拍高度：腳底為 0，往上為負 */
	paddleY: number;
}

// 側視的球員剪影，原點在兩腳之間的地面
function Player({ facing, paddleY }: PlayerProps) {
	return (
		<g transform={`scale(${facing} 1)`} fill="#94a3b8" stroke="#94a3b8" strokeLinecap="round">
			<circle cx="0" cy="-64" r="8" stroke="none" />
			<line x1="0" y1="-50" x2="0" y2="-28" strokeWidth="11" />
			<line x1="0" y1="-46" x2="7" y2={paddleY} strokeWidth="5" />
			<line x1="-1" y1="-26" x2="-7" y2="-3" strokeWidth="6" />
			<line x1="1" y1="-26" x2="7" y2="-3" strokeWidth="6" />
			<rect x="6" y={paddleY - 9} width="4" height="17" rx="2" fill="#fb923c" stroke="none" />
		</g>
	);
}

// stage 3：兩跳規則。側視球場自動演出一個來回，四拍以編號標示、兩次落地留下標記。
// 犯規對照不另做一套畫面：把同一個場景的進度固定在回發球落地之前，再疊上犯規標示。
export function TwoBounceStage() {
	const t = useTranslations("tour");
	const ref = useRef<HTMLElement>(null);
	const progress = useStageProgress(ref, RALLY_ANIMATION);
	const [isEarlyVolley, setIsEarlyVolley] = useState(false);

	// fallback 設動畫終點 (1)：reduced-motion 直接看到四拍與兩次落地都標好的畫面
	const fallback = useMotionValue(1);
	const frozen = useMotionValue(EARLY_VOLLEY_AT);
	const source = isEarlyVolley ? frozen : (progress ?? fallback);

	const ballX = useTransform(source, (p) => ballPosition(p)[0]);
	const ballY = useTransform(source, (p) => ballPosition(p)[1]);
	const rallyServerX = useTransform(source, serverX);
	const rallyReceiverX = useTransform(source, receiverX);
	const [faultX, faultY] = ballPosition(EARLY_VOLLEY_AT);

	return (
		<TourStage id="two-bounce" ariaLabel={t("twoBounceLabel")} stageRef={ref}>
			<div className="flex h-full w-full items-center justify-center bg-slate-900 text-white max-md:pb-14 max-[375px]:px-4 short:items-start short:pt-2 short:pr-6 short:pb-14 short:pl-10">
				<div className="flex flex-col items-center gap-8 max-md:gap-4 short:my-auto short:grid short:w-full short:max-w-[860px] short:grid-cols-[minmax(0,1fr)_auto] short:gap-x-6 short:gap-y-3">
					<h2 className="text-center text-[clamp(2rem,5vw,4rem)] font-black compact:text-[1.75rem] compact:text-balance short:self-end short:text-xl">
						{t.rich("twoBounceTitle", {
							accent: (chunks) => <span className="text-lime-400">{chunks}</span>,
						})}
					</h2>

					<div className="flex max-w-full flex-col items-center gap-3 short:gap-2 short:col-start-2 short:row-span-2 short:row-start-1 short:self-start">
						{/* 規則由圖外的四拍文字與說明完整表達，圖對報讀器隱藏 */}
						<svg
							viewBox="0 0 460 236"
							aria-hidden="true"
							className="h-[236px] w-[460px] max-md:h-[185px] max-md:w-[360px] compact:h-[148px]! compact:w-[288px]! short:h-[min(174px,calc(100dvh-9.25rem))] short:w-[340px]"
						>
							<line x1="0" y1={GROUND_Y} x2="460" y2={GROUND_Y} stroke="#475569" strokeWidth="2" />
							<line x1={NET_X} y1={NET_TOP_Y} x2={NET_X} y2={GROUND_Y} stroke="#fff" strokeWidth="3" />

							{TRAIL_DOTS.map((dot) => (
								<MarkView key={dot.appearAt} kind="trail" source={source} appearAt={dot.appearAt}>
									<circle cx={dot.x} cy={dot.y} r="2" fill="#fb923c" opacity="0.6" />
								</MarkView>
							))}

							{BOUNCE_MARKS.map((mark) => (
								<MarkView key={mark.appearAt} kind="bounce" source={source} appearAt={mark.appearAt}>
									<ellipse
										cx={mark.x}
										cy={mark.y}
										rx="15"
										ry="4"
										fill="none"
										stroke="#a3e635"
										strokeWidth="2.5"
									/>
									<text
										x={mark.x}
										y={GROUND_Y + 24}
										textAnchor="middle"
										fill="#a3e635"
										fontSize="17"
										fontWeight="bold"
										fontFamily="sans-serif"
									>
										{t("bounced")}
									</text>
								</MarkView>
							))}

							<g transform={`translate(0 ${GROUND_Y})`}>
								<motion.g style={{ x: isEarlyVolley ? EARLY_VOLLEY_SERVER_X : rallyServerX }}>
									<Player facing={1} paddleY={isEarlyVolley ? -48 : -28} />
								</motion.g>
								<motion.g style={{ x: rallyReceiverX }}>
									<Player facing={-1} paddleY={-48} />
								</motion.g>
							</g>
							<text x="4" y={GROUND_Y + 24} fill="#cbd5e1" fontSize="17" fontFamily="sans-serif">
								{t("serverLabel")}
							</text>
							<text
								x="456"
								y={GROUND_Y + 24}
								textAnchor="end"
								fill="#cbd5e1"
								fontSize="17"
								fontFamily="sans-serif"
							>
								{t("receiverLabel")}
							</text>

							{SHOT_MARKS.map((mark, index) => (
								<MarkView key={mark.appearAt} kind="shot" source={source} appearAt={mark.appearAt}>
									<circle cx={mark.x} cy={mark.y} r="11" fill="#fb923c" />
									<text
										x={mark.x}
										y={mark.y + 5}
										textAnchor="middle"
										fill="#0f172a"
										fontSize="17"
										fontWeight="bold"
										fontFamily="sans-serif"
									>
										{index + 1}
									</text>
								</MarkView>
							))}

							<motion.circle r={BALL_RADIUS} fill="#a3e635" style={{ x: ballX, y: ballY }} />

							{isEarlyVolley && (
								<g>
									<circle cx={faultX} cy={faultY} r="13" fill="none" stroke="#f87171" strokeWidth="3" />
									<rect x={faultX - 42} y={faultY - 54} width="84" height="26" rx="6" fill="#dc2626" />
									<text
										x={faultX}
										y={faultY - 35}
										textAnchor="middle"
										fill="#fff"
										fontSize="17"
										fontWeight="bold"
										fontFamily="sans-serif"
									>
										{t("fault")}
									</text>
								</g>
							)}
						</svg>

						<ol
							className={cn(
								"flex flex-wrap justify-center gap-x-3 gap-y-1 text-sm text-white/80",
								RAIL_CLEARANCE_CLASS,
							)}
						>
							{SHOT_KEYS.map((key, index) => (
								<li key={key} className="whitespace-nowrap">
									<span className="font-bold text-orange-400">{index + 1}</span> {t(key)}
								</li>
							))}
						</ol>
					</div>

					<div className="flex flex-col items-center gap-3 short:self-start">
						{/* 兩種說明疊在同一格，切換時高度不變、版面不跳動 */}
						<div className={cn("grid", RAIL_CLEARANCE_CLASS)} aria-live="polite">
							<p className={cn(CAPTION_CLASS, isEarlyVolley && "invisible")}>{t("twoBounceCaption")}</p>
							<p className={cn(CAPTION_CLASS, !isEarlyVolley && "invisible")}>
								{t("twoBounceFaultCaption")}
							</p>
						</div>
						<Button
							type="button"
							onClick={() => setIsEarlyVolley((current) => !current)}
							className="h-auto min-h-9 max-w-full whitespace-normal border border-white/40 bg-transparent text-white hover:bg-white/10"
						>
							{isEarlyVolley ? t("showLegalRally") : t("showEarlyVolley")}
						</Button>
					</div>
				</div>
			</div>
		</TourStage>
	);
}
