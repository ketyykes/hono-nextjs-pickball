// 只供測試使用：包裝匯入畫面的正式實作，把 descriptor 以 zh-TW 翻成字串，
// 讓既有測試維持以中文比對；翻譯值一律讀自 messages/zh-TW.json，不在此另寫中文。
import { createTranslator } from "next-intl";
import zhTW from "@/messages/zh-TW.json";
import {
	APPEND_ACTION_LABEL as APPEND_ACTION_LABEL_DESCRIPTOR,
	APPEND_CANCEL_LABEL as APPEND_CANCEL_LABEL_DESCRIPTOR,
	APPEND_NAME_CHECK_HINT as APPEND_NAME_CHECK_HINT_DESCRIPTOR,
	APPEND_RULES as APPEND_RULES_DESCRIPTORS,
	LOCAL_IMPORT_MESSAGES as LOCAL_IMPORT_DESCRIPTORS,
	describeAppendMatchedPlayers as describeAppendMatchedPlayersImpl,
	describeAppendNewPlayers as describeAppendNewPlayersImpl,
	describeAppendOutcome as describeAppendOutcomeImpl,
	describeAppendPreview as describeAppendPreviewImpl,
	describeImportOutcome as describeImportOutcomeImpl,
	describeLocalSummary as describeLocalSummaryImpl,
} from "@/components/matchmaker/local-import-view";
import type { ImportResultView, LocalImportDescriptor } from "@/components/matchmaker/local-import-view";

const translate = createTranslator({
	locale: "zh-TW",
	messages: zhTW,
	namespace: "matchmakerData",
});

function translateDescriptor(descriptor: LocalImportDescriptor): string {
	return (translate as (key: string, params?: LocalImportDescriptor["params"]) => string)(
		descriptor.key,
		descriptor.params,
	);
}

export interface TranslatedImportResultView {
	readonly tone: "success" | "error";
	readonly text: string;
	readonly note?: string;
}

function translateView(view: ImportResultView): TranslatedImportResultView {
	if (view.note === undefined) {
		return { tone: view.tone, text: translateDescriptor(view.text) };
	}
	return { tone: view.tone, text: translateDescriptor(view.text), note: translateDescriptor(view.note) };
}

export const LOCAL_IMPORT_MESSAGES = {
	empty: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.empty),
	oversize: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.oversize),
	hint: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.hint),
	cloudNotEmpty: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.cloudNotEmpty),
	failed: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.failed),
	tooLarge: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.tooLarge),
	scoreboardSkipped: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.scoreboardSkipped),
	jsonCloudImportHint: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.jsonCloudImportHint),
	appendNothing: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.appendNothing),
	appendNoNewPlayers: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.appendNoNewPlayers),
	appendPreviewFailed: translateDescriptor(LOCAL_IMPORT_DESCRIPTORS.appendPreviewFailed),
} as const;

export const APPEND_ACTION_LABEL = translateDescriptor(APPEND_ACTION_LABEL_DESCRIPTOR);
export const APPEND_CANCEL_LABEL = translateDescriptor(APPEND_CANCEL_LABEL_DESCRIPTOR);
export const APPEND_NAME_CHECK_HINT = translateDescriptor(APPEND_NAME_CHECK_HINT_DESCRIPTOR);
export const APPEND_RULES: readonly string[] = APPEND_RULES_DESCRIPTORS.map(translateDescriptor);

export function describeLocalSummary(...args: Parameters<typeof describeLocalSummaryImpl>): string {
	return translateDescriptor(describeLocalSummaryImpl(...args));
}

export function describeImportOutcome(...args: Parameters<typeof describeImportOutcomeImpl>) {
	return translateView(describeImportOutcomeImpl(...args));
}

export function describeAppendOutcome(...args: Parameters<typeof describeAppendOutcomeImpl>) {
	return translateView(describeAppendOutcomeImpl(...args));
}

export function describeAppendPreview(...args: Parameters<typeof describeAppendPreviewImpl>): string {
	return translateDescriptor(describeAppendPreviewImpl(...args));
}

export function describeAppendNewPlayers(...args: Parameters<typeof describeAppendNewPlayersImpl>): string {
	return translateDescriptor(describeAppendNewPlayersImpl(...args));
}

export function describeAppendMatchedPlayers(...args: Parameters<typeof describeAppendMatchedPlayersImpl>): string {
	return translateDescriptor(describeAppendMatchedPlayersImpl(...args));
}
