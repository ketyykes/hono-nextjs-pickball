import { Fragment } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { getGuideData } from "@/data/guide/guide-data";
import { Link } from "@/i18n/navigation";
import { ComparisonTable } from "./shared/ComparisonTable";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";

export function SpecsSection() {
	const t = useTranslations("guide");
	const tPaddleSize = useTranslations("paddleSize");
	const { paddleWeights } = getGuideData(useLocale());

	return (
		<Section id="specs" tag={t("specs.tag")} title={t("specs.title")}>
			<ComparisonTable
				headers={paddleWeights.headers}
				rows={paddleWeights.rows.map((row) => [
					// rows 經 RSC 序列化傳給 client 表格，陣列內的元素都要有 key，否則開發模式會報缺 key
					<Fragment key={`${row.tier}-tier`}>
						{row.tier}
						{row.recommended && (
							<Badge className="ml-2 bg-lime-400 text-slate-900 hover:bg-lime-400">
								{t("common.recommended")}
							</Badge>
						)}
					</Fragment>,
					row.recommended ? <strong key={`${row.tier}-range`}>{row.range}</strong> : row.range,
					row.recommended ? <strong key={`${row.tier}-feature`}>{row.feature}</strong> : row.feature,
					row.recommended ? <strong key={`${row.tier}-target`}>{row.target}</strong> : row.target,
				])}
			/>

			<p>{t.rich("specs.p1", { strong })}</p>
			<p data-print="hide">
				<Link
					href="/paddle-size"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tPaddleSize("entryLink")}
				</Link>
			</p>
			<p>{t.rich("specs.p2", { strong })}</p>
		</Section>
	);
}
