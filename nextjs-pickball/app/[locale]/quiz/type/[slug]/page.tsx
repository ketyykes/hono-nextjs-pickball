import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { PlayerTypeActions } from "@/components/quiz/PlayerTypeActions";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { PLAYER_TYPE_PROFILES, PLAYER_TYPE_SLUGS, playerTypeFromSlug, type PlayerType } from "@/lib/quiz/player-type";

// 沒有列出的代號一律 404，不在執行期渲染
export const dynamicParams = false;

export function generateStaticParams() {
	return Object.values(PLAYER_TYPE_SLUGS).map((slug) => ({ slug }));
}

interface PlayerTypePageProps {
	params: Promise<{ locale: Locale; slug: string }>;
}

const GUIDE_LINK_KEYS = {
	kitchen: "guideKitchen",
	shots: "guideShots",
	habits: "guideHabits",
} as const;

function requirePlayerType(slug: string): PlayerType {
	return playerTypeFromSlug(slug) ?? notFound();
}

export async function generateMetadata({ params }: PlayerTypePageProps): Promise<Metadata> {
	const { locale, slug } = await params;
	const type = requirePlayerType(slug);
	return pageMetadata(locale, `playerTypes.${type}`, {
		alternates: canonicalFor(locale, `/quiz/type/${PLAYER_TYPE_SLUGS[type]}`),
	});
}

export default async function PlayerTypePage({ params }: PlayerTypePageProps) {
	const { locale, slug } = await params;
	setRequestLocale(locale);
	const type = requirePlayerType(slug);
	const { partner, guideAnchor } = PLAYER_TYPE_PROFILES[type];
	const t = await getTranslations({ locale, namespace: "typeQuiz" });
	const tTypes = await getTranslations({ locale, namespace: "playerTypes" });
	const messages = await getMessages();
	const name = tTypes(`${type}.name`);
	const tagline = tTypes(`${type}.tagline`);
	const sections = [
		{ heading: t("styleHeading"), text: tTypes(`${type}.style`) },
		{ heading: t("strengthHeading"), text: tTypes(`${type}.strength`) },
		{ heading: t("improveHeading"), text: tTypes(`${type}.improve`) },
	];

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto flex max-w-[640px] flex-col gap-8 px-6 py-12">
				<div>
					<p className="text-sm font-medium text-muted-foreground">{t("heading")}</p>
					<h1 className="mt-2 font-outfit text-4xl font-bold tracking-tight">{name}</h1>
					<p className="mt-3 text-lg font-medium">{tagline}</p>
				</div>
				{sections.map(({ heading, text }) => (
					<section key={heading}>
						<h2 className="text-xl font-semibold">{heading}</h2>
						<p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
					</section>
				))}
				<section className="rounded-lg border px-4 py-4">
					<h2 className="text-xl font-semibold">{t("partnerHeading")}</h2>
					<p className="mt-2">
						<Link
							href={`/quiz/type/${PLAYER_TYPE_SLUGS[partner]}`}
							transitionTypes={["nav-forward"]}
							className="font-semibold underline underline-offset-4"
						>
							{tTypes(`${partner}.name`)}
						</Link>
					</p>
					<p className="mt-2 leading-relaxed text-muted-foreground">{tTypes(`${type}.partner`)}</p>
				</section>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>
					<PlayerTypeActions slug={PLAYER_TYPE_SLUGS[type]} text={t("shareText", { name, tagline })} />
				</NextIntlClientProvider>
				<div className="flex flex-col items-start gap-3 text-sm">
					<Link
						href={`/#${guideAnchor}`}
						transitionTypes={["nav-back"]}
						className="inline-flex items-center font-medium underline underline-offset-4 max-md:min-h-11"
					>
						{t(GUIDE_LINK_KEYS[guideAnchor])}
					</Link>
					<p className="text-muted-foreground">{t("disclaimer")}</p>
				</div>
			</div>
		</main>
	);
}
