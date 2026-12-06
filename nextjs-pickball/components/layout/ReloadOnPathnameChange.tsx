"use client";

import { useEffect, useRef } from "react";
// eslint-disable-next-line no-restricted-imports -- 需要含語系前綴的實際網址：去前綴後 /en/x 與 /x 相同，跨語系離開 404 時不會重新載入
import { usePathname } from "next/navigation";

// 只掛在 app/global-not-found.tsx。
//
// 從 404 文件做 client 端導覽時，若目標頁是在請求當下渲染（next dev 的所有頁面、
// 正式環境的動態頁），伺服器只回傳根節點以下的差異，client 會沿用 404 樹根節點的
// 「root layout」標記，因而判定 root layout 沒變、改做 soft navigation，並重用
// 404 文件這個根節點；而它不渲染子路由，結果網址變了、畫面仍停在 404。
// 因此 pathname 一旦改變就整頁重新載入，讓伺服器輸出新網址完整的文件。
// 能正確觸發整頁導覽的情況（目標頁已預先抓取完整路由樹）不會走到這裡。
export function ReloadOnPathnameChange() {
	const pathname = usePathname();
	const initialPathname = useRef(pathname);

	useEffect(() => {
		if (pathname !== initialPathname.current) {
			window.location.reload();
		}
	}, [pathname]);

	return null;
}
