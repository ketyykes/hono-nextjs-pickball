"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SelectField } from "@/components/form/SelectField";
import { estimateDuration, TEAM_COUNTS, type TournamentFormat } from "@/lib/tournament/duration";

const COURTS = [1, 2, 3, 4, 5, 6];
// 較長的選項給三戰兩勝用
const MINUTES_PER_MATCH = [15, 20, 25, 30, 45, 60, 75];

const asOptions = (values: readonly number[]) => values.map((value) => ({ value, label: String(value) }));

/** 依賽制、隊數與場地數估算照表打完要多久。 */
export function DurationEstimator() {
	const t = useTranslations("tournamentDuration");
	const [format, setFormat] = useState<TournamentFormat>("roundRobin");
	const [teams, setTeams] = useState(6);
	const [courts, setCourts] = useState(2);
	const [minutesPerMatch, setMinutesPerMatch] = useState(25);
	const { matches, minutes } = estimateDuration({ format, teams, courts, minutesPerMatch });

	function handleFormatChange(next: TournamentFormat) {
		const counts = TEAM_COUNTS[next];
		setFormat(next);
		setTeams(Math.min(Math.max(teams, counts[0]), counts[counts.length - 1]));
	}

	return (
		<fieldset className="mt-6 rounded-lg border p-4">
			<legend className="px-1 font-bold">{t("title")}</legend>
			<div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
				<SelectField
					label={t("format")}
					value={format}
					options={[
						{ value: "roundRobin", label: t("roundRobin") },
						{ value: "knockout", label: t("knockout") },
					]}
					onChange={(value) => handleFormatChange(value === "knockout" ? "knockout" : "roundRobin")}
				/>
				<SelectField
					label={t("teams")}
					value={teams}
					options={asOptions(TEAM_COUNTS[format])}
					onChange={(value) => setTeams(Number(value))}
				/>
				<SelectField label={t("courts")} value={courts} options={asOptions(COURTS)} onChange={(value) => setCourts(Number(value))} />
				<SelectField
					label={t("minutes")}
					value={minutesPerMatch}
					options={asOptions(MINUTES_PER_MATCH)}
					onChange={(value) => setMinutesPerMatch(Number(value))}
				/>
			</div>
			<p role="status" className="mt-4 text-lg font-bold">
				{t("result", { matches, hours: Math.floor(minutes / 60), minutes: minutes % 60 })}
			</p>
			<p className="mt-1 text-sm text-muted-foreground">{t("note")}</p>
		</fieldset>
	);
}
