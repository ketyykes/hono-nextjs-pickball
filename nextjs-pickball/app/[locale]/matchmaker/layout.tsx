// app/[locale]/matchmaker/layout.tsx
import type { ReactNode } from "react";
import { MatchmakerTabs } from "@/components/matchmaker/MatchmakerTabs";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

// matchmaker 區段外框：對戰頁（/matchmaker）、參賽者名單頁（/matchmaker/players）
// 與歷史頁（/matchmaker/history）共用同一份區段導覽，三頁因此都能互相切換
// （spec「對戰頁路由與 matchmaker 區段動線」，SHALL NOT 只在對戰頁提供單向連結）。本檔屬例外層（純入口），
// 不含邏輯——邏輯全數下放 MatchmakerTabs／section-nav.ts。
// pt-14 對齊全站固定 navbar 高度（--site-nav-h，見 app/globals.css），
// 沿用 app/[locale]/quiz/page.tsx 既有的做法。
export default async function MatchmakerLayout({
	children,
	params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: Locale }> }>) {
	const { locale } = await params;
	setRequestLocale(locale);
	return (
		<div className="min-h-screen bg-background pt-14">
			<MatchmakerTabs />
			{children}
		</div>
	);
}
