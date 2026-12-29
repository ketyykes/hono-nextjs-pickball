import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { SignupPostClient } from "./SignupPostClient";

interface SignupPostPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: SignupPostPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "signupPost", { alternates: canonicalFor(locale, "/signup-post") });
}

export default async function SignupPostPage({ params }: SignupPostPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "signupPost" });
	const tCourtSign = await getTranslations({ locale, namespace: "courtSign" });
	const messages = await getMessages();
	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-4xl px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				<p className="mt-2 mb-8 text-sm text-muted-foreground">{t("privacy")}</p>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.signupPost)}>
					<SignupPostClient />
				</NextIntlClientProvider>
				<div className="mt-10 border-t pt-6">
					<p>{t("nextStep")}</p>
					<Link
						href="/matchmaker/players"
						transitionTypes={["nav-forward"]}
						className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
					>
						{t("nextStepLink")}
					</Link>
					<Link
						href="/court-sign"
						transitionTypes={["nav-forward"]}
						className="flex min-h-11 w-fit items-center font-medium underline underline-offset-4"
					>
						{tCourtSign("entryLink")}
					</Link>
				</div>
			</div>
		</main>
	);
}
