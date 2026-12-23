import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BadmintonCourtDiagram } from "@/components/court-setup/BadmintonCourtDiagram";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { COURT_SETUP_SECTIONS } from "@/data/court-setup";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface CourtSetupPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: CourtSetupPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "courtSetup", { alternates: canonicalFor(locale, "/court-setup") });
}

export default async function CourtSetupPage({ params }: CourtSetupPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "courtSetup" });

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>

				<nav aria-label={t("jumpLabel")} className="mt-4">
					<ul className="flex flex-wrap gap-2">
						{COURT_SETUP_SECTIONS.map(({ id, title }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{t(title)}
								</a>
							</li>
						))}
					</ul>
				</nav>

				{COURT_SETUP_SECTIONS.map(({ id, title, tape, ordered, steps }) => {
					const List = ordered ? "ol" : "ul";
					return (
						<section key={id} id={id} className="mt-10 scroll-mt-20">
							<div className="flex flex-wrap items-baseline justify-between gap-x-4">
								<h2 className="text-xl font-bold">{t(title)}</h2>
								{tape && <p className="text-sm text-muted-foreground">{t(tape)}</p>}
							</div>
							{id === "badminton" && <BadmintonCourtDiagram />}
							<List data-steps className={`mt-4 space-y-4 pl-5 marker:font-bold ${ordered ? "list-decimal" : "list-disc"}`}>
								{steps.map((step) => (
									<li key={step} className="pl-1">
										<h3 className="font-bold">{t(`${step}.name`)}</h3>
										<p className="mt-1 leading-relaxed">{t(`${step}.text`)}</p>
									</li>
								))}
							</List>
						</section>
					);
				})}

				<p className="mt-10 text-sm text-muted-foreground">{t("source")}</p>
				<div className="mt-6">
					<NextStepButton href="/matchmaker" label={t("matchmakerLink")} />
				</div>
			</div>
		</main>
	);
}
