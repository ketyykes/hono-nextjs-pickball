import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageQrCode } from "@/components/cheatsheet/PageQrCode";
import { PrintButton } from "@/components/cheatsheet/PrintButton";
import { getGuideData } from "@/data/guide/guide-data";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { absoluteUrlFor, canonicalFor } from "@/i18n/seo";

interface CheatsheetPageProps {
	params: Promise<{ locale: Locale }>;
}

// anchor 為首頁指南的段落 id；雙彈跳規則與常見犯規在指南中是同一段
const SECTIONS = [
	{ title: "courtTitle", anchor: "court", items: ["courtSize", "courtNet", "courtKitchen", "courtLines"] },
	{
		title: "serveTitle",
		anchor: "serve",
		items: ["serveTarget", "serveFeet", "serveVolley", "serveDrop", "serveRotation", "serveSides"],
	},
	{
		title: "scoringTitle",
		anchor: "scoring",
		items: ["scoringPoint", "scoringDoubles", "scoringSingles", "scoringRally"],
	},
	{ title: "bounceTitle", anchor: "fouls", items: ["bounceReturn", "bounceThird", "bounceAfter"] },
	{
		title: "kitchenTitle",
		anchor: "kitchen",
		items: ["kitchenEnter", "kitchenReach", "kitchenVolley", "kitchenMomentum", "kitchenExit"],
	},
	{ title: "faultsTitle", anchor: "fouls", items: ["faultsOut", "faultsTouch", "faultsCall", "faultsResult"] },
] as const;

export async function generateMetadata({ params }: CheatsheetPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "cheatsheet", { alternates: canonicalFor(locale, "/cheatsheet") });
}

export default async function CheatsheetPage({ params }: CheatsheetPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "cheatsheet" });
	const tRulings = await getTranslations({ locale, namespace: "rulings" });
	const tRuleChanges = await getTranslations({ locale, namespace: "ruleChanges" });
	const { shotTerms } = getGuideData(locale);
	const url = absoluteUrlFor(locale, "/cheatsheet");

	const moreLink = (anchor: string, topic: string) => (
		<Link
			href={`/#${anchor}`}
			transitionTypes={["nav-back"]}
			data-print="hide"
			className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
		>
			{t("more", { topic })}
		</Link>
	);

	return (
		<main data-print="cheatsheet" className="min-h-screen bg-background pt-14">
			<div data-print="cheatsheet-body" className="mx-auto max-w-[960px] px-6 py-12">
				<div data-print="cheatsheet-header">
					<div>
						<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
						<p className="mt-2 text-muted-foreground">{t("intro")}</p>
						{/* 網址與 QR code 只在紙本出現：貼在球場時，掃描就能回到這一頁 */}
						<p data-print="cheatsheet-source">{url}</p>
						<PrintButton label={t("print")} blockedMessage={t("printBlocked")} />
					</div>
					<div data-print="cheatsheet-source">
						<PageQrCode url={url} label={t("qrLabel")} />
					</div>
				</div>

				<div data-print="cheatsheet-columns" className="mt-8 gap-10 leading-relaxed md:columns-2">
					{SECTIONS.map(({ title, anchor, items }) => (
						<section key={title} className="mb-6 break-inside-avoid">
							<h2 className="border-b pb-1 text-lg font-bold">{t(title)}</h2>
							<ul className="mt-2 list-disc space-y-1 pl-5">
								{items.map((item) => (
									<li key={item}>{t(item)}</li>
								))}
							</ul>
							{moreLink(anchor, t(title))}
							{title === "faultsTitle" && (
								<p data-print="hide" className="flex flex-wrap gap-x-6">
									<Link
										href="/rulings"
										transitionTypes={["nav-forward"]}
										className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
									>
										{tRulings("entryLink")}
									</Link>
									<Link
										href="/rule-changes"
										transitionTypes={["nav-forward"]}
										className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
									>
										{tRuleChanges("entryLink")}
									</Link>
								</p>
							)}
						</section>
					))}
					{/* 術語較長，允許跨欄，兩欄才會等高 */}
					<section className="mb-6">
						<h2 className="border-b pb-1 text-lg font-bold">{t("shotsTitle")}</h2>
						<dl className="mt-2 space-y-1">
							{shotTerms.map((term) => (
								<div key={term.english} className="break-inside-avoid">
									<dt className="inline font-semibold">
										{term.english}
										{"chinese" in term && ` ${term.chinese}`}
									</dt>
									<dd className="ml-2 inline">{term.description}</dd>
								</div>
							))}
						</dl>
						{moreLink("shots", t("shotsTitle"))}
					</section>
				</div>
			</div>
		</main>
	);
}
