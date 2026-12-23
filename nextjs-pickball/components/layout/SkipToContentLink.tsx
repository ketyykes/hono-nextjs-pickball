"use client";

import type { MouseEvent } from "react";
import { useTranslations } from "next-intl";

/** JavaScript 停用時的跳轉目標；app/site-document.tsx 在頁面內容之前放這個錨點。 */
export const CONTENT_ANCHOR_ID = "main-content";

// 鍵盤使用者的第一個停留點。平時只供報讀器讀取，取得焦點才顯示，層級高於導覽列（z-110）、低於對話框（z-130）。
export function SkipToContentLink() {
	const t = useTranslations("navbar");

	const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
		const main = document.querySelector("main");
		if (!main) return;
		// 不讓瀏覽器改網址的錨點：/live 以錨點存放分享碼，改掉會變成「連結無法使用」。
		event.preventDefault();
		main.tabIndex = -1;
		main.focus({ preventScroll: true });
		main.scrollIntoView({ block: "start" });
	};

	return (
		<a
			href={`#${CONTENT_ANCHOR_ID}`}
			onClick={onClick}
			data-print="hide"
			className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[120] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-md"
		>
			{t("skipToContent")}
		</a>
	);
}
