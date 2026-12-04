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

// 只減不增：各 change 翻譯完成後刪除對應項目，不得新增或放寬。
export const HARDCODED_HAN_ALLOWLIST: readonly HardcodedHanAllowance[] = [
	{
		path: "nextjs-pickball/app/[locale]/login/page.tsx",
		removeIn: "i18n-site-shell",
		reason: "Page metadata is still a literal string",
	},
	{
		path: "nextjs-pickball/app/[locale]/scoreboard/page.tsx",
		removeIn: "i18n-site-shell",
		reason: "Page metadata is still a literal string",
	},
	{
		path: "nextjs-pickball/app/[locale]/tour/page.tsx",
		removeIn: "i18n-site-shell",
		reason: "Page metadata is still a literal string",
	},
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
		path: "nextjs-pickball/components/auth/",
		removeIn: "i18n-site-shell",
		reason: "Auth component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/layout/",
		removeIn: "i18n-site-shell",
		reason: "Navbar and layout component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/lib/sync/",
		removeIn: "i18n-site-shell",
		reason: "Sync user messages are not yet converted to keys and params",
	},
	{
		path: "nextjs-pickball/components/scoreboard/",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/lib/scoreboard/",
		removeIn: "i18n-scoreboard",
		reason: "Scoreboard logic user messages are not yet converted to keys and params",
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
		path: "packages/pickball-core/src/api/",
		removeIn: "core-error-codes",
		reason: "Core error messages are not yet converted to error codes; the owning change decides which become permanent",
	},
	{
		path: "packages/pickball-core/src/matchmaker/",
		removeIn: "core-error-codes",
		reason: "Core error messages are not yet converted to error codes; the owning change decides which become permanent",
	},
];
