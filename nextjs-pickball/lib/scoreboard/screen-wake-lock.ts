/**
 * 計分板進行中的螢幕常亮：呼叫即開始持有，回傳停止函式。
 * 瀏覽器 API 只在函式內觸碰，模組層級零副作用，SSR 匯入安全。
 *
 * 與 `hooks/useRecordingSession.ts` 的錄影常亮各自獨立、刻意不共用：
 * 錄影失敗時要回報並顯示提示，計分板失敗時必須完全靜默，兩者語意不同；
 * 共用會讓錄影的真機行為跟著改動。兩邊各持有自己的 sentinel、互不釋放。
 */
export function holdScreenWakeLock(): () => void {
	let stopped = false;
	let requesting = false;
	let sentinel: WakeLockSentinel | null = null;

	// 靜默釋放：釋放被拒或替身回傳非 promise 都不可外洩成未處理的 rejection 或例外
	const releaseQuietly = (target: WakeLockSentinel): void => {
		try {
			void target.release().catch(() => {});
		} catch {
			// 同步拋出也一併略過
		}
	};

	const onSentinelReleased = (): void => {
		// 頁面進入背景時瀏覽器會自行釋放；清掉參照，回到前景才會重新申請
		sentinel = null;
	};

	const acquire = async (): Promise<void> => {
		if (stopped || sentinel || requesting || document.visibilityState !== "visible") return;
		requesting = true;
		try {
			// 不支援（沒有 wakeLock）時這裡會拋出，同樣走靜默降級
			const acquired = await navigator.wakeLock.request("screen");
			if (stopped) {
				// 申請期間已停止：晚到的 sentinel 不屬於任何人，立即釋放
				releaseQuietly(acquired);
				return;
			}
			sentinel = acquired;
			acquired.addEventListener("release", onSentinelReleased);
		} catch {
			// 被拒或不支援都不提示；仍在持有期間時，下一次回到可見會再試
		} finally {
			requesting = false;
		}
	};

	const onVisibilityChange = (): void => {
		void acquire();
	};

	document.addEventListener("visibilitychange", onVisibilityChange);
	void acquire();

	return () => {
		stopped = true;
		document.removeEventListener("visibilitychange", onVisibilityChange);
		if (sentinel) {
			sentinel.removeEventListener("release", onSentinelReleased);
			releaseQuietly(sentinel);
			sentinel = null;
		}
	};
}
