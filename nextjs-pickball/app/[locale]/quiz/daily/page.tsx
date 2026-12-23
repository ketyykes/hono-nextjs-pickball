import type { Metadata } from "next";

import { DailyQuizClient } from "./DailyQuizClient";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pickMessages } from "@/i18n/pick-messages";
import { pageMetadata } from "@/i18n/page-metadata";
import { canonicalFor } from "@/i18n/seo";
import { getQuestionBank } from "@/data/quiz/question-bank";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "quiz.daily", { alternates: canonicalFor(locale, "/quiz/daily") });
}

interface QuizDailyPageProps {
	params: Promise<{ locale: Locale }>;
}

export default async function QuizDailyPage({ params }: QuizDailyPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "quiz.daily" });
	const messages = await getMessages();
	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<div className="mb-8">
					<h1 className="font-outfit text-3xl font-bold tracking-tight">
						{t("heading")}
					</h1>
					<p className="mt-2 text-muted-foreground">
						{t("intro")}
					</p>
					<p className="mt-2 text-sm text-muted-foreground">
						{t("recordNote")}
					</p>
				</div>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>
					<DailyQuizClient questionBank={getQuestionBank(locale)} />
				</NextIntlClientProvider>
			</div>
		</main>
	);
}
