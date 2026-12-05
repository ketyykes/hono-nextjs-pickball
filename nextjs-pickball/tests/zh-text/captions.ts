// 只供測試使用：以與舊匯出同名的方式提供中文字幕，值一律讀自 messages/zh-TW.json。
import { createTranslator } from "next-intl";
import zhTW from "@/messages/zh-TW.json";
import { describeScoreCaption as describeScoreCaptionKeys } from "@/lib/scoreboard/recording/captions";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";

export function describeScoreCaption(state: ScoreboardState): string {
	const translate = createTranslator({
		locale: "zh-TW",
		messages: zhTW,
		namespace: "recording.caption",
	});
	return describeScoreCaptionKeys(state)
		.map((descriptor) => translate(descriptor.key, descriptor.params))
		.join("\n");
}
