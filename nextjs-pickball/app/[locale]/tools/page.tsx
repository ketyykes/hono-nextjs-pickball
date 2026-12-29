import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TOOL_GROUPS } from "@/data/tools";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface ToolsPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: ToolsPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "tools", { alternates: canonicalFor(locale, "/tools") });
}

export default async function ToolsPage({ params }: ToolsPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "tools" });

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[720px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>

				<nav aria-label={t("jumpLabel")} className="mt-6">
					<ul className="flex flex-wrap gap-2">
						{TOOL_GROUPS.map(({ id, title }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{t(title)}
								</a>
							</li>
						))}
					</ul>
				</nav>

				{TOOL_GROUPS.map(({ id, title, tools }) => (
					<section key={id} id={id} className="mt-10 scroll-mt-20">
						<h2 className="text-xl font-bold">{t(title)}</h2>
						<ul className="mt-3 grid gap-3 sm:grid-cols-2">
							{tools.map(({ href, key }) => (
								<li key={href}>
									<Link
										href={href}
										transitionTypes={["nav-forward"]}
										className="block h-full rounded-lg border p-4 transition-colors hover:border-slate-500"
									>
										{/* 結尾留空白，讀屏才不會把名稱與說明黏在一起 */}
										<span className="block font-bold underline underline-offset-4">{t(`${key}.name`)} </span>
										<span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{t(`${key}.text`)}</span>
									</Link>
								</li>
							))}
						</ul>
					</section>
				))}
			</div>
		</main>
	);
}
