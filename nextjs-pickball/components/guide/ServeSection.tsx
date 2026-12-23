import { useTranslations } from "next-intl";
import { ServeRotationDemo } from "./ServeRotationDemo";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";
import { TipCard } from "./shared/TipCard";

export function ServeSection() {
	const t = useTranslations("guide");

	return (
		<Section id="serve" tag={t("serve.tag")} title={t("serve.title")}>
			<p>{t.rich("serve.p1", { strong })}</p>
			<p>{t.rich("serve.p2", { strong })}</p>

			<TipCard label={t("serve.tipLabel")}>{t.rich("serve.tip", { strong })}</TipCard>

			<p>{t.rich("serve.p3", { strong })}</p>
			<ServeRotationDemo />
			<p>{t.rich("serve.p4", { strong })}</p>
		</Section>
	);
}
