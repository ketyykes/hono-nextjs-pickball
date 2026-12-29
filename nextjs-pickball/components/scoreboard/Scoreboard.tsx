// components/scoreboard/Scoreboard.tsx
"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { splitLocalePrefix } from "@/i18n/locale-path";
import { useScoreboardStore } from "@/hooks/useScoreboardStore";
import { useOrientation } from "@/hooks/useOrientation";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useFocusMode } from "@/hooks/useFocusMode";
import { useRecordingSession } from "@/hooks/useRecordingSession";
import { useLeaveConfirm } from "@/hooks/useLeaveConfirm";
import { useScoreVoice } from "@/hooks/useScoreVoice";
import { isProtectedPhase } from "@/lib/scoreboard/recording/session-store";
import { scoreCallNumbers } from "@/lib/scoreboard/score-call";
import { holdScreenWakeLock } from "@/lib/scoreboard/screen-wake-lock";
import { Button } from "@/components/ui/button";
import { Minimize, Volume2, VolumeX } from "lucide-react";
import { ScoreboardSetup } from "@/components/scoreboard/ScoreboardSetup";
import { TeamPanel } from "@/components/scoreboard/TeamPanel";
import { ActionBar } from "@/components/scoreboard/ActionBar";
import { OrientationHint } from "@/components/scoreboard/OrientationHint";
import { GameOverDialog } from "@/components/scoreboard/GameOverDialog";
import { MatchBindingNotice } from "@/components/scoreboard/MatchBindingNotice";
import { RecordingPanel } from "@/components/scoreboard/recording/RecordingPanel";
import { LeaveConfirmDialog } from "@/components/scoreboard/recording/LeaveConfirmDialog";
import { SyncStatusNotice } from "@/components/sync/SyncStatusNotice";
import { isContentBlocked } from "@/lib/sync/sync-status";
import { cn } from "@/lib/utils";
import type { MessageDescriptor } from "@/i18n/message-descriptor";
import type zhTW from "@/messages/zh-TW.json";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";

// 提示可用的翻譯 key（限定在 scoreboard.feedback namespace 內）
type FeedbackKey = keyof (typeof zhTW)["scoreboard"]["feedback"];

// 偵測 RALLY_WON 後 state 的轉換類型，回傳要顯示的 toast 訊息。
// - 加分（既有分數動畫已夠）→ 不顯示
// - side-out（servingTeam 換邊）→ 提示換發
// - server-switch（雙打 serverNumber 1↔2）→ 提示換發球員
// 這裡只決定 key 與語言中立的參數，由元件以當下語系翻譯：中英文語序不同，不能在此拼字串。
function deriveRallyFeedback(
	prev: ScoreboardState,
	next: ScoreboardState,
): MessageDescriptor<FeedbackKey> | null {
	// 僅關注 RALLY_WON 造成的轉換（history 長度 +1）；UNDO / RESET / HYDRATE 跳過
	if (next.history.length !== prev.history.length + 1) return null;

	// 加分 → 不發 toast（讓分數本身的視覺變化做主角）
	if (prev.scores.us !== next.scores.us || prev.scores.them !== next.scores.them) {
		return null;
	}

	// servingTeam 換邊 → side-out
	if (prev.servingTeam !== next.servingTeam) {
		return { key: "sideOut", params: { team: next.servingTeam } };
	}

	// 同隊但發球員編號變了 → 雙打 #1 → #2
	if (prev.serverNumber !== next.serverNumber) {
		return { key: "serverSwitch", params: { serverNumber: next.serverNumber } };
	}

	return null;
}

export interface ScoreboardProps {
	// 由 app/scoreboard/page.tsx 讀 searchParams 後以 prop 注入，
	// 不在此元件內用 useSearchParams()。null 為未綁定的獨立計分板。
	matchId?: string | null;
}

// 計分器主容器：組合所有子元件，依 orientation 切換橫/直式排版
export function Scoreboard({ matchId = null }: ScoreboardProps) {
	const t = useTranslations("scoreboard");
	const tFeedback = useTranslations("scoreboard.feedback");
	const [state, dispatch, bindingStatus, syncStatus] = useScoreboardStore(matchId);
	const orientation = useOrientation();
	const { isSupported, isFullscreen, toggle } = useFullscreen();
	const { focusMode, toggleFocusMode } = useFocusMode({ isFullscreen });

	// 錄影工作階段與離開確認同樣須排在所有早退之前：工作階段是模組層級單一實例，
	// 同步提示取代畫面時錄影與計時仍照常，hook 呼叫順序不可因早退而改變
	const router = useRouter();
	const locale = useLocale();
	const recording = useRecordingSession(state);
	const { snapshot: recordingSnapshot, session: recordingSession } = recording;
	const isRecording = recordingSnapshot.phase === "recording";
	// 需要保護：錄影中（含停止中），或已停止但影片未存檔也未放棄
	const leaveProtected = isProtectedPhase(recordingSnapshot);
	const leaveConfirm = useLeaveConfirm({
		active: leaveProtected,
		onNavigate: (url) => {
			// 同源為以 / 開頭的路徑，交給 router；跨源為完整網址
			if (!url.startsWith("/")) {
				window.location.assign(url);
				return;
			}
			// url 取自 <a href>，已帶語系前綴；直接 push 會被 i18n router 再加一次前綴，
			// 所以先拆出語系。同語系只傳路徑，i18n router 會補上目前語系前綴。
			const target = splitLocalePrefix(url);
			if (target.locale === locale) {
				router.push(target.href);
			} else {
				router.push(target.href, { locale: target.locale });
			}
		},
	});

	// 只在計分畫面本體顯示且進行中才持有螢幕常亮：場次失效或資料未就緒時畫面被提示取代，
	// 沒有可計分的內容，不該讓螢幕一直亮著。此 effect 須排在下方早退之前，
	// 條件由布林帶入，hook 呼叫順序才不會因早退而改變。
	const keepScreenAwake =
		state.status === "playing" && bindingStatus !== "missing" && !isContentBlocked(syncStatus);
	useEffect(() => {
		if (!keepScreenAwake) return;
		return holdScreenWakeLock();
	}, [keepScreenAwake]);

	// 語音報分：每次載入都預設關閉。iOS 第一次出聲必須來自點擊，記住「開啟」反而會變成開著卻沒有聲音
	const [isVoiceOn, setIsVoiceOn] = useState(false);
	const hasScore = bindingStatus !== "missing" && !isContentBlocked(syncStatus);
	const { winner } = state;
	const isVoiceSupported = useScoreVoice({
		enabled: isVoiceOn && hasScore,
		text:
			winner === null
				? scoreCallNumbers(state).join(", ")
				: t("voice.finished", {
						winner,
						winnerScore: state.scores[winner],
						loserScore: state.scores[winner === "us" ? "them" : "us"],
					}),
		lang: locale === "en" ? "en-US" : "zh-TW",
		rallyKey: String(state.history.length),
	});

	// 提示畫面取代計分板時 capture 階段的連結攔截仍在，確認框也必須在，
	// 否則連結被攔下卻沒有任何回應；懸浮框則維持不渲染
	const leaveConfirmDialog = (
		<LeaveConfirmDialog
			open={leaveConfirm.pendingHref !== null}
			recording={isRecording || recordingSnapshot.phase === "stopping"}
			onStay={leaveConfirm.stay}
			onLeave={leaveConfirm.leave}
		/>
	);

	// 專注模式切換：版面永遠切；瀏覽器支援 Fullscreen API 時附帶全螢幕
	// 作 progressive enhancement（iPhone Safari 不支援時只切版面）。
	// 只在「目標方向」與當前 fullscreen 狀態不一致時才呼叫 toggle——
	// 若先前 requestFullscreen 曾失敗（focusMode=true 但 isFullscreen=false），
	// 按退出鈕時盲目 toggle 會反而發出 request，進入全螢幕。
	const handleToggleFocus = () => {
		const entering = !focusMode;
		toggleFocusMode();
		if (isSupported && entering !== isFullscreen) {
			void toggle();
		}
	};

	// 用 React 認可的 "previous render state" pattern 偵測轉換，無需 useEffect
	const [prevState, setPrevState] = useState(state);
	const [feedback, setFeedback] = useState<{ message: MessageDescriptor<FeedbackKey>; key: number } | null>(
		null,
	);

	if (prevState !== state) {
		const message = deriveRallyFeedback(prevState, state);
		setPrevState(state);
		if (message !== null) {
			setFeedback({ message, key: (feedback?.key ?? 0) + 1 });
		}
	}

	// 場次已失效（重排或刪除）：SHALL NOT 顯示計分板本體，改顯示說明與兩個出口
	// （spec「對戰場次綁定與失效處理」Requirement）。此判斷須排在所有 hook 呼叫
	// 之後，避免早退造成 hook 呼叫順序不一致。pending（尚未判定）視同一般畫面，
	// 不提早顯示失效說明，否則合法綁定場次仍會閃一幀（見 useScoreboardStore）。
	if (bindingStatus === "missing") {
		return (
			<>
				<MatchBindingNotice />
				{leaveConfirmDialog}
			</>
		);
	}

	// 資料等待中、雲端資料載入中或載入失敗時沒有可信的比分；顯示初始 0:0 會誤導使用者
	// 以為比賽被清空而按下 RESET，因此以提示取代整個計分畫面。
	// 同樣須排在所有 hook 之後。
	if (isContentBlocked(syncStatus)) {
		return (
			<>
				<div
					data-sync-status={syncStatus}
					className={cn(
						"flex h-dvh flex-col items-center justify-center overflow-hidden bg-background px-4",
						!focusMode && "pt-(--site-nav-h)",
					)}
				>
					<SyncStatusNotice status={syncStatus} />
				</div>
				{leaveConfirmDialog}
			</>
		);
	}

	const locked = state.status !== "setup";
	const buttonsDisabled = state.status === "finished";
	const isLandscape = orientation === "landscape";

	return (
		// 頁面鎖高（h-dvh + overflow-hidden）：任何 viewport 零垂直捲動。
		// 此容器「不可長高」——往盒內加新內容不會撐出捲軸，只會被裁切，
		// 需重新分配高度預算。dvh 而非 vh：行動瀏覽器工具列展開時 100vh 大於可視高。
		// 專注模式時 navbar 已隱藏（sb-focus），頂部 padding 歸零讓分數吃滿。
		<div
			// 本機模式為 undefined，React 不輸出屬性，訪客 DOM 不變
			data-sync-status={syncStatus === "local" ? undefined : syncStatus}
			className={cn(
				"flex h-dvh flex-col overflow-hidden bg-background",
				!focusMode && "pt-(--site-nav-h)",
				// 直向的浮動 ActionBar 與下面板按鈕同一水平中線，保留底部空間避免重疊；
				// 橫向兩顆按鈕在左右半場中央，浮動列落在中間空帶，不需讓位
				focusMode && "portrait:pb-16",
			)}
		>
			<OrientationHint visible={!isLandscape} focusMode={focusMode} />
			{focusMode ? (
				// 浮動退出鈕：z-40 低於 portal dialog（z-[130]），不會蓋住確認框
				<Button
					variant="outline"
					size="icon"
					onClick={handleToggleFocus}
					aria-pressed={focusMode}
					aria-label={t("focus.exit")}
					className="fixed top-2 right-2 z-40"
				>
					<Minimize className="size-4" />
				</Button>
			) : (
				<ScoreboardSetup
					mode={state.mode}
					firstServer={state.firstServer}
					targetScore={state.targetScore}
					scoringMode={state.scoringMode}
					locked={locked}
					isFocusMode={focusMode}
					// 綁定模式的判斷用頁面傳入的 matchId prop 而非 state.matchId：
					// prop 在 mount 當下即已知，state.matchId 要等 read effect
					// HYDRATE 後才會有值，用 prop 可避免 pending 期間短暫顯示
					// 獨立模式的設定列
					matchId={matchId}
					courtNumber={state.courtNumber}
					onModeChange={(mode) => dispatch({ type: "SET_MODE", mode })}
					onFirstServerChange={(team) => dispatch({ type: "SET_FIRST_SERVER", team })}
					onScoringModeChange={(scoringMode) =>
						dispatch({ type: "SET_SCORING_MODE", scoringMode })
					}
					onTargetScoreChange={(targetScore) =>
						dispatch({ type: "SET_TARGET_SCORE", targetScore })
					}
					onToggleFocus={handleToggleFocus}
				/>
			)}
			<div
				className={cn(
					// min-h-0 讓此 flex item 可縮到內容尺寸以下，缺了它大字級會撐破鎖高
					"relative flex min-h-0 flex-1",
					isLandscape ? "flex-row divide-x" : "flex-col divide-y",
					"divide-border",
				)}
			>
				{/* 語音報分：absolute 不佔高度，位在第一個面板左側、分數旁的空白處（直式第一個面板的中央在 1/4 高）。
				    放在面板之前，divide 的分隔線才不會多畫在第二個面板上 */}
				{isVoiceSupported && (
					<Button
						variant={isVoiceOn ? "default" : "outline"}
						onClick={() => setIsVoiceOn(!isVoiceOn)}
						aria-pressed={isVoiceOn}
						className={cn(
							"absolute left-2 z-10 h-auto min-h-11 w-14 -translate-y-1/2 flex-col gap-0.5 border px-1 py-1.5 text-[0.7rem] leading-tight whitespace-normal has-[>svg]:px-1",
							isLandscape ? "top-1/2" : "top-1/4",
						)}
					>
						{isVoiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
						{t("voice.toggle")}
					</Button>
				)}
				<TeamPanel
					team="us"
					label={t("teams.us")}
					state={state}
					disabled={buttonsDisabled}
					onWinRally={() => dispatch({ type: "RALLY_WON", winner: "us" })}
				/>
				<TeamPanel
					team="them"
					label={t("teams.them")}
					state={state}
					disabled={buttonsDisabled}
					onWinRally={() => dispatch({ type: "RALLY_WON", winner: "them" })}
				/>
				{/* absolute 不佔 flex 高度，不會擠壓鎖高容器內的計分按鈕；pointer-events-none
				    讓提示不攔截點擊。貼面板區頂端：面板容器在直式提示橫幅與設定列之下，
				    且窄螢幕（320×568）下分隔帶中央會蓋到贏球鈕；縮成單行小字貼頂端，只壓到小字標籤。
				    放在最後一個子元素，divide 的分隔線只會多畫在它自己身上。 */}
				<SyncStatusNotice
					status={syncStatus}
					className="pointer-events-none absolute top-0.5 left-1/2 z-10 w-max max-w-[calc(100%-1rem)] -translate-x-1/2 px-3 py-1 text-xs"
				/>
			</div>
			<ActionBar
				canUndo={state.history.length > 0}
				onUndo={() => dispatch({ type: "UNDO" })}
				onReset={() => dispatch({ type: "RESET" })}
				focusMode={focusMode}
				onOpenRecording={() => void recordingSession.openPanel()}
				recordingOpen={recordingSnapshot.phase !== "closed"}
			/>
			{recordingSnapshot.phase !== "closed" && (
				<RecordingPanel
					snapshot={recordingSnapshot}
					actions={recordingSession}
					onStart={() => void recording.start()}
					wakeLockUnavailable={recording.wakeLockUnavailable}
				/>
			)}
			{leaveConfirmDialog}
			<GameOverDialog
				state={state}
				onPlayAgain={() => dispatch({ type: "RESET" })}
				matchId={matchId}
				recording={isRecording}
				onStopRecording={() => void recordingSession.stop("manual")}
			/>
			{feedback && (
				<div
					key={feedback.key}
					role="status"
					aria-live="polite"
					className="pointer-events-none fixed top-20 left-1/2 z-[120] animate-rally-feedback rounded-full bg-lime-400 px-6 py-2 font-outfit text-sm font-bold tracking-wider text-slate-900 uppercase shadow-lg"
				>
					{tFeedback(feedback.message.key, feedback.message.params)}
				</div>
			)}
		</div>
	);
}
