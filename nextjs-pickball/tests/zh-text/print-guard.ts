// 只供測試使用：把 requestPrint 的失敗 descriptor 翻成中文，讓既有的中文提示測試維持原樣。
import { createTranslator } from "next-intl";
import { requestPrint as requestPrintDescriptor } from "@/lib/matchmaker/print-guard";
import zhTW from "@/messages/zh-TW.json";

const t = createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "matchmakerExport" });

export const PRINT_BLOCKED_MESSAGE = zhTW.matchmakerExport.printBlocked;

export type RequestPrintResult =
	| { readonly ok: true }
	| { readonly ok: false; readonly message: string };

export function requestPrint(printer: unknown): RequestPrintResult {
	const result = requestPrintDescriptor(printer);
	if (result.ok) {
		return { ok: true };
	}
	return { ok: false, message: t(result.message.key) };
}
