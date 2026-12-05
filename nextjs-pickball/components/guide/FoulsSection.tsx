import { useTranslations } from "next-intl";
import { Section } from "./shared/Section";
import { TipCard } from "./shared/TipCard";

export function FoulsSection() {
	const t = useTranslations("guide");
	const strong = (chunks: React.ReactNode) => <strong>{chunks}</strong>;

	return (
		<Section id="fouls" tag={t("fouls.tag")} title={t("fouls.title")}>
			<p>{t.rich("fouls.p1", { strong })}</p>

			<TipCard label={t("fouls.tipLabel")} variant="warn">
				<p>
					{t.rich("fouls.serveFaults", { strong })}
					<br />
					{t.rich("fouls.returnFaults", { strong })}
					<br />
					{t.rich("fouls.otherFaults", { strong })}
				</p>
			</TipCard>

			<p>{t("fouls.p2")}</p>
		</Section>
	);
}
