import { getServeSide } from "@pickball/core/scoreboard/rules";
import type { ScoreboardState, Team } from "@pickball/core/scoreboard/types";
import type { MessageDescriptor } from "@/i18n/message-descriptor";
import type zhTW from "@/messages/zh-TW.json";

/** 錄影開始後某一刻的字幕記錄（毫秒為相對錄影開始的時間）。 */
export interface CaptionRecord {
	atMs: number;
	text: string;
}

export interface CaptionCue {
	startMs: number;
	endMs: number;
	text: string;
}

/** 字幕可用的翻譯 key（限定在 recording.caption namespace 內）。 */
export type CaptionKey = keyof (typeof zhTW)["recording"]["caption"];

/**
 * 字幕文字固定兩行（比分行、發球或結束行），以「我方」「對方」稱呼，不帶球員姓名。
 * 這裡只決定 key 與語言中立的參數，實際文字由 hook 以當下語系翻譯，
 * 因為中英文語序不同，不能在此拼字串。
 */
export function describeScoreCaption(
	state: ScoreboardState,
): readonly [MessageDescriptor<CaptionKey>, MessageDescriptor<CaptionKey>] {
	const { us, them } = state.scores;
	const scoreLine: MessageDescriptor<CaptionKey> = { key: "score", params: { us, them } };

	if (state.status === "finished") {
		const winner: Team = state.winner ?? (us > them ? "us" : "them");
		return [scoreLine, { key: "finished", params: { winner } }];
	}

	const side = getServeSide(state.scores[state.servingTeam]);
	// 落地得分制沒有發球員編號，單雙打都只顯示發球位置
	if (state.mode === "doubles" && state.scoringMode === "sideOut") {
		return [
			scoreLine,
			{
				key: "servingDoubles",
				params: { team: state.servingTeam, serverNumber: state.serverNumber, side },
			},
		];
	}
	return [scoreLine, { key: "servingSingles", params: { team: state.servingTeam, side } }];
}

/**
 * 把記錄轉成字幕段落：每則到下一則記錄為止，最後一則結束於錄影長度。
 * 先略去零長度段落、再合併相鄰且文字相同的段落，
 * 這樣被零長度段落隔開的相同文字也會正確合併。
 */
export function buildCaptionCues(
	rawRecords: readonly CaptionRecord[],
	rawDurationMs: number,
): CaptionCue[] {
	// 時間來自 performance.now()，會帶小數；SRT 只有毫秒解析度、輸出時會捨去小數，
	// 所以先取整再比較，否則 5000.2～5000.7 這種段落會被序列化成零長度而沒被略去
	const records = rawRecords.map((record) => ({ ...record, atMs: Math.floor(record.atMs) }));
	const durationMs = Math.floor(rawDurationMs);
	const cues: CaptionCue[] = [];

	records.forEach((record, index) => {
		const next = records[index + 1];
		const endMs = next ? next.atMs : durationMs;
		if (endMs <= record.atMs) return;

		const previous = cues[cues.length - 1];
		if (previous && previous.text === record.text && previous.endMs === record.atMs) {
			previous.endMs = endMs;
			return;
		}
		cues.push({ startMs: record.atMs, endMs, text: record.text });
	});

	return cues;
}

function pad(value: number, length: number): string {
	return String(value).padStart(length, "0");
}

/** `HH:MM:SS,mmm`（毫秒固定三位，逗號分隔）。 */
export function formatSrtTimestamp(ms: number): string {
	const total = Math.max(0, Math.floor(ms));
	const hours = Math.floor(total / 3_600_000);
	const minutes = Math.floor((total % 3_600_000) / 60_000);
	const seconds = Math.floor((total % 60_000) / 1000);
	const millis = total % 1000;
	return `${pad(hours, 2)}:${pad(minutes, 2)}:${pad(seconds, 2)},${pad(millis, 3)}`;
}

/** LF 換行、段落間空一行、序號從 1 起算；不加 BOM。 */
export function serializeSrt(cues: readonly CaptionCue[]): string {
	return cues
		.map(
			(cue, index) =>
				`${index + 1}\n${formatSrtTimestamp(cue.startMs)} --> ${formatSrtTimestamp(cue.endMs)}\n${cue.text}\n`,
		)
		.join("\n");
}
