# Design: add-signup-post-builder

## Context

- `parseRollCall` 只要任一行有編號就只取編號行；「數字後接空白或句點」會被當成編號。以現行程式實測，「2 面場地」獨立成行會被當成姓名「面場地」。
- 複製與分享沿用 `lib/share/share-text.ts`。

## Goals

- 一分鐘內填完並貼進群組；收單後不必整理就能點名。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：文字格式

`lib/signup-post/signup-post.ts`：

```ts
// 開團接龍文：把欄位組成可貼進群組的文字。收單後要能原樣貼回「貼上接龍點名」，
// 而解析把「數字開頭的行」當成名單，所以標題以括號包住、每一項都以欄位名稱開頭、使用者輸入的換行一律改為空白。

export const MIN_CAPACITY = 4;
export const MAX_CAPACITY = 40;

export interface SignupPostFields {
	readonly title: string;
	/** YYYY-MM-DD，空字串代表未填 */
	readonly date: string;
	/** HH:MM，空字串代表未填 */
	readonly startTime: string;
	readonly endTime: string;
	readonly place: string;
	readonly fee: string;
	readonly level: string;
	readonly note: string;
	readonly host: string;
	readonly capacity: number;
	readonly includeCheatsheet: boolean;
}

export const EMPTY_SIGNUP_POST: SignupPostFields = {
	title: "",
	date: "",
	startTime: "",
	endTime: "",
	place: "",
	fee: "",
	level: "",
	note: "",
	host: "",
	capacity: 8,
	// 接龍時每個人都會重貼整則訊息，連結也跟著重貼，所以預設不加
	includeCheatsheet: false,
};

/** 會各自輸出成一行的項目，依輸出順序。 */
export type SignupPostLine = "date" | "time" | "place" | "fee" | "level" | "note";

/** 依語系提供的字詞；由元件以翻譯組成。 */
export interface SignupPostWording {
	readonly defaultTitle: string;
	/** 標題行，須以括號開頭，標題以數字開頭時才不會被當成名單 */
	readonly title: (title: string) => string;
	readonly line: (name: SignupPostLine, value: string) => string;
	readonly date: (date: string) => string;
	readonly time: (start: string, end: string) => string;
	readonly capacity: (count: number) => string;
	/** 第 1 號的主揪；附註須放在括號內，貼回點名時才不會變成名字的一部分 */
	readonly host: (name: string) => string;
	readonly howTo: string;
	readonly cheatsheet: string;
}

/** 是否為真的存在的日期（YYYY-MM-DD）；瀏覽器的日期欄位可以打出五位數的年份。 */
export function isCalendarDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function singleLine(value: string): string {
	return value.replace(/\s+/gu, " ").trim();
}

/** 沒有填的項目不輸出。名單放最後，接龍時每個人複製整則，說明與連結都留在名單上方。 */
export function buildSignupPost(fields: SignupPostFields, wording: SignupPostWording): string {
	const { startTime, endTime } = fields;
	const values: readonly (readonly [SignupPostLine, string])[] = [
		["date", isCalendarDate(fields.date) ? wording.date(fields.date) : ""],
		["time", startTime === "" && endTime === "" ? "" : wording.time(startTime, endTime)],
		["place", singleLine(fields.place)],
		["fee", singleLine(fields.fee)],
		["level", singleLine(fields.level)],
		["note", singleLine(fields.note)],
	];
	const details = values.filter(([, value]) => value !== "").map(([name, value]) => wording.line(name, value));
	const host = singleLine(fields.host);
	const slots = Array.from({ length: fields.capacity }, (_, index) => `${index + 1}.`);
	if (host !== "") slots[0] += ` ${wording.host(host)}`;

	return [
		wording.title(singleLine(fields.title) || wording.defaultTitle),
		...details,
		wording.capacity(fields.capacity),
		...(fields.includeCheatsheet ? [wording.cheatsheet] : []),
		"",
		wording.howTo,
		...slots,
	].join("\n");
}
```

- 標題以括號包住，其他項目以欄位名稱開頭，所以使用者輸入數字開頭的內容也不會被當成名單。中文用【】、英文用 []（【】屬中日韓標點）。
- 名單放最後：每個人接龍都會重貼整則，說明與連結都留在名單上方。
- 不提供「場地數」欄位，寫在地點即可。

### D2：保存

`lib/signup-post/storage.ts`：

```ts
// 上次填的開團內容：只存在這台裝置，下次開團只要改日期。
import { EMPTY_SIGNUP_POST, isCalendarDate, MAX_CAPACITY, MIN_CAPACITY, type SignupPostFields } from "./signup-post";

export const SIGNUP_POST_KEY = "signup-post:draft:v1";

/** 逐欄檢查，缺少或型別不符的欄位用預設值；`today`（YYYY-MM-DD）之前的日期清空，避免把上一團的日期發出去。 */
export function loadSignupPost(today: string): SignupPostFields {
	try {
		const stored: unknown = JSON.parse(localStorage.getItem(SIGNUP_POST_KEY) ?? "null");
		if (typeof stored !== "object" || stored === null) return EMPTY_SIGNUP_POST;
		const saved = stored as Partial<Record<keyof SignupPostFields, unknown>>;
		const text = (key: keyof SignupPostFields) => {
			const value = saved[key];
			return typeof value === "string" ? value : "";
		};
		const time = (key: "startTime" | "endTime") => (/^\d{2}:\d{2}$/u.test(text(key)) ? text(key) : "");
		const { capacity } = saved;
		const isCapacityValid =
			typeof capacity === "number" &&
			Number.isInteger(capacity) &&
			capacity >= MIN_CAPACITY &&
			capacity <= MAX_CAPACITY;
		const date = text("date");
		return {
			title: text("title"),
			// 同為 YYYY-MM-DD，字串順序即日期順序
			date: isCalendarDate(date) && date >= today ? date : "",
			startTime: time("startTime"),
			endTime: time("endTime"),
			place: text("place"),
			fee: text("fee"),
			level: text("level"),
			note: text("note"),
			host: text("host"),
			capacity: isCapacityValid ? capacity : EMPTY_SIGNUP_POST.capacity,
			includeCheatsheet: saved.includeCheatsheet === true,
		};
	} catch {
		return EMPTY_SIGNUP_POST;
	}
}

export function saveSignupPost(fields: SignupPostFields): void {
	try {
		localStorage.setItem(SIGNUP_POST_KEY, JSON.stringify(fields));
	} catch {
		// 無痕模式或儲存空間被禁用時只是下次要重填，不影響這次使用
	}
}
```

不納入「清除本機資料」：該功能的說明只涵蓋對戰分配與計分板。多個分頁同時填寫時以最後寫入的為準，不合併。

### D3：頁面與表單

`components/signup-post/SignupPostForm.tsx`：

```tsx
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
```

`app/[locale]/signup-post/SignupPostClient.tsx`：

```tsx
"use client";

import dynamic from "next/dynamic";

// 表單會讀 localStorage 與今天的日期，以 ssr: false 載入避免 hydration 不一致；
// ssr: false 只允許在 Client Component 中使用，所以另立 wrapper。
const SignupPostForm = dynamic(
	() => import("@/components/signup-post/SignupPostForm").then((m) => m.SignupPostForm),
	{
		ssr: false,
		loading: () => <div className="h-96 animate-pulse rounded-lg bg-muted" />,
	},
);

export function SignupPostClient() {
	return <SignupPostForm />;
}
```

`app/[locale]/signup-post/page.tsx`：

```tsx
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { SignupPostClient } from "./SignupPostClient";

interface SignupPostPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: SignupPostPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "signupPost", { alternates: canonicalFor(locale, "/signup-post") });
}

export default async function SignupPostPage({ params }: SignupPostPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "signupPost" });
	const messages = await getMessages();
	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-4xl px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2 text-muted-foreground">{t("intro")}</p>
				<p className="mt-2 mb-8 text-sm text-muted-foreground">{t("privacy")}</p>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.signupPost)}>
					<SignupPostClient />
				</NextIntlClientProvider>
				<div className="mt-10 border-t pt-6">
					<p>{t("nextStep")}</p>
					<Link
						href="/matchmaker/players"
						transitionTypes={["nav-forward"]}
						className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
					>
						{t("nextStepLink")}
					</Link>
				</div>
			</div>
		</main>
	);
}
```

- 日期、時間與人數用原生元件，手機上是系統的選取器。
- 複製是主要動作（要貼進指定群組）；系統分享只在瀏覽器支援時出現。

### D4：入口、公開頁登記與文件

- `RollCallDialog.tsx`：貼上步驟的輸入框（含錯誤訊息）之後加：

```tsx
<Link
	href="/signup-post"
	transitionTypes={["nav-forward"]}
	className="inline-flex min-h-11 items-center self-start text-sm underline underline-offset-4"
>
	{t("rollCall.signupPostLink")}
</Link>
```

- `PUBLIC_PATHS` 在 `"/rotation"` 之後加 `"/signup-post"`；`PageNamespace` 加 `"signupPost"`；`CLIENT_NAMESPACES` 加 `signupPost: ["signupPost"]`。
- `nextjs-pickball/CLAUDE.md` 的路由清單加一條 `/signup-post`。

## 文案

| key | 中文 | 英文 |
|---|---|---|
| `signupPost.metaTitle` | 匹克球開團文產生器：接龍報名文字 | 匹克球指南 | Pickleball Sign-Up Post Maker | Pickleball Guide |
| `signupPost.metaDescription` | 填好日期、地點與人數，產生可以貼進 LINE 群組的匹克球接龍報名文字。收單後整則貼回，就能直接點名、排對戰。 | Fill in the date, place, and number of spots to get a pickleball sign-up list for your group chat. Paste it back later to take roll call and set up matches. |
| `signupPost.heading` | 開團文產生器 | Sign-up post maker |
| `signupPost.intro` | 填好要公布的項目，沒填的不會出現。複製後貼進群組，讓大家接龍報名。 | Fill in what you want to announce; anything left blank is skipped. Copy the post into your group chat and let people add their names. |
| `signupPost.privacy` | 填寫內容只存在這台裝置，下次開團改日期就好。 | What you enter stays on this device, so next time you only need to change the date. |
| `signupPost.title` | 標題 | Title |
| `signupPost.defaultTitle` | 匹克球開團 | Pickleball session |
| `signupPost.titleLine` | 【{title}】 | [{title}] |
| `signupPost.date` | 日期 | Date |
| `signupPost.dateMissing` | 還沒選日期，開團文不會有日期。 | No date selected, so the post won't include one. |
| `signupPost.time` | 時間 | Time |
| `signupPost.startTime` | 開始時間 | Start time |
| `signupPost.endTime` | 結束時間 | End time |
| `signupPost.timeRange` | {start}～{end} | {start}–{end} |
| `signupPost.timeUntil` | 到 {end} | until {end} |
| `signupPost.place` | 地點 | Place |
| `signupPost.placeExample` | 例如：運動中心 3 號場 | e.g. Community center, court 3 |
| `signupPost.fee` | 費用 | Fee |
| `signupPost.feeExample` | 例如：場租平分 | e.g. Split the court cost |
| `signupPost.capacity` | 人數上限 | Spots |
| `signupPost.capacityLine` | 人數：上限 {count} 人 | Spots: {count} |
| `signupPost.level` | 程度 | Level |
| `signupPost.levelExample` | 例如：新手可 | e.g. Beginners welcome |
| `signupPost.note` | 備註 | Notes |
| `signupPost.noteExample` | 例如：可借球拍 | e.g. Loaner paddles available |
| `signupPost.host` | 主揪名字（可不填） | Organizer's name (optional) |
| `signupPost.hostHint` | 會排在第 1 位。只填名字，不要加數字或標點，貼回點名時才認得。 | Takes spot 1. Use letters only, no digits or punctuation, so roll call can recognize it. |
| `signupPost.hostSlot` | {name}（主揪） | {name} (organizer) |
| `signupPost.includeCheatsheet` | 附上規則速查表連結，給第一次打的人 | Add a link to the rules cheat sheet for first-timers |
| `signupPost.cheatsheetLine` | 第一次打？先看規則：{url} | First time? Read the rules: {url} |
| `signupPost.line` | {label}：{value} | {label}: {value} |
| `signupPost.howTo` | 請複製整則訊息，在空號填上名字再送出（備註請加括號）： | Copy this whole message, add your name next to an open number, and send it (put any notes in parentheses): |
| `signupPost.preview` | 預覽 | Preview |
| `signupPost.copy` | 複製文字 | Copy text |
| `signupPost.share` | 分享 | Share |
| `signupPost.copied` | 已複製，可以貼到群組。 | Copied. Paste it into your group chat. |
| `signupPost.failed` | 無法複製，請選取預覽文字手動複製。 | Could not copy. Select the preview text and copy it yourself. |
| `signupPost.raceNote` | 兩個人同時接龍時，後送出的那則可能少一個名字，收單前請核對。 | If two people reply at the same time, the later message may be missing a name. Check the list before you close sign-ups. |
| `signupPost.nextStep` | 收單後，把最後一則訊息貼到參賽者頁的「貼上接龍點名」，就能把大家加入名單。名字後面直接寫數字或標點的人不會自動加入，確認前請看一下「未採用的行」。 | When sign-ups close, paste the last message into “Roll call from sign-up list” on the Players page to add everyone. Names followed directly by digits or punctuation are not added, so check “Lines not used” before you confirm. |
| `signupPost.nextStepLink` | 前往參賽者名單 | Go to Players |
| `players.rollCall.signupPostLink` | 還沒發接龍？產生開團文 | No sign-up list yet? Make a sign-up post |

## 新增翻譯用語

| 中文 | 英文 | 說明 |
|---|---|---|
| 開團文 | sign-up post | 貼進群組開放接龍報名的文字（來源 change `add-signup-post-builder`） |
| 主揪 | organizer | 開團並收單的人（來源 change `add-signup-post-builder`） |

## 授權修改的既有測試

| 檔案 | 允許的修改 |
|---|---|
| `app/[locale]/canonical.test.ts` | `PUBLIC_CASES` 加 `/signup-post` 一筆（期望網址寫死） |
| `app/sitemap.test.ts` | 期望網址加兩筆，總數 40 改為 42 |
| `app/[locale]/layout.metadata.test.ts` | `PAGE_GENERATORS` 加 `signupPost` 一筆 |
| `tests/e2e/i18n/no-cjk.spec.ts` | `ROUTES` 加 `/en/signup-post` |
| `tests/e2e/specs/appearance.spec.ts` | 移動焦點前不再按 Tab，並等過場播完再量外框顏色。WebKit 按 Tab 會略過連結、停在 `add-serve-rotation-demo` 新增的按鈕並把頁面捲離首屏，導覽列變成白底、外框正確換成深色，測試卻仍以深色底比對而失敗；產品與門檻不變，與本功能無關，一併修正 |

其他既有測試轉紅時停下回報。

## TDD 分層與預期紅燈

| 檔案（皆為新檔） | 新 it | 預期紅燈 |
|---|---|---|
| `lib/signup-post/signup-post.test.ts` | 4 | 整檔載入失敗 |
| `lib/signup-post/storage.test.ts` | 2 | 整檔載入失敗 |
| `components/signup-post/SignupPostForm.test.tsx` | 7 | 整檔載入失敗 |
| `app/[locale]/signup-post/page.test.tsx` | 2 | 整檔載入失敗 |
| `components/matchmaker/RollCallDialog.signup-post.test.tsx` | 1 | 1 failed |

共 16 個新 it（審查後加 4 個），全部是真紅燈。

### D5：審查處置

獨立審查（0 critical、4 warning、8 suggestion）：

- **已有名單的主揪找不到點名按鈕**：對戰頁只在空名單時顯示該按鈕，下一步改連到一定有按鈕的參賽者頁。
- **五位數年份或不存在的日期使整頁出錯**：無效日期視為沒有填；日期欄加上下限；保存內容讀回時也檢查日期與時間格式。
- **名字後直接寫數字或標點會漏人**：接龍說明請大家把備註放在括號內，主揪欄位與下一步也寫明；不改解析規則。
- **測試缺口**：補上時區、複製與分享的區別、複製途中修改、兩個語系的實際文案貼回點名。
- **速查表連結改為預設不加**：接龍時每個人都會重貼整則，連結也跟著重貼。
- **沒有日期時提示、複製失敗時選取全部文字、第 1 號標示主揪、英文範例用語**：依建議修正。
- 不採納：英文改用 12 小時制（在台灣使用英文版的球友也讀得懂 24 小時制，少一種格式較不易出錯）；增加其他站內入口（先看使用情況）。

## Risks / Trade-offs

- [Risk] 接龍解析不認得「Amy 3.5」這類名字後直接寫數字的填法 → 說明請大家把備註放在括號內，並提醒確認「未採用的行」；放寬解析另開 change。
- [Risk] 同時接龍會互相蓋掉名單 → 頁面如實說明，不宣稱解決。
- [Trade-off] 名字欄位存在共用裝置上會被下一個人看到 → 頁面寫明存在這台裝置，欄位可直接清空。

## Migration Plan

純新增。回復方式為 revert；裝置上留下的 `signup-post:draft:v1` 不影響其他功能。

## Open Questions

（無）
