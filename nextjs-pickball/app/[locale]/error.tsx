"use client";

import { useLocale, useTranslations } from "next-intl";

import { ErrorPanel } from "@/components/layout/ErrorPanel";
import { getPathname } from "@/i18n/navigation";

interface PageErrorProps {
	/** 重新向伺服器取得這一頁並重繪；reset 只清掉錯誤狀態，資料造成的錯誤會立刻再發生 */
	unstable_retry: () => void;
}

// 渲染在 app/site-document.tsx 的 shell provider 之下、各頁自己的 provider 之外，文案因此登記在 shell。
export default function PageError({ unstable_retry }: PageErrorProps) {
	const t = useTranslations("errorPage");
	const locale = useLocale();

	return (
		<main className="min-h-screen bg-background pt-(--site-nav-h)">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<ErrorPanel
					title={t("title")}
					description={t("description")}
					retryLabel={t("retry")}
					backHomeLabel={t("backHome")}
					homeHref={getPathname({ locale, href: "/" })}
					onRetry={unstable_retry}
				/>
			</div>
		</main>
	);
}
