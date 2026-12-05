// 只供測試使用：以與舊匯出同名的方式提供中文比對值，值一律讀自 messages/zh-TW.json。
import zhTW from "@/messages/zh-TW.json";
import { RECORDING_SUPPORT_MESSAGE_KEYS } from "@/lib/scoreboard/recording/support";

export const RECORDING_SUPPORT_MESSAGES = {
	"insecure-context": zhTW.recording.support[RECORDING_SUPPORT_MESSAGE_KEYS["insecure-context"]],
	"unsupported-browser": zhTW.recording.support[RECORDING_SUPPORT_MESSAGE_KEYS["unsupported-browser"]],
};
