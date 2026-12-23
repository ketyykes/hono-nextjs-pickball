// 每日挑戰的紀錄規則，純函式。只存所選索引：題組可由編號重算，分數與錯題不另存，避免互相矛盾。

export interface DailyResult {
	/** 挑戰編號，見 `challenge.ts` 的 `getChallengeNumber`。 */
	number: number;
	/** 每題所選的選項索引，依題序排列。 */
	choices: number[];
}

export interface DailyRecord {
	last: DailyResult | null;
	/** 到 `last` 為止的連續天數；是否還在連續中由 `currentStreak` 判斷。 */
	streak: number;
	bestStreak: number;
}

export const EMPTY_DAILY_RECORD: DailyRecord = { last: null, streak: 0, bestStreak: 0 };

/** 回傳加入這次結果後的紀錄；不該改寫時原樣回傳。`today` 為寫入當下的編號。 */
export function recordResult(record: DailyRecord, result: DailyResult, today: number): DailyRecord {
	const { last } = record;
	if (last !== null) {
		// 只有當天第一次作答算數。
		if (last.number === result.number) return record;
		// 停在舊題的分頁較晚完成時，不可蓋掉較新的紀錄。晚於今天的紀錄來自調快過的時鐘，不受保護，否則會一直無法記錄。
		if (last.number > result.number && last.number <= today) return record;
	}
	const streak = last?.number === result.number - 1 ? record.streak + 1 : 1;
	return { last: result, streak, bestStreak: Math.max(record.bestStreak, streak) };
}

/** 今天或昨天有完成才算還在連續中。 */
export function currentStreak(record: DailyRecord, challengeNumber: number): number {
	const lastNumber = record.last?.number;
	const isAlive = lastNumber === challengeNumber || lastNumber === challengeNumber - 1;
	return isAlive ? record.streak : 0;
}
