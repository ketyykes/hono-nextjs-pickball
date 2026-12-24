"use client";

import { useTranslations } from "next-intl";
import { NOTICE_LINK_CLASS } from "@/components/matchmaker/IdleStorageNotice";
import { useSession } from "@/hooks/useSession";
import { Link, usePathname } from "@/i18n/navigation";
import { loginHref } from "@/lib/auth/login-return";
import { currentBrowserTraits, hasSeparateHomeScreenStorage } from "@/lib/idle-storage-deletion";

/**
 * iPhone 由主畫面以網頁 App 開啟時，資料與瀏覽器分開保存：名單為空時說明原名單在哪裡。
 * 由頁面在本機名單讀入後才渲染，所以只在瀏覽器執行，沒有 hydration 不一致的問題。
 */
export function HomeScreenRosterNotice() {
	const t = useTranslations("players.homeScreen");
	const session = useSession();
	const pathname = usePathname();
	// 本機備援由畫面底部的常駐提示說明
	if (session.status === "loading" && session.localFallback === true) return null;
	if (!hasSeparateHomeScreenStorage(currentBrowserTraits())) return null;

	return (
		<div className="rounded-md border px-4 pt-3 pb-1 text-sm">
			<p>{t("message")}</p>
			<div className="flex flex-wrap gap-x-6">
				{/* 匯入在前：登入連結等 session 回應才出現，不能推動已經顯示的連結 */}
				<Link href="/matchmaker/data" className={NOTICE_LINK_CLASS}>
					{t("restore")}
				</Link>
				{session.status === "ready" && session.authEnabled && (
					<Link href={loginHref(pathname)} className={NOTICE_LINK_CLASS}>
						{t("signIn")}
					</Link>
				)}
			</div>
		</div>
	);
}
