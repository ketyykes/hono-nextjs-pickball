import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { WarmupTimer } from "@/components/warmup/WarmupTimer";
import { WARMUP_MOVES } from "@/data/warmup";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

const SOURCE_URL = "https://pickleball.com/learn/a-step-by-step-warmup-routine-for-your-next-pickleball-match";

interface WarmupPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: WarmupPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "warmup", { alternates: canonicalFor(locale, "/warmup") });
}

export default async function WarmupPage({ params }: WarmupPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "warmup" });
	const tDrills = await getTranslations({ locale, namespace: "drills" });
	const messages = await getMessages();

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				<p className="mt-2 text-sm">{t("caution")}</p>

				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.warmup)}>
					<WarmupTimer />
				</NextIntlClientProvider>

				<h2 className="mt-10 text-xl font-bold">{t("listTitle")}</h2>
				<ol className="mt-3 divide-y rounded-lg border">
					{WARMUP_MOVES.map((move) => (
						<li key={move} className="p-4">
							<h3 className="font-bold">{t(`${move}.name`)}</h3>
							<p className="mt-1 leading-relaxed">{t(`${move}.text`)}</p>
						</li>
					))}
				</ol>

				<p className="mt-6 text-sm text-muted-foreground">{t("source")}</p>
				<a
					href={SOURCE_URL}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
				>
					{t.rich("sourceLink", { srOnly: (chunks) => <span className="sr-only">{chunks}</span> })}
				</a>

				<p className="mt-6">
					<Link
						href="/drills"
						transitionTypes={["nav-forward"]}
						className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
					>
						{tDrills("entryLink")}
					</Link>
				</p>
			</div>
		</main>
	);
}
