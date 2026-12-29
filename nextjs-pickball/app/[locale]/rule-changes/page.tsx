import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { RULE_CHANGE_GROUPS } from "@/data/rule-changes";
import { RULEBOOK_URL } from "@/data/rulings";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface RuleChangesPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: RuleChangesPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "ruleChanges", { alternates: canonicalFor(locale, "/rule-changes") });
}

export default async function RuleChangesPage({ params }: RuleChangesPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "ruleChanges" });
	const tRulings = await getTranslations({ locale, namespace: "rulings" });

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				<a
					href={RULEBOOK_URL}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
				>
					{tRulings.rich("rulebookLink", { srOnly: (chunks) => <span className="sr-only">{chunks}</span> })}
				</a>

				{RULE_CHANGE_GROUPS.map(({ title, items }) => (
					<section key={title} className="mt-8">
						<h2 className="text-xl font-bold">{t(title)}</h2>
						<div className="mt-3 space-y-4">
							{items.map(({ id, key, rule }) => (
								<article key={id} id={id} className="scroll-mt-20 rounded-lg border p-4">
									<h3 className="text-lg font-bold">{t(`${key}.name`)}</h3>
									<dl className="mt-2 grid gap-x-4 gap-y-1 leading-relaxed sm:grid-cols-[5rem_1fr]">
										<dt className="text-sm text-muted-foreground sm:leading-relaxed">{t("before")}</dt>
										<dd className="mb-1 text-muted-foreground">{t(`${key}.before`)}</dd>
										<dt className="text-sm font-bold sm:leading-relaxed">{t("after")}</dt>
										<dd className="font-medium">{t(`${key}.after`)}</dd>
									</dl>
									<p className="mt-2 text-sm text-muted-foreground">{tRulings("rule", { rule })}</p>
								</article>
							))}
						</div>
					</section>
				))}

				<div className="mt-10">
					<NextStepButton href="/rulings" label={t("rulingsLink")} />
				</div>
			</div>
		</main>
	);
}
