// components/matchmaker/ScoreEntry.tsx
"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface ScoreEntryProps {
	disabled: boolean;
	onSubmitScore: (rawScoreA: string, rawScoreB: string) => void;
	submitError: string | null;
	// 兩個比分欄位與送出按鈕所屬群組的可存取名稱（例如「第 2 場地比分」）。同頁有多個場地時，
	// 欄位名稱都是「第一隊比分」，靠群組名稱才分得出是哪一個場地；場地字樣由呼叫端組字，
	// 本元件不需要知道「場地」概念。
	groupLabel: string;
}

// 手機觸控目標（≥44px）由 components/matchmaker/MatchStage.tsx 以 max-md 的 Tailwind
// 巢狀選擇器統一覆寫本元件的 input／button 尺寸；本元件自身的 h-8／h-9 不保證達到
// 44px，重用本元件於 MatchStage 以外的情境時請留意這個外部覆寫依賴。
//
// 手動輸入比分是 prd.md 6.3 明訂不得移除的 fallback，MUST 能獨立完成一場。比分驗證規則
// （空白、非數字、平局、已完成）歸屬回合 capability 的送出 pipeline，本元件 SHALL NOT
// 複製一份——只負責把欄位原樣往上傳並把 submitError 原樣顯示出來。
//
// 以 <form onSubmit> 包住欄位，讓任一比分欄位按 Enter 與點擊送出按鈕走同一條路徑。
// 群組（role="group"）刻意另包一層 div 而不放在 <form> 上：HTML-ARIA 不允許 form 元素
// 改 role 為 group，而具名 form 會成為 form landmark，每個場地一個會讓 landmark 清單過於雜亂。
// disabled 的欄位與按鈕不會觸發隱式送出，故 handler 不需再判斷 disabled。
//
// 送出時 SHALL NOT 先 Number() 轉換：lib/matchmaker/round.ts 的 validateScoreInput 靠
// 「原始字串」才分得出空白（EMPTY_FIELD）與非數字（INVALID_NUMBER）兩種不同的拒絕原因——
// 若在此提前轉成數字，空白欄位會被 Number("") 靜默補成 0，等於把「空白＝0」這條規則
// 搬進了 UI，且會讓只填一欄的使用者意外送出一筆 0 比分並被判定完成。
export function ScoreEntry({
	disabled,
	onSubmitScore,
	submitError,
	groupLabel,
}: ScoreEntryProps) {
	const t = useTranslations("matchStage.scoreEntry");
	const teamAId = useId();
	const teamBId = useId();
	const [teamAValue, setTeamAValue] = useState("");
	const [teamBValue, setTeamBValue] = useState("");

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		onSubmitScore(teamAValue, teamBValue);
	}

	return (
		<form className="flex flex-col gap-2" onSubmit={handleSubmit}>
			<div role="group" aria-label={groupLabel} className="flex items-end gap-2">
				<div className="flex min-w-0 flex-col gap-1">
					<Label htmlFor={teamAId}>{t("teamScore", { team: "teamA" })}</Label>
					<Input
						id={teamAId}
						type="text"
						inputMode="numeric"
						disabled={disabled}
						value={teamAValue}
						onChange={(event) => setTeamAValue(event.target.value)}
						className="w-16 text-center"
					/>
				</div>
				<div className="flex min-w-0 flex-col gap-1">
					<Label htmlFor={teamBId}>{t("teamScore", { team: "teamB" })}</Label>
					<Input
						id={teamBId}
						type="text"
						inputMode="numeric"
						disabled={disabled}
						value={teamBValue}
						onChange={(event) => setTeamBValue(event.target.value)}
						className="w-16 text-center"
					/>
				</div>
				<Button type="submit" size="sm" disabled={disabled} className="shrink-0">
					{t("submit")}
				</Button>
			</div>
			{submitError !== null && (
				<p role="alert" className="text-xs text-destructive">
					{submitError}
				</p>
			)}
		</form>
	);
}
