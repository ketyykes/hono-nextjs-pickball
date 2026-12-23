import type { ComponentType } from "react";
import { useTranslations } from "next-intl";
import {
	DoubleBounceIcon,
	KitchenZoneIcon,
	ServeDiagonalIcon,
	type IconProps,
} from "@/components/icons";
import { Link } from "@/i18n/navigation";

interface ConclusionCard {
	icon: ComponentType<IconProps>;
	titleKey: "conclusion.serveTitle" | "conclusion.bounceTitle" | "conclusion.kitchenTitle";
	textKey: "conclusion.serveText" | "conclusion.bounceText" | "conclusion.kitchenText";
}

const conclusionCards: readonly ConclusionCard[] = [
	{
		icon: ServeDiagonalIcon,
		titleKey: "conclusion.serveTitle",
		textKey: "conclusion.serveText",
	},
	{
		icon: DoubleBounceIcon,
		titleKey: "conclusion.bounceTitle",
		textKey: "conclusion.bounceText",
	},
	{
		icon: KitchenZoneIcon,
		titleKey: "conclusion.kitchenTitle",
		textKey: "conclusion.kitchenText",
	},
] as const;

// 對應原型 .conclusion：深色漸層 + 結語 + 三張總結卡。
// 卡片下方的下一步入口是本站新增，原型沒有。
// 維持 server component：直接用 Link，不經 Button asChild 的 Slot。
export function Conclusion() {
	const t = useTranslations("guide");
	const tTools = useTranslations("tools");
	const nextStepLinks = [
		{ href: "/quiz", label: t("conclusion.quizLink") },
		{ href: "/scoreboard", label: t("conclusion.scoreboardLink") },
		{ href: "/matchmaker", label: t("conclusion.matchmakerLink") },
		{ href: "/tools", label: tTools("conclusionLink") },
	];

	return (
		<section
			data-print="guide-ink"
			className="relative mt-16 overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950 px-8 py-20 text-white focus-on-dark"
		>
			<div className="pointer-events-none absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-lime-400/10" />

			<div className="relative mx-auto max-w-[860px]">
				<h2 className="mb-6 text-[clamp(1.5rem,3vw,2rem)] font-black text-lime-400">
					{t("conclusion.title")}
				</h2>
				<p className="mb-4 text-base leading-[1.9] text-white/80">
					{t("conclusion.text")}
				</p>

				<div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
					{conclusionCards.map((card) => {
						const Icon = card.icon;
						return (
							<div
								key={card.titleKey}
								className="rounded-2xl border border-white/10 bg-white/[0.06] p-6 text-center"
							>
								<div className="mb-2 flex h-9 items-center justify-center text-lime-400">
									<Icon className="size-8" />
								</div>
								<div className="mb-1 text-[0.95rem] font-bold text-white">
									{t(card.titleKey)}
								</div>
								<div className="text-[0.82rem] leading-relaxed text-white/60">
									{t(card.textKey)}
								</div>
							</div>
						);
					})}
				</div>

				<div data-print="hide" className="mt-10 flex flex-wrap justify-center gap-3">
					{nextStepLinks.map((link) => (
						<Link
							key={link.href}
							href={link.href}
							transitionTypes={["nav-forward"]}
							className="inline-flex min-h-11 items-center justify-center rounded-md border border-lime-400 px-5 py-2 text-sm font-semibold text-lime-400 transition-colors hover:bg-lime-400/10"
						>
							{link.label}
						</Link>
					))}
				</div>
			</div>
		</section>
	);
}
