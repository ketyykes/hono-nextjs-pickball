import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { getGuideData } from "@/data/guide/guide-data";
import { ComparisonTable } from "./shared/ComparisonTable";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";

export function SpecsSection() {
	const t = useTranslations("guide");
	const { paddleWeights } = getGuideData(useLocale());

	return (
		<Section id="specs" tag={t("specs.tag")} title={t("specs.title")}>
			<ComparisonTable
				headers={paddleWeights.headers}
				rows={paddleWeights.rows.map((row) => [
					<>
						{row.tier}
						{row.recommended && (
							<Badge className="ml-2 bg-lime-400 text-slate-900 hover:bg-lime-400">
								{t("common.recommended")}
							</Badge>
						)}
					</>,
					row.recommended ? <strong>{row.range}</strong> : row.range,
					row.recommended ? <strong>{row.feature}</strong> : row.feature,
					row.recommended ? <strong>{row.target}</strong> : row.target,
				])}
			/>

			<p>{t.rich("specs.p1", { strong })}</p>
			<p>{t.rich("specs.p2", { strong })}</p>
		</Section>
	);
}
