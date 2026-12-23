// 看板上「我是誰」：只存在這台裝置、不送往伺服器。用 localStorage 而不是 sessionStorage，
// 因為聊天 App 每次點連結都可能是新分頁，下次球聚打開看板也不必重選。
export const MY_NAME_KEY = "live-board:my-name:v1";

export function loadMyName(): string {
	try {
		return localStorage.getItem(MY_NAME_KEY) ?? "";
	} catch {
		return "";
	}
}

/** 傳入空字串代表取消選擇。 */
export function saveMyName(name: string): void {
	try {
		if (name === "") {
			localStorage.removeItem(MY_NAME_KEY);
		} else {
			localStorage.setItem(MY_NAME_KEY, name);
		}
	} catch {
		// 無痕模式或儲存空間被禁用時只是下次要重選，不影響這次使用
	}
}
