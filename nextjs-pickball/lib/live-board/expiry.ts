const MS_PER_MINUTE = 60 * 1000;

export interface RemainingTime {
	hours: number;
	minutes: number;
	/** 不足 1 分鐘也視為已過期，畫面不會顯示「剩 0 小時 0 分」卻仍標示為有效。 */
	expired: boolean;
}

/** 距到期的剩餘時間，以分鐘無條件捨去；已過期時為 0。 */
export function remainingTime(expiresAt: string, now: number): RemainingTime {
	const totalMinutes = Math.max(0, Math.floor((Date.parse(expiresAt) - now) / MS_PER_MINUTE));
	return {
		hours: Math.floor(totalMinutes / 60),
		minutes: totalMinutes % 60,
		expired: totalMinutes === 0,
	};
}
