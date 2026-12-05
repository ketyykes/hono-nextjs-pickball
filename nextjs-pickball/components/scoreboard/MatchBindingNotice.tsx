// components/scoreboard/MatchBindingNotice.tsx
"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { MATCHMAKER_ROUTE } from "@/lib/matchmaker/section-nav";

// 場次失效說明（spec「對戰場次綁定與失效處理」Requirement）：以 ?match=<matchId> 開啟
// 但該 matchId 在 scoreboard:matches:v1 無對應條目時顯示。本元件不含任何判斷邏輯
// （是否顯示由呼叫端依 bindingStatus 決定），純呈現當前語系的說明與兩個出口。
export function MatchBindingNotice() {
	const t = useTranslations("scoreboard.bindingNotice");
	return (
		<div className="flex h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
			<p className="text-lg font-semibold">{t("title")}</p>
			<p className="max-w-sm text-sm text-muted-foreground">
				{t("description")}
			</p>
			<div className="flex gap-3">
				<Button asChild variant="outline">
					<Link href={MATCHMAKER_ROUTE}>{t("backToMatchmaker")}</Link>
				</Button>
				<Button asChild>
					<Link href="/scoreboard">{t("useStandalone")}</Link>
				</Button>
			</div>
		</div>
	);
}
