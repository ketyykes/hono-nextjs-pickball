import { useLocale, useTranslations } from "next-intl";
import { getGuideData } from "@/data/guide/guide-data";
import { Link } from "@/i18n/navigation";
import { Section } from "./shared/Section";
import { cn } from "@/lib/utils";

export function ShotTermsSection() {
	const t = useTranslations("guide");
	const tGlossary = useTranslations("glossary");
	const { shotTerms } = getGuideData(useLocale());

	return (
		<Section id="shots" tag={t("shots.tag")} title={t("shots.title")}>
			<ul className="grid gap-4 sm:grid-cols-2">
				{shotTerms.map((term) => (
					<li
						key={term.english}
						className="rounded-2xl border border-border bg-card p-5"
					>
						{/* 英文版沒有中文名稱列，間距改由標題自己留，避免標題與說明貼在一起 */}
						<div
							className={cn(
								"font-outfit text-lg font-bold text-foreground",
								!("chinese" in term) && "mb-2",
							)}
						>
							{term.english}
						</div>
						{/* 英文版沒有中文名稱欄位，不渲染這一列 */}
						{"chinese" in term && (
							<div className="mb-2 text-sm font-bold text-emerald-700">
								{term.chinese}
							</div>
						)}
						<p className="text-[0.92rem] leading-relaxed">{term.description}</p>
					</li>
				))}
			</ul>
			<p data-print="hide">
				<Link
					href="/glossary"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
				>
					{tGlossary("entryLink")}
				</Link>
			</p>
		</Section>
	);
}
