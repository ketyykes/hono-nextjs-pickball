"use client";

import { Check, X } from "lucide-react";
import { playHabits } from "@/data/guide/playHabits";
import { HighlightBox } from "./shared/HighlightBox";
import { Section } from "./shared/Section";

export function PlayHabitsSection() {
	return (
		<Section id="habits" tag="該做與不該做" title="好習慣比大力更能贏球">
			<div className="grid gap-8 md:grid-cols-2">
				<div>
					<h4 className="mb-3 text-lg font-bold text-foreground">該做</h4>
					<ul className="space-y-3">
						{playHabits.dos.map((item) => (
							<li key={item} className="flex items-start gap-3">
								<Check
									aria-hidden="true"
									className="mt-1.5 size-4 shrink-0 text-emerald-600"
								/>
								<span>{item}</span>
							</li>
						))}
					</ul>
				</div>
				<div>
					<h4 className="mb-3 text-lg font-bold text-foreground">不該做</h4>
					<ul className="space-y-3">
						{playHabits.donts.map((item) => (
							<li key={item} className="flex items-start gap-3">
								<X
									aria-hidden="true"
									className="mt-1.5 size-4 shrink-0 text-orange-500"
								/>
								<span>{item}</span>
							</li>
						))}
					</ul>
				</div>
			</div>

			<HighlightBox title="聰明打球。正確打球。掌握比賽。">
				<p>好習慣贏得分數。好態度贏得尊重。</p>
			</HighlightBox>
		</Section>
	);
}
