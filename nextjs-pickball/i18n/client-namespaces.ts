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
	// matchmaker 區段：同步提示用 sync，對戰頁的核心錯誤訊息用 errors；巢狀 provider 整包取代上層，範圍內用到的 namespace 要逐項列出
	matchmaker: ["sync", "errors"],
	// 計分板：sync 給同步提示，scoreboard 給計分板元件，recording 給錄影元件與字幕；巢狀 provider 整包取代上層，所以三者都要列
	scoreboard: ["sync", "scoreboard", "recording"],
} as const satisfies Record<string, readonly Namespace[]>;
