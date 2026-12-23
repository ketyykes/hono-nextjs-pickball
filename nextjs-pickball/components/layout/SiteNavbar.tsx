"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LogoMark } from "@/components/icons";
import { AccountEntry } from "@/components/layout/AccountEntry";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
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

// 品牌名在英文（Pickleball Guide）比中文長，要更寬的視窗才放得下；較窄時只留 LogoMark。
const ZH_BRAND_CLASS = "hidden md:inline";
const EN_BRAND_CLASS = "hidden lg:inline";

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
					: "border-white/5 bg-slate-900/20 backdrop-blur-sm focus-on-dark",
			)}
		>
			{/* 窄螢幕：收合 logo 文字並縮小間距，讓 5 個連結、帳號入口與語系切換鈕維持單行。
			    容器 gap-1、<nav> 連結間距 gap-0、連結 px-1（內距定義在 NAV_ITEM_BASE，入口與切換鈕共用）：
			    帳號入口與切換鈕在窄螢幕也顯示，要在五個連結之後再放下兩格圖示的寬度。
			    品牌名中文自 md、英文自 lg 才顯示，以下只留 LogoMark。
			    視口 < 375px（max-[375px]，不含 375）再多讓一層：整個 logo 隱藏、
			    容器 px-3、連結 px-0.5——320px 下只靠 sm 以下的收合，仍會把最後一個連結或入口推出視口。
			    首頁連結與 logo 同路由，隱藏 logo 不會少一個入口。
			    不做漢堡選單——只有 5 個連結，藏起來等於替每次導航多加一次點擊。 */}
			<div className="mx-auto flex h-full max-w-[1200px] items-center gap-1 px-4 max-[375px]:px-3 sm:gap-6 sm:px-6">
				{/* 窄螢幕只剩 16px 的符號：名稱改由 aria-label 提供；點擊範圍以偽元素外擴，
				    左側到視窗邊緣、右側只到與導覽連結之間的 4px 間距，不影響排版。 */}
				<Link
					href="/"
					aria-label={t("brand")}
					transitionTypes={["nav-back"]}
					className={cn(
						"font-outfit relative inline-flex shrink-0 items-center gap-1.5 before:absolute before:-inset-y-3.5 before:-left-4 before:-right-1 text-sm font-extrabold tracking-[2px] whitespace-nowrap uppercase max-[375px]:hidden",
						solid ? "text-slate-900" : "text-white",
					)}
				>
					<LogoMark className="size-4" />
					<span className={locale === "en" ? EN_BRAND_CLASS : ZH_BRAND_CLASS}>{t("brand")}</span>
				</Link>
				<nav className="ml-auto flex items-center gap-0 sm:gap-1">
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
				<LocaleSwitcher solid={solid} />
			</div>
		</header>
	);
}
