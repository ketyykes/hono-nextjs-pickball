import type { Round } from "@pickball/core/matchmaker/round-types";
import { fetchRemoteRound } from "@/lib/sync/round-api";
import { ROUND_STORAGE_KEY } from "./storage-keys";

/**
 * 訂閱「使用者回到這個計分板頁」的時機，回傳取消函式。
 * 不做計時防抖：防抖會讓行為依賴計時，也可能吞掉真正的第二次變更；
 * 本機靠重讀的冪等、雲端靠讀取器的單一在途去重。
 */
export function subscribePageRevisit(
	onRevisit: () => void,
	options: { watchLocalRound: boolean },
): () => void {
	// 切到背景時也會觸發 visibilitychange，只有回到前景才需要重讀
	function handleVisibilityChange(): void {
		if (document.visibilityState === "visible") {
			onRevisit();
		}
	}

	function handleFocus(): void {
		onRevisit();
	}

	// storage 事件只在「其他」文件寫入時觸發，正好對應另一個分頁改了本輪設定
	function handleStorage(event: StorageEvent): void {
		if (event.key === ROUND_STORAGE_KEY) {
			onRevisit();
		}
	}

	document.addEventListener("visibilitychange", handleVisibilityChange);
	window.addEventListener("focus", handleFocus);
	if (options.watchLocalRound) {
		window.addEventListener("storage", handleStorage);
	}

	return () => {
		document.removeEventListener("visibilitychange", handleVisibilityChange);
		window.removeEventListener("focus", handleFocus);
		window.removeEventListener("storage", handleStorage);
	};
}

/**
 * 以單一世代（帳號）為單位讀取雲端本輪回合。
 * 讀取失敗一律不提示也不改狀態：計分板的可信資料是已載入的分槽，
 * 回合只用來對齊尚未開打的設定，下一次回到頁面會再試。
 */
export function createRemoteRoundReader(
	userId: string,
	handlers: { onRound: (round: Round) => void; onUnauthorized: () => void },
): { read: () => void; dispose: () => void } {
	let inFlight = false;
	let disposed = false;

	async function readOnce(): Promise<void> {
		inFlight = true;
		try {
			const result = await fetchRemoteRound(userId);
			// 世代結束後才到達的結果不得套用
			if (disposed) {
				return;
			}
			if (result.kind === "ok") {
				const round = result.value?.data;
				if (round) {
					handlers.onRound(round);
				}
				return;
			}
			if (result.kind === "unauthorized") {
				handlers.onUnauthorized();
			}
		} catch {
			// 網路例外視同讀取失敗，維持目前畫面
		} finally {
			inFlight = false;
		}
	}

	return {
		read: () => {
			if (inFlight || disposed) {
				return;
			}
			void readOnce();
		},
		dispose: () => {
			disposed = true;
		},
	};
}
