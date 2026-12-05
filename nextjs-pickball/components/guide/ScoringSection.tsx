import { useTranslations } from "next-intl";
import { HighlightBox } from "./shared/HighlightBox";
import { Section } from "./shared/Section";
import { TipCard } from "./shared/TipCard";

export function ScoringSection() {
	const t = useTranslations("guide");
	const strong = (chunks: React.ReactNode) => <strong>{chunks}</strong>;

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

			<p>{t.rich("scoring.p2", { strong })}</p>

			<TipCard label={t("scoring.tipLabel")}>{t.rich("scoring.tip", { strong })}</TipCard>
		</Section>
	);
}
