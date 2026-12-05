// 只供測試使用：以與舊匯出同名的方式提供中文分頁名稱，值一律讀自 messages/zh-TW.json。
import zhTW from "@/messages/zh-TW.json";
import { matchmakerSectionTabs as matchmakerSectionTabKeys } from "@/lib/matchmaker/section-nav";

interface ZhSectionTab {
	readonly label: string;
	readonly href: string;
	readonly active: boolean;
}

export function matchmakerSectionTabs(pathname: string): ZhSectionTab[] {
	return matchmakerSectionTabKeys(pathname).map(({ labelKey, href, active }) => ({
		label: zhTW.matchmakerNav.tabs[labelKey],
		href,
		active,
	}));
}
