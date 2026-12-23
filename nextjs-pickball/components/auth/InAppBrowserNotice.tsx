"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getPathname } from "@/i18n/navigation";
import type { InAppBrowser } from "@/lib/in-app-browser";

interface InAppBrowserNoticeProps {
	browser: InAppBrowser;
	/** 說明段落的 id，供 Google 按鈕以 aria-describedby 指向 */
	descriptionId: string;
}

/** 在 App 內建瀏覽器開啟登入頁時的說明；放在 Google 按鈕上方。 */
export function InAppBrowserNotice({ browser, descriptionId }: InAppBrowserNoticeProps) {
	const t = useTranslations("login");
	const locale = useLocale();
	return (
		<div className="flex flex-col gap-3 rounded-md border p-4 text-sm">
			<p id={descriptionId}>{browser === "line" ? t("inAppLine") : t("inAppOther")}</p>
			{browser === "line" && (
				<>
					<Button asChild className="min-h-11">
						{/* 不用站內 Link：client 端換頁不會讓 LINE 看到這個參數 */}
						<a href={`${getPathname({ href: "/login", locale })}?openExternalBrowser=1`}>{t("openInBrowser")}</a>
					</Button>
					<p>{t("openInBrowserFallback")}</p>
				</>
			)}
			<p className="text-muted-foreground">{t("inAppDataNotice")}</p>
		</div>
	);
}
