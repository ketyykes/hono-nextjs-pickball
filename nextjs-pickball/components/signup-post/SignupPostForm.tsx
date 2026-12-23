"use client";

import { useId, useRef, useState } from "react";
import type { ComponentProps } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { absoluteUrlFor } from "@/i18n/seo";
import { browserShareDeps, shareText, type ShareTextResult } from "@/lib/share/share-text";
import {
	buildSignupPost,
	isCalendarDate,
	MAX_CAPACITY,
	MIN_CAPACITY,
	type SignupPostFields,
	type SignupPostLine,
} from "@/lib/signup-post/signup-post";
import { loadSignupPost, saveSignupPost } from "@/lib/signup-post/storage";

const CAPACITIES = Array.from({ length: MAX_CAPACITY - MIN_CAPACITY + 1 }, (_, index) => MIN_CAPACITY + index);

type TextField = Exclude<keyof SignupPostFields, "capacity" | "includeCheatsheet">;

/** 這台裝置時區的今天，格式與 `<input type="date">` 相同。 */
function todayValue(): string {
	const now = new Date();
	const pad = (value: number) => String(value).padStart(2, "0");
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

interface TextInputProps extends Pick<ComponentProps<"input">, "type" | "placeholder" | "min" | "max"> {
	label: string;
	value: string;
	onChange: (value: string) => void;
	/** 欄位下方的提示；沒有時不顯示。 */
	hint?: string;
	className?: string;
}

function TextInput({ label, value, onChange, hint, className, ...inputProps }: TextInputProps) {
	const id = useId();
	const hintId = useId();
	return (
		<div className={`flex min-w-0 flex-col gap-1.5 ${className ?? ""}`}>
			<Label htmlFor={id}>{label}</Label>
			<Input
				id={id}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				aria-describedby={hint ? hintId : undefined}
				className="h-11"
				{...inputProps}
			/>
			{hint && (
				<p id={hintId} className="text-sm text-muted-foreground">
					{hint}
				</p>
			)}
		</div>
	);
}

/** 填寫欄位並即時預覽開團文；會讀 localStorage 與今天的日期，只能在瀏覽器端渲染。 */
export function SignupPostForm() {
	const t = useTranslations("signupPost");
	const locale = useLocale();
	const capacityId = useId();
	const previewId = useId();
	const previewRef = useRef<HTMLTextAreaElement>(null);
	// 每次修改加 1：複製或分享完成時，內容若已改過就不顯示結果
	const revisionRef = useRef(0);
	const [today] = useState(todayValue);
	const [fields, setFields] = useState(() => loadSignupPost(today));
	const [deps] = useState(browserShareDeps);
	const [isSharing, setIsSharing] = useState(false);
	const [result, setResult] = useState<ShareTextResult | null>(null);

	const text = buildSignupPost(fields, {
		defaultTitle: t("defaultTitle"),
		title: (title) => t("titleLine", { title }),
		line: (name: SignupPostLine, value) => t("line", { label: t(name), value }),
		date: (value) =>
			new Intl.DateTimeFormat(locale, { month: "numeric", day: "numeric", weekday: "short", timeZone: "UTC" }).format(
				new Date(`${value}T00:00:00Z`),
			),
		time: (start, end) => {
			if (end === "") return start;
			if (start === "") return t("timeUntil", { end });
			return t("timeRange", { start, end });
		},
		capacity: (count) => t("capacityLine", { count }),
		host: (name) => t("hostSlot", { name }),
		howTo: t("howTo"),
		cheatsheet: t("cheatsheetLine", { url: absoluteUrlFor(locale, "/cheatsheet") }),
	});

	function update(patch: Partial<SignupPostFields>) {
		const next = { ...fields, ...patch };
		setFields(next);
		saveSignupPost(next);
		revisionRef.current += 1;
		// 內容改了，先前的「已複製」就不是目前這份
		setResult(null);
	}

	async function send(mode: "share" | "copy") {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
		if (isSharing) return;
		setIsSharing(true);
		// 先清空，再次複製時讀屏才會重新讀出結果
		setResult(null);
		const revision = revisionRef.current;
		const outcome = await shareText({ text }, mode === "share" ? deps : { writeText: deps.writeText });
		setIsSharing(false);
		if (revision !== revisionRef.current) return;
		setResult(outcome);
		if (outcome === "failed") {
			previewRef.current?.focus();
			previewRef.current?.select();
		}
	}

	const textInput = (name: TextField, props: Partial<TextInputProps> = {}) => (
		<TextInput label={t(name)} value={fields[name]} onChange={(value) => update({ [name]: value })} {...props} />
	);

	let message = "";
	if (result === "copied") message = t("copied");
	if (result === "failed") message = t("failed");

	return (
		<div className="grid gap-8 md:grid-cols-2">
			<div className="grid grid-cols-2 content-start gap-4">
				{textInput("title", { placeholder: t("defaultTitle"), className: "col-span-2" })}
				{textInput("date", {
					type: "date",
					min: today,
					max: "9999-12-31",
					hint: isCalendarDate(fields.date) ? undefined : t("dateMissing"),
					className: "col-span-2",
				})}
				{textInput("startTime", { type: "time" })}
				{textInput("endTime", { type: "time" })}
				{textInput("place", { placeholder: t("placeExample"), className: "col-span-2" })}
				{textInput("fee", { placeholder: t("feeExample") })}
				<div className="flex min-w-0 flex-col gap-1.5">
					<Label htmlFor={capacityId}>{t("capacity")}</Label>
					<select
						id={capacityId}
						value={fields.capacity}
						onChange={(event) => update({ capacity: Number(event.target.value) })}
						className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring md:text-sm"
					>
						{CAPACITIES.map((count) => (
							<option key={count} value={count}>
								{count}
							</option>
						))}
					</select>
				</div>
				{textInput("level", { placeholder: t("levelExample"), className: "col-span-2" })}
				{textInput("note", { placeholder: t("noteExample"), className: "col-span-2" })}
				{textInput("host", { hint: t("hostHint"), className: "col-span-2" })}
				<label className="col-span-2 flex min-h-11 items-center gap-2 text-sm">
					<input
						type="checkbox"
						checked={fields.includeCheatsheet}
						onChange={(event) => update({ includeCheatsheet: event.target.checked })}
						className="size-4 shrink-0 accent-primary"
					/>
					{t("includeCheatsheet")}
				</label>
			</div>

			<div className="flex min-w-0 flex-col gap-3">
				<Label htmlFor={previewId}>{t("preview")}</Label>
				{/* 唯讀但可選取：內建瀏覽器不支援複製時，使用者仍能手動複製 */}
				<Textarea ref={previewRef} id={previewId} readOnly value={text} className="min-h-64 break-words md:text-base" />
				<div className="flex flex-wrap gap-3">
					<Button
						size="lg"
						// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 send 擋下。
						aria-disabled={isSharing}
						className="min-h-11 aria-disabled:cursor-default aria-disabled:bg-primary/50"
						onClick={() => void send("copy")}
					>
						{t("copy")}
					</Button>
					{deps.share && (
						<Button
							size="lg"
							variant="outline"
							aria-disabled={isSharing}
							className="min-h-11 aria-disabled:cursor-default aria-disabled:text-foreground/50"
							onClick={() => void send("share")}
						>
							{t("share")}
						</Button>
					)}
				</div>
				<p role="status" className="min-h-5 text-sm text-muted-foreground">
					{message}
				</p>
				<p className="text-sm text-muted-foreground">{t("raceNote")}</p>
			</div>
		</div>
	);
}
