import type { Metadata } from "next";
import { TourShell } from "@/components/tour/TourShell";
import { CourtSizeStage } from "@/components/tour/stages/CourtSizeStage";
import { PlayerGrowthStage } from "@/components/tour/stages/PlayerGrowthStage";
import { TwoBounceStage } from "@/components/tour/stages/TwoBounceStage";
import { KitchenViolationStage } from "@/components/tour/stages/KitchenViolationStage";
import { MaterialsSpectrumStage } from "@/components/tour/stages/MaterialsSpectrumStage";
import { ClosingStage } from "@/components/tour/stages/ClosingStage";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/i18n/page-metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "tour");
}

interface TourPageProps {
	params: Promise<{ locale: Locale }>;
}

export default async function TourPage({ params }: TourPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	return (
		<TourShell>
			<CourtSizeStage />
			<PlayerGrowthStage />
			<TwoBounceStage />
			<KitchenViolationStage />
			<MaterialsSpectrumStage />
			<ClosingStage />
		</TourShell>
	);
}
