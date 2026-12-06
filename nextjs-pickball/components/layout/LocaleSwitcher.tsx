"use client";

import { Languages } from "lucide-react";
import { useLocale } from "next-intl";
import { useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { htmlLangOf } from "@/i18n/html-lang";
import { LOCALE_NATIVE_NAMES } from "@/i18n/locale-names";
import { localeSwitchHref, switchTargetLocale } from "@/i18n/locale-switch";
import type { Locale } from "@/i18n/routing";
import { NAV_ITEM_BASE, navItemTone } from "@/components/layout/navItemStyles";
import { cn } from "@/lib/utils";

interface LocaleSwitcherProps {
	solid: boolean;
}

interface OperatedHref {
	/** 操作當下的 pathname，換頁後用來判斷這筆網址是否已過期 */
	pathname: string;
	href: string;
}

// 切換鈕是原生連結，點擊交給瀏覽器整頁載入：next-intl 的 Link 在預設語系仍會帶
// /zh-TW 前綴，useLeaveConfirm 讀 href 屬性時認不得。
export function LocaleSwitcher({ solid }: LocaleSwitcherProps) {
	const locale = useLocale() as Locale;
	const pathname = usePathname();
	const target = switchTargetLocale(locale);
	const [operated, setOperated] = useState<OperatedHref | null>(null);

	// 查詢字串與錨點沒有可在 SSR 讀取的 hook，所以渲染時只算路徑（SSR 與 hydration 一致），
	// 使用者操作時才讀 window.location；React 對離散事件的更新早於 click 提交。
	const href =
		operated !== null && operated.pathname === pathname
			? operated.href
			: localeSwitchHref(pathname, target);

	const refreshHref = () => {
		const { pathname: path, search, hash } = window.location;
		setOperated({ pathname, href: localeSwitchHref(path + search + hash, target) });
	};

	return (
		<a
			href={href}
			hrefLang={target}
			lang={htmlLangOf(target)}
			data-locale-switcher=""
			onPointerDown={refreshHref}
			onFocus={refreshHref}
			onKeyDown={refreshHref}
			onMouseEnter={refreshHref}
			className={cn(
				"inline-flex shrink-0 items-center gap-1.5",
				NAV_ITEM_BASE,
				navItemTone(solid),
			)}
		>
			<Languages className="size-4" aria-hidden="true" />
			<span className="sr-only lg:not-sr-only">{LOCALE_NATIVE_NAMES[target]}</span>
		</a>
	);
}
