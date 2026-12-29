"use client";

import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PrintButton } from "@/components/cheatsheet/PrintButton";
import { SelectField } from "@/components/form/SelectField";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ROTATIONS = ["fourOff", "winnersStay", "kingCourt"] as const;
const MAX_GAMES = [2, 3] as const;
const POINTS = [11, 15, 21] as const;
/** 升降場各場要同時結束，以時間代替分數 */
const ROUND_MINUTES = [10, 12, 15] as const;
/** 補充太長會讓告示印到第二張紙；上限以英文版在 Letter 印成一頁為準。 */
const NOTE_MAX_LENGTH = 60;

type Rotation = (typeof ROTATIONS)[number];

interface SignGuide {
	/** 印在紙上的網址，不含通訊協定 */
	url: string;
	/** 由 server 元件產生，瀏覽器不必下載 QR code 的程式 */
	qrCode: ReactNode;
}

interface CourtSignProps {
	openPlayGuide: SignGuide;
	kingCourtGuide: SignGuide;
}

/** 選項與告示。告示就是預覽，列印時隱藏其他部分，樣式在 globals.css 的 `court-sign`。 */
export function CourtSign({ openPlayGuide, kingCourtGuide }: CourtSignProps) {
	const t = useTranslations("courtSign");
	const noteId = useId();
	const [rotation, setRotation] = useState<Rotation>("fourOff");
	const [maxGames, setMaxGames] = useState<number>(MAX_GAMES[0]);
	const [points, setPoints] = useState<number>(POINTS[0]);
	const [minutes, setMinutes] = useState<number>(12);
	const [note, setNote] = useState("");
	const trimmedNote = note.trim();

	const isKingCourt = rotation === "kingCourt";
	const guide = isKingCourt ? kingCourtGuide : openPlayGuide;
	const steps = isKingCourt
		? [
				t("stepKingTime", { minutes }),
				t("stepKingUp"),
				t("stepKingDown"),
				t("stepKingSplit"),
				t("stepKingWait"),
			]
		: [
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
					{isKingCourt ? (
						<SelectField
							label={t("minutes")}
							value={minutes}
							options={ROUND_MINUTES.map((value) => ({ value, label: t("minutesOption", { count: value }) }))}
							onChange={(value) => setMinutes(Number(value))}
						/>
					) : (
						<SelectField
							label={t("points")}
							value={points}
							options={POINTS.map((value) => ({ value, label: t("pointsOption", { count: value }) }))}
							onChange={(value) => setPoints(Number(value))}
						/>
					)}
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
				<h2 className="text-3xl font-bold">{t(isKingCourt ? "kingTitle" : "signTitle")}</h2>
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
					{guide.qrCode}
					<div className="min-w-0">
						<p className="font-bold">{t(isKingCourt ? "kingScan" : "scan")}</p>
						<p className="text-sm break-all">{guide.url}</p>
					</div>
				</div>
			</section>
		</>
	);
}
