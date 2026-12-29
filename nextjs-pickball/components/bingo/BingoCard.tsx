"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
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

/** 更動之前的卡，與要告知的結果；連續清除或換卡時保留最早的一張，再點格子後就不能復原 */
interface Replaced {
	previous: BingoState;
	notice: "cleared" | "newCardReady";
}

/** 賓果卡本體。會讀 localStorage 與亂數，只能在 `ssr: false` 之下渲染。 */
export function BingoCard({ random = Math.random }: BingoCardProps) {
	const t = useTranslations("bingo");
	const [state, setState] = useState<BingoState>(() => loadBingo() ?? newCard(random));
	const [replaced, setReplaced] = useState<Replaced | null>(null);
	const { seed, marked } = state;
	const lines = completedLines(marked);
	const lineCells = new Set(lines.flat());

	// 第一次抽到的卡也要存，還沒做記號就重新整理才不會換一張
	useEffect(() => saveBingo(state), [state]);

	function toggle(cell: number) {
		setState({ seed, marked: marked.includes(cell) ? marked.filter((other) => other !== cell) : [...marked, cell] });
		setReplaced(null);
	}

	function replace(next: BingoState, notice: Replaced["notice"]) {
		setState(next);
		setReplaced({ previous: replaced?.previous ?? state, notice });
	}

	function undo() {
		if (replaced === null) return;
		setState(replaced.previous);
		setReplaced(null);
	}

	let message = t("noLines");
	if (lines.length > 0) message = t("lines", { count: lines.length });
	else if (replaced !== null) message = t(replaced.notice);

	return (
		<div>
			<div role="group" aria-label={t("cardLabel")} className="grid grid-cols-4 gap-1 sm:gap-2">
				{drawCard(seed).map((item, cell) => {
					const isMarked = marked.includes(cell);
					const isOnLine = lineCells.has(cell);
					return (
						<button
							key={item}
							type="button"
							aria-pressed={isMarked}
							data-line={isOnLine}
							onClick={() => toggle(cell)}
							className={cn(
								"relative flex aspect-square min-w-0 items-center justify-center rounded-md border px-1 text-center text-xs leading-tight font-medium sm:text-base",
								isMarked && "border-lime-700 bg-lime-200 text-lime-950",
								isOnLine && "border-lime-950 bg-lime-400",
							)}
						>
							{/* 底色與陰影在強制高對比模式會消失，記號另以圖示、連線另以粗框表示 */}
							{isMarked && <Check aria-hidden="true" className="absolute top-0.5 right-0.5 size-3 sm:size-5" />}
							{isOnLine && <span aria-hidden="true" className="absolute inset-0 rounded-[5px] border-2 border-lime-950" />}
							{t(`items.${item}`)}
							{isOnLine && <span className="sr-only">{t("onLine")}</span>}
						</button>
					);
				})}
			</div>
			<p role="status" className="mt-4 text-center text-xl font-bold">
				{message}
			</p>
			<div className="mt-4 flex flex-wrap justify-center gap-2">
				<Button type="button" variant="outline" className="h-11 px-3" onClick={() => replace({ seed, marked: [] }, "cleared")}>
					{t("clear")}
				</Button>
				<Button type="button" variant="outline" className="h-11 px-3" onClick={() => replace(newCard(random), "newCardReady")}>
					{t("newCard")}
				</Button>
				<Button
					type="button"
					variant="ghost"
					// 不用 disabled：按下復原後按鈕會失去焦點
					aria-disabled={replaced === null}
					className="h-11 px-3 aria-disabled:cursor-default aria-disabled:text-muted-foreground"
					onClick={undo}
				>
					{t("undo")}
				</Button>
			</div>
		</div>
	);
}
