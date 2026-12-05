// components/matchmaker/EmptyHistory.tsx
"use client";

import { useTranslations } from "next-intl";
import type { HistoryRange } from "@pickball/core/matchmaker/history-range";

export interface EmptyHistoryProps {
	// null：`matchmaker:history:v1` 完全沒有資料，顯示引導型空狀態；
	// 指定區間：整份歷史並非空，只是該區間內沒有紀錄，顯示該區間各自的空狀態文案
	// （兩者 SHALL NOT 共用同一段文字——區分「從沒打過」與「這段時間沒打」）。
	range: HistoryRange | null;
}

// 各區間各自有獨立的空狀態文案（spec「空區間的友善空狀態」）：跨月週使「本月」成為空
// 區間時，MUST 被視為正常結果而非錯誤，文案取自翻譯檔 empty.<區間>。
export function EmptyHistory({ range }: EmptyHistoryProps) {
	const t = useTranslations("matchmakerHistory");
	if (range === null) {
		return (
			<div
				data-testid="empty-history"
				className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-6 py-16 text-center"
			>
				<p className="text-lg font-semibold">{t("empty.none")}</p>
				<p className="text-sm text-muted-foreground">
					{t("empty.noneHint")}
				</p>
			</div>
		);
	}

	return (
		<div
			data-testid="empty-history-range"
			className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-6 py-16 text-center"
		>
			<p className="text-sm text-muted-foreground">{t(`empty.${range}`)}</p>
		</div>
	);
}
