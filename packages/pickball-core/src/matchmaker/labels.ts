// matchmaker/labels.ts
// 對戰文案常數的單一來源。TEAM_LABELS／FORMAT_LABEL／DOUBLES_COMPOSITION_LABEL 曾
// 分散在 CourtCard、HistoryRecordCard、PrintSheet、RoundControls、history-csv、round、
// rating、export-scene 各自持有一份（TEAM_LABELS 5 份、FORMAT_LABEL 6 份），
// 收斂至本檔以免各處文案不一致。
// 前端介面文案改取翻譯檔；本檔保留 zh-TW 參考值，供核心訊息（`FORMAT_LABEL`）、
// 中文 CSV 詞彙與既有測試錨點使用，不再新增標籤。

import type { DoublesComposition, MatchFormat } from "./allocation-types";

/** 隊伍顯示文案。色彩不得作為唯一資訊來源（prd.md 12.5），此文字標籤才是可靠依據。 */
export const TEAM_LABELS: readonly [string, string] = ["第一隊", "第二隊"];

/** 對戰方式顯示文案，沿用畫面既有用語（單打／雙打）。 */
export const FORMAT_LABEL: Record<MatchFormat, string> = {
	singles: "單打",
	doubles: "雙打",
};

/** 雙打組成的事後顯示標示，純顯示用途，不參與選人或配對決策（prd.md 7.3）。 */
export const DOUBLES_COMPOSITION_LABEL: Record<DoublesComposition, string> = {
	mixed: "混雙",
	mens: "男雙",
	womens: "女雙",
	general: "一般雙打",
};

/**
 * zh-TW 參考值，與翻譯檔 `matchmakerLabels.notOnRoster` 的中文逐字相同。
 * 排行榜（PlayerStatsTable）以文字標示「已離開目前名單」的球員；色彩不得作為唯一
 * 資訊來源（prd.md 12.5）。
 */
export const PLAYER_NOT_ON_ROSTER_LABEL = "已不在名單";

/**
 * zh-TW 參考值，與翻譯檔 `matchStage.controls.timerLocked` 的中文逐字相同。
 * 計時控制項因本輪已開始計分而鎖定時的原因文案。鎖定與否重用 isTargetScoreLocked 的 locked 布林值，但文案**不重用**
 * 目標分數的鎖定原因（`matchStage.controls.targetScoreLocked`）——該文案固定提及「目標分數」，
 * 顯示在計時控制項旁會讓使用者誤以為看錯區塊，因此本常數 SHALL NOT 提及「目標分數」。
 */
export const ROUND_TIMER_LOCKED_REASON = "本輪已開始計分，計時設定不可更改。";

/**
 * zh-TW 參考值，與翻譯檔 `matchStage.timer.expiredMessage` 的中文逐字相同
 * （spec「計時器顯示與時間到提示」逐字指定）。
 *
 * 計時回合的同分可直接送出並永久記為平手，因此文案指示送出平手而非「再打一球」——
 * 再打一球會讓最終送出的比分不再是時間到當下的比分，與計時制的意義相反。
 */
export const ROUND_TIMER_EXPIRED_MESSAGE = "時間到：領先者勝，同分可直接送出平手";

/**
 * zh-TW 參考值，與翻譯檔 `matchmakerLabels.draw` 的中文逐字相同。
 * 語意是「某一場的結果標籤」（計時回合平局）；其他句子（如時間到提示）裡的「平手」是句子的
 * 一部分，SHALL NOT 以樣板字串或翻譯參數拼接本常數，以免一邊改字時波及另一邊。
 */
export const DRAW_LABEL = "平手";
