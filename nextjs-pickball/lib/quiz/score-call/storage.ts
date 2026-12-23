// 報分練習的最佳紀錄：只存在這台裝置，儲存不可用時當作沒有紀錄，仍可練習。
export const SCORE_CALL_BEST_KEY = "quiz:score-call:best:v1";

export function loadBestScore(): number {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(SCORE_CALL_BEST_KEY) ?? "0");
		return typeof parsed === "number" && Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
	} catch {
		return 0;
	}
}

/** 只在超過目前紀錄時寫入；每次都重新讀取，另一個分頁寫入的較高紀錄才不會被蓋掉。 */
export function saveBestScore(score: number): void {
	if (score <= loadBestScore()) return;
	try {
		localStorage.setItem(SCORE_CALL_BEST_KEY, JSON.stringify(score));
	} catch {
		// 無痕模式或儲存空間被禁用時只是不保存紀錄，不影響練習
	}
}
