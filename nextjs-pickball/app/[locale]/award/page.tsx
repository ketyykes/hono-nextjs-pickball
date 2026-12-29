import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { AwardMaker } from "@/components/award/AwardMaker";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface AwardPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: AwardPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "award", { alternates: canonicalFor(locale, "/award") });
}

export default async function AwardPage({ params }: AwardPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "award" });
	const messages = await getMessages();

	return (
		<main data-print="award" className="min-h-screen bg-background pt-14">
			<div data-print="award-body" className="mx-auto max-w-[720px] px-6 py-12">
				<div data-print="hide">
					<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
					<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				</div>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.award)}>
					<AwardMaker />
				</NextIntlClientProvider>
			</div>
		</main>
	);
}
