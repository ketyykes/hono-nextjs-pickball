import type zhTW from "@/messages/zh-TW.json";

type Namespace = keyof typeof zhTW;

/**
 * 需要在 client component 使用翻譯的範圍與其 namespace。
 * 只在 server 端（server component、generateMetadata）使用的 namespace 不要列在這裡，
 * 否則會被序列化進頁面 HTML。
 */
export const CLIENT_NAMESPACES = {
	// 文件外殼內的 client 元件
	shell: ["navbar", "account", "localFallback"],
	// 登入頁：巢狀 provider 整包取代上層，account 必須再列一次
	login: ["account", "login"],
	// 同步提示只出現在 matchmaker 區段與計分板；巢狀 provider 整包取代上層，範圍內用到的 namespace 要逐項列出
	matchmaker: ["sync"],
	scoreboard: ["sync"],
} as const satisfies Record<string, readonly Namespace[]>;
