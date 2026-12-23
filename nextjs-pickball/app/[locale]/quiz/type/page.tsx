import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { PlayerTypeQuiz } from "@/components/quiz/PlayerTypeQuiz";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { TYPE_OPTION_KEYS, TYPE_QUESTIONS } from "@/lib/quiz/player-type";

interface PlayerTypeQuizPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: PlayerTypeQuizPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "typeQuiz", { alternates: canonicalFor(locale, "/quiz/type") });
}

export default async function PlayerTypeQuizPage({ params }: PlayerTypeQuizPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "typeQuiz" });
	const messages = await getMessages();
	// typeQuiz 不登記為 client namespace：client 只需要題目文字，其餘文案由這裡輸出
	const questions = TYPE_QUESTIONS.map(({ key }) => ({
		prompt: t(`${key}.prompt`),
		options: TYPE_OPTION_KEYS.map((option) => t(`${key}.${option}`)),
	}));

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<div className="mb-8">
					<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
					<p className="mt-2 text-muted-foreground">{t("intro")}</p>
					<p className="mt-2 text-sm text-muted-foreground">{t("disclaimer")}</p>
				</div>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>
					<PlayerTypeQuiz questions={questions} />
				</NextIntlClientProvider>
			</div>
		</main>
	);
}
