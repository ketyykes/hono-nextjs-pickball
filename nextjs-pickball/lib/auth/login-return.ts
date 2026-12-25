// 登入後回到原本的對戰分配頁：來源頁以登入頁網址的 from 參數帶上。
// 網址任何人都能改，所以只接受與對戰分配區段的頁面完全相同的值，不會被用來導向站外。

import { matchmakerSectionTabs } from "@/lib/matchmaker/section-nav";

const LOGIN_ROUTE = "/login";
const HOME_ROUTE = "/";
const RETURN_PARAM = "from";

function isReturnable(pathname: string): boolean {
	return matchmakerSectionTabs(pathname).some(({ active }) => active);
}

/** 由目前頁面前往登入頁的網址；`pathname` 不含語系前綴 */
export function loginHref(pathname: string): string {
	return isReturnable(pathname) ? `${LOGIN_ROUTE}?${RETURN_PARAM}=${pathname}` : LOGIN_ROUTE;
}

/** 由登入頁的查詢字串取得登入後要前往的路徑，不含語系前綴 */
export function loginReturnPath(search: string): string {
	const from = new URLSearchParams(search).get(RETURN_PARAM) ?? HOME_ROUTE;
	return isReturnable(from) ? from : HOME_ROUTE;
}
