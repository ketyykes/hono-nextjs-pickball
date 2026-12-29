"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { PrintButton } from "@/components/cheatsheet/PrintButton";
import { SelectField } from "@/components/form/SelectField";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AWARDS, type Award } from "@/data/awards";
import { isCalendarDate } from "@/lib/signup-post/signup-post";

/** 文字太長會讓獎狀印到第二張紙；上限以橫式與直式都印成一頁為準。 */
const TEXT_MAX_LENGTH = 40;

interface TextFieldProps {
	label: string;
	value: string;
	onChange: (value: string) => void;
	type?: "text" | "date";
	placeholder?: string;
	hint?: string;
}

function TextField({ label, value, onChange, type = "text", placeholder, hint }: TextFieldProps) {
	const id = useId();
	const hintId = useId();
	return (
		<div className="flex min-w-0 flex-col gap-1.5">
			<Label htmlFor={id}>{label}</Label>
			<Input
				id={id}
				type={type}
				value={value}
				maxLength={type === "text" ? TEXT_MAX_LENGTH : undefined}
				placeholder={placeholder}
				aria-describedby={hint ? hintId : undefined}
				onChange={(event) => onChange(event.target.value)}
				className="h-11"
			/>
			{hint && (
				<p id={hintId} className="text-sm text-muted-foreground">
					{hint}
				</p>
			)}
		</div>
	);
}

/** 選項與獎狀。獎狀就是預覽，列印時隱藏其他部分，樣式在 globals.css 的 `award`。內容不儲存也不送出。 */
export function AwardMaker() {
	const t = useTranslations("award");
	const locale = useLocale();
	const [award, setAward] = useState<Award | "custom">("champion");
	const [customTitle, setCustomTitle] = useState("");
	const [recipient, setRecipient] = useState("");
	const [event, setEvent] = useState("");
	const [date, setDate] = useState("");

	const isCustom = award === "custom";
	const title = isCustom ? customTitle.trim() : t(`${award}Title`);
	const eventName = event.trim();
	// 日期欄可以打出五位數的年份，格式化時會丟出錯誤
	const dateText = isCalendarDate(date)
		? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))
		: "";

	return (
		<>
			<div data-print="hide">
				<div className="mt-6 grid gap-4 sm:grid-cols-2">
					<SelectField
						label={t("award")}
						value={award}
						options={[
							...AWARDS.map((value) => ({ value, label: t(`${value}Title`) })),
							{ value: "custom", label: t("custom") },
						]}
						onChange={(value) => setAward(value as Award | "custom")}
					/>
					{isCustom && (
						<TextField
							label={t("customTitle")}
							value={customTitle}
							placeholder={t("customExample")}
							onChange={setCustomTitle}
						/>
					)}
					<TextField label={t("recipient")} value={recipient} hint={t("recipientHint")} onChange={setRecipient} />
					<TextField label={t("event")} value={event} placeholder={t("eventExample")} onChange={setEvent} />
					<TextField label={t("date")} type="date" value={date} onChange={setDate} />
				</div>
				<PrintButton label={t("print")} blockedMessage={t("printBlocked")} />
				<p className="text-sm text-muted-foreground">{t("printHint")}</p>
			</div>

			<section
				aria-label={t("previewLabel")}
				data-print="award-sheet"
				className="mt-6 border-8 border-double border-foreground px-5 py-10 text-center"
			>
				<p className="text-sm font-bold tracking-widest text-muted-foreground">{t("certificate")}</p>
				{title === "" ? (
					<div data-testid="award-title-line" className="mx-auto mt-3 h-12 w-3/5 border-b-2 border-foreground" />
				) : (
					<h2 className="mt-3 text-4xl font-bold break-words">{title}</h2>
				)}
				<p className="mt-8 text-sm text-muted-foreground">{t("presentedTo")}</p>
				<p
					data-testid="award-recipient"
					data-print="award-recipient"
					className="mx-auto mt-2 min-h-12 max-w-md border-b-2 border-foreground pb-1 text-3xl font-bold break-words"
				>
					{recipient.trim()}
				</p>
				{!isCustom && (
					<p data-testid="award-line" className="mt-6 text-lg">
						{t(`${award}Line`)}
					</p>
				)}
				{(eventName !== "" || dateText !== "") && (
					<div data-testid="award-event" className="mt-8">
						{eventName !== "" && <p className="font-bold break-words">{eventName}</p>}
						{dateText !== "" && <p>{dateText}</p>}
					</div>
				)}
			</section>
		</>
	);
}
