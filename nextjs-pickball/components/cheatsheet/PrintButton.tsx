"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestPrint } from "@/lib/matchmaker/print-guard";

interface PrintButtonProps {
	label: string;
	blockedMessage: string;
	/** 列印函式；省略時使用瀏覽器的列印。 */
	printer?: unknown;
}

/** 文案由 server 元件傳入，這一頁就不必為一顆按鈕把翻譯送到瀏覽器。 */
export function PrintButton({ label, blockedMessage, printer }: PrintButtonProps) {
	const [isBlocked, setIsBlocked] = useState(false);

	function handleClick() {
		const print = printer === undefined ? window.print?.bind(window) : printer;
		setIsBlocked(!requestPrint(print).ok);
	}

	return (
		<div data-print="hide" className="mt-4">
			<Button variant="outline" className="h-11" onClick={handleClick}>
				<Printer aria-hidden="true" />
				{label}
			</Button>
			<p role="status" className="min-h-6 pt-1 text-sm text-destructive">
				{isBlocked && blockedMessage}
			</p>
		</div>
	);
}
