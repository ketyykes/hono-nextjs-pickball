import type zhTW from "@/messages/zh-TW.json";

type Namespace = keyof typeof zhTW;

/**
 * 需要在 client component 使用翻譯的範圍與其 namespace。
 * 只在 server 端（server component、generateMetadata）使用的 namespace 不要列在這裡，
 * 否則會被序列化進頁面 HTML。
 */
export const CLIENT_NAMESPACES = {
	// 文件外殼內的 client 元件，以及頁面錯誤頁
	shell: ["navbar", "account", "localFallback", "errorPage"],
	// 登入頁：巢狀 provider 整包取代上層，account 必須再列一次
	login: ["account", "login"],
	// matchmaker 區段：同步提示用 sync，核心錯誤訊息用 errors，區段導覽用 matchmakerNav，
	// 隊名與性別等共用標籤用 matchmakerLabels，對戰頁用 matchStage，hooks 回傳的失敗 key 用 roundStore，
	// 參賽者頁與對戰頁的接龍點名用 players，歷史頁與統計頁共用 matchmakerHistory（區間篩選與空狀態），統計頁另用 matchmakerStats，資料頁、參賽者頁與對戰頁的匯入提示用 matchmakerData，
	// 對戰頁的匯出與列印用 matchmakerExport，對話框關閉鈕用 ui；巢狀 provider 整包取代上層，範圍內用到的 namespace 要逐項列出
	matchmaker: [
		"sync",
		"errors",
		"matchmakerNav",
		"matchmakerLabels",
		"matchStage",
		"roundStore",
		"players",
		"matchmakerHistory",
		"matchmakerStats",
		"matchmakerData",
		"matchmakerExport",
		"ui",
	],
	// 計分板：sync 給同步提示，scoreboard 給計分板元件，recording 給錄影元件與字幕，ui 給結束對話框的關閉鈕；巢狀 provider 整包取代上層，所以四者都要列
	scoreboard: ["sync", "scoreboard", "recording", "ui"],
	// 首頁：Hero、目錄列與雙打輪轉互動這三個 client 元件要翻譯；指南散文的 guide 由 server 元件渲染，不登記，避免整份序列化進 HTML
	home: ["home"],
	// 互動體驗頁：六個 stage、進度條與跳過按鈕的文案（含既有的 metaTitle／metaDescription，量很小）
	tour: ["tour"],
	// 測驗頁：metaTitle、metaDescription、heading、intro 只有 server 用，但本來就以 title、meta、h1、p 出現在同一份 HTML，多送一次的量可忽略，不值得為此拆第二個 namespace
	quiz: ["quiz"],
	// 暖身頁：計時元件的動作名稱、做法與按鈕
	warmup: ["warmup"],
	// 賓果頁：題目、記號狀態與按鈕
	bingo: ["bingo"],
	// 臨打告示頁：選項與告示的文字
	courtSign: ["courtSign"],
	// 握把與重量換算頁：欄位名稱與結果
	paddleSize: ["paddleSize"],
	// 獎狀產生器頁：欄位、獎項與獎狀的文字
	award: ["award"],
	// 即時看板頁：公開唯讀，不需要同步提示與核心錯誤訊息，只收看板自己的翻譯
	live: ["liveBoard"],
	// 開團文產生器頁：表單的欄位名稱、輸出文字與狀態訊息
	signupPost: ["signupPost"],
	// 比賽賽程表頁：時間估算的欄位與結果
	tournament: ["tournamentDuration"],
	// 隊伍抽籤頁：賽制、輪次與對戰的寫法沿用賽程表的 tournament
	tournamentDraw: ["tournamentDraw", "tournament"],
} as const satisfies Record<string, readonly Namespace[]>;
