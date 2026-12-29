import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { PageQrCode } from "@/components/cheatsheet/PageQrCode";
import { CourtSign } from "@/components/court-sign/CourtSign";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { absoluteUrlFor, canonicalFor, type PublicPath } from "@/i18n/seo";

interface CourtSignPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: CourtSignPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "courtSign", { alternates: canonicalFor(locale, "/court-sign") });
}

export default async function CourtSignPage({ params }: CourtSignPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "courtSign" });
	const messages = await getMessages();
	const guideFor = (path: PublicPath, label: string) => {
		const url = absoluteUrlFor(locale, path);
		return { url: url.replace(/^https:\/\//, ""), qrCode: <PageQrCode url={url} label={label} /> };
	};

	return (
		<main data-print="court-sign" className="min-h-screen bg-background pt-14">
			<div data-print="court-sign-body" className="mx-auto max-w-[720px] px-6 py-12">
				<div data-print="hide">
					<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
					<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				</div>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.courtSign)}>
					<CourtSign
						openPlayGuide={guideFor("/open-play", t("qrLabel"))}
						kingCourtGuide={guideFor("/king-of-the-court", t("kingQrLabel"))}
					/>
				</NextIntlClientProvider>
			</div>
		</main>
	);
}
