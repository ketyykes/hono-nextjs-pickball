// 文字與網址的分享：優先用系統分享，不支援或失敗時改為複製。

export interface ShareTextPayload {
	text?: string;
	url?: string;
}

export interface ShareTextDeps {
	/** 對應 `navigator.share`；不存在代表瀏覽器不支援 */
	share?: (data: ShareTextPayload) => Promise<void>;
	/** 對應 `navigator.clipboard.writeText` */
	writeText?: (text: string) => Promise<void>;
}

/** `cancelled`：使用者取消，不是失敗；`failed`：分享與複製都沒有成功。 */
export type ShareTextResult = "shared" | "copied" | "cancelled" | "failed";

export async function shareText(payload: ShareTextPayload, deps: ShareTextDeps): Promise<ShareTextResult> {
	if (deps.share) {
		try {
			// 前面不可有 await：瀏覽器要求在使用者點擊的同一個呼叫堆疊內呼叫
			await deps.share(payload);
			return "shared";
		} catch (error) {
			// 取消不可改為複製，否則會覆寫使用者的剪貼簿
			if (error instanceof Error && error.name === "AbortError") return "cancelled";
		}
	}
	if (!deps.writeText) return "failed";
	try {
		await deps.writeText([payload.text, payload.url].filter(Boolean).join("\n"));
		return "copied";
	} catch {
		return "failed";
	}
}

/** 只帶入瀏覽器實際提供的功能；只能在瀏覽器端呼叫。 */
export function browserShareDeps(): ShareTextDeps {
	const deps: ShareTextDeps = {};
	if (typeof navigator.share === "function") {
		deps.share = (data) => navigator.share(data);
	}
	// 非 HTTPS 的頁面沒有 clipboard
	if (typeof navigator.clipboard?.writeText === "function") {
		deps.writeText = (text) => navigator.clipboard.writeText(text);
	}
	return deps;
}
