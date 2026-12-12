"use client";

import { useEffect, useState } from "react";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { fetchLiveBoard } from "@/lib/live-board/board-api";
import { createLiveBoardPoller, type LiveBoardPoller } from "@/lib/live-board/poller";
import { parseShareToken } from "@/lib/live-board/share-url";
import { LiveBoardView, type LiveBoardViewState } from "./LiveBoardView";

function subscribeVisibility(listener: () => void): () => void {
	document.addEventListener("visibilitychange", listener);
	return () => document.removeEventListener("visibilitychange", listener);
}

export function LiveBoardClient() {
	const [state, setState] = useState<LiveBoardViewState>({ status: "loading" });

	useEffect(() => {
		let poller: LiveBoardPoller | null = null;

		// 分享碼在 fragment，只有瀏覽器端讀得到；網址的 fragment 改變（貼上另一個連結）就重新連線
		function connect(): void {
			poller?.stop();
			poller = null;
			const token = parseShareToken(window.location.hash);
			if (token === null) {
				// 沒有或格式不符：不發請求，畫面同連結失效
				setState({ status: "unavailable" });
				return;
			}

			let last: { board: LiveBoard; updatedAt: Date } | null = null;
			setState({ status: "loading" });
			poller = createLiveBoardPoller({
				read: () => fetchLiveBoard(token),
				onResult: (result) => {
					if (result.kind === "ok") {
						last = { board: result.board, updatedAt: new Date() };
						setState({ status: "ready", ...last });
					} else if (result.kind === "unavailable") {
						setState({ status: "unavailable" });
					} else if (last !== null) {
						setState({ status: "retrying", ...last });
					} else {
						setState({ status: "loading", retrying: true });
					}
				},
				isHidden: () => document.visibilityState === "hidden",
				subscribeVisibility,
			});
			poller.start();
		}

		connect();
		window.addEventListener("hashchange", connect);
		return () => {
			window.removeEventListener("hashchange", connect);
			poller?.stop();
		};
	}, []);

	return <LiveBoardView state={state} />;
}
