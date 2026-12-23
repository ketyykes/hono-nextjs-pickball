"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";

interface GlossaryTerm {
	id: string;
	name: string;
	/** 中文頁並列的英文名稱 */
	english?: string;
	text: string;
}

interface GlossaryBrowserProps {
	groups: { id: string; title: string; terms: GlossaryTerm[] }[];
	labels: { search: string; result: string; noResult: string; jump: string };
}

/** speedup、speed up、Speed-up 視為相同，全形字也轉成半形 */
function normalize(value: string): string {
	return value.normalize("NFKC").toLowerCase().replace(/[\s-]/g, "");
}

/** 文案由 server 元件傳入，這一頁就不必把整份翻譯送到瀏覽器。 */
export function GlossaryBrowser({ groups, labels }: GlossaryBrowserProps) {
	const inputId = useId();
	const [value, setValue] = useState("");
	const [query, setQuery] = useState("");

	const keyword = normalize(query);
	const isSearching = keyword !== "";
	// 只比對名稱：很多解釋都提到丁克、廚房，一起比對會列出不相干的詞
	const matches = ({ name, english = "" }: GlossaryTerm) =>
		normalize(name).includes(keyword) || normalize(english).includes(keyword);
	const visibleGroups = groups
		.map((group) => ({ ...group, terms: group.terms.filter(matches) }))
		.filter((group) => group.terms.length > 0);
	const count = visibleGroups.reduce((total, group) => total + group.terms.length, 0);

	let message = "";
	if (isSearching) message = count > 0 ? `${labels.result}${count}` : labels.noResult;

	return (
		<>
			<label htmlFor={inputId} className="mt-6 block font-medium">
				{labels.search}
			</label>
			<Input
				id={inputId}
				type="search"
				value={value}
				onChange={(event) => {
					setValue(event.target.value);
					// 注音、拼音組字中先不篩選，選好字再查
					const isComposing = event.nativeEvent instanceof InputEvent && event.nativeEvent.isComposing;
					if (!isComposing) setQuery(event.target.value);
				}}
				onCompositionEnd={(event) => setQuery(event.currentTarget.value)}
				autoComplete="off"
				autoCapitalize="none"
				spellCheck={false}
				enterKeyHint="search"
				className="mt-2 h-11 md:text-base"
			/>
			<p role="status" className="mt-2 min-h-6 text-muted-foreground">
				{message}
			</p>

			{!isSearching && (
				<nav aria-label={labels.jump}>
					<ul className="flex flex-wrap gap-2">
						{groups.map(({ id, title }) => (
							<li key={id}>
								<a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium">
									{title}
								</a>
							</li>
						))}
					</ul>
				</nav>
			)}

			{visibleGroups.map(({ id: groupId, title, terms }) => (
				<section key={groupId} id={groupId} className="mt-8 scroll-mt-20">
					<h2 className="text-xl font-bold">{title}</h2>
					<dl className="mt-2 divide-y">
						{terms.map(({ id, name, english, text }) => (
							// 由連結直接開到的那個詞以外框標示
							<div key={id} id={id} className="-mx-3 scroll-mt-20 px-3 py-3 target:rounded-md target:ring-1 target:ring-foreground">
								<dt className="font-bold">
									{name}{" "}
									{english && (
										<span lang="en" className="ml-1 font-normal text-muted-foreground">
											{english}
										</span>
									)}
								</dt>
								<dd className="mt-1 leading-relaxed">{text}</dd>
							</div>
						))}
					</dl>
				</section>
			))}
		</>
	);
}
