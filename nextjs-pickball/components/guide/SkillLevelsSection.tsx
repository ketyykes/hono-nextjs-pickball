import { useLocale, useTranslations } from "next-intl";
import { getGuideData } from "@/data/guide/guide-data";
import { Section } from "./shared/Section";

export function SkillLevelsSection() {
	const t = useTranslations("guide");
	const { skillLevels } = getGuideData(useLocale());

	return (
		<Section id="levels" tag={t("levels.tag")} title={t("levels.title")}>
			<p>{t("levels.intro")}</p>

			<ol className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
				{skillLevels.map((item) => (
					<li
						key={item.level}
						className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 px-5 py-4 sm:grid-cols-[4rem_7rem_1fr] sm:items-baseline sm:gap-y-0"
					>
						<span className="font-outfit font-bold text-foreground">
							{item.level}
						</span>
						<span className="font-bold text-emerald-700">{item.name}</span>
						<p className="col-span-2 text-[0.92rem] leading-relaxed sm:col-span-1">
							{item.description}
						</p>
					</li>
				))}
			</ol>
		</Section>
	);
}
