// app/[locale]/matchmaker/history/page.tsx
import type { Metadata } from "next";
import { HistoryModeSwitch } from "@/components/matchmaker/HistoryModeSwitch";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/i18n/page-metadata";
import { canonicalFor } from "@/i18n/seo";

// 歷史頁入口。本檔刻意不標 "use client"：畫面狀態與資料讀取全部委派 HistoryModeSwitch（依登入態擇一渲染 HistoryView 或 RemoteHistoryView）
// （page.tsx 是 server component 慣例的入口層，
// 塞 "use client" 與狀態會讓路由入口同時承擔兩種角色）。
//
// MUST 可被直接開啟，不相依任何前一畫面留下的記憶體狀態（spec「歷史頁的導覽入口」）。
interface MatchmakerHistoryPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "matchmakerHistory", { alternates: canonicalFor(locale, "/matchmaker/history") });
}

export default async function MatchmakerHistoryPage({ params }: MatchmakerHistoryPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations("matchmakerHistory");
	return (
		<main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
			<div>
				<h1 className="text-2xl font-bold">{t("page.title")}</h1>
				<p className="text-sm text-muted-foreground">{t("page.description")}</p>
			</div>
			<HistoryModeSwitch />
		</main>
	);
}
