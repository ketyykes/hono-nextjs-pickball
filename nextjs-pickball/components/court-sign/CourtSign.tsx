"use client";

import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PrintButton } from "@/components/cheatsheet/PrintButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ROTATIONS = ["fourOff", "winnersStay"] as const;
const MAX_GAMES = [2, 3] as const;
const POINTS = [11, 15, 21] as const;
/** 補充太長會讓告示印到第二張紙；上限以英文版在 Letter 印成一頁為準。 */
const NOTE_MAX_LENGTH = 60;

type Rotation = (typeof ROTATIONS)[number];

interface SelectFieldProps {
	label: string;
	value: string | number;
	options: readonly { value: string | number; label: string }[];
	onChange: (value: string) => void;
}

function SelectField({ label, value, options, onChange }: SelectFieldProps) {
	const id = useId();
	return (
		<div className="flex min-w-0 flex-col gap-1.5">
			<Label htmlFor={id}>{label}</Label>
			<select
				id={id}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring md:text-sm"
			>
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
		</div>
	);
}

interface CourtSignProps {
	/** 印在紙上的網址，不含通訊協定 */
	url: string;
	/** 由 server 元件產生，瀏覽器不必下載 QR code 的程式 */
	qrCode: ReactNode;
}

/** 選項與告示。告示就是預覽，列印時隱藏其他部分，樣式在 globals.css 的 `court-sign`。 */
export function CourtSign({ url, qrCode }: CourtSignProps) {
	const t = useTranslations("courtSign");
	const noteId = useId();
	const [rotation, setRotation] = useState<Rotation>("fourOff");
	const [maxGames, setMaxGames] = useState<number>(MAX_GAMES[0]);
	const [points, setPoints] = useState<number>(POINTS[0]);
	const [note, setNote] = useState("");
	const trimmedNote = note.trim();

	const steps = [
		t("stepQueue"),
		t("stepEnter"),
		t("stepGame", { points }),
		rotation === "fourOff" ? t("stepFourOff") : t("stepWinnersStay", { count: maxGames }),
		t("stepAgain"),
		t("stepNoWait"),
	];

	return (
		<>
			<div data-print="hide">
				<div className="mt-6 grid gap-4 sm:grid-cols-2">
					<SelectField
						label={t("rotation")}
						value={rotation}
						options={ROTATIONS.map((value) => ({ value, label: t(value) }))}
						onChange={(value) => setRotation(value as Rotation)}
					/>
					{rotation === "winnersStay" && (
						<SelectField
							label={t("maxGames")}
							value={maxGames}
							options={MAX_GAMES.map((value) => ({ value, label: String(value) }))}
							onChange={(value) => setMaxGames(Number(value))}
						/>
					)}
					<SelectField
						label={t("points")}
						value={points}
						options={POINTS.map((value) => ({ value, label: t("pointsOption", { count: value }) }))}
						onChange={(value) => setPoints(Number(value))}
					/>
					<div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
						<Label htmlFor={noteId}>{t("note")}</Label>
						<Input
							id={noteId}
							value={note}
							maxLength={NOTE_MAX_LENGTH}
							placeholder={t("noteExample")}
							onChange={(event) => setNote(event.target.value)}
							className="h-11"
						/>
					</div>
				</div>
				<PrintButton label={t("print")} blockedMessage={t("printBlocked")} />
			</div>

			<section aria-label={t("previewLabel")} data-print="court-sign-sheet" className="mt-4 rounded-lg border-2 border-foreground p-6">
				<h2 className="text-3xl font-bold">{t("signTitle")}</h2>
				<ol className="mt-4 list-decimal space-y-3 pl-7 text-lg font-medium">
					{steps.map((step) => (
						<li key={step}>{step}</li>
					))}
				</ol>
				{trimmedNote !== "" && (
					<p data-testid="sign-note" className="mt-5 rounded-md border-2 border-foreground px-4 py-2 text-lg font-bold break-words">
						{trimmedNote}
					</p>
				)}
				<div data-print="court-sign-scan" className="mt-6 flex items-center gap-4">
					{qrCode}
					<div className="min-w-0">
						<p className="font-bold">{t("scan")}</p>
						<p className="text-sm break-all">{url}</p>
					</div>
				</div>
			</section>
		</>
	);
}
