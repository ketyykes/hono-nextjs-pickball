"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { completedLines, drawCard } from "@/lib/bingo/card";
import { loadBingo, saveBingo, type BingoState } from "@/lib/bingo/storage";
import type { RandomSource } from "@/lib/quiz/shuffle";
import { cn } from "@/lib/utils";

const newCard = (random: RandomSource): BingoState => ({ seed: Math.floor(random() * 2 ** 32), marked: [] });

interface BingoCardProps {
	/** 亂數來源；測試傳入固定值。 */
	random?: RandomSource;
}

/** 賓果卡本體。會讀 localStorage 與亂數，只能在 `ssr: false` 之下渲染。 */
export function BingoCard({ random = Math.random }: BingoCardProps) {
	const t = useTranslations("bingo");
	const [state, setState] = useState<BingoState>(() => loadBingo() ?? newCard(random));
	const { seed, marked } = state;
	const lines = completedLines(marked);
	const lineCells = new Set(lines.flat());

	// 第一次抽到的卡也要存，還沒做記號就重新整理才不會換一張
	useEffect(() => saveBingo(state), [state]);

	function toggle(cell: number) {
		setState({ seed, marked: marked.includes(cell) ? marked.filter((other) => other !== cell) : [...marked, cell] });
	}

	return (
		<div>
			<div role="group" aria-label={t("cardLabel")} className="grid grid-cols-4 gap-1 sm:gap-2">
				{drawCard(seed).map((item, cell) => {
					const isMarked = marked.includes(cell);
					return (
						<button
							key={item}
							type="button"
							aria-pressed={isMarked}
							data-line={lineCells.has(cell)}
							onClick={() => toggle(cell)}
							className={cn(
								"flex aspect-square min-w-0 items-center justify-center rounded-md border p-1 text-center text-xs leading-tight font-medium sm:text-base",
								isMarked && "border-lime-700 bg-lime-200 text-lime-950",
								lineCells.has(cell) && "border-lime-950 bg-lime-400",
							)}
						>
							{t(`items.${item}`)}
						</button>
					);
				})}
			</div>
			<p role="status" className="mt-4 text-center text-xl font-bold">
				{lines.length === 0 ? t("noLines") : t("lines", { count: lines.length })}
			</p>
			<div className="mt-4 flex flex-wrap justify-center gap-3">
				<Button type="button" variant="outline" className="h-11" onClick={() => setState({ seed, marked: [] })}>
					{t("clear")}
				</Button>
				<Button type="button" variant="outline" className="h-11" onClick={() => setState(newCard(random))}>
					{t("newCard")}
				</Button>
			</div>
		</div>
	);
}
