"use client";

import { shotTerms } from "@/data/guide/shotTerms";
import { Section } from "./shared/Section";

export function ShotTermsSection() {
	return (
		<Section
			id="shots"
			tag="擊球術語"
			title="先聽懂球友在說什麼：十個常見擊球術語"
		>
			<ul className="grid gap-4 sm:grid-cols-2">
				{shotTerms.map((term) => (
					<li
						key={term.english}
						className="rounded-2xl border border-border bg-card p-5"
					>
						<div className="font-outfit text-lg font-bold text-foreground">
							{term.english}
						</div>
						<div className="mb-2 text-sm font-bold text-emerald-700">
							{term.chinese}
						</div>
						<p className="text-[0.92rem] leading-relaxed">{term.description}</p>
					</li>
				))}
			</ul>
		</Section>
	);
}
