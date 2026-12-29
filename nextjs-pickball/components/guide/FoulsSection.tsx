import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";
import { TipCard } from "./shared/TipCard";

export function FoulsSection() {
	const t = useTranslations("guide");
	const tRulings = useTranslations("rulings");
	const tRuleChanges = useTranslations("ruleChanges");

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

			<p data-print="hide" className="flex flex-wrap gap-x-6">
				<Link
					href="/rulings"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tRulings("entryLink")}
				</Link>
				<Link
					href="/rule-changes"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tRuleChanges("entryLink")}
				</Link>
			</p>

			<p>{t("fouls.p2")}</p>
		</Section>
	);
}
