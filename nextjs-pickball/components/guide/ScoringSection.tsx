import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HighlightBox } from "./shared/HighlightBox";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";
import { TipCard } from "./shared/TipCard";

export function ScoringSection() {
	const t = useTranslations("guide");

	return (
		<Section id="scoring" tag={t("scoring.tag")} title={t("scoring.title")}>
			<p>{t.rich("scoring.p1", { strong })}</p>

			<HighlightBox title={t("scoring.calloutTitle")}>
				<p>
					{t.rich("scoring.calloutDoubles", { strong })}
					<br />
					{t("scoring.calloutExample")}
				</p>
				<p>{t.rich("scoring.calloutSingles", { strong })}</p>
				<p>{t("scoring.calloutRule")}</p>
			</HighlightBox>

			<p data-print="hide">
				<Link
					href="/quiz/score-call"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4"
				>
					{t("scoring.drillLink")}
				</Link>
			</p>

			<p>{t.rich("scoring.p2", { strong })}</p>

			<TipCard label={t("scoring.tipLabel")}>{t.rich("scoring.tip", { strong })}</TipCard>
		</Section>
	);
}
