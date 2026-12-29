import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface KingOfTheCourtPageProps {
	params: Promise<{ locale: Locale }>;
}

const STEPS = ["stepOrder", "stepStart", "stepTime", "stepMove", "stepSplit", "stepEnd"] as const;
const MOVES = [
	{ court: "top", winners: "stay", losers: "down" },
	{ court: "middle", winners: "up", losers: "down" },
	{ court: "bottom", winners: "up", losers: "stay" },
] as const;
const CASES = [
	{ name: "extraName", text: "extraText" },
	{ name: "fixedName", text: "fixedText" },
	{ name: "stayName", text: "stayText" },
] as const;

export async function generateMetadata({ params }: KingOfTheCourtPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "kingCourt", { alternates: canonicalFor(locale, "/king-of-the-court") });
}

export default async function KingOfTheCourtPage({ params }: KingOfTheCourtPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "kingCourt" });
	const tRotation = await getTranslations({ locale, namespace: "rotation" });

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>

				<section className="mt-8">
					<h2 className="text-xl font-bold">{t("stepsTitle")}</h2>
					<ol className="mt-3 list-decimal space-y-2 pl-6 leading-relaxed marker:font-bold">
						{STEPS.map((step) => (
							<li key={step}>{t(step)}</li>
						))}
					</ol>
				</section>

				<section className="mt-8">
					<h2 id="moves" className="text-xl font-bold">
						{t("moveTitle")}
					</h2>
					<table aria-labelledby="moves" className="mt-3 w-full table-fixed border-collapse text-left">
						<thead>
							<tr className="border-b-2">
								<th scope="col" className="py-2 pr-3">
									{t("courtHeader")}
								</th>
								<th scope="col" className="py-2 pr-3">
									{t("winnersHeader")}
								</th>
								<th scope="col" className="py-2">
									{t("losersHeader")}
								</th>
							</tr>
						</thead>
						<tbody>
							{MOVES.map(({ court, winners, losers }) => (
								<tr key={court} className="border-b align-top">
									<th scope="row" className="py-2 pr-3">
										{t(court)}
									</th>
									<td className="py-2 pr-3">{t(winners)}</td>
									<td className="py-2">{t(losers)}</td>
								</tr>
							))}
						</tbody>
					</table>
					<p className="mt-2 text-sm text-muted-foreground">{t("moveNote")}</p>
				</section>

				<section className="mt-8">
					<h2 className="text-xl font-bold">{t("casesTitle")}</h2>
					<dl className="mt-3 divide-y rounded-lg border">
						{CASES.map(({ name, text }) => (
							<div key={name} className="p-4">
								<dt className="font-bold">{t(name)}</dt>
								<dd className="mt-1 leading-relaxed">{t(text)}</dd>
							</div>
						))}
					</dl>
				</section>

				<div className="mt-10 border-t pt-6">
					<p>{t("rotationPrompt")}</p>
					<NextStepButton href="/rotation" label={t("rotationLink")} />
					<p className="mt-6">{t("tournamentPrompt")}</p>
					<NextStepButton href="/tournament" label={tRotation("tournamentLink")} />
				</div>
			</div>
		</main>
	);
}
