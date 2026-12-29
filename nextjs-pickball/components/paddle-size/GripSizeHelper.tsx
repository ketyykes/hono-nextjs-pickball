"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { gripFor, HAND_LENGTH_RANGE } from "@/lib/paddle-size/grip";
import { NumberField } from "./NumberField";

/** 輸入手掌長度，換成常見的握把尺寸。 */
export function GripSizeHelper() {
	const t = useTranslations("paddleSize");
	const [length, setLength] = useState("");
	const grip = gripFor(Number(length));

	let title = "";
	let note = "";
	if (grip !== null) {
		title = t("gripResult", { inches: String(grip.size.inches), cm: String(grip.size.cm) });
		if (grip.fit === "between") note = t("gripBetween");
		if (grip.fit === "smallest") note = t("gripSmallest");
	} else if (length !== "") {
		note = t("gripInvalid", HAND_LENGTH_RANGE);
	}

	return (
		<div className="mt-4">
			<div className="max-w-60">
				<NumberField label={t("handLength")} value={length} step={0.1} onChange={setLength} />
			</div>
			{/* 預留高度，結果出現時下方不會移動 */}
			<div role="status" className="mt-3 min-h-20">
				{title !== "" && <p className="text-2xl font-bold">{title}</p>}
				{note !== "" && <p className="mt-1">{note}</p>}
			</div>
		</div>
	);
}
