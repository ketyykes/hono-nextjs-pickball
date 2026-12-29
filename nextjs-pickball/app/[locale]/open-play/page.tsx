import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OPEN_PLAY_STAGES } from "@/data/open-play";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface OpenPlayPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: OpenPlayPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "openPlay", { alternates: canonicalFor(locale, "/open-play") });
}

export default async function OpenPlayPage({ params }: OpenPlayPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "openPlay" });
	const tCheatsheet = await getTranslations({ locale, namespace: "cheatsheet" });
	const tScoreCall = await getTranslations({ locale, namespace: "quiz.scoreCall" });
	const tRulings = await getTranslations({ locale, namespace: "rulings" });
	const tBingo = await getTranslations({ locale, namespace: "bingo" });
	const nextLinks = [
		{ href: "/cheatsheet", label: tCheatsheet("entryLink") },
		{ href: "/quiz/score-call", label: tScoreCall("entryLink") },
		{ href: "/rulings", label: tRulings("entryLink") },
		{ href: "/bingo", label: tBingo("entryLink") },
	];

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>

				<nav aria-label={t("jumpLabel")} className="mt-4">
					<ul className="flex flex-wrap gap-2">
						{OPEN_PLAY_STAGES.map(({ id, title }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{t(title)}
								</a>
							</li>
						))}
					</ul>
				</nav>

				{OPEN_PLAY_STAGES.map(({ id: stageId, title, intro, items }) => (
					<section key={stageId} id={stageId} className="mt-10 scroll-mt-20">
						<h2 className="text-xl font-bold">{t(title)}</h2>
						{intro !== null && <p className="mt-1 text-muted-foreground">{t(intro)}</p>}
						<dl className="mt-3 divide-y rounded-lg border">
							{items.map(({ id, key }) => (
								<div key={id} id={id} className="scroll-mt-20 p-4">
									<dt className="font-bold">{t(`${key}.name`)}</dt>
									<dd className="mt-1 leading-relaxed">{t(`${key}.text`)}</dd>
								</div>
							))}
						</dl>
					</section>
				))}

				<ul className="mt-10 space-y-2">
					{nextLinks.map(({ href, label }) => (
						<li key={href}>
							<Link
								href={href}
								transitionTypes={["nav-forward"]}
								className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
							>
								{label}
							</Link>
						</li>
					))}
				</ul>
			</div>
		</main>
	);
}
