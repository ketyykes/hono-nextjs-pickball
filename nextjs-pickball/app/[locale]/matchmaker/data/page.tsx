// app/[locale]/matchmaker/data/page.tsx
import type { Metadata } from "next";
import { ClearLocalDataSection } from "@/components/matchmaker/ClearLocalDataSection";
import { HistoryCsvSection } from "@/components/matchmaker/HistoryCsvSection";
import { JsonBackupSection } from "@/components/matchmaker/JsonBackupSection";
import { LocalDataImportSection } from "@/components/matchmaker/LocalDataImportSection";
import { RosterCsvImportSection } from "@/components/matchmaker/RosterCsvImportSection";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/i18n/page-metadata";
import { canonicalFor } from "@/i18n/seo";

// 資料工具頁入口：集中放置 JSON 完整備份、歷史賽果 CSV 匯出、
// 參賽者名單 CSV 匯入與清除本機資料四個功能區塊
// （spec「資料工具頁與其導覽入口」，`openspec/specs/data-transfer/spec.md`）。
// 導覽入口由 app/[locale]/matchmaker/layout.tsx 掛的 MatchmakerTabs 提供，讀
// lib/matchmaker/section-nav.ts 的同一份常數，本檔不另寫路徑字面值。
// 本檔屬例外層（純入口），不含邏輯——各區塊的實際接線
// 在各自的區塊元件內。
//
// 頂部的不對稱說明為 prd.md 9.3 前言明列的使用者誤解風險：CSV 匯出的是歷史賽果、
// 匯入的是參賽者名單，兩者不構成 round-trip；完整還原需使用 JSON 備份。
interface MatchmakerDataPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "matchmakerData", { alternates: canonicalFor(locale, "/matchmaker/data") });
}

export default async function MatchmakerDataPage({ params }: MatchmakerDataPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations("matchmakerData");
	return (
		<main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
			<div className="flex flex-col gap-2">
				<h1 className="text-2xl font-bold">{t("page.title")}</h1>
				<p className="text-sm text-muted-foreground">{t("page.description")}</p>
			</div>
			<JsonBackupSection />
			{/* 只在雲端模式渲染（元件內判斷），本機模式不輸出任何元素 */}
			<LocalDataImportSection />
			<HistoryCsvSection />
			<RosterCsvImportSection />
			<ClearLocalDataSection />
		</main>
	);
}
