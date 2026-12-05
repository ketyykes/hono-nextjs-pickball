import { useLocale, useTranslations } from "next-intl";
import { getGuideData } from "@/data/guide/guide-data";
import { MythRow } from "./shared/MythRow";
import { Section } from "./shared/Section";

export function KitchenSection() {
	const t = useTranslations("guide");
	const { kitchenMyths } = getGuideData(useLocale());
	const strong = (chunks: React.ReactNode) => <strong>{chunks}</strong>;

	return (
		<Section id="kitchen" tag={t("kitchen.tag")} title={t("kitchen.title")}>
			<p>{t.rich("kitchen.p1", { strong })}</p>
			<p>{t.rich("kitchen.p2", { strong })}</p>

			<div className="my-8 grid gap-4">
				{kitchenMyths.map((pair) => (
					<MythRow key={pair.myth} myth={pair.myth} fact={pair.fact} />
				))}
			</div>

			<p>{t.rich("kitchen.p3", { strong })}</p>
		</Section>
	);
}
