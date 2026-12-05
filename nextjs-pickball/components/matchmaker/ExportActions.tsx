// components/matchmaker/ExportActions.tsx
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { requestPrint } from "@/lib/matchmaker/print-guard";
import type { ExportScene } from "@/lib/matchmaker/export-scene";
import type { RequestPrintResult } from "@/lib/matchmaker/print-guard";

// 欄位不加 readonly：components/matchmaker/ 既有十個 props 介面（RestingPanelProps、
// CourtCardProps、RoundControlsProps 等）一律不在欄位上加，只在陣列元素型別用
// readonly T[]。要改是跨檔案一次改齊的議題，不在單一新檔開分岔。
export interface ExportActionsProps {
	scene: ExportScene | null;
	fileName: string;
	/** JPG 匯出（繪製 → 編碼 → 下載）的注入點；實作於 scene-canvas.ts，本元件不 import 它。 */
	exportJpg: (scene: ExportScene, fileName: string) => Promise<void>;
	/** 列印函式的注入點；省略時元件層取 window.print。 */
	printer?: unknown;
}

// 對戰頁的匯出入口（spec「對戰頁的匯出入口與可用狀態」）：兩顆按鈕、觸發匯出、被擋提示。
// 資料與注入點一律走 props，本元件不 import 任何 store（沿用對戰頁「store 只在 page 層」
// 的分層），也不做任何比分／勝方／姓名的字串組裝——那些全在 ExportScene 內完成
// （ExportScene 是唯一的內容真相來源）。
export function ExportActions({ scene, fileName, exportJpg, printer }: ExportActionsProps) {
	const t = useTranslations("matchmakerExport");
	// 列印被阻擋時的提示訊息 key；null 代表目前沒有提示，MUST 在每次點擊列印時重新判定
	// （成功時清除前一次的錯誤訊息，spec：列印成功時 MUST NOT 顯示任何錯誤訊息）。
	// 存 descriptor 而非翻譯後的字串，翻譯留在 render，與其他 descriptor 消費端一致。
	const [printMessage, setPrintMessage] = useState<Extract<RequestPrintResult, { ok: false }>["message"] | null>(null);
	// JPG 匯出進行中旗標：繪製與編碼是非同步操作，連點會產生多份下載（spec：匯出入口的可用性與無障礙）。
	const [isExportingJpg, setIsExportingJpg] = useState(false);

	const hasNoRound = scene === null;

	// 用 finally 而非 catch 是刻意的：spec 未為「JPG 匯出失敗」定義任何提示行為，
	// 元件自行 catch 後 setError 一則自寫文案，正是刻意否決的替代方案
	// （「訊息文案與判定條件散落在元件裡」）。因此本元件只保證「失敗後按鈕恢復可用」，
	// 讓 rejection 往外傳；若日後要為匯出失敗提供提示，接線點是注入 exportJpg 的
	// 呼叫端（page.tsx）而非本元件。
	//
	// 早退用 hasNoRound 而非再寫一次 scene === null：兩者是同一個判斷，且 TypeScript 的
	// aliased narrowing 會由 hasNoRound 收窄 scene，型別上等價。
	async function handleExportJpg() {
		if (hasNoRound) {
			return;
		}
		setIsExportingJpg(true);
		try {
			await exportJpg(scene, fileName);
		} finally {
			setIsExportingJpg(false);
		}
	}

	function handlePrint() {
		// 判定 MUST 委派 requestPrint（lib/matchmaker/print-guard.ts），本元件不另寫
		// try/catch 判定或另寫訊息文案。
		const result = requestPrint(printer ?? window.print?.bind(window));
		if (result.ok) {
			setPrintMessage(null);
			return;
		}
		setPrintMessage(result.message);
	}

	return (
		<div className="flex flex-col gap-2">
			<div className="flex flex-wrap gap-2">
				<Button type="button" disabled={hasNoRound || isExportingJpg} onClick={handleExportJpg}>
					{t("exportJpg")}
				</Button>
				<Button type="button" variant="outline" disabled={hasNoRound} onClick={handlePrint}>
					{t("print")}
				</Button>
			</div>
			{hasNoRound && <p className="text-xs text-muted-foreground">{t("noRound")}</p>}
			{printMessage !== null && (
				<p role="alert" className="text-sm text-destructive">
					{t(printMessage.key)}
				</p>
			)}
		</div>
	);
}
