import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { getGuideData } from "@/data/guide/guide-data";
import { ComparisonTable } from "./shared/ComparisonTable";
import { PriceStars } from "./shared/PriceStars";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";

export function MaterialsSection() {
	const t = useTranslations("guide");
	const { paddleMaterials } = getGuideData(useLocale());

	return (
		<Section id="materials" tag={t("materials.tag")} title={t("materials.title")}>
			<ComparisonTable
				headers={paddleMaterials.headers}
				rows={paddleMaterials.rows.map((row) => [
					row.material,
					row.weight,
					row.feel,
					<PriceStars key={`${row.material}-price`} stars={row.priceStars} />,
					<>
						{row.suitable}
						{row.recommended && (
							<Badge className="ml-2 bg-lime-400 text-slate-900 hover:bg-lime-400">
								{t("common.recommended")}
							</Badge>
						)}
					</>,
				])}
			/>

			<p>{t.rich("materials.p1", { strong })}</p>
		</Section>
	);
}
