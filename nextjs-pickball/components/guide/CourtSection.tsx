import { useLocale, useTranslations } from "next-intl";
import { getGuideData } from "@/data/guide/guide-data";
import { Link } from "@/i18n/navigation";
import { ComparisonTable } from "./shared/ComparisonTable";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";
import { CourtDiagram } from "./CourtDiagram";

export function CourtSection() {
	const t = useTranslations("guide");
	const tSetup = useTranslations("courtSetup");
	const tRacketSwitch = useTranslations("racketSwitch");
	const { courtComparison } = getGuideData(useLocale());

	return (
		<Section id="court" tag={t("court.tag")} title={t("court.title")}>
			<p>{t.rich("court.p1", { strong })}</p>
			<p>{t.rich("court.p2", { strong })}</p>
			<p>{t.rich("court.p3", { strong })}</p>

			<CourtDiagram />

			<p data-print="hide">
				<Link
					href="/court-setup"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tSetup("entryLink")}
				</Link>
			</p>

			<ComparisonTable
				headers={courtComparison.headers}
				rows={courtComparison.rows.map((row) => [row.label, ...row.values])}
			/>

			<p data-print="hide">
				<Link
					href="/from-other-sports"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tRacketSwitch("entryLink")}
				</Link>
			</p>
		</Section>
	);
}
