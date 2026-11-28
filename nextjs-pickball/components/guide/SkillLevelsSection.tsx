"use client";

import { skillLevels } from "@/data/guide/skillLevels";
import { Section } from "./shared/Section";

export function SkillLevelsSection() {
	return (
		<Section id="levels" tag="實力分級" title="實力分級參考（自評用）">
			<p>
				本表為依技術特徵自評的參考。DUPR
				是依實際比賽結果計算的動態評分（2.000～8.000），兩者是不同的系統。
			</p>

			<ol className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
				{skillLevels.map((item) => (
					<li
						key={item.level}
						className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 px-5 py-4 sm:grid-cols-[4rem_7rem_1fr] sm:items-baseline sm:gap-y-0"
					>
						<span className="font-outfit font-bold text-foreground">
							{item.level}
						</span>
						<span className="font-bold text-emerald-700">{item.name}</span>
						<p className="col-span-2 text-[0.92rem] leading-relaxed sm:col-span-1">
							{item.description}
						</p>
					</li>
				))}
			</ol>
		</Section>
	);
}
