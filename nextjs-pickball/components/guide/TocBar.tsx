"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { tocItems, type TocItem } from "@/data/guide/tocItems";
import { tocItemsEn } from "@/data/guide/tocItems.en";
import type { Locale } from "@/i18n/routing";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScrolledPast } from "@/hooks/useScrolledPast";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { getNavHeightPx } from "@/lib/navHeight";
import { cn } from "@/lib/utils";

// 兩語系的 id 逐筆相同（錨點不隨語系變），所以捲動監聽的 id 清單固定取中文模組。
const tocIds = tocItems.map((item) => item.id);

const tocItemsByLocale: Record<Locale, readonly TocItem[]> = {
	"zh-TW": tocItems,
	en: tocItemsEn,
};

// 對應原型 .toc-bar：fixed overlay、橫向 scroll、依是否捲離 Hero 切換雙視覺狀態。
export function TocBar() {
	const t = useTranslations("home");
	const locale = useLocale();
	const items = tocItemsByLocale[locale];
	// 與 SiteNavbar 共用 --site-nav-h，避免高度數值散落各處。
	const pastHero = useScrolledPast(() => window.innerHeight - getNavHeightPx());
	const activeId = useScrollSpy(tocIds);
	const prefersReducedMotion = useReducedMotion();
	const listRef = useRef<HTMLDivElement>(null);
	const activeLinkRef = useRef<HTMLAnchorElement>(null);

	// 窄螢幕放不下全部段落，讀到後面時把目前的連結帶回畫面中間
	useEffect(() => {
		const list = listRef.current;
		const link = activeLinkRef.current;
		if (list === null) return;
		const behavior = prefersReducedMotion ? "instant" : "smooth";
		if (link === null) {
			// 回到首屏時沒有目前段落，目錄列也回到開頭。不能先看 scrollLeft：
			// 平滑捲動剛開始時它還是 0，略過就不會取消，目錄列會繼續捲到右邊
			list.scrollTo({ left: 0, behavior });
			return;
		}
		const listRect = list.getBoundingClientRect();
		const linkRect = link.getBoundingClientRect();
		const offset = linkRect.left + linkRect.width / 2 - (listRect.left + listRect.width / 2);
		// 不用 scrollIntoView：它會連頁面一起捲動，打斷正在進行的閱讀
		list.scrollTo({ left: list.scrollLeft + offset, behavior });
	}, [activeId, prefersReducedMotion]);

	return (
		<nav
			aria-label={t("tocLabel")}
			data-print="hide"
			className={cn(
				"fixed top-14 right-0 left-0 z-[100] transition-[background-color,box-shadow,backdrop-filter] duration-300",
				pastHero
					? "bg-background/90 shadow-sm backdrop-blur-md"
					: "bg-slate-900/30 backdrop-blur-sm focus-on-dark",
			)}
		>
			<div
				ref={listRef}
				className="mx-auto flex max-w-[1200px] items-center gap-2 overflow-x-auto px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
			>
				<span
					className={cn(
						"mr-2 border-r-2 py-4 pr-3 font-outfit text-[0.7rem] font-extrabold tracking-[2px] whitespace-nowrap transition-colors duration-300",
						pastHero
							? "border-border text-slate-900"
							: "border-white/20 text-white",
					)}
				>
					{t("tocLabel")}
				</span>
				{items.map((item) => {
					const isActive = activeId === item.id;
					return (
						<a
							key={item.id}
							ref={isActive ? activeLinkRef : undefined}
							aria-current={isActive ? "location" : undefined}
							href={`#${item.id}`}
							className={cn(
								// 焦點框畫在連結內側，外側會被橫向捲動容器裁掉
								"border-b-2 border-transparent px-4 py-4 text-[0.82rem] font-medium whitespace-nowrap -outline-offset-2 transition-colors duration-300",
								pastHero
									? "text-muted-foreground hover:border-b-lime-400 hover:text-slate-900"
									: "text-white/70 hover:border-b-lime-400 hover:text-white",
								isActive &&
									(pastHero
										? "border-b-lime-400 text-slate-900"
										: "border-b-lime-400 text-white"),
							)}
						>
							{item.label}
						</a>
					);
				})}
			</div>
		</nav>
	);
}
