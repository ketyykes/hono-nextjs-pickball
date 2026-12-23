import type { Metadata } from "next";
import { Scoreboard } from "@/components/scoreboard/Scoreboard";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pickMessages } from "@/i18n/pick-messages";
import { pageMetadata } from "@/i18n/page-metadata";
import { canonicalFor } from "@/i18n/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "scoreboard", { alternates: canonicalFor(locale, "/scoreboard") });
}

interface ScoreboardPageProps {
	// Next.js 16：searchParams 為 Promise，MUST await 後取值
	// （已實測 node_modules/next/dist/docs 的 page.md）。同名 query string 重複出現時
	// 值為 string[]，此頁只取單一 matchId，因此收斂為單一 string | null。
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
	params: Promise<{ locale: Locale }>;
}

export default async function ScoreboardPage({ searchParams, params }: ScoreboardPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const messages = await getMessages();
	const t = await getTranslations("navbar");
	const query = await searchParams;
	const rawMatch = query.match;
	const matchId = Array.isArray(rawMatch) ? (rawMatch[0] ?? null) : (rawMatch ?? null);

	return (
		<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.scoreboard)}>
			{/* main 不設高度與內距：Scoreboard 自己鎖高，任何額外高度都會產生捲軸。 */}
			<main>
				<h1 className="sr-only">{t("links.scoreboard")}</h1>
				{/* key 綁 matchId：「改用獨立計分板」出口若走 soft navigation（同頁 URL 只是
				    拿掉 query），Scoreboard 元件不會因此重新 mount，useScoreboardStore 的
				    read effect（依賴陣列為 []）不會重跑，會卡在原本的綁定狀態。 */}
				<Scoreboard key={matchId ?? "standalone"} matchId={matchId} />
			</main>
		</NextIntlClientProvider>
	);
}
