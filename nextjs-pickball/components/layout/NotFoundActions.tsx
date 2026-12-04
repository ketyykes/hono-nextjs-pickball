"use client";

import { Link } from "@/i18n/navigation";

import { Button } from "@/components/ui/button";

// 拆成 client 元件的原因：Button asChild 的 Radix Slot 要求子節點是單一 React element。
// server 端的 next-intl Link 會 use(getLocale()) 而 suspend，Slot 收到的 children 不保證是可直接合併的
// 單一 element，soft navigation 到 404 時會偶發 "Slot failed to slot onto its children"。
// client 端的 Link 以 useLocale 同步取得語系，不會 suspend。
// 按鈕文字由 server 的 not-found.tsx 取自翻譯檔後以 props 傳入，避免 notFound namespace 進入 client。
interface NotFoundActionsProps {
	backHomeLabel: string;
	goMatchmakerLabel: string;
}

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
