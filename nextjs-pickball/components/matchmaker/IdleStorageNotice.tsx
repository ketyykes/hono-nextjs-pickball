"use client";

import { useTranslations } from "next-intl";
import { useSession } from "@/hooks/useSession";
import { Link, usePathname } from "@/i18n/navigation";
import { loginHref } from "@/lib/auth/login-return";
import { deletesIdleStorage } from "@/lib/idle-storage-deletion";
import { detectInAppBrowser } from "@/lib/in-app-browser";

const LINK_CLASS = "inline-flex min-h-11 items-center font-medium underline underline-offset-4";

/**
 * 訪客的名單可能被瀏覽器清掉的提示。由頁面在本機名單讀入後才渲染，所以只在瀏覽器執行，
 * 可以直接讀 navigator 與 window，沒有 hydration 不一致的問題。
 */
export function IdleStorageNotice() {
	const t = useTranslations("players.idleStorage");
	const session = useSession();
	const pathname = usePathname();
	// 本機備援由畫面底部的常駐提示說明
	if (session.status === "loading" && session.localFallback === true) return null;

	const isAffected = deletesIdleStorage({
		userAgent: navigator.userAgent,
		maxTouchPoints: navigator.maxTouchPoints,
		isHomeScreenApp: window.matchMedia("(display-mode: standalone)").matches,
	});
	if (!isAffected) return null;
	// App 內建的瀏覽器不能用 Google 登入，改到手機瀏覽器登入又看不到這份名單
	const canSignInHere =
		session.status === "ready" && session.authEnabled && detectInAppBrowser(navigator.userAgent) === null;

	return (
		<div className="rounded-md border px-4 pt-3 pb-1 text-sm">
			<p>{t("message")}</p>
			<div className="flex flex-wrap gap-x-6">
				{/* 備份在前：登入連結等 session 回應才出現，不能推動已經顯示的連結 */}
				<Link href="/matchmaker/data" className={LINK_CLASS}>
					{t("backup")}
				</Link>
				{canSignInHere && (
					<Link href={loginHref(pathname)} className={LINK_CLASS}>
						{t("signIn")}
					</Link>
				)}
			</div>
		</div>
	);
}
