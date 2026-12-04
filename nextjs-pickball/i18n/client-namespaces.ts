import type zhTW from "@/messages/zh-TW.json";

type Namespace = keyof typeof zhTW;

/**
 * 需要在 client component 使用翻譯的範圍與其 namespace。
 * 只在 server 端（server component、generateMetadata）使用的 namespace 不要列在這裡，
 * 否則會被序列化進頁面 HTML。
 */
export const CLIENT_NAMESPACES = {
	// 文件外殼內的 client 元件
	shell: ["navbar", "account"],
	// 登入頁：巢狀 provider 整包取代上層，account 必須再列一次
	login: ["account", "login"],
} as const satisfies Record<string, readonly Namespace[]>;
