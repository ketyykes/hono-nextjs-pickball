// app/[locale]/matchmaker/layout.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MatchmakerTabs } from "@/components/matchmaker/MatchmakerTabs";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pickMessages } from "@/i18n/pick-messages";
import { pageMetadata } from "@/i18n/page-metadata";
import { canonicalFor } from "@/i18n/seo";

// 對戰頁（/matchmaker）是 client component，無法匯出 generateMetadata，標題放在區段 layout。
// 其餘子頁會由各自的 layout 或 page 覆蓋這個標題。
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "matchStage", { alternates: canonicalFor(locale, "/matchmaker") });
}

// matchmaker 區段外框：對戰頁（/matchmaker）、參賽者名單頁（/matchmaker/players）
// 與歷史頁（/matchmaker/history）共用同一份區段導覽，三頁因此都能互相切換
// （spec「對戰頁路由與 matchmaker 區段動線」，SHALL NOT 只在對戰頁提供單向連結）。本檔屬例外層（純入口），
// 不含邏輯——邏輯全數下放 MatchmakerTabs／section-nav.ts。
// 巢狀 NextIntlClientProvider 只傳 matchmaker 範圍（同步提示用 sync、核心錯誤訊息用 errors、matchmakerNav 為五頁共用的區段導覽，其餘新增 namespace 為對戰頁與參賽者頁所用）；它整包取代
// site-document 的上層 provider，範圍內 client 元件用到的 namespace 要在 CLIENT_NAMESPACES 逐項列出。
// pt-14 對齊全站固定 navbar 高度（--site-nav-h，見 app/globals.css），
// 沿用 app/[locale]/quiz/page.tsx 既有的做法。
export default async function MatchmakerLayout({
	children,
	params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: Locale }> }>) {
	const { locale } = await params;
	setRequestLocale(locale);
	const messages = await getMessages();
	return (
		<div className="min-h-screen bg-background pt-14">
			<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.matchmaker)}>
				<MatchmakerTabs />
				{children}
			</NextIntlClientProvider>
		</div>
	);
}
