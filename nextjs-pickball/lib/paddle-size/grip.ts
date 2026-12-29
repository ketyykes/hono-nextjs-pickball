// 握把尺寸：掌心中間橫紋到無名指指尖的長度，就是適合的握把周長。量法與「不確定選小的」和指南的規格段落相同。

const CM_PER_INCH = 2.54;
const toCm = (inches: number) => Math.round(inches * CM_PER_INCH * 10) / 10;

/** 市面上常見的尺寸，由小到大。 */
export const GRIP_SIZES = [
	{ inches: 4, cm: toCm(4) },
	{ inches: 4.25, cm: toCm(4.25) },
	{ inches: 4.5, cm: toCm(4.5) },
] as const;

/** 手掌長度的合理範圍（公分）；超出時多半是量錯或單位填錯。 */
export const HAND_LENGTH_RANGE = { min: 7, max: 15 } as const;

export interface GripResult {
	size: (typeof GRIP_SIZES)[number];
	/** between：介於兩個尺寸之間而選小的；smallest：比最小的還小 */
	fit: "exact" | "between" | "smallest";
}

/** 取不超過手掌長度的最大尺寸；長度不合理時回傳 null。 */
export function gripFor(handLengthCm: number): GripResult | null {
	const isPlausible = handLengthCm >= HAND_LENGTH_RANGE.min && handLengthCm <= HAND_LENGTH_RANGE.max;
	if (!isPlausible) return null;
	const size = GRIP_SIZES.findLast(({ cm }) => cm <= handLengthCm);
	if (size === undefined) return { size: GRIP_SIZES[0], fit: "smallest" };
	const isLargest = size === GRIP_SIZES.at(-1);
	return { size, fit: size.cm === handLengthCm || isLargest ? "exact" : "between" };
}
