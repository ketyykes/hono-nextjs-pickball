import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ShareRulingButton } from "@/components/rulings/ShareRulingButton";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { absoluteUrlFor, canonicalFor } from "@/i18n/seo";
import { BingoClient } from "./BingoClient";

interface BingoPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: BingoPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "bingo", { alternates: canonicalFor(locale, "/bingo") });
}

export default async function BingoPage({ params }: BingoPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "bingo" });
	const messages = await getMessages();

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[640px] px-4 py-12 sm:px-6">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>

				<div className="mt-6">
					<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.bingo)}>
						<BingoClient />
					</NextIntlClientProvider>
				</div>

				<div className="mt-10">
					<p>{t("howTo")}</p>
					<div className="mt-3 flex flex-wrap justify-end">
						<ShareRulingButton
							text={t("shareText")}
							url={absoluteUrlFor(locale, "/bingo")}
							label={t("share")}
							accessibleLabel={t("shareLabel")}
							copiedMessage={t("shareCopied")}
							failedMessage={t("shareFailed")}
						/>
					</div>
				</div>
			</div>
		</main>
	);
}
