import { useTranslations } from "next-intl";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";
import { TipCard } from "./shared/TipCard";

export function StarterSection() {
	const t = useTranslations("guide");

	return (
		<Section id="starter" tag={t("starter.tag")} title={t("starter.title")}>
			<p>{t.rich("starter.p1", { strong })}</p>

			<TipCard label={t("starter.tipLabel")} variant="warn">
				{t.rich("starter.tip", { strong })}
			</TipCard>
		</Section>
	);
}
