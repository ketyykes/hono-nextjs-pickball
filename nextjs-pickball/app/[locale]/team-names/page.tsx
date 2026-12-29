import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { TeamNamePicker } from "@/components/team-names/TeamNamePicker";
import { TEAM_NAME_GROUPS, TEAM_NAME_KEYS } from "@/data/team-names";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface TeamNamesPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: TeamNamesPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "teamNames", { alternates: canonicalFor(locale, "/team-names") });
}

export default async function TeamNamesPage({ params }: TeamNamesPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "teamNames" });
	const groups = TEAM_NAME_GROUPS.map(({ id, title }) => ({
		id,
		title: t(title),
		names: TEAM_NAME_KEYS.map((key) => t(`${id}.${key}`)),
	}));

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>

				<TeamNamePicker
					names={groups.flatMap(({ names }) => names)}
					labels={{
						region: t("drawLabel"),
						empty: t("empty"),
						draw: t("draw"),
						again: t("again"),
						copy: t("copy"),
						copied: t("copied"),
						copyFailed: t("copyFailed"),
					}}
				/>

				<nav aria-label={t("jumpLabel")} className="mt-8">
					<ul className="flex flex-wrap gap-2">
						{groups.map(({ id, title }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{title}
								</a>
							</li>
						))}
					</ul>
				</nav>

				{groups.map(({ id, title, names }) => (
					<section key={id} id={id} className="mt-8 scroll-mt-20">
						<h2 className="text-xl font-bold">{title}</h2>
						<ul className="mt-3 grid gap-2 sm:grid-cols-2">
							{names.map((name) => (
								<li key={name} className="rounded-md border px-4 py-3 font-medium">
									{name}
								</li>
							))}
						</ul>
					</section>
				))}

				<div className="mt-10 border-t pt-3">
					<NextStepButton href="/tournament/draw" label={t("drawLink")} />
				</div>
			</div>
		</main>
	);
}
