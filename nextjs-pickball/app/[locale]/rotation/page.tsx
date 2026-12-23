import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PrintButton } from "@/components/cheatsheet/PrintButton";
import { Button } from "@/components/ui/button";
import { ROTATION_TABLES } from "@/data/rotation/tables";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { restingPlayers, summarizeRotation } from "@/lib/rotation/summary";

interface RotationPageProps {
	params: Promise<{ locale: Locale }>;
}

const PLAYER_COUNTS = [...new Set(ROTATION_TABLES.map(({ players }) => players))];

export async function generateMetadata({ params }: RotationPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "rotation", { alternates: canonicalFor(locale, "/rotation") });
}

export default async function RotationPage({ params }: RotationPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "rotation" });

	return (
		<main data-print="rotation" className="min-h-screen bg-background pt-14">
			<div data-print="rotation-body" className="mx-auto max-w-[960px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2">{t("intro")}</p>
				<p className="mt-2 text-muted-foreground">{t("fairness")}</p>

				<p data-print="rotation-hint" className="mt-2 text-muted-foreground">
					{t("printHint")}
				</p>

				<div data-print="hide" className="mt-6">
					<nav aria-label={t("jumpLabel")}>
						<ul className="flex flex-wrap gap-2">
							{PLAYER_COUNTS.map((players) => (
								<li key={players}>
									<a
										href={`#p${players}`}
										className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 font-medium"
									>
										{t("players", { players })}
									</a>
								</li>
							))}
						</ul>
					</nav>
					<PrintButton label={t("print")} blockedMessage={t("printBlocked")} />
				</div>

				{PLAYER_COUNTS.map((players) => (
					<section key={players} id={`p${players}`} data-print="rotation-section" className="mt-8 scroll-mt-20">
						<h2 className="text-xl font-bold">{t("players", { players })}</h2>
						{ROTATION_TABLES.filter((table) => table.players === players).map((table) => {
							const summary = summarizeRotation(table);
							return (
								<details key={table.courts} className="mt-3 rounded-lg border">
									<summary className="min-h-11 cursor-pointer px-4 py-2.5 font-semibold">
										{t("tableTitle", {
											courts: table.courts,
											rounds: table.rounds.length,
											games: summary.gamesPerPlayer,
										})}
									</summary>
									<div className="border-t px-4 py-3">
										<p data-print="rotation-note" className="text-sm text-muted-foreground">
											{t("opponents", { count: summary.maxOpponentMeetings })}
											{summary.pairsNeverTogether > 0 && t("neverTogether", { count: summary.pairsNeverTogether })}
											{summary.maxConsecutiveRests > 1 && t("rests", { count: summary.maxConsecutiveRests })}
										</p>
										{/* 印出來後用手寫上名字 */}
										<ol data-print="rotation-names" aria-hidden="true">
											{Array.from({ length: players }, (_, index) => (
												<li key={index}>{index + 1}</li>
											))}
										</ol>
										<ol data-print="rotation-rounds" className="mt-3 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
											{table.rounds.map((round, roundIndex) => {
												const resting = restingPlayers(players, round);
												return (
													<li key={roundIndex}>
														<p className="font-semibold">{t("round", { round: roundIndex + 1 })}</p>
														{round.map(([a1, a2, b1, b2], courtIndex) => (
															<p key={courtIndex} className="font-medium tabular-nums">
																{t.rich("match", {
																	court: courtIndex + 1,
																	a1,
																	a2,
																	b1,
																	b2,
																	// 場地號碼與球員號碼連在一起，以顏色和字重分開
																	label: (chunks) => <span className="font-normal text-muted-foreground">{chunks}</span>,
																})}
															</p>
														))}
														{resting.length > 0 && (
															<p className="text-muted-foreground tabular-nums">
																{t("resting", { players: resting.join(t("separator")) })}
															</p>
														)}
													</li>
												);
											})}
										</ol>
									</div>
								</details>
							);
						})}
					</section>
				))}

				<div data-print="hide" className="mt-12 border-t pt-6">
					<p>{t("nextStep")}</p>
					<Button asChild variant="outline" className="mt-3 h-auto min-h-11 max-w-full whitespace-normal">
						<Link href="/matchmaker" transitionTypes={["nav-forward"]}>
							{t("nextStepLink")}
						</Link>
					</Button>
					<p className="mt-6">{t("tournamentPrompt")}</p>
					<Button asChild variant="outline" className="mt-3 h-auto min-h-11 max-w-full whitespace-normal">
						<Link href="/tournament" transitionTypes={["nav-forward"]}>
							{t("tournamentLink")}
						</Link>
					</Button>
				</div>
			</div>
		</main>
	);
}
