"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getPathname, Link } from "@/i18n/navigation";
import type { PlayerTypeSlug } from "@/lib/quiz/player-type";
import { browserShareDeps, shareText, type ShareTextResult } from "@/lib/share/share-text";

interface PlayerTypeActionsProps {
	slug: PlayerTypeSlug;
	/** 分享文字，由伺服器端依語系組好，不含網址 */
	text: string;
}

export function PlayerTypeActions({ slug, text }: PlayerTypeActionsProps) {
	const t = useTranslations("quiz.type");
	const locale = useLocale();
	const [isSharing, setIsSharing] = useState(false);
	const [result, setResult] = useState<ShareTextResult | null>(null);

	async function handleShare() {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
		if (isSharing) return;
		setIsSharing(true);
		// 先清空，再次複製時讀屏才會重新讀出結果
		setResult(null);
		const url = `${window.location.origin}${getPathname({ href: `/quiz/type/${slug}`, locale })}`;
		setResult(await shareText({ text, url }, browserShareDeps()));
		setIsSharing(false);
	}

	let message = "";
	if (result === "copied") message = t("shareCopied");
	if (result === "failed") message = t("shareFailed");

	return (
		<div className="flex w-full max-w-xs flex-col gap-3 self-center text-center">
			<Button
				size="lg"
				// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 handleShare 擋下。
				aria-disabled={isSharing}
				className="w-full max-md:min-h-11 aria-disabled:cursor-default aria-disabled:bg-primary/50"
				onClick={() => void handleShare()}
			>
				{t("share")}
			</Button>
			<p role="status" className="min-h-5 text-sm text-muted-foreground">
				{message}
			</p>
			<Button variant="outline" size="lg" className="w-full max-md:min-h-11" asChild>
				<Link href="/quiz/type" transitionTypes={["nav-forward"]}>
					{t("takeQuiz")}
				</Link>
			</Button>
		</div>
	);
}
