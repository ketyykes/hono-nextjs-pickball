import type zhTW from "@/messages/zh-TW.json";
import type * as Core from "@pickball/core/matchmaker/round";

// hook 自組的失敗不帶中文 message，只帶 roundStore namespace 的 key，
// 由對戰頁依目前語系翻譯；hooks 不得匯入 next-intl，所以只能回傳 key。
export type RoundStoreMessageKey = keyof (typeof zhTW)["roundStore"];

export interface RoundStoreFailure<Code extends string> {
	readonly ok: false;
	readonly code: Code;
	readonly messageKey: RoundStoreMessageKey;
}

// 與核心結果型別同名，既有呼叫端只需換匯入來源
type FailureCodeOf<R> = R extends { ok: false; code: infer C extends string } ? C : never;
type WithRoundStoreFailure<R> = R | RoundStoreFailure<FailureCodeOf<R>>;

export type CreateRoundResult = WithRoundStoreFailure<Core.CreateRoundResult>;
export type ResetIncompleteMatchesResult = WithRoundStoreFailure<Core.ResetIncompleteMatchesResult>;
export type SubmitScoreResult = WithRoundStoreFailure<Core.SubmitScoreResult>;
export type SetTargetScoreResult = WithRoundStoreFailure<Core.SetTargetScoreResult>;
export type SetScoringModeResult = WithRoundStoreFailure<Core.SetScoringModeResult>;
export type SetTimerDurationResult = WithRoundStoreFailure<Core.SetTimerDurationResult>;
export type StartTimerResult = WithRoundStoreFailure<Core.StartTimerResult>;
export type SwapMatchPlayerResult = WithRoundStoreFailure<Core.SwapMatchPlayerResult>;
