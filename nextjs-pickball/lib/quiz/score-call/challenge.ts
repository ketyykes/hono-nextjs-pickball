// 同題挑戰的網址片段：`#c=<種子的 36 進位>-<答對題數>`。連結會留在聊天紀錄裡，格式不可改。
export interface ScoreCallChallenge {
	/** 決定計分題的種子，0 以上、小於 2 的 32 次方。 */
	seed: number;
	/** 送出挑戰的人答對幾題。 */
	score: number;
}

const CHALLENGE_PATTERN = /^#c=([0-9a-z]{1,7})-(\d{1,4})$/;

export function challengeHash({ seed, score }: ScoreCallChallenge): string {
	return `#c=${seed.toString(36)}-${score}`;
}

/** 讀取網址片段；格式不符（例如連結被截斷）回 `null`，當作一般練習。 */
export function parseChallenge(hash: string): ScoreCallChallenge | null {
	const match = CHALLENGE_PATTERN.exec(hash);
	if (match === null) return null;
	const seed = Number.parseInt(match[1], 36);
	return seed < 2 ** 32 ? { seed, score: Number(match[2]) } : null;
}
