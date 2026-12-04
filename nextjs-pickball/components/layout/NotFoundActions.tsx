"use client";

import { Link } from "@/i18n/navigation";

import { Button } from "@/components/ui/button";

// 拆成 client 元件的原因：Button asChild 的 Radix Slot 要求子節點是單一 React element。
// server 端的 next-intl Link 會等待 getLocale() 而 suspend，序列化時 Slot 拿到的
// 是尚未 resolve 的節點，導致 soft navigation 到 404 時偶發 "Slot failed to slot onto its children"。
// client 端的 Link 以 useLocale 同步取得語系，不會 suspend。
// 按鈕文字由 server 的 not-found.tsx 取自翻譯檔後以 props 傳入，避免 notFound namespace 進入 client。
type NotFoundActionsProps = {
	backHomeLabel: string;
	goMatchmakerLabel: string;
};

export function NotFoundActions({ backHomeLabel, goMatchmakerLabel }: NotFoundActionsProps) {
	return (
		<div className="mt-8 flex flex-wrap gap-3">
			<Button asChild>
				<Link href="/" transitionTypes={["nav-back"]}>
					{backHomeLabel}
				</Link>
			</Button>
			<Button asChild variant="outline">
				<Link href="/matchmaker" transitionTypes={["nav-forward"]}>
					{goMatchmakerLabel}
				</Link>
			</Button>
		</div>
	);
}
