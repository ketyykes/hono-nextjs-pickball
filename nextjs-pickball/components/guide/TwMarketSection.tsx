import { Fragment } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { getGuideData } from "@/data/guide/guide-data";
import { ComparisonTable } from "./shared/ComparisonTable";
import { PriceStars } from "./shared/PriceStars";
import { strong } from "./shared/rich-text";
import { Section } from "./shared/Section";
import { TipCard } from "./shared/TipCard";

export function TwMarketSection() {
	const t = useTranslations("guide");
	const { twMarket } = getGuideData(useLocale());

	return (
		<Section id="tw-market" tag={t("twMarket.tag")} title={t("twMarket.title")}>
			<p>{t.rich("twMarket.p1", { strong })}</p>

			<ComparisonTable
				headers={twMarket.headers}
				rows={twMarket.rows.map((row) => [
					// rows 經 RSC 序列化傳給 client 表格，陣列內的元素都要有 key，否則開發模式會報缺 key
					<Fragment key={`${row.tier}-tier`}>
						{row.tier}
						{row.recommended && (
							<Badge className="ml-2 bg-lime-400 text-slate-900 hover:bg-lime-400">
								{t("common.recommended")}
							</Badge>
						)}
					</Fragment>,
					<PriceStars key={`${row.tier}-price`} stars={row.priceStars} />,
					row.example,
				])}
			/>

			<TipCard label={t("twMarket.tipLabel")}>{t.rich("twMarket.tip", { strong })}</TipCard>
		</Section>
	);
}
