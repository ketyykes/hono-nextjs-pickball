import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { ShareRulingButton } from "@/components/rulings/ShareRulingButton";
import { RULEBOOK_URL, RULING_GROUPS } from "@/data/rulings";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { absoluteUrlFor, canonicalFor } from "@/i18n/seo";

interface RulingsPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: RulingsPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "rulings", { alternates: canonicalFor(locale, "/rulings") });
}

export default async function RulingsPage({ params }: RulingsPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "rulings" });
	const tRuleChanges = await getTranslations({ locale, namespace: "ruleChanges" });
	const pageUrl = absoluteUrlFor(locale, "/rulings");

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				<div className="flex flex-wrap gap-x-6">
					<a
						href={RULEBOOK_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
					>
						{t.rich("rulebookLink", { srOnly: (chunks) => <span className="sr-only">{chunks}</span> })}
					</a>
					<Link
						href="/rule-changes"
						transitionTypes={["nav-forward"]}
						className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
					>
						{tRuleChanges("entryLink")}
					</Link>
				</div>

				<nav aria-label={t("jumpLabel")} className="mt-4">
					<ul className="flex flex-wrap gap-2">
						{RULING_GROUPS.map(({ id, title }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{t(title)}
								</a>
							</li>
						))}
					</ul>
				</nav>

				{RULING_GROUPS.map(({ id: groupId, title, items }) => (
					<section key={groupId} id={groupId} className="mt-10 scroll-mt-20">
						<h2 className="text-xl font-bold">{t(title)}</h2>
						<div className="mt-3 space-y-4">
							{items.map(({ id, key, rule }) => {
								const question = t(`${key}.question`);
								const answer = t(`${key}.answer`);
								return (
									// 由分享連結進來的那一條以深色外框標示
									<article key={id} id={id} className="scroll-mt-20 rounded-lg border p-4 target:border-foreground target:ring-1 target:ring-foreground">
										<h3 className="text-muted-foreground">{question}</h3>
										<p className="mt-1 text-xl font-bold">{answer}</p>
										<p className="mt-2 leading-relaxed">{t(`${key}.reason`)}</p>
										<div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
											<p className="text-sm text-muted-foreground">{t("rule", { rule })}</p>
											<ShareRulingButton
												text={t("shareText", { question, answer, rule })}
												url={`${pageUrl}#${id}`}
												label={t("share")}
												accessibleLabel={t("shareLabel", { question })}
												copiedMessage={t("shareCopied")}
												failedMessage={t("shareFailed")}
											/>
										</div>
									</article>
								);
							})}
						</div>
					</section>
				))}

				<div className="mt-10">
					<NextStepButton href="/quiz" label={t("quizLink")} />
				</div>
			</div>
		</main>
	);
}
