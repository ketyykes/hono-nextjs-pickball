"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { LogoMark } from "@/components/icons";
import { AccountEntry } from "@/components/layout/AccountEntry";
import { NAV_ITEM_BASE, navItemTone } from "@/components/layout/navItemStyles";
import { useScrolledPast } from "@/hooks/useScrolledPast";
import { isNavLinkActive } from "@/lib/navActive";
import { getNavHeightPx } from "@/lib/navHeight";
import { cn } from "@/lib/utils";

interface NavLink {
	href: string;
	/** navbar.links 底下的翻譯 key */
	key: "home" | "tour" | "scoreboard" | "quiz" | "matchmaker";
}

const NAV_LINKS: readonly NavLink[] = [
	{ href: "/", key: "home" },
	{ href: "/tour", key: "tour" },
	{ href: "/scoreboard", key: "scoreboard" },
	{ href: "/quiz", key: "quiz" },
	{ href: "/matchmaker", key: "matchmaker" },
] as const;

// 英文連結字數比中文多，窄螢幕需再縮字級與字距才能維持單行；中文不套用。
const EN_NARROW_LINK_CLASS = "max-sm:text-xs max-sm:tracking-tight";

// 全域 navbar：fixed top，捲離首頁 Hero 後切換為白底；
// 在首頁以外的路由一律白底樣式。
export function SiteNavbar() {
	const t = useTranslations("navbar");
	const locale = useLocale();
	const pathname = usePathname();
	const isHome = pathname === "/";
	// 高度的單一事實來源是 --site-nav-h，不在此硬寫數值。
	const pastHero = useScrolledPast(() => window.innerHeight - getNavHeightPx());
	const solid = !isHome || pastHero;

	return (
		<header
			className={cn(
				// [.sb-focus_&]:hidden：/scoreboard 專注模式（useFocusMode 在 html 掛
				// sb-focus class）時整條隱藏；純 CSS 回應，不引入 scoreboard 狀態依賴。
				"fixed top-0 right-0 left-0 z-[110] h-14 border-b transition-[background-color,box-shadow,backdrop-filter,border-color] duration-300 [.sb-focus_&]:hidden",
				solid
					? "border-border bg-background/85 shadow-sm backdrop-blur-md"
					: "border-white/5 bg-slate-900/20 backdrop-blur-sm",
			)}
		>
			{/* 窄螢幕：收合 logo 文字並縮小間距，讓 5 個連結與帳號入口維持單行。
			    容器 gap-1、連結 px-1.5（內距定義在 NAV_ITEM_BASE，入口共用）：
			    帳號入口在窄螢幕也顯示，要在五個連結之後再放下一格圖示的寬度。
			    視口 < 375px（max-[375px]，不含 375）再多讓一層：整個 logo 隱藏、
			    容器 px-3、連結 px-1——320px 下只靠 sm 以下的收合，仍會把最後一個連結或入口推出視口。
			    首頁連結與 logo 同路由，隱藏 logo 不會少一個入口。
			    不做漢堡選單——只有 5 個連結，藏起來等於替每次導航多加一次點擊。 */}
			<div className="mx-auto flex h-full max-w-[1200px] items-center gap-1 px-4 max-[375px]:px-3 sm:gap-6 sm:px-6">
				<Link
					href="/"
					transitionTypes={["nav-back"]}
					className={cn(
						"font-outfit inline-flex shrink-0 items-center gap-1.5 text-sm font-extrabold tracking-[2px] whitespace-nowrap uppercase max-[375px]:hidden",
						solid ? "text-slate-900" : "text-white",
					)}
				>
					<LogoMark className="size-4" />
					<span className="hidden sm:inline">{t("brand")}</span>
				</Link>
				<nav className="ml-auto flex items-center gap-0.5 sm:gap-1">
					{NAV_LINKS.map((link) => {
						const active = isNavLinkActive(link.href, pathname);
						return (
							<Link
								key={link.href}
								href={link.href}
								aria-current={active ? "page" : undefined}
								transitionTypes={[link.href === "/" ? "nav-back" : "nav-forward"]}
								className={cn(
									NAV_ITEM_BASE,
									navItemTone(solid),
									active && (solid ? "text-slate-900" : "text-white"),
										locale === "en" && EN_NARROW_LINK_CLASS,
								)}
							>
								{t(`links.${link.key}`)}
							</Link>
						);
					})}
				</nav>
				<AccountEntry solid={solid} />
			</div>
		</header>
	);
}
