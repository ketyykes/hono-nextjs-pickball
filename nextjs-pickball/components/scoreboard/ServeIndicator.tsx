"use client";

import { useTranslations } from "next-intl";
import { getServeSide } from "@pickball/core/scoreboard/rules";
import type { ServerNumber } from "@pickball/core/scoreboard/types";

interface ServeIndicatorProps {
	servingTeamScore: number;
	serverNumber: ServerNumber;
	showServerNumber: boolean; // 由呼叫端決定：雙打且發球得分制才顯示
}

// 顯示 ● 與「Server #N · 左/右場」文字；展示用元件
export function ServeIndicator({
	servingTeamScore,
	serverNumber,
	showServerNumber,
}: ServeIndicatorProps) {
	const side = getServeSide(servingTeamScore);
	const t = useTranslations("scoreboard.serve");
	return (
		<div className="flex items-center gap-2 text-sm text-muted-foreground">
			<span className="inline-block h-2 w-2 rounded-full bg-lime-400" aria-hidden />
			<span>
				{showServerNumber ? t("withServer", { serverNumber, side }) : t("sideOnly", { side })}
			</span>
		</div>
	);
}
