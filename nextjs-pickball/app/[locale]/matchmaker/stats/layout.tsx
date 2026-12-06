// app/[locale]/matchmaker/stats/layout.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/i18n/page-metadata";

// 本區段的 page.tsx 是 client component，無法匯出 generateMetadata，所以頁面標題放在這個 layout。
// layout 本身不輸出任何 DOM，只回傳 children。
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "matchmakerStats");
}

export default async function MatchmakerStatsLayout({
	children,
	params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: Locale }> }>) {
	const { locale } = await params;
	setRequestLocale(locale);
	return children;
}
