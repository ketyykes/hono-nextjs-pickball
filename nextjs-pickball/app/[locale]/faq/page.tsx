import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FAQ_GROUPS } from "@/data/faq";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface FaqPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: FaqPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "faq", { alternates: canonicalFor(locale, "/faq") });
}

export default async function FaqPage({ params }: FaqPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "faq" });

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>

				<nav aria-label={t("jumpLabel")} className="mt-4">
					<ul className="flex flex-wrap gap-2">
						{FAQ_GROUPS.map(({ id, title }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{t(title)}
								</a>
							</li>
						))}
					</ul>
				</nav>

				{FAQ_GROUPS.map(({ id: groupId, title, questions }) => (
					<section key={groupId} id={groupId} className="mt-10 scroll-mt-20">
						<h2 className="text-xl font-bold">{t(title)}</h2>
						<div className="mt-3 divide-y rounded-lg border">
							{questions.map(({ id, question, answer, more }) => (
								<article key={id} id={id} className="scroll-mt-20 p-4">
									<h3 className="font-bold">{t(question)}</h3>
									<p className="mt-1 leading-relaxed">{t(answer)}</p>
									{more !== null && (
										<Link
											href={more.href}
											transitionTypes={["nav-forward"]}
											className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
										>
											{t(more.label)}
										</Link>
									)}
								</article>
							))}
						</div>
					</section>
				))}
			</div>
		</main>
	);
}
