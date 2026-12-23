import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GlossaryBrowser } from "@/components/glossary/GlossaryBrowser";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { GLOSSARY_GROUPS } from "@/data/glossary";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface GlossaryPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: GlossaryPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "glossary", { alternates: canonicalFor(locale, "/glossary") });
}

export default async function GlossaryPage({ params }: GlossaryPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "glossary" });
	// 中文頁並列的英文名稱直接取自英文翻譯檔，不另存一份
	const tEnglish = await getTranslations({ locale: "en", namespace: "glossary" });

	const groups = GLOSSARY_GROUPS.map(({ id, title, terms }) => ({
		id,
		title: t(title),
		terms: terms.map((term) => ({
			id: term.id,
			name: t(`${term.key}.name`),
			english: locale === "en" ? undefined : tEnglish(`${term.key}.name`),
			text: t(`${term.key}.text`),
		})),
	}));

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				<GlossaryBrowser
					groups={groups}
					labels={{
						search: t("searchLabel"),
						result: t("resultLabel"),
						noResult: t("noResult"),
						jump: t("jumpLabel"),
					}}
				/>
				<div className="mt-10">
					<NextStepButton href="/quiz" label={t("quizLink")} />
				</div>
			</div>
		</main>
	);
}
