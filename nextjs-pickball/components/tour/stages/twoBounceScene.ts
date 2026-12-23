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
