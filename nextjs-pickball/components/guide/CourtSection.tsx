import { useLocale, useTranslations } from "next-intl";
import { getGuideData } from "@/data/guide/guide-data";
import { ComparisonTable } from "./shared/ComparisonTable";
import { Section } from "./shared/Section";
import { CourtDiagram } from "./CourtDiagram";

export function CourtSection() {
	const t = useTranslations("guide");
	const { courtComparison } = getGuideData(useLocale());
	const strong = (chunks: React.ReactNode) => <strong>{chunks}</strong>;

	return (
		<Section id="court" tag={t("court.tag")} title={t("court.title")}>
			<p>{t.rich("court.p1", { strong })}</p>
			<p>{t.rich("court.p2", { strong })}</p>
			<p>{t.rich("court.p3", { strong })}</p>

			<CourtDiagram />

			<ComparisonTable
				headers={courtComparison.headers}
				rows={courtComparison.rows.map((row) => [row.label, ...row.values])}
			/>
		</Section>
	);
}
