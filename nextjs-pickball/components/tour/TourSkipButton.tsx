"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

// 右下角 fixed 「跳過 →」按鈕，導向 /#court。
// 視為「返回完整指南」的反向動作，傳入 transitionTypes: ["nav-back"]，
// 由文件外殼的 <ViewTransition> 播放返回過場。
export function TourSkipButton() {
	const t = useTranslations("tour");
	const router = useRouter();

	const onSkip = () => {
		router.push("/#court", { transitionTypes: ["nav-back"] });
	};

	return (
		<Button
			type="button"
			onClick={onSkip}
			// 按鈕疊在深色的 main 上，但不是它的子元素，focus-on-dark 要自己帶
			className="fixed right-6 bottom-6 z-50 h-auto min-h-9 max-w-[calc(100vw-3rem)] whitespace-normal bg-white/10 text-white backdrop-blur hover:bg-white/20 max-[375px]:right-3 max-[375px]:bottom-3 focus-on-dark short:right-3 short:bottom-3"
		>
			{t("skip")}
		</Button>
	);
}
