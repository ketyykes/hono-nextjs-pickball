import type { Metadata } from "next";
import { TourShell } from "@/components/tour/TourShell";
import { CourtSizeStage } from "@/components/tour/stages/CourtSizeStage";
import { PlayerGrowthStage } from "@/components/tour/stages/PlayerGrowthStage";
import { TwoBounceStage } from "@/components/tour/stages/TwoBounceStage";
import { KitchenViolationStage } from "@/components/tour/stages/KitchenViolationStage";
import { MaterialsSpectrumStage } from "@/components/tour/stages/MaterialsSpectrumStage";
import { ClosingStage } from "@/components/tour/stages/ClosingStage";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/i18n/page-metadata";
import { canonicalFor } from "@/i18n/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "tour", { alternates: canonicalFor(locale, "/tour") });
}

interface TourPageProps {
	params: Promise<{ locale: Locale }>;
}

export default async function TourPage({ params }: TourPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const messages = await getMessages();
	const t = await getTranslations("tour");
	return (
		// 巢狀 provider 整包取代上層，只傳 tour 範圍
		<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.tour)}>
			<TourShell>
				<h1 className="sr-only">{t("heading")}</h1>
				<CourtSizeStage />
				<PlayerGrowthStage />
				<TwoBounceStage />
				<KitchenViolationStage />
				<MaterialsSpectrumStage />
				<ClosingStage />
			</TourShell>
		</NextIntlClientProvider>
	);
}
