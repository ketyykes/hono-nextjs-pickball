import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { LiveBoardClient } from "@/components/live-board/LiveBoardClient";
import type { Locale } from "@/i18n/routing";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pickMessages } from "@/i18n/pick-messages";
import { pageMetadata } from "@/i18n/page-metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return {
		...(await pageMetadata(locale, "liveBoard", { robots: { index: false, follow: false } })),
		// 分享碼在 fragment；fragment 本來就不會進 Referer，這裡再關掉整個 Referer 當作第二道防線
		referrer: "no-referrer",
	};
}

interface LiveBoardPageProps {
	params: Promise<{ locale: Locale }>;
}

// 不讀 searchParams、cookie 或 header，維持靜態產出；分享碼只由瀏覽器端的 fragment 取得。
export default async function LiveBoardPage({ params }: LiveBoardPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const messages = await getMessages();
	return (
		<main className="min-h-screen bg-background pt-14">
			<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.live)}>
				<LiveBoardClient />
			</NextIntlClientProvider>
		</main>
	);
}
