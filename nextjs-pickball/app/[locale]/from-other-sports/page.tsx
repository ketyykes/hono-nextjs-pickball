import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RACKET_SPORTS } from "@/data/racket-switch";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface FromOtherSportsPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: FromOtherSportsPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "racketSwitch", { alternates: canonicalFor(locale, "/from-other-sports") });
}

export default async function FromOtherSportsPage({ params }: FromOtherSportsPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "racketSwitch" });
	const tOpenPlay = await getTranslations({ locale, namespace: "openPlay" });
	const tCheatsheet = await getTranslations({ locale, namespace: "cheatsheet" });
	const tDrills = await getTranslations({ locale, namespace: "drills" });
	const nextLinks = [
		{ href: "/open-play", label: tOpenPlay("entryLink") },
		{ href: "/cheatsheet", label: tCheatsheet("entryLink") },
		{ href: "/drills", label: tDrills("entryLink") },
	];

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>

				<nav aria-label={t("jumpLabel")} className="mt-4">
					<ul className="flex flex-wrap gap-2">
						{RACKET_SPORTS.map(({ id, name }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{t(name)}
								</a>
							</li>
						))}
					</ul>
				</nav>

				{RACKET_SPORTS.map(({ id, name, keep, rules, changes }) => (
					<section key={id} id={id} className="mt-10 scroll-mt-20">
						<h2 className="text-xl font-bold">{t(name)}</h2>
						<table className="mt-3 w-full table-fixed border-collapse text-left text-sm">
							<caption className="sr-only">{t("rulesCaption", { sport: t(name) })}</caption>
							<thead>
								<tr className="border-b-2">
									<th scope="col" className="w-1/4 py-2 pr-3">
										{t("ruleHeader")}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t(name)}
									</th>
									<th scope="col" className="py-2">
										{t("pickleball")}
									</th>
								</tr>
							</thead>
							<tbody>
								{rules.map(({ label, theirs, ours }) => (
									<tr key={label} className="border-b align-top">
										<th scope="row" className="py-2 pr-3 font-medium">
											{t(label)}
										</th>
										<td className="py-2 pr-3">{t(theirs)}</td>
										<td className="py-2">{t(ours)}</td>
									</tr>
								))}
							</tbody>
						</table>

						<h3 className="mt-6 font-bold">{t("keepTitle")}</h3>
						<p className="mt-1 leading-relaxed">{t(keep)}</p>

						<h3 className="mt-6 font-bold">{t("changeTitle")}</h3>
						<dl className="mt-2 divide-y rounded-lg border">
							{changes.map((change) => (
								<div key={change.name} className="p-4">
									<dt className="font-bold">{t(change.name)}</dt>
									<dd className="mt-1 leading-relaxed">{t(change.text)}</dd>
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
