import type { Metadata } from "next";

import { QuizClient } from "./QuizClient";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pickMessages } from "@/i18n/pick-messages";
import { pageMetadata } from "@/i18n/page-metadata";
import { canonicalFor } from "@/i18n/seo";
import { getQuestionBank } from "@/data/quiz/question-bank";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "quiz", { alternates: canonicalFor(locale, "/quiz") });
}

interface QuizPageProps {
	params: Promise<{ locale: Locale }>;
}

export default async function QuizPage({ params }: QuizPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "quiz" });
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
					<Link
						href="/quiz/daily"
						transitionTypes={["nav-forward"]}
						className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
					>
						{t("daily.entryLink")}
					</Link>
					<Link
						href="/quiz/type"
						transitionTypes={["nav-forward"]}
						className="mt-2 block w-fit text-sm font-medium underline underline-offset-4"
					>
						{t("type.entryLink")}
					</Link>
					<Link
						href="/quiz/score-call"
						transitionTypes={["nav-forward"]}
						className="mt-2 block w-fit text-sm font-medium underline underline-offset-4"
					>
						{t("scoreCall.entryLink")}
					</Link>
				</div>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>
					<QuizClient questionBank={getQuestionBank(locale)} />
				</NextIntlClientProvider>
			</div>
		</main>
	);
}
