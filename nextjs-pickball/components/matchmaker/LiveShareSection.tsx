"use client";

import { useCallback, useEffect, useId, useReducer, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LiveShareQr } from "@/components/matchmaker/LiveShareQr";
import { useSession } from "@/hooks/useSession";
import { getPathname } from "@/i18n/navigation";
import { remainingTime } from "@/lib/live-board/expiry";
import { createLiveShare, fetchLiveShare, revokeLiveShare } from "@/lib/live-board/share-api";
import {
	clearLiveShareCache,
	readLiveShareCache,
	writeLiveShareCache,
} from "@/lib/live-board/share-cache";
import { liveBoardUrl } from "@/lib/live-board/share-url";
import { browserShareDeps, shareText } from "@/lib/share/share-text";
import { resolveStorageMode } from "@/lib/sync/storage-mode";

// 每分鐘更新一次剩餘時間；剩餘時間以分鐘為單位，更頻繁沒有意義
const TICK_MS = 60 * 1000;

// 對話框的畫面狀態：判別聯集，每個狀態只帶它用得到的資料。
type View =
	| { kind: "loading" }
	| { kind: "unshared" }
	// 本分頁有暫存：能顯示完整連結
	| { kind: "shown"; token: string; expiresAt: string }
	// 伺服器上有分享但本分頁沒有分享碼（重新整理、換分頁或被別處重新產生）
	| { kind: "hidden"; expiresAt: string }
	| { kind: "failed" };

interface State {
	view: View;
	// 建立、重新產生或撤銷進行中：按鈕停用，避免連點送出重複請求
	busy: boolean;
	// 系統分享選單開啟中：只停用分享鈕
	sharing: boolean;
	copy: "idle" | "copied" | "failed";
}

type Action =
	| { type: "view"; view: View }
	| { type: "busy"; busy: boolean }
	| { type: "copy"; copy: State["copy"] }
	| { type: "shareStart" }
	| { type: "shareEnd" };

const INITIAL_STATE: State = { view: { kind: "loading" }, busy: false, sharing: false, copy: "idle" };

function reducer(state: State, action: Action): State {
	switch (action.type) {
		case "view":
			// 換畫面一律結束進行中並清掉複製結果，舊連結的「已複製」不該留在新畫面
			return { view: action.view, busy: false, sharing: false, copy: "idle" };
		case "busy":
			return { ...state, busy: action.busy };
		case "copy":
			return { ...state, copy: action.copy };
		case "shareStart":
			return { ...state, sharing: true, copy: "idle" };
		case "shareEnd":
			return { ...state, sharing: false };
	}
}

// 主持人的「分享即時看板」入口，只在雲端模式渲染（訪客、auth 停用與儲存模式未定都回傳 null，
// 訪客的 DOM 不變）。載入時不發請求，開啟對話框才查詢，既有頁面測試的依序回應 fetch 替身才不會被打亂。
export function LiveShareSection() {
	const t = useTranslations("matchStage.liveShare");
	const locale = useLocale();
	const session = useSession();
	const refreshSession = session.refresh;
	const mode = resolveStorageMode(session);
	const userId = session.status === "ready" ? (session.user?.id ?? null) : null;
	const linkInputId = useId();
	const regenerateNoteId = useId();
	const shareNoteId = useId();

	const [open, setOpen] = useState(false);
	const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
	const [now, setNow] = useState(0);
	// 只有最新一次操作的回應能更新畫面：關閉對話框或再次操作後，較早的回應直接丟棄
	const requestSeq = useRef(0);

	// 讓所有在途的回應失效，並回傳這次操作的序號
	const beginRequest = useCallback((): number => {
		requestSeq.current += 1;
		return requestSeq.current;
	}, []);

	// 帳號以參數傳入（不讀 render 當下的值）：一次性操作取點擊當下的帳號，計時器取訂閱當下的帳號
	const load = useCallback(async (loadUserId: string) => {
		requestSeq.current += 1;
		const seq = requestSeq.current;
		dispatch({ type: "view", view: { kind: "loading" } });
		const result = await fetchLiveShare(loadUserId);
		if (seq !== requestSeq.current) return;
		if (result.kind !== "ok" || result.value === undefined) {
			if (result.kind === "unauthorized") void refreshSession();
			dispatch({ type: "view", view: { kind: "failed" } });
			return;
		}
		const { share } = result.value;
		if (share === null) {
			clearLiveShareCache();
			dispatch({ type: "view", view: { kind: "unshared" } });
			return;
		}
		const cached = readLiveShareCache(loadUserId, share.createdAt);
		const view: View =
			cached === null
				? { kind: "hidden", expiresAt: share.expiresAt }
				: { kind: "shown", token: cached.token, expiresAt: cached.expiresAt };
		// 不足 1 分鐘視為已到期（伺服器可能還回報有效）：與計時器的判定一致，
		// 不顯示「剩 0 分鐘」的連結，直接回到可重新建立的畫面
		if (remainingTime(view.expiresAt, Date.now()).expired) {
			clearLiveShareCache();
			dispatch({ type: "view", view: { kind: "unshared" } });
			return;
		}
		dispatch({ type: "view", view });
	}, [refreshSession]);

	// 帳號在對話框開啟期間改變（換帳號、登出後另一帳號登入）：前一帳號的連結與 QR 不得留在畫面上，
	// 在途回應也作廢，改以新帳號重新讀取
	const previousUserId = useRef(userId);
	useEffect(() => {
		if (previousUserId.current === userId) return;
		previousUserId.current = userId;
		beginRequest();
		dispatch({ type: "view", view: { kind: "loading" } });
		if (open && userId !== null) void load(userId);
	}, [userId, open, load, beginRequest]);

	// 計時器要讀到最新的畫面狀態，又不能讓每次狀態變動都重建計時器
	const viewRef = useRef<View>(state.view);
	useEffect(() => {
		viewRef.current = state.view;
	}, [state.view]);

	useEffect(() => {
		if (!open) return;
		const timer = setInterval(() => {
			const current = Date.now();
			setNow(current);
			// 開著對話框時分享到期：連結已失效，回到伺服器的狀態（過期即未分享），不留一個死連結
			const view = viewRef.current;
			if (userId !== null && view.kind === "shown" && remainingTime(view.expiresAt, current).expired) {
				void load(userId);
			}
		}, TICK_MS);
		return () => clearInterval(timer);
	}, [open, userId, load]);

	if (mode !== "remote" || userId === null) return null;
	// 一次性操作取點擊當下的帳號，與其他雲端操作相同
	const actingUserId = userId;

	// 建立與重新產生共用：伺服器端的 POST 本來就是「建立或取代」
	async function create() {
		const seq = beginRequest();
		dispatch({ type: "busy", busy: true });
		const result = await createLiveShare(actingUserId);
		if (result.kind === "ok" && result.value !== undefined) {
			// 伺服器端已經建立或取代了分享，舊的分享碼同時失效：不論畫面是否已被關閉或換成別的狀態，
			// 新分享碼只有這個回應拿得到，一律先暫存，之後重開才取得回連結
			const { token, createdAt, expiresAt } = result.value;
			writeLiveShareCache({ userId: actingUserId, token, createdAt, expiresAt });
		}
		if (seq !== requestSeq.current) return;
		if (result.kind !== "ok" || result.value === undefined) {
			if (result.kind === "unauthorized") void refreshSession();
			dispatch({ type: "view", view: { kind: "failed" } });
			return;
		}
		const { token, expiresAt } = result.value;
		setNow(Date.now());
		dispatch({ type: "view", view: { kind: "shown", token, expiresAt } });
	}

	async function stop() {
		const seq = beginRequest();
		dispatch({ type: "busy", busy: true });
		const result = await revokeLiveShare(actingUserId);
		if (seq !== requestSeq.current) return;
		if (result.kind !== "ok") {
			if (result.kind === "unauthorized") void refreshSession();
			dispatch({ type: "view", view: { kind: "failed" } });
			return;
		}
		clearLiveShareCache();
		dispatch({ type: "view", view: { kind: "unshared" } });
	}

	function handleOpenChange(next: boolean) {
		setOpen(next);
		if (next) {
			setNow(Date.now());
			void load(actingUserId);
		} else {
			// 讓仍在途中的回應失效
			beginRequest();
		}
	}

	async function copyLink(url: string) {
		try {
			await navigator.clipboard.writeText(url);
			dispatch({ type: "copy", copy: "copied" });
		} catch {
			dispatch({ type: "copy", copy: "failed" });
		}
	}

	async function shareLink(url: string) {
		const seq = requestSeq.current;
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError，所以暫時停用按鈕
		dispatch({ type: "shareStart" });
		const result = await shareText({ url }, browserShareDeps());
		// 分享期間對話框已關閉或換成其他畫面
		if (seq !== requestSeq.current) return;
		dispatch({ type: "shareEnd" });
		// 分享成功或取消時不動複製結果：分享期間使用者可能已按過「複製連結」
		if (result === "copied" || result === "failed") dispatch({ type: "copy", copy: result });
	}

	const timeFormat = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
	const { view, busy } = state;

	function renderBody() {
		switch (view.kind) {
			case "loading":
				return (
					<p role="status" className="text-sm text-muted-foreground">
						{t("loading")}
					</p>
				);
			case "failed":
				return (
					<div className="flex flex-col items-start gap-3">
						<p role="alert" className="text-sm text-destructive">
							{t("failed")}
						</p>
						<Button variant="outline" className="max-md:min-h-11" onClick={() => void load(actingUserId)}>
							{t("retry")}
						</Button>
					</div>
				);
			case "unshared":
				return (
					<div className="flex flex-col items-start gap-3">
						<div className="flex flex-col gap-1">
							<p className="text-sm font-medium">{t("privacyTitle")}</p>
							<p className="text-sm text-muted-foreground">{t("privacyBody")}</p>
						</div>
						<Button className="max-md:min-h-11" disabled={busy} onClick={() => void create()}>
							{t("create")}
						</Button>
					</div>
				);
			case "hidden":
				return (
					<div className="flex flex-col items-start gap-3">
						<p className="text-sm text-muted-foreground">
							{t("hiddenLink", { time: timeFormat.format(new Date(view.expiresAt)) })}
						</p>
						{renderActions()}
					</div>
				);
			case "shown": {
				const url = liveBoardUrl(
					window.location.origin,
					getPathname({ href: "/live", locale }),
					view.token,
				);
				const remaining = remainingTime(view.expiresAt, now);
				const canShare = browserShareDeps().share !== undefined;
				return (
					<div className="flex flex-col items-start gap-3">
						<div className="flex w-full flex-col gap-1.5">
							<label htmlFor={linkInputId} className="text-sm font-medium">
								{t("linkLabel")}
							</label>
							<div className="flex gap-2">
								<Input id={linkInputId} readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
								<Button variant="outline" className="shrink-0 max-md:min-h-11" onClick={() => void copyLink(url)}>
									{t("copy")}
								</Button>
							</div>
							<p role="status" className="min-h-5 text-sm text-muted-foreground">
								{state.copy === "copied" ? t("copied") : state.copy === "failed" ? t("copyFailed") : ""}
							</p>
						</div>
						{canShare && (
							<div className="flex flex-col items-start gap-1">
								<Button
									className="max-md:min-h-11"
									disabled={busy || state.sharing}
									aria-describedby={shareNoteId}
									onClick={() => void shareLink(url)}
								>
									{t("share")}
								</Button>
								<p id={shareNoteId} className="text-sm text-muted-foreground">
									{t("shareNote")}
								</p>
							</div>
						)}
						<LiveShareQr url={url} label={t("qrLabel")} />
						<p className="text-sm text-muted-foreground">
							{t("expiresAt", {
								time: timeFormat.format(new Date(view.expiresAt)),
								hours: remaining.hours,
								minutes: remaining.minutes,
							})}
						</p>
						{renderActions()}
					</div>
				);
			}
		}
	}

	// 已分享（有無分享碼）共用的兩個操作。重新產生按下即執行：
	// 建立前已看過公開範圍說明，說明文字在按鈕旁，不再另開確認框。
	function renderActions() {
		return (
			<div className="flex flex-col items-start gap-3">
				<div className="flex flex-col items-start gap-1">
					<Button
						variant="outline"
						className="max-md:min-h-11"
						disabled={busy}
						aria-describedby={regenerateNoteId}
						onClick={() => void create()}
					>
						{t("regenerate")}
					</Button>
					<p id={regenerateNoteId} className="text-sm text-muted-foreground">
						{t("regenerateNote")}
					</p>
				</div>
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<Button variant="outline" className="max-md:min-h-11" disabled={busy}>
							{t("stop")}
						</Button>
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>{t("stopTitle")}</AlertDialogTitle>
							<AlertDialogDescription>{t("stopBody")}</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
							<AlertDialogAction variant="destructive" onClick={() => void stop()}>
								{t("stop")}
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</div>
		);
	}

	return (
		<div data-print="hide">
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogTrigger asChild>
					<Button variant="outline" className="max-md:min-h-11">
						{t("trigger")}
					</Button>
				</DialogTrigger>
				<DialogContent className="flex max-h-[90dvh] flex-col">
					<DialogHeader>
						<DialogTitle>{t("title")}</DialogTitle>
						<DialogDescription>{t("description")}</DialogDescription>
					</DialogHeader>
					{/* 捲動容器會裁掉超出邊界的內容，留 4px 給按鈕與輸入框的焦點外框；負邊界讓位置不變 */}
					<div className="-m-1 min-h-0 flex-1 overflow-y-auto p-1">{renderBody()}</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
