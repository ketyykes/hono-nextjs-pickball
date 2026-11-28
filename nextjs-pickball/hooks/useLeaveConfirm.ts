"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { shouldConfirmLeave } from "@/lib/scoreboard/recording/navigation-guard";

interface UseLeaveConfirmOptions {
	/** 為 true 時才攔截站內連結 */
	active: boolean;
	/**
	 * 使用者按「仍要離開」後呼叫。同源連結傳 `路徑＋查詢＋錨點`（以 `/` 開頭），
	 * 跨源連結傳完整網址，呼叫端可據此選 `router.push` 或 `location.assign`。
	 */
	onNavigate: (url: string) => void;
}

interface UseLeaveConfirmResult {
	/** 等待使用者確認的目的地；沒有待確認的連結為 null */
	pendingHref: string | null;
	/** 「留在此頁」：放棄這次導航 */
	stay: () => void;
	/** 「仍要離開」：導航到被攔下的連結 */
	leave: () => void;
}

function toNavigationUrl(anchor: HTMLAnchorElement): string {
	const destination = new URL(anchor.getAttribute("href") ?? "", window.location.href);
	if (destination.origin === window.location.origin) {
		return `${destination.pathname}${destination.search}${destination.hash}`;
	}
	return destination.href;
}

// 以 document 的 capture 階段攔截點擊：React 的事件掛在 root，capture 先於它執行，
// 才能在 Next Link 的 onClick 之前擋下，一個 listener 涵蓋頁面上所有連結。
export function useLeaveConfirm({ active, onNavigate }: UseLeaveConfirmOptions): UseLeaveConfirmResult {
	const [pendingHref, setPendingHref] = useState<string | null>(null);

	const onNavigateRef = useRef(onNavigate);
	useEffect(() => {
		onNavigateRef.current = onNavigate;
	});

	useEffect(() => {
		if (!active) return;
		const onClick = (event: MouseEvent): void => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			const anchor = target.closest("a[href]");
			if (!(anchor instanceof HTMLAnchorElement)) return;

			const needsConfirm = shouldConfirmLeave(
				{
					button: event.button,
					ctrlKey: event.ctrlKey,
					metaKey: event.metaKey,
					shiftKey: event.shiftKey,
					altKey: event.altKey,
					href: anchor.getAttribute("href") ?? "",
					target: anchor.getAttribute("target"),
					download: anchor.hasAttribute("download"),
				},
				window.location.href,
			);
			if (!needsConfirm) return;

			event.preventDefault();
			event.stopPropagation();
			setPendingHref(toNavigationUrl(anchor));
		};

		document.addEventListener("click", onClick, true);
		return () => {
			document.removeEventListener("click", onClick, true);
			// 不再需要保護時，尚未回答的確認也一併作廢，避免之後又彈出過期的確認框
			setPendingHref(null);
		};
	}, [active]);

	const stay = useCallback(() => {
		setPendingHref(null);
	}, []);

	const leave = useCallback(() => {
		if (pendingHref === null) return;
		setPendingHref(null);
		onNavigateRef.current(pendingHref);
	}, [pendingHref]);

	return { pendingHref, stay, leave };
}
