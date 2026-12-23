"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

// Hero 末段的 CTA：用 <Link transitionTypes> 走 Next.js 16 推薦的 view transition 路徑——
// 享受 prefetch、無 JS fallback，並交由 Next router 內部呼叫 React addTransitionType。
// 進場由父層 Hero 的 staggerChildren 變體帶出，CTA 載入後永遠可見、可點。
export function HeroTourCta() {
	const t = useTranslations("home");

	return (
		<div data-print="hide" className="flex flex-col items-center gap-3">
			<p className="text-sm tracking-wider text-white/60">
				{t("tourCtaPrompt")}
			</p>
			<Button
				asChild
				// 英文文案較長，窄螢幕允許換行並限制在容器內，避免撐出水平捲動
				className="h-auto min-h-9 max-w-full whitespace-normal bg-lime-400 text-slate-900 hover:bg-lime-300"
			>
				<Link href="/tour" transitionTypes={["nav-forward"]}>
					{t("tourCta")}
				</Link>
			</Button>
		</div>
	);
}
