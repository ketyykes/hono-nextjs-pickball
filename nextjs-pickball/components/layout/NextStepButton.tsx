"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

interface NextStepButtonProps {
	href: ComponentProps<typeof Link>["href"];
	label: string;
}

/**
 * 頁尾前往下一個頁面的按鈕。文字由 server 元件傳入。
 * 必須是 client 元件：server 端的 Link 被 Button asChild 的 Slot 包住時，頁面偶爾會整頁出錯
 * （原因見 NotFoundActions.tsx）。
 */
export function NextStepButton({ href, label }: NextStepButtonProps) {
	return (
		<Button asChild variant="outline" className="mt-3 h-auto min-h-11 max-w-full whitespace-normal">
			<Link href={href} transitionTypes={["nav-forward"]}>
				{label}
			</Link>
		</Button>
	);
}
