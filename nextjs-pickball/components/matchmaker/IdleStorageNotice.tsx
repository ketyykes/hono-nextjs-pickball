"use client";

import { useTranslations } from "next-intl";
import { useSession } from "@/hooks/useSession";
import { Link } from "@/i18n/navigation";
import { deletesIdleStorage } from "@/lib/idle-storage-deletion";

const LINK_CLASS = "inline-flex min-h-11 items-center font-medium underline underline-offset-4";

/**
 * 訪客的名單可能被瀏覽器清掉的提示。由頁面在本機名單讀入後才渲染，所以只在瀏覽器執行，
 * 可以直接讀 navigator 與 window，沒有 hydration 不一致的問題。
 */
export function IdleStorageNotice() {
	const t = useTranslations("players.idleStorage");
	const session = useSession();
	// 本機備援由畫面底部的常駐提示說明
	if (session.status === "loading" && session.localFallback === true) return null;

	const isAffected = deletesIdleStorage({
		userAgent: navigator.userAgent,
		maxTouchPoints: navigator.maxTouchPoints,
		isHomeScreenApp: window.matchMedia("(display-mode: standalone)").matches,
	});
	if (!isAffected) return null;

	return (
		<div className="rounded-md border px-4 pt-3 pb-1 text-sm">
			<p>{t("message")}</p>
			<div className="flex flex-wrap gap-x-6">
				{session.status === "ready" && session.authEnabled && (
					<Link href="/login" className={LINK_CLASS}>
						{t("signIn")}
					</Link>
				)}
				<Link href="/matchmaker/data" className={LINK_CLASS}>
					{t("backup")}
				</Link>
			</div>
		</div>
	);
}
