/** 一次連結點擊的必要資訊，由呼叫端從 click 事件與 `<a>` 取出。 */
export interface LeaveClick {
	/** `MouseEvent.button`；0 為主要按鍵 */
	button: number;
	ctrlKey: boolean;
	metaKey: boolean;
	shiftKey: boolean;
	altKey: boolean;
	/** `<a>` 的 href 屬性原值（可為相對路徑或錨點） */
	href: string;
	target: string | null;
	/** `<a>` 是否帶 download */
	download: boolean;
}

/** 忽略 hash：只改錨點不會離開頁面。 */
function withoutHash(url: URL): string {
	return `${url.origin}${url.pathname}${url.search}`;
}

/**
 * 這次點擊是否會離開目前頁面、需要先請使用者確認。
 * 新分頁、下載、修飾鍵點擊與只改錨點都不會讓目前頁面消失，不攔截。
 */
export function shouldConfirmLeave(click: LeaveClick, currentHref: string): boolean {
	if (click.button !== 0) return false;
	if (click.ctrlKey || click.metaKey || click.shiftKey || click.altKey) return false;
	if (click.target === "_blank" || click.download) return false;

	let destination: URL;
	let current: URL;
	try {
		current = new URL(currentHref);
		destination = new URL(click.href, current);
	} catch {
		return false;
	}

	if (destination.protocol !== "http:" && destination.protocol !== "https:") return false;
	return withoutHash(destination) !== withoutHash(current);
}
