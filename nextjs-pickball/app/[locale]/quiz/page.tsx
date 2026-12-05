import type { Metadata } from "next";

import { QuizClient } from "./QuizClient";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/i18n/page-metadata";
import { getQuestionBank } from "@/data/quiz/question-bank";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "quiz");
}

interface QuizPageProps {
	params: Promise<{ locale: Locale }>;
}

export default async function QuizPage({ params }: QuizPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	return (
		<div className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<div className="mb-8">
					<h1 className="font-outfit text-3xl font-bold tracking-tight">
						規則隨堂測驗
					</h1>
					<p className="mt-2 text-muted-foreground">
						隨機抽取 10 題，測驗你對匹克球規則的掌握程度
					</p>
				</div>
				<QuizClient questionBank={getQuestionBank(locale)} />
			</div>
		</div>
	);
}
