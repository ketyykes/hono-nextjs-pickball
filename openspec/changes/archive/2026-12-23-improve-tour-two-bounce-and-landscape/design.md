# Design: improve-tour-two-bounce-and-landscape

路徑除另註明外皆在 `nextjs-pickball/` 下。

## Context

查證結果（2026-12-23，`change/fix-contrast-and-dark-mode-leak` 的程式碼；E2E 量測引自 `~/pickball-e2e-resume/research/round-3.json` 角度 C）：

| # | 現況 | 影響 |
|---|---|---|
| 1 | `TwoBounceStage.tsx` 只有一條地面線、一條虛線與一顆球 | 沒有球網、球員、標示與說明，看不出規則 |
| 2 | 球在五個點之間走直線，虛線是貝茲曲線 | 兩者不重合 |
| 3 | 進場動畫固定 1.5 秒（`useEnterAnimationProgress` 已有 `duration`，`useStageProgress` 沒有開放） | 四拍加兩次落地看不清楚 |
| 4 | 667×375 時每個 stage 可視高 319px，`scrollHeight` 依序為 383、349、319、335、389、326px。內容置中，`scrollHeight` 不計上方被裁掉的部分，實際內容更高 | 六段有五段超出，被 `overflow-hidden` 上下對稱裁掉 |
| 5 | 版面只有寬度斷點（`max-md:`、`max-[375px]:`） | 844×390 使用桌機尺寸，裁得更多 |
| 6 | 「跳過」按鈕固定在右下角：距底 24px、高 36px | 橫放時占掉右下角 60px |
| 7 | 左側進度條固定在 x＝24～28px、視窗中央上下各約 116px。英文標題單行寬約：結尾 348px、廚房 377px、玩家成長 421px（32px 字級，以字型檔計算） | 標題置中成一行時會壓到進度條：結尾約 375～420px 寬、廚房約 378～432px、玩家成長約 422～477px；360px 寬時結尾與廚房也會。其餘英文標題與全部中文標題沒有重疊 |

規則依據（2026 USA Pickleball 規則書）：10.A 發球與回發球都必須先落地；10.A.2 發球員或其隊友在回發球落地前擊球，判發球方犯規。因此第三拍也要等落地，**第四拍起**才可以截擊，與 `fix-doubles-serve-side` 的指南勘誤一致。

## Goals / Non-Goals

**Goals**：不必操作就看懂兩跳規則；想多看的人可以按一下看犯規的樣子；手機橫放時六段都完整可讀。

**Non-Goals**：拖曳或滑桿、網球場猜題、改其他五段的內容與順序、取消強制停靠、廚房動量的互動、重播按鈕。

## Decisions

### D1：場景純函式 `components/tour/stages/twoBounceScene.ts`

**Choice**：新增檔案，全文如下。

```ts
// TwoBounceStage 兩跳規則場景的純邏輯：球的飛行、落地標記、四拍編號與球員移動。
// 進度 p 來自 useStageProgress（0→1，4.8s 等速），所有函式皆為純函式以利單元測試。
//
// 場景敘事（viewBox 0 0 460 236，側視；左為發球員、右為接球員）：
//   0.06–0.28 第 1 拍發球飛越球網    0.28 落地（第一跳）  0.28–0.38 彈起
//   0.38–0.60 第 2 拍回發球          0.60 落地（第二跳）  0.60–0.70 彈起
//   0.70–0.92 第 3 拍                0.92 第 4 拍：接球員凌空截擊，此時已合法
// 規則依據：USA Pickleball 規則書 10.A、10.A.2。

export type Point = readonly [number, number];
type Window = readonly [number, number];

export const GROUND_Y = 190;
export const BALL_RADIUS = 7;
export const NET_X = 230;
export const NET_TOP_Y = 154;

const BOUNCE_BALL_Y = GROUND_Y - BALL_RADIUS;
/** 擊球點與球員中心的水平距離 */
const REACH = 16;

const SERVE_CONTACT: Point = [36, 162];
const FIRST_BOUNCE: Point = [350, BOUNCE_BALL_Y];
const RETURN_CONTACT: Point = [402, 142];
const SECOND_BOUNCE: Point = [110, BOUNCE_BALL_Y];
const THIRD_CONTACT: Point = [58, 162];
const FOURTH_CONTACT: Point = [330, 142];

interface Segment {
	from: Point;
	control: Point;
	to: Point;
	window: Window;
}

const SEGMENTS: readonly Segment[] = [
	{ from: SERVE_CONTACT, control: [200, 20], to: FIRST_BOUNCE, window: [0.06, 0.28] },
	{ from: FIRST_BOUNCE, control: [382, 118], to: RETURN_CONTACT, window: [0.28, 0.38] },
	{ from: RETURN_CONTACT, control: [210, 20], to: SECOND_BOUNCE, window: [0.38, 0.6] },
	{ from: SECOND_BOUNCE, control: [84, 118], to: THIRD_CONTACT, window: [0.6, 0.7] },
	{ from: THIRD_CONTACT, control: [210, 40], to: FOURTH_CONTACT, window: [0.7, 0.92] },
];

const FLIGHT_START = 0.06;
const FLIGHT_END = 0.92;
const MARK_FADE = 0.03;

export interface Mark {
	x: number;
	y: number;
	/** 標記開始出現的進度 */
	appearAt: number;
}

/** 四拍的編號，畫在擊球者頭頂；依序為發球、回發球、第三拍、第四拍。 */
export const SHOT_MARKS: readonly Mark[] = [
	{ x: 20, y: 104, appearAt: 0.06 },
	{ x: 418, y: 104, appearAt: 0.38 },
	{ x: 44, y: 104, appearAt: 0.7 },
	{ x: 346, y: 104, appearAt: 0.92 },
];

/** 兩次落地的位置。 */
export const BOUNCE_MARKS: readonly Mark[] = [
	{ x: FIRST_BOUNCE[0], y: GROUND_Y, appearAt: 0.28 },
	{ x: SECOND_BOUNCE[0], y: GROUND_Y, appearAt: 0.6 },
];

/** 「直接截擊回發球」停住的進度：回發球已經過網、還沒落地。 */
export const EARLY_VOLLEY_AT = 0.568;

function windowProgress(p: number, [start, end]: Window): number {
	return Math.max(0, Math.min(1, (p - start) / (end - start)));
}

function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

function quadBez({ from, control, to }: Segment, u: number): Point {
	const v = 1 - u;
	return [
		v * v * from[0] + 2 * u * v * control[0] + u * u * to[0],
		v * v * from[1] + 2 * u * v * control[1] + u * u * to[1],
	];
}

/** 球心在進度 p 的位置；球與虛線軌跡都由這個函式計算。 */
export function ballPosition(p: number): Point {
	const segment = SEGMENTS.find(({ window }) => p <= window[1]);
	if (!segment) return FOURTH_CONTACT;
	return quadBez(segment, windowProgress(p, segment.window));
}

const TRAIL_DOT_COUNT = 48;

/** 球飛過後留下的軌跡點。 */
export const TRAIL_DOTS: readonly Mark[] = Array.from({ length: TRAIL_DOT_COUNT }, (_, index) => {
	const appearAt = lerp(FLIGHT_START, FLIGHT_END, index / (TRAIL_DOT_COUNT - 1));
	const [x, y] = ballPosition(appearAt);
	return { x, y, appearAt };
});

/** 標記在進度 p 的不透明度；出現後保持到最後。 */
export function markOpacity(p: number, appearAt: number): number {
	return windowProgress(p, [appearAt, appearAt + MARK_FADE]);
}

/** 發球員的水平位置：回發球落地後往前一步，剛好打得到第三拍。 */
export function serverX(p: number): number {
	return lerp(SERVE_CONTACT[0] - REACH, THIRD_CONTACT[0] - REACH, windowProgress(p, [0.6, 0.7]));
}

/** 接球員的水平位置：回發球後往前走到廚房線外，準備截擊第三拍。 */
export function receiverX(p: number): number {
	return lerp(RETURN_CONTACT[0] + REACH, FOURTH_CONTACT[0] + REACH, windowProgress(p, [0.44, 0.88]));
}

/** 「直接截擊回發球」時發球員站的位置。 */
export const EARLY_VOLLEY_SERVER_X = ballPosition(EARLY_VOLLEY_AT)[0] - REACH;
```

**Rationale**：球與軌跡點都由 `ballPosition` 計算，兩者必然重合。數值已用同一份程式碼算過：恰好觸地兩次（進度 0.28 與 0.60）；三次過網的球心高度約 102、92、96，都高於網頂 154；第三拍之後最低 162，沒有落地；犯規擊球點 x＝141、y＝142，在左側廚房線（166）之外。

**Alternatives considered**：沿用 SVG `<path>` 加 `offset-path`——軌跡與球會重合，但無法用純函式測試落地與過網，也與 `kitchenScene.ts` 的寫法不同。

### D2：可自訂進場動畫的秒數與速度

**Choice**：

`hooks/useEnterAnimationProgress.ts` 的 `Options` 加 `ease?: "easeOut" | "linear"`（註解「動畫速度曲線，預設 easeOut」），解構預設 `ease = "easeOut"`，`animate(progress, 1, { duration, ease })`，effect 依賴加 `ease`。

`components/tour/shared/ScrollTimelineProvider.tsx`：

```ts
/** stage 進場動畫的選填設定；省略時為 1.5 秒 easeOut。 */
interface StageAnimation {
	/** 秒數 */
	duration?: number;
	ease?: "easeOut" | "linear";
}

export function useStageProgress(
	target: RefObject<HTMLElement | null>,
	animation: StageAnimation = {},
): MotionValue<number> | null {
	const containerRef = useTourScrollContainer();
	const reduced = useReducedMotion();
	const progress = useEnterAnimationProgress(target, { ...animation, root: containerRef });
```

本 stage 使用 4.8 秒等速：每次飛行約 1 秒，落地到下一拍約 0.5 秒。

**Rationale**：主 spec「Stage 進場動畫由 IntersectionObserver 觸發」規定的是預設值，其他五段不受影響。總長不到 5 秒，不必提供暫停（WCAG 2.2.2）。

**Alternatives considered**：無限循環——超過 5 秒就必須提供暫停，也會干擾閱讀說明。

### D3：`components/tour/stages/TwoBounceStage.tsx`

**Choice**：整檔改為：

```tsx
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
			<div className="flex h-full w-full items-center justify-center bg-slate-900 text-white max-md:pb-14 max-[375px]:px-4 short:pr-6 short:pb-14 short:pl-10">
				<div className="flex flex-col items-center gap-8 max-md:gap-4 short:grid short:w-full short:max-w-[860px] short:grid-cols-[minmax(0,1fr)_auto] short:gap-x-6 short:gap-y-3">
					<h2 className="text-center text-[clamp(2rem,5vw,4rem)] font-black compact:text-[1.75rem] compact:text-balance short:self-end short:text-xl">
						{t.rich("twoBounceTitle", {
							accent: (chunks) => <span className="text-lime-400">{chunks}</span>,
						})}
					</h2>

					<div className="flex max-w-full flex-col items-center gap-3 short:col-start-2 short:row-span-2 short:row-start-1">
						{/* 規則由圖外的四拍文字與說明完整表達，圖對報讀器隱藏 */}
						<svg
							viewBox="0 0 460 236"
							aria-hidden="true"
							className="h-[236px] w-[460px] max-md:h-[185px] max-md:w-[360px] compact:h-[148px]! compact:w-[288px]! short:h-[min(174px,calc(100dvh-9.5rem))] short:w-[340px]"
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
										fontSize="16"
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
							<text x="4" y={GROUND_Y + 24} fill="#cbd5e1" fontSize="14" fontFamily="sans-serif">
								{t("serverLabel")}
							</text>
							<text
								x="456"
								y={GROUND_Y + 24}
								textAnchor="end"
								fill="#cbd5e1"
								fontSize="14"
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
										fontSize="15"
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
```

重點：
- 犯規對照不另做一套畫面，把同一個場景的進度固定在 `EARLY_VOLLEY_AT`。已讀 `motion` 原始碼確認：`useTransform` 在重新渲染時會改用新的來源並立即更新數值，所以可以直接切換 `source`。
- 圖以 `aria-hidden` 隱藏，規則由四拍文字與說明完整表達。
- 兩種說明疊在同一格並以 `invisible` 切換，高度取較長者，切換時不位移；`invisible` 的文字不會被報讀，也不能被選取。
- 按鈕不加 `aria-pressed`：文字已經隨狀態改變，兩者並用會讓報讀結果互相矛盾。
- `<main>` 已有 `focus-on-dark`，按鈕的焦點框為白色，不需另外處理。
- 內容比原本多，`max-md:` 也保留底部 56px 給跳過按鈕：375×667 英文版估算約 479px，可用 555px。標題不加左右內距：它的第一行高於進度條上緣，加了反而多一行。

**Alternatives considered**：
- 犯規也做成動畫：要另寫一條路線與時間軸，而重點是「停在哪一刻」。
- 同時做第 2 拍（接球方截擊發球）的對照：規則相同，多一個按鈕只會分散注意力。

### D4：矮視窗版面

**Choice**：`app/globals.css` 在 `@custom-variant dark …` 之後加：

```css
/* 手機橫放：高度不足以由上往下排列時改用這個變體。寬度下限排除直向的小手機（另有 compact: 的版面）。 */
@custom-variant short (@media (min-width: 480px) and (max-height: 480px));

/* 小螢幕：寬度小於 375px，或直放但可視高度不超過 660px（例如 iPhone SE 的 Safari 扣掉工具列後約 553px）。 */
@custom-variant compact {
  @media (width < 375px), ((width < 480px) and (height <= 660px)) {
    @slot;
  }
}
```

其他五個 stage 與跳過按鈕在既有 class 字串結尾新增下列 token（`px-` 三個見 D7），並把既有的 `max-[375px]:` 改名為 `compact:`（`px-4` 除外，寬度 375px 以上的左右內距另有設定；見 D8），不改 DOM（兩跳 stage 的 `short:` 已寫在 D3）：

| 檔案（`components/tour/` 下） | 元素 | 新增 token |
|---|---|---|
| `CourtSizeStage.tsx` | 外層 | `short:pr-6 short:pb-14 short:pl-10` |
| `CourtSizeStage.tsx` | 內層 | `short:grid short:w-full short:max-w-[860px] short:grid-cols-[minmax(0,1fr)_auto] short:gap-x-6 short:gap-y-3` |
| `CourtSizeStage.tsx` | h2 | `short:self-end short:text-2xl` |
| `CourtSizeStage.tsx` | 球場圖外框 | `short:col-start-2 short:row-span-2 short:row-start-1 short:h-[170px] short:w-[340px]` |
| `CourtSizeStage.tsx` | 計數列 | `short:flex-col short:gap-1 short:self-start short:text-2xl` |
| `CourtSizeStage.tsx` | 箭頭 | `short:rotate-90` |
| `PlayerGrowthStage.tsx` | 外層 | `short:pr-6 short:pb-14 short:pl-10` |
| `PlayerGrowthStage.tsx` | 內層 | `short:grid short:w-full short:max-w-[860px] short:grid-cols-[minmax(0,1fr)_auto] short:gap-x-6 short:gap-y-3` |
| `PlayerGrowthStage.tsx` | h2 | `short:row-span-2 short:text-2xl max-[375px]:px-4 min-[375px]:max-md:px-10 short:px-0` |
| `PlayerGrowthStage.tsx` | 折線圖 | `short:h-[min(143px,calc(100dvh-11.25rem))] short:w-[380px]` |
| `KitchenViolationStage.tsx` | 外層 | `short:pr-6 short:pb-14 short:pl-10` |
| `KitchenViolationStage.tsx` | 內層 | `short:grid short:w-full short:max-w-[860px] short:grid-cols-[minmax(0,1fr)_auto] short:gap-x-6 short:gap-y-3` |
| `KitchenViolationStage.tsx` | h2 | `short:self-end short:text-2xl max-[375px]:px-4 min-[375px]:max-md:px-10 short:px-0` |
| `KitchenViolationStage.tsx` | 場景圖 | `short:col-start-2 short:row-span-2 short:row-start-1 short:h-[min(205px,calc(100dvh-7.5rem))] short:w-[349px]` |
| `KitchenViolationStage.tsx` | 說明 | `short:self-start` |
| `MaterialsSpectrumStage.tsx` | 外層 | `short:gap-3 short:pb-14` |
| `MaterialsSpectrumStage.tsx` | h2 | `short:text-2xl` |
| `MaterialsSpectrumStage.tsx` | 卡片格線 | `short:grid-cols-3 short:gap-3` |
| `MaterialsSpectrumStage.tsx` | 卡片 | `short:h-auto short:gap-2 short:p-3` |
| `MaterialsSpectrumStage.tsx` | 卡片名稱 | `short:text-3xl` |
| `ClosingStage.tsx` | 外層 | `short:pr-6 short:pb-14 short:pl-10` |
| `ClosingStage.tsx` | 內層 | `short:grid short:w-full short:max-w-[860px] short:grid-cols-[auto_minmax(0,1fr)] short:gap-x-6` |
| `ClosingStage.tsx` | 場景圖 | `short:h-[min(192px,calc(100dvh-7.5rem))] short:w-[340px]` |
| `ClosingStage.tsx` | 標題與按鈕 | `short:gap-4` |
| `ClosingStage.tsx` | h2 | `short:text-2xl max-[375px]:px-4 min-[375px]:max-md:px-10 short:px-0` |
| `TourSkipButton.tsx` | 按鈕 | `short:right-3 short:bottom-3` |

做法：標題與文字在左、圖在右（結尾 stage 的圖在 DOM 中排在文字之前，所以圖在左）；球拍材質改為標題加三欄卡片。底部保留 56px 給跳過按鈕，按鈕本身改為距邊 12px。左側多留的內距避開進度條。

**高度預算**（不含底部 56px；667×375 可用 263px，844×390 可用 278px）。以字級與行高估算，實測結果見 D8：

| stage | 左欄 | 右欄 | 較高者 |
|---|---|---|---|
| 球場大小 | 標題 64＋12＋計數列 104 | 圖 170 | 180 |
| 玩家成長 | 標題 32～96 | 圖 143＋12＋年份 48 | 203 |
| 兩跳規則 | 標題 64＋12＋說明 60＋12＋按鈕 38 | 圖 174＋12＋四拍 20 | 206 |
| 廚房 | 標題 64＋12＋說明 120 | 圖 205 | 205 |
| 球拍材質 | 標題 32＋12＋卡片約 110 | — | 154 |
| 結尾 | 圖 192 | 標題 64＋16＋按鈕 84 | 192 |

都不到 220px。可視高度再低時由圖高的 `min()` 縮小（D8）。

已以 Tailwind 4.3.0 編譯確認：`short:` 的規則排在 `max-md:` 與 `min-[375px]:max-md:` 之後，會蓋過它們；`compact:` 的 `!` 只在寬度小於 480px 時生效，與 `short:`（寬度至少 480px）不會同時成立；`short:row-span-2` 排在 `short:row-start-1` 之前，兩者可以並用。

**Rationale**：六段都是「標題、圖、說明」三塊，用同一組 grid class 就能左右並排。1280×600 高於 480px，不受影響。

**Alternatives considered**：
- 矮視窗取消強制停靠、讓內容自然捲動：與「不取消強制停靠」的裁決衝突。
- 只縮小、不並排：667×375 要同時放下標題、圖與說明，圖高只剩約 90px。

若 gate 量到超出，只能依序調整 `short:` 的尺寸：先把該 stage 的圖等比例縮小 10%，再把標題改為 `short:text-xl`；不得動既有 token 或放寬斷言，並把調整後的值寫回本表。

### D5：文案

`messages/zh-TW.json`、`messages/en.json` 的 `tour` 新增 11 個 key；「犯規」沿用既有的 `tour.fault`。

| key | zh-TW | en |
|---|---|---|
| `tour.serverLabel` | 發球員 | Server |
| `tour.receiverLabel` | 接發球員 | Receiver |
| `tour.bounced` | 落地 | Bounce |
| `tour.stepServe` | 發球 | Serve |
| `tour.stepReturn` | 回發球 | Return |
| `tour.stepThirdShot` | 第三拍 | Third shot |
| `tour.stepFourthShot` | 可以截擊 | Volley allowed |
| `tour.twoBounceCaption` | 發球和回發球都要先落地才能打，從第四拍起可以直接截擊。 | The serve and the return must each bounce before being hit. Volleys are allowed from the fourth shot on. |
| `tour.twoBounceFaultCaption` | 回發球還沒落地，發球方就直接截擊：發球方犯規。 | The serving side volleyed the return before it bounced: a fault against the serving side. |
| `tour.showEarlyVolley` | 如果直接截擊回發球？ | What if you volley the return? |
| `tour.showLegalRally` | 回到正確打法 | Back to the legal rally |

**新增翻譯用語**（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）：

| 中文 | English | 備註 |
|---|---|---|
| 第三拍／第四拍 | third shot／fourth shot | 發球為第一拍 |
| 落地（圖中標記） | Bounce | 名詞；句中用 bounce 作動詞 |

### D6：E2E 與文件

`tests/e2e/helpers/tour-narrow-layout.ts`：

- 新增 `LANDSCAPE_VIEWPORTS`（667×375、844×390、640×360、802×293）與 `SHORT_PORTRAIT_VIEWPORTS`（375×553、430×660、375×661）
- `expectTourFitsNarrowViewport(page, names, viewport: { width: number; height: number } = NARROW_VIEWPORT)`；函式內兩處 `NARROW_VIEWPORT.width` 改為 `viewport.width`；檔頭與函式註解補上橫放。既有呼叫端不改。

`tests/e2e/specs/tour.spec.ts`、`tests/e2e/i18n/tour.spec.ts` 各新增 2 個 test（橫放、較矮的直放），依序以該組尺寸各開一個 `reducedMotion: "reduce"` 的 context，呼叫上述函式。既有函式以未捲出 stage 的外框檢查標題，stage 上緣就是導覽列下緣，因此已涵蓋「標題在導覽列以下」；`invisible` 的說明仍有外框，兩種說明都會被檢查。

`tests/e2e/i18n/tour.spec.ts` 的既有 test「375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍」名稱與既有斷言不變，在最後加上進度條檢查：

```ts
// 常見的直向手機寬度
const RAIL_CHECK_WIDTHS = [360, 375, 390, 412, 430] as const;

// 標題元素是整欄寬，要用 Range 量實際文字的位置
function findRailOverlaps(stage: Element): string[] {
	stage.closest("main")!.scrollTo({ top: (stage as HTMLElement).offsetTop, behavior: "instant" });
	const rail = document.querySelector('[role="progressbar"]')!.getBoundingClientRect();
	return Array.from(stage.querySelectorAll("h2, ol")).flatMap((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		return Array.from(range.getClientRects())
			.filter(
				(box) =>
					box.left < rail.right && box.right > rail.left && box.top < rail.bottom && box.bottom > rail.top,
			)
			.map((box) => `${element.textContent} [${Math.round(box.left)}, ${Math.round(box.top)}]`);
	});
}

// 接在既有的跳過按鈕檢查之後
for (const width of RAIL_CHECK_WIDTHS) {
	await page.setViewportSize({ width, height: MOBILE_VIEWPORT.height });
	for (const stage of STAGES) {
		await expect
			.poll(() => stageLocator(page, stage.id).evaluate(findRailOverlaps), {
				message: `${width}px 寬時 ${stage.id} 的文字不應壓到進度條`,
			})
			.toEqual([]);
	}
}
```

`nextjs-pickball/CLAUDE.md`「目錄約定」的 `tour-experience：useEnterAnimationProgress…` 一列之後加一條：「`/tour` 的版面有兩組特例，都定義在 `globals.css`：`compact:`（寬度小於 375px，或直放但可視高度不超過 660px）與 `short:`（手機橫放）。窄螢幕的標題另以左右內距避開左側進度條。調整 stage 內容時兩組都要能放下，由 `tests/e2e/helpers/tour-narrow-layout.ts` 驗收；場景動畫的座標與時間軸寫在 `*Scene.ts` 純函式並附單元測試。」

### D7：標題避開左側進度條

**Choice**：結尾、廚房、玩家成長三段的 h2 加 `max-[375px]:px-4 min-[375px]:max-md:px-10 short:px-0`；兩跳規則的四拍文字與說明用同一組。文字因此離視窗左右至少 32px（375px 以上為 40px），英文標題改為兩行，進度條與字級不變。

320～374px 用較小的 `px-4`，因為外層已有 16px；這個值讓 320px 寬時的標題行數與現在相同，不影響既有的高度餘裕。

**Alternatives considered**：
- 六段都加：球場大小與球拍材質的標題在進度條上方，不會重疊，加了反而多一行。
- 窄螢幕隱藏進度條：手機上就看不出還有幾段。

### D8：審查處置

- **較矮的直放手機**：審查推算兩跳規則段落在 375×553（iPhone SE 的 Safari）會被「跳過」蓋住。實測英文版六段都有重疊或裁切，中文版的球場大小段落也有。小螢幕版面改以 `compact:` 表達，寬度小於 375px 之外，也套用到直放且可視高度不超過 660px 的手機；球場大小段落的底部比照兩跳規則改為 `max-md:pb-14`。375×667 以上除了這個底部間距，版面不變。
- **較矮的橫放**：實測 802×293（Android 瀏覽器扣掉工具列）有四段超出，圖高改為 `min(原高度, calc(100dvh - 其餘內容))`；640×360 英文兩跳規則的標題超出 5px，該標題改為 `short:text-xl`。
- **支援下限**：規格寫明寬 640px、高 290px 以上保證完整。568×320（2016 年的 iPhone SE 橫放）不保證。
- **實測範圍**：中英各 22 種尺寸，由 320×568 到 915×300，除下限以外全部通過；正式 E2E 保留 8 種。
- **犯規對照的畫面沒有測試守住**：補上四拍、落地、球與發球員位置的檢查。
- **「5 秒內結束」沒有守住**：補上實際收到的秒數與等速。
- **「看正確打法」像是會重播**：改為「回到正確打法」。

### 授權修改的既有測試

只能依下表修改；其他既有測試轉紅時停下回報。

| 檔案 | 修改 | 依據 |
|---|---|---|
| `components/tour/shared/ScrollTimelineProvider.test.tsx` | 新增 1 個 it | D2 |
| `hooks/useEnterAnimationProgress.test.ts` | 新增 1 個 it | D2 |
| `app/[locale]/tour/__snapshots__/page.zh-text.test.tsx.snap` | 以 `-u` 更新：`text` 與兩跳規則那一個 `blocks` 項目，標題之後多出圖中文字、四拍、兩種說明與按鈕；`emphasis`、`ariaLabels` 不變 | D3、D5 |
| `tests/e2e/helpers/tour-narrow-layout.ts`、`tests/e2e/specs/tour.spec.ts`、`tests/e2e/i18n/tour.spec.ts` | 見 D6 | D6 |

預期不改即綠：`page.en.test.tsx`、`page-structure.test.tsx`、`ClosingStage.test.tsx`、`kitchenScene.test.ts`、`closingScene.test.ts`、`app/globals.*.test.ts`、i18n 守門。

### TDD 分層與預期紅燈

| 檔案 | 新 it | 預期紅燈 |
|---|---|---|
| `components/tour/stages/twoBounceScene.test.ts`（新） | 7 | 整檔失敗（`./twoBounceScene` 不存在，0 個 it 執行） |
| `hooks/useEnterAnimationProgress.test.ts` | 1 | 1 failed，既有全過 |
| `components/tour/shared/ScrollTimelineProvider.test.tsx` | 1 | 1 failed，既有 4 個全過 |
| `components/tour/stages/TwoBounceStage.test.tsx`（新） | 4＋2 | 4 failed；審查後補的 2 個為 regression guard |
| `app/globals.short-viewport.test.ts`（新） | 2 | 各 1 failed |

共 17 個新 it：15 個真紅燈，2 個 regression guard。五個 stage 的 class token 屬樣式，由 E2E 驗收；E2E 不走紅燈流程（專案慣例）。

## Risks / Trade-offs

- [Risk] 320 寬時圖只有 288px 寬，圖中文字約 9～10px → Mitigation：規則由圖外 14px 的文字表達，圖中只有編號與短標籤。
- [Risk] 標題寬度以字型檔計算，沒有在瀏覽器量測 → Mitigation：gate 以五種寬度實測文字與進度條的位置。
- [Risk] 320×568 的英文版內容約 430px，可用 456px → Mitigation：既有的 320 寬 E2E 會檢查。
- [Risk] `aria-live` 搭配 `visibility` 切換的報讀效果沒有真機驗證 → 可接受：按鈕文字本身也會改變。
- [Risk] 犯規對照時頭頂編號 1 留在原發球位置，球員已往前 → 可接受：編號表示發球的位置。
- [Risk] 球網與球員高度為了看得清楚而放大，不是真實比例 → 圖中不標尺寸，不會誤導。
- [Risk] 未合併的 `change/site-editorial-redesign` 分支也改這些檔案 → 該分支合併時再處理，不在本 change 範圍。

## Migration Plan

純前端，沒有資料變更。部署後即生效；回復時還原合併 commit 即可。

## Open Questions

無。
