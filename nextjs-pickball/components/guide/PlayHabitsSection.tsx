import { Check, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { getGuideData } from "@/data/guide/guide-data";
import { Link } from "@/i18n/navigation";
import { HighlightBox } from "./shared/HighlightBox";
import { Section } from "./shared/Section";

export function PlayHabitsSection() {
	const t = useTranslations("guide");
	const tDrills = useTranslations("drills");
	const tOpenPlay = useTranslations("openPlay");
	const { playHabits } = getGuideData(useLocale());

	return (
		<Section id="habits" tag={t("habits.tag")} title={t("habits.title")}>
			<div className="grid gap-8 md:grid-cols-2">
				<div>
					<h4 className="mb-3 text-lg font-bold text-foreground">{t("habits.dosHeading")}</h4>
					<ul data-habit-list="do" className="space-y-3">
						{playHabits.dos.map((item) => (
							<li key={item} className="flex items-start gap-3">
								<Check
									aria-hidden="true"
									className="mt-1.5 size-4 shrink-0 text-emerald-600"
								/>
								<span>{item}</span>
							</li>
						))}
					</ul>
				</div>
				<div>
					<h4 className="mb-3 text-lg font-bold text-foreground">{t("habits.dontsHeading")}</h4>
					<ul data-habit-list="dont" className="space-y-3">
						{playHabits.donts.map((item) => (
							<li key={item} className="flex items-start gap-3">
								<X
									aria-hidden="true"
									className="mt-1.5 size-4 shrink-0 text-orange-500"
								/>
								<span>{item}</span>
							</li>
						))}
					</ul>
				</div>
			</div>

			<div data-print="hide" className="flex flex-col items-start gap-2">
				<Link
					href="/drills"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tDrills("entryLink")}
				</Link>
				<Link
					href="/open-play"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tOpenPlay("entryLink")}
				</Link>
			</div>

			<HighlightBox title={t("habits.calloutTitle")}>
				<p>{t("habits.calloutText")}</p>
			</HighlightBox>
		</Section>
	);
}
