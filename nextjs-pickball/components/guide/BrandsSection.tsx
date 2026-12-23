import { useLocale, useTranslations } from "next-intl";
import { getGuideData } from "@/data/guide/guide-data";
import { BrandCard } from "./shared/BrandCard";
import { Section } from "./shared/Section";

export function BrandsSection() {
	const t = useTranslations("guide");
	const { brands } = getGuideData(useLocale());

	return (
		<Section id="brands" tag={t("brands.tag")} title={t("brands.title")}>
			<div data-print="guide-cards" className="my-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{brands.map((brand) => (
					<BrandCard key={brand.name} brand={brand} />
				))}
			</div>
		</Section>
	);
}
