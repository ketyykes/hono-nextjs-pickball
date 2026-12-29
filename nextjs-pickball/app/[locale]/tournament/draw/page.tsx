import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { TeamDrawClient } from "./TeamDrawClient";

interface TeamDrawPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: TeamDrawPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "tournamentDraw", { alternates: canonicalFor(locale, "/tournament/draw") });
}

export default async function TeamDrawPage({ params }: TeamDrawPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "tournamentDraw" });
	const tNames = await getTranslations({ locale, namespace: "teamNames" });
	const messages = await getMessages();
	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2">{t("intro")}</p>
				<p className="mt-2 text-sm text-muted-foreground">{t("privacy")}</p>
				<p className="mb-6">
					<Link
						href="/team-names"
						transitionTypes={["nav-forward"]}
						className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
					>
						{tNames("entryLink")}
					</Link>
				</p>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.tournamentDraw)}>
					<TeamDrawClient />
				</NextIntlClientProvider>
				<div className="mt-10 border-t pt-3">
					<NextStepButton href="/tournament" label={t("scheduleLink")} />
				</div>
			</div>
		</main>
	);
}
