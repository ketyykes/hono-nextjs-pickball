/** 負責移除允許項目的後續 change id */
export type I18nChangeId =
	| "i18n-site-shell"
	| "core-error-codes"
	| "i18n-scoreboard"
	| "i18n-matchmaker-play"
	| "i18n-matchmaker-data"
	| "i18n-guide-tour"
	| "i18n-quiz"
	| "i18n-launch";

export interface HardcodedHanAllowance {
	/** repo root 相對路徑；以 / 結尾為目錄前綴，否則為單一檔案 */
	readonly path: string;
	/** 負責移除本項的 change；null 代表永久保留 */
	readonly removeIn: I18nChangeId | null;
	/** 為何仍含漢字（永久項必須說明為何不翻譯） */
	readonly reason: string;
}

// 只減不增，以涵蓋範圍判定：各 change 翻譯完成後刪除對應項目；不得擴大涵蓋範圍或放寬既有項目。
// 把目錄項目換成其範圍內的逐檔項目屬於收窄；核心套件刻意保留中文訊息，其項目為逐檔永久項目。
export const HARDCODED_HAN_ALLOWLIST: readonly HardcodedHanAllowance[] = [
	{
		path: "nextjs-pickball/app/[locale]/page.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Home page copy is not translated yet",
	},
	{
		path: "nextjs-pickball/app/[locale]/quiz/page.tsx",
		removeIn: "i18n-quiz",
		reason: "Quiz page copy is not translated yet",
	},
	{
		path: "nextjs-pickball/app/[locale]/matchmaker/page.tsx",
		removeIn: "i18n-matchmaker-play",
		reason: "Matchmaker page copy is not translated yet",
	},
	{
		path: "nextjs-pickball/app/[locale]/matchmaker/players/page.tsx",
		removeIn: "i18n-matchmaker-play",
		reason: "Players page copy is not translated yet",
	},
	{
		path: "nextjs-pickball/app/[locale]/matchmaker/history/page.tsx",
		removeIn: "i18n-matchmaker-data",
		reason: "History page copy is not translated yet",
	},
	{
		path: "nextjs-pickball/app/[locale]/matchmaker/data/page.tsx",
		removeIn: "i18n-matchmaker-data",
		reason: "Data page copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/ActionBar.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/GameOverDialog.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/MatchBindingNotice.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/OrientationHint.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/Scoreboard.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/ServeIndicator.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/TeamPanel.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/recording/LeaveConfirmDialog.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/scoreboard/recording/RecordingPanel.tsx",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/lib/scoreboard/recording/captions.ts",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard logic user messages are not yet converted to keys and params",
	},
	{
		path: "nextjs-pickball/lib/scoreboard/recording/support.ts",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard logic user messages are not yet converted to keys and params",
	},
	{
		path: "nextjs-pickball/lib/scoreboard/storage.ts",
		removeIn: null,
		reason: "Developer console warnings, not shown in the UI",
	},
	{
		path: "nextjs-pickball/lib/scoreboard/match-slots.ts",
		removeIn: null,
		reason: "Developer console warnings, not shown in the UI",
	},
	{
		path: "nextjs-pickball/hooks/useRoundStore.ts",
		removeIn: "i18n-matchmaker-play",
		reason: "Round store user messages are not yet converted to keys and params",
	},
	{
		path: "nextjs-pickball/hooks/useRemoteRoundStore.ts",
		removeIn: "i18n-matchmaker-play",
		reason: "Remote round store user messages are not yet converted to keys and params",
	},
	{
		path: "nextjs-pickball/components/matchmaker/",
		removeIn: "i18n-matchmaker-data",
		reason: "Matchmaker component copy is not translated yet; may be split into per-file entries and removed one by one",
	},
	{
		path: "nextjs-pickball/lib/matchmaker/",
		removeIn: "i18n-matchmaker-data",
		reason: "Matchmaker logic user messages are not yet converted to keys and params; may be split into per-file entries and removed one by one",
	},
	{
		path: "nextjs-pickball/components/guide/",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/data/guide/",
		removeIn: "i18n-guide-tour",
		reason: "Guide content data is not bilingual yet",
	},
	{
		path: "nextjs-pickball/components/quiz/",
		removeIn: "i18n-quiz",
		reason: "Quiz component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/data/quiz/",
		removeIn: "i18n-quiz",
		reason: "Quiz question data is not bilingual yet",
	},
	{
		path: "packages/pickball-core/src/api/import.ts",
		removeIn: null,
		reason: "Developer-facing zod refine messages; the API responds with INVALID_BODY only and never returns these texts",
	},
	{
		path: "packages/pickball-core/src/api/history.ts",
		removeIn: null,
		reason: "Developer-facing zod refine messages; the API responds with INVALID_BODY only and never returns these texts",
	},
	{
		path: "packages/pickball-core/src/api/players.ts",
		removeIn: null,
		reason: "Developer-facing zod refine messages; the API responds with INVALID_BODY only and never returns these texts",
	},
	{
		path: "packages/pickball-core/src/matchmaker/round-types.ts",
		removeIn: null,
		reason: "Developer-facing RoundSchema refine messages used to detect corrupted data; never displayed",
	},
	{
		path: "packages/pickball-core/src/matchmaker/allocation.ts",
		removeIn: null,
		reason: "Invariant error caught by round.ts and reported as round.invalidCourtCount; never displayed",
	},
	{
		path: "packages/pickball-core/src/matchmaker/rating.ts",
		removeIn: null,
		reason: "Invariant errors caught by submitScore and reported as score.scoringFailed; never displayed",
	},
	{
		path: "packages/pickball-core/src/matchmaker/round.ts",
		removeIn: null,
		reason: "Core keeps zh-TW failure messages (decision D5); the UI translates them through errorCode",
	},
	{
		path: "packages/pickball-core/src/matchmaker/transfer-types.ts",
		removeIn: null,
		reason: "Core keeps zh-TW transfer messages (decision D5); the UI translates them through TRANSFER_ERROR_CODE",
	},
	{
		path: "packages/pickball-core/src/matchmaker/labels.ts",
		removeIn: null,
		reason: "zh-TW reference labels: existing tests import them as anchors and core messages embed FORMAT_LABEL; UI labels come from messages",
	},
];
