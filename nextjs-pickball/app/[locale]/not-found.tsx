import type { Metadata } from "next";
import { useTranslations } from "next-intl";

import { NotFoundActions } from "@/components/layout/NotFoundActions";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/i18n/page-metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "notFound");
}

export default function NotFound() {
	const t = useTranslations("notFound");

	return (
		<main className="min-h-screen bg-background pt-(--site-nav-h)">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<p className="font-outfit text-sm font-bold tracking-[2px] text-muted-foreground">
					404
				</p>
				<h1 className="font-outfit mt-2 text-3xl font-bold tracking-tight">
					{t("title")}
				</h1>
				<p className="mt-2 text-muted-foreground">
					{t("description")}
				</p>
				<NotFoundActions
					backHomeLabel={t("backHome")}
					goMatchmakerLabel={t("goMatchmaker")}
				/>
			</div>
		</main>
	);
}
