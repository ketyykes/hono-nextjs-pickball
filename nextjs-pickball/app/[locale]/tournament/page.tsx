import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { PrintButton } from "@/components/cheatsheet/PrintButton";
import { NextStepButton } from "@/components/layout/NextStepButton";
import { DurationEstimator } from "@/components/tournament/DurationEstimator";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pageMetadata } from "@/i18n/page-metadata";
import { Link } from "@/i18n/navigation";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { restingPlayers } from "@/lib/rotation/summary";
import { TEAM_COUNTS } from "@/lib/tournament/duration";
import { KNOCKOUT_ROUNDS, knockout, roundRobin } from "@/lib/tournament/schedule";

interface TournamentPageProps {
	params: Promise<{ locale: Locale }>;
}

const DETAILS_CLASS = "mt-3 rounded-lg border";
const SUMMARY_CLASS = "min-h-11 cursor-pointer px-4 py-2.5 font-semibold";

export async function generateMetadata({ params }: TournamentPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "tournament", { alternates: canonicalFor(locale, "/tournament") });
}

export default async function TournamentPage({ params }: TournamentPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "tournament" });
	const tDraw = await getTranslations({ locale, namespace: "tournamentDraw" });
	const tAward = await getTranslations({ locale, namespace: "award" });
	const tRotation = await getTranslations({ locale, namespace: "rotation" });
	const messages = await getMessages();
	const formats = [
		{ id: "round-robin", title: t("roundRobin") },
		{ id: "knockout", title: t("knockout") },
	];

	return (
		// 列印行為與雙打輪轉表相同，沿用它的 data-print 標記
		<main data-print="rotation" className="min-h-screen bg-background pt-14">
			<div data-print="rotation-body" className="mx-auto max-w-[960px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2">{t("intro")}</p>
				<p data-print="rotation-hint" className="mt-2 text-muted-foreground">
					{tRotation("printHint")}
				</p>

				<div data-print="hide" className="mt-6">
					<nav aria-label={t("jumpLabel")}>
						<ul className="flex flex-wrap gap-2">
							{formats.map(({ id, title }) => (
								<li key={id}>
									<a
										href={`#${id}`}
										className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 font-medium"
									>
										{title}
									</a>
								</li>
							))}
						</ul>
					</nav>
					<p>
						<Link
							href="/tournament/draw"
							transitionTypes={["nav-forward"]}
							className="mt-2 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
						>
							{tDraw("entryLink")}
						</Link>
					</p>
					<PrintButton label={tRotation("print")} blockedMessage={tRotation("printBlocked")} />
					<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.tournament)}>
						<DurationEstimator />
					</NextIntlClientProvider>
				</div>

				<section id="round-robin" data-print="rotation-section" className="mt-8 scroll-mt-20">
					<h2 className="text-xl font-bold">{t("roundRobin")}</h2>
					<p data-print="rotation-note" className="mt-2 text-muted-foreground">
						{t("roundRobinIntro")}
					</p>
					{TEAM_COUNTS.roundRobin.map((teams) => {
						const rounds = roundRobin(teams);
						return (
							<details key={teams} className={DETAILS_CLASS}>
								<summary className={SUMMARY_CLASS}>
									{t("roundRobinTitle", { teams, matches: rounds.flat().length, games: teams - 1 })}
								</summary>
								<div className="border-t px-4 py-3">
									{/* 印出來後手寫 */}
									<table data-print="tournament-standings" aria-hidden="true">
										<thead>
											<tr>
												<th />
												<th>{t("standingsTeam")}</th>
												<th>{t("standingsWins")}</th>
												<th>{t("standingsLosses")}</th>
												<th>{t("standingsDiff")}</th>
												<th>{t("standingsRank")}</th>
											</tr>
										</thead>
										<tbody>
											{Array.from({ length: teams }, (_, index) => (
												<tr key={index}>
													<td>{index + 1}</td>
													<td />
													<td />
													<td />
													<td />
													<td />
												</tr>
											))}
										</tbody>
									</table>
									<ol data-print="rotation-rounds" className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
										{rounds.map((round, roundIndex) => {
											const byes = restingPlayers(teams, round);
											return (
												<li key={roundIndex} data-round>
													<p className="font-semibold">{tRotation("round", { round: roundIndex + 1 })}</p>
													{round.map(([a, b]) => (
														<p key={a} className="font-medium tabular-nums">
															{t("pairing", { a, b })}
															<span data-print="tournament-score" aria-hidden="true">
																____ : ____
															</span>
														</p>
													))}
													{byes.map((team) => (
														<p key={team} className="text-muted-foreground tabular-nums">
															{t("bye", { team })}
														</p>
													))}
												</li>
											);
										})}
									</ol>
								</div>
							</details>
						);
					})}
				</section>

				<section id="knockout" data-print="rotation-section" className="mt-10 scroll-mt-20">
					<h2 className="text-xl font-bold">{t("knockout")}</h2>
					<p data-print="rotation-note" className="mt-2 text-muted-foreground">
						{t("knockoutIntro")}
					</p>
					{TEAM_COUNTS.knockout.map((teams) => {
						const rounds = knockout(teams);
						const rows = 2 ** (rounds.length - 1);
						const byes = restingPlayers(
							teams,
							rounds[0].map(({ slots }) => slots.flatMap((slot) => ("team" in slot ? [slot.team] : []))),
						);
						return (
							<details key={teams} className={DETAILS_CLASS}>
								<summary className={SUMMARY_CLASS}>
									{t("knockoutTitle", { teams, matches: teams - 1, rounds: rounds.length })}
								</summary>
								<div className="border-t px-4 py-3">
									<ol data-print="rotation-names" aria-hidden="true">
										{Array.from({ length: teams }, (_, index) => (
											<li key={index}>{index + 1}</li>
										))}
									</ol>
									{byes.length > 0 && (
										<p data-byes className="mb-3 text-muted-foreground tabular-nums">
											{t("firstRoundByes", { teams: byes.join(tRotation("separator")) })}
										</p>
									)}
									<ol
										data-print="tournament-bracket"
										className="grid gap-4 sm:auto-cols-fr sm:grid-flow-col sm:gap-3"
									>
										{rounds.map((round, roundIndex) => {
											// 每晉一輪，一場佔的列數加倍，剛好落在兩個來源場次的中間
											const span = 2 ** roundIndex;
											const titleId = `knockout-${teams}-round-${roundIndex + 1}`;
											return (
												<li key={roundIndex} data-round className="flex min-w-0 flex-col">
													<p id={titleId} className="font-semibold">
														{t(KNOCKOUT_ROUNDS[rounds.length - 1 - roundIndex])}
													</p>
													<ol
														aria-labelledby={titleId}
														className="mt-2 grid grow gap-2 max-sm:grid-rows-none!"
														style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
													>
														{round.map(({ number, position, slots }) => (
															<li
																key={number}
																data-match={number}
																className="self-center rounded-md border px-2 py-1.5 text-sm max-sm:row-auto!"
																style={{ gridRow: `${position * span + 1} / span ${span}` }}
															>
																<p className="text-muted-foreground">{t("matchNumber", { match: number })}</p>
																{slots.map((slot, side) => (
																	<p key={side} className="border-t py-0.5 font-medium tabular-nums">
																		{"team" in slot
																			? t("team", { team: slot.team })
																			: t("winnerOf", { match: slot.winnerOf })}
																		<span data-print="tournament-score" aria-hidden="true">
																			____
																		</span>
																	</p>
																))}
															</li>
														))}
													</ol>
												</li>
											);
										})}
									</ol>
								</div>
							</details>
						);
					})}
				</section>

				<div data-print="hide" className="mt-12 border-t pt-6">
					<p>{t("nextStep")}</p>
					<NextStepButton href="/rotation" label={t("nextStepLink")} />
					<p className="mt-3">
						<Link
							href="/award"
							transitionTypes={["nav-forward"]}
							className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
						>
							{tAward("entryLink")}
						</Link>
					</p>
				</div>
			</div>
		</main>
	);
}
