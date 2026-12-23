"use client";

import { useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { selectableNames, type MyStatus } from "@/lib/live-board/my-status";

interface MyStatusPanelProps {
	board: LiveBoard;
	/** 尚未產生本輪時為 null：不顯示選單，只留下空的狀態區。 */
	roundNumber: number | null;
	name: string;
	/** 還沒選名字或尚未產生本輪時為 null。 */
	status: MyStatus | null;
	onNameChange: (name: string) => void;
}

/** 選出自己並顯示本輪在哪個場地；選單用原生 select，手機上是系統的選取器，也不增加下載量。 */
export function MyStatusPanel({ board, roundNumber, name, status, onNameChange }: MyStatusPanelProps) {
	const t = useTranslations("liveBoard");
	const locale = useLocale();
	const selectId = useId();
	const noteId = useId();

	function joinNames(indices: readonly number[]): string {
		const names = indices.map((index) => board.players[index]?.name ?? t("my.leftPlayer"));
		return new Intl.ListFormat(locale, { type: "conjunction" }).format(names);
	}

	function describeRound(found: Extract<MyStatus, { kind: "found" }>, roundNumber: number): string {
		const { round } = found;
		if (round.kind === "resting") return t("my.resting", { roundNumber });
		if (round.kind === "none") return t("my.notInRound", { roundNumber });
		const { courtNumber, completed, partners, opponents } = round;
		if (completed) return t("my.completed", { roundNumber, courtNumber });
		if (partners.length === 0) {
			return t("my.singles", { roundNumber, courtNumber, opponents: joinNames(opponents) });
		}
		return t("my.doubles", {
			roundNumber,
			courtNumber,
			partners: joinNames(partners),
			opponents: joinNames(opponents),
		});
	}

	return (
		<div className={roundNumber === null ? "sr-only" : "flex flex-col gap-2 rounded-xl border p-4"}>
			{roundNumber !== null && (
				<>
					<label htmlFor={selectId} className="font-semibold">
						{t("my.label")}
					</label>
					<select
						id={selectId}
						aria-describedby={noteId}
						value={name}
						onChange={(event) => onNameChange(event.target.value)}
						className="min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring"
					>
						<option value="">{t("my.placeholder")}</option>
						{/* 記住的名字不在看板上時仍列出來，使用者才能改選或取消 */}
						{status?.kind === "missing" && <option value={name}>{t("my.missingOption", { name })}</option>}
						{selectableNames(board).map((option) => (
							<option key={option} value={option}>
								{option}
							</option>
						))}
					</select>
					<p id={noteId} className="text-sm text-muted-foreground">
						{t("my.note")}
					</p>
				</>
			)}
			{/* 尚未產生本輪時就存在，內容改變才會播報；輪詢得到相同結論時文字不變，不會重複播報 */}
			<div role="status" className="flex flex-col gap-1 wrap-anywhere">
				{status?.kind === "missing" && <p>{t("my.missing", { name })}</p>}
				{status?.kind === "duplicate" && <p>{t("my.duplicate", { name, count: status.count })}</p>}
				{status?.kind === "found" && roundNumber !== null && (
					<>
						<p className="text-lg font-semibold">{describeRound(status, roundNumber)}</p>
						{status.outlook !== null && status.outlook !== "unknown" && (
							<p className="text-sm">{t("my.next", { outlook: t(`nextUp.${status.outlook}`) })}</p>
						)}
					</>
				)}
			</div>
		</div>
	);
}
