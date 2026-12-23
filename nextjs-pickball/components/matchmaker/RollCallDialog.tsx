// components/matchmaker/RollCallDialog.tsx
"use client";

import { useId, useState } from "react";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Player } from "@pickball/core/matchmaker/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MessageDescriptor } from "@/i18n/message-descriptor";
import { Link } from "@/i18n/navigation";
import {
	ROLL_CALL_DEFAULT_GENDER,
	ROLL_CALL_DEFAULT_RATING,
	parseRollCall,
	previewRollCall,
	rollCallChanges,
} from "@/lib/matchmaker/roll-call";
import type { RollCallChanges, RollCallMessageKey, RollCallPreview } from "@/lib/matchmaker/roll-call";

interface RollCallDialogProps {
	players: Player[];
	onApply: (changes: RollCallChanges) => void;
	/** 觸發按鈕的樣式；空白球場以它為主要動作時用 default。 */
	triggerVariant?: "default" | "outline";
}

type ErrorMessage = MessageDescriptor<RollCallMessageKey | "rollCall.noNames">;

// 預覽當下的結果與使用者的選擇；確認時用的就是這份，而不是重新比對
interface Draft {
	readonly preview: RollCallPreview;
	readonly selectedNames: ReadonlySet<string>;
	readonly pauseAbsent: boolean;
}

// 預覽的每個區塊都以 section＋h3 標示，標題與區塊用 useId 產生的 id 相連
function PreviewSection({ title, children }: { title: string; children: ReactNode }) {
	const headingId = useId();
	return (
		<section aria-labelledby={headingId} className="flex flex-col gap-2">
			<h3 id={headingId} className="text-sm font-semibold">
				{title}
			</h3>
			{children}
		</section>
	);
}

function CheckboxField({
	checked,
	onChange,
	label,
	hint,
}: {
	checked: boolean;
	onChange: (checked: boolean) => void;
	label: string;
	hint?: string;
}) {
	const id = useId();
	const hintId = useId();
	return (
		<div className="flex flex-col gap-1">
			<div className="flex items-center gap-2">
				<input
					id={id}
					type="checkbox"
					checked={checked}
					onChange={(event) => onChange(event.target.checked)}
					aria-describedby={hint ? hintId : undefined}
					className="size-4 shrink-0 accent-primary"
				/>
				<Label htmlFor={id} className="break-words leading-snug">
					{label}
				</Label>
			</div>
			{hint && (
				<p id={hintId} className="pl-6 text-xs text-muted-foreground break-words">
					{hint}
				</p>
			)}
		</div>
	);
}

interface PreviewViewProps {
	draft: Draft;
	hasPossibleChanges: boolean;
	onToggleName: (name: string, selected: boolean) => void;
	onPauseAbsentChange: (pauseAbsent: boolean) => void;
}

function PreviewView({ draft, hasPossibleChanges, onToggleName, onPauseAbsentChange }: PreviewViewProps) {
	const t = useTranslations("players");
	const { preview } = draft;

	const withCompanions = (name: string, count: number) =>
		count > 0 ? t("rollCall.nameWithCompanions", { name, count }) : name;
	const duplicateNames = [...new Set(preview.duplicates.map((item) => item.name))];

	return (
		<div className="flex flex-col gap-4">
			{preview.present.length > 0 && (
				<PreviewSection title={t("rollCall.presentHeading", { count: preview.present.length })}>
					<ul className="flex flex-col gap-1 text-sm">
						{preview.present.map((item) => (
							<li key={item.id} className="flex flex-wrap items-center gap-2">
								<span className="break-words">{withCompanions(item.name, item.companions)}</span>
								{item.restoring && <Badge variant="secondary">{t("rollCall.restoreTag")}</Badge>}
							</li>
						))}
					</ul>
				</PreviewSection>
			)}

			{preview.absent.length > 0 && (
				<PreviewSection title={t("rollCall.absentHeading", { count: preview.absent.length })}>
					<ul className="flex flex-col gap-1 text-sm">
						{preview.absent.map((item) => (
							<li key={item.id} className="break-words">
								{item.name}
							</li>
						))}
					</ul>
					<CheckboxField
						checked={draft.pauseAbsent}
						onChange={onPauseAbsentChange}
						label={t("rollCall.pauseAbsent")}
					/>
				</PreviewSection>
			)}

			{preview.newNames.length > 0 && (
				<PreviewSection title={t("rollCall.newHeading", { count: preview.newNames.length })}>
					<div className="flex flex-col gap-2">
						{preview.newNames.map((item) => (
							<CheckboxField
								key={item.name}
								checked={draft.selectedNames.has(item.name)}
								onChange={(selected) => onToggleName(item.name, selected)}
								label={withCompanions(item.name, item.companions)}
								hint={item.similarTo === null ? undefined : t("rollCall.similarHint", { name: item.similarTo })}
							/>
						))}
					</div>
					<p className="text-xs text-muted-foreground break-words">
						{t("rollCall.newDefaults", {
							gender: ROLL_CALL_DEFAULT_GENDER,
							rating: ROLL_CALL_DEFAULT_RATING.toFixed(2),
						})}
					</p>
				</PreviewSection>
			)}

			{preview.uncertain.length > 0 && (
				<PreviewSection title={t("rollCall.uncertainHeading", { count: preview.uncertain.length })}>
					<ul className="flex flex-col gap-1 text-sm">
						{preview.uncertain.map((item) => (
							<li key={item.kind === "sameName" ? `same:${item.name}` : `similar:${item.name}:${item.pasted}`} className="break-words">
								{item.kind === "sameName"
									? t("rollCall.uncertainSameName", { name: item.name, count: item.count })
									: t("rollCall.uncertainSimilar", { name: item.name, pasted: item.pasted })}
							</li>
						))}
					</ul>
				</PreviewSection>
			)}

			{preview.companionsTotal > 0 && (
				<p className="text-sm text-muted-foreground break-words">
					{t("rollCall.companions", { count: preview.companionsTotal })}
				</p>
			)}
			{preview.emptySlots > 0 && (
				<p className="text-sm text-muted-foreground break-words">
					{t("rollCall.emptySlots", { count: preview.emptySlots })}
				</p>
			)}
			{duplicateNames.length > 0 && (
				<PreviewSection title={t("rollCall.duplicatesHeading")}>
					<ul className="flex flex-col gap-1 text-sm">
						{duplicateNames.map((name) => (
							<li key={name} className="break-words">
								{name}
							</li>
						))}
					</ul>
				</PreviewSection>
			)}

			{preview.ignored.length > 0 && (
				<details className="text-sm">
					<summary className="cursor-pointer">
						{t("rollCall.ignoredHeading", { count: preview.ignored.length })}
					</summary>
					<ul className="mt-2 flex flex-col gap-1 text-muted-foreground">
						{preview.ignored.map((item) => (
							<li key={item.line} className="break-words">
								{t("rollCall.ignoredLine", {
									line: item.line,
									text: item.text,
									reason: t(item.reason.key, item.reason.params),
								})}
							</li>
						))}
					</ul>
				</details>
			)}

			{!hasPossibleChanges && <p className="text-sm break-words">{t("rollCall.noChanges")}</p>}
		</div>
	);
}

// 貼上 LINE 接龍後先預覽比對結果，使用者按「確認點名」才把變更交給 onApply；
// 關閉、取消與返回修改都不改名單。
export function RollCallDialog({ players, onApply, triggerVariant = "outline" }: RollCallDialogProps) {
	const t = useTranslations("players");
	const textId = useId();
	const [open, setOpen] = useState(false);
	const [text, setText] = useState("");
	const [error, setError] = useState<ErrorMessage | null>(null);
	const [draft, setDraft] = useState<Draft | null>(null);

	// 所有狀態在這裡一次清空，關閉、取消與確認共用
	const reset = () => {
		setText("");
		setError(null);
		setDraft(null);
	};

	const handleOpenChange = (next: boolean) => {
		setOpen(next);
		if (!next) reset();
	};

	const handlePreview = () => {
		const parsed = parseRollCall(text);
		if (!parsed.ok) {
			setError(parsed.reason);
			return;
		}
		if (parsed.names.length === 0) {
			setError({ key: "rollCall.noNames" });
			return;
		}
		const preview = previewRollCall(players, parsed);
		setError(null);
		setDraft({
			preview,
			selectedNames: new Set(preview.newNames.filter((item) => item.selected).map((item) => item.name)),
			pauseAbsent: true,
		});
	};

	const handleToggleName = (name: string, selected: boolean) => {
		setDraft((current) => {
			if (current === null) return current;
			const selectedNames = new Set(current.selectedNames);
			if (selected) selectedNames.add(name);
			else selectedNames.delete(name);
			return { ...current, selectedNames };
		});
	};

	const handlePauseAbsentChange = (pauseAbsent: boolean) => {
		setDraft((current) => (current === null ? current : { ...current, pauseAbsent }));
	};

	// 確認鈕只看目前的選擇；「沒有變更」的說明則看全部勾選時是否還有可做的事，
	// 否則使用者取消勾選後會看到名單已一致的誤導訊息
	const changes = draft
		? rollCallChanges(players, draft.preview, {
				pauseAbsent: draft.pauseAbsent,
				addNames: [...draft.selectedNames],
			})
		: null;
	const possibleChanges = draft
		? rollCallChanges(players, draft.preview, {
				pauseAbsent: true,
				addNames: draft.preview.newNames.map((item) => item.name),
			})
		: null;
	const isEmpty = (value: RollCallChanges) => value.updates.length === 0 && value.additions.length === 0;

	const handleConfirm = () => {
		if (changes === null || isEmpty(changes)) return;
		onApply(changes);
		handleOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger asChild>
				<Button variant={triggerVariant}>{t("rollCall.trigger")}</Button>
			</DialogTrigger>
			<DialogContent className="flex max-h-[90dvh] flex-col">
				<DialogHeader>
					<DialogTitle>{t("rollCall.title")}</DialogTitle>
					<DialogDescription>{t("rollCall.description")}</DialogDescription>
				</DialogHeader>

				{/* 捲動容器會裁掉超出邊界的內容，留 4px 給 checkbox 與輸入框的焦點框；負邊界讓位置不變 */}
				<div className="-m-1 min-h-0 flex-1 overflow-y-auto p-1">
					{draft === null ? (
						<div className="flex flex-col gap-2">
							<Label htmlFor={textId}>{t("rollCall.textLabel")}</Label>
							<Textarea
								id={textId}
								value={text}
								onChange={(event) => setText(event.target.value)}
								placeholder={t("rollCall.textPlaceholder")}
								rows={8}
							/>
							{error && (
								<p role="alert" className="text-sm text-destructive break-words">
									{t(error.key, error.params)}
								</p>
							)}
							<Link
								href="/signup-post"
								transitionTypes={["nav-forward"]}
								className="inline-flex min-h-11 items-center self-start text-sm underline underline-offset-4"
							>
								{t("rollCall.signupPostLink")}
							</Link>
						</div>
					) : (
						<PreviewView
							draft={draft}
							hasPossibleChanges={possibleChanges !== null && !isEmpty(possibleChanges)}
							onToggleName={handleToggleName}
							onPauseAbsentChange={handlePauseAbsentChange}
						/>
					)}
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={() => handleOpenChange(false)}>
						{t("rollCall.cancel")}
					</Button>
					{draft === null ? (
						<Button onClick={handlePreview} disabled={text.trim() === ""}>
							{t("rollCall.preview")}
						</Button>
					) : (
						<>
							<Button variant="outline" onClick={() => setDraft(null)}>
								{t("rollCall.back")}
							</Button>
							<Button onClick={handleConfirm} disabled={changes === null || isEmpty(changes)}>
								{t("rollCall.confirm")}
							</Button>
						</>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
