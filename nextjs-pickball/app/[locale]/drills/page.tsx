import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { DRILL_PLANS } from "@/data/drills";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface DrillsPageProps {
	params: Promise<{ locale: Locale }>;
}

const DETAIL_FIELDS = [
	{ label: "setupLabel", field: "setup" },
	{ label: "howLabel", field: "how" },
	{ label: "targetLabel", field: "target" },
	{ label: "harderLabel", field: "harder" },
] as const;

export async function generateMetadata({ params }: DrillsPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "drills", { alternates: canonicalFor(locale, "/drills") });
}

export default async function DrillsPage({ params }: DrillsPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "drills" });
	const tWarmup = await getTranslations({ locale, namespace: "warmup" });

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				<Link
					href="/warmup"
					transitionTypes={["nav-forward"]}
					className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tWarmup("entryLink")}
				</Link>

				<nav aria-label={t("jumpLabel")} className="mt-4">
					<ul className="flex flex-wrap gap-2">
						{DRILL_PLANS.map(({ id, title }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{t(title)}
								</a>
							</li>
						))}
					</ul>
				</nav>

				{DRILL_PLANS.map(({ id: planId, title, drills }) => {
					const totalMinutes = drills.reduce((sum, { minutes }) => sum + minutes, 0);
					return (
						<section key={planId} id={planId} className="mt-10 scroll-mt-20">
							<div className="flex flex-wrap items-baseline justify-between gap-x-4">
								<h2 className="text-xl font-bold">{t(title)}</h2>
								<p className="text-sm text-muted-foreground">{t("total", { count: totalMinutes })}</p>
							</div>
							<div className="mt-3 space-y-4">
								{drills.map(({ id, key, minutes }) => (
									<article key={id} id={id} className="scroll-mt-20 rounded-lg border p-4">
										<div className="flex items-baseline justify-between gap-4">
											<h3 className="text-lg font-bold">{t(`${key}.name`)}</h3>
											<p className="shrink-0 text-sm text-muted-foreground">{t("minutes", { count: minutes })}</p>
										</div>
										<p className="text-muted-foreground">{t(`${key}.focus`)}</p>
										<dl className="mt-3 space-y-2 leading-relaxed">
											{DETAIL_FIELDS.map(({ label, field }) => (
												<div key={field}>
													<dt className="text-sm font-semibold text-muted-foreground">{t(label)}</dt>
													<dd>{t(`${key}.${field}`)}</dd>
												</div>
											))}
										</dl>
									</article>
								))}
							</div>
						</section>
					);
				})}

				<div className="mt-10">
					<NextStepButton href="/matchmaker" label={t("matchmakerLink")} />
				</div>
			</div>
		</main>
	);
}
