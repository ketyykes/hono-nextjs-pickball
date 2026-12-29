"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { gripFor, HAND_LENGTH_RANGE } from "@/lib/paddle-size/grip";
import { NumberField } from "./NumberField";

/** 輸入手掌長度，換成常見的握把尺寸。 */
export function GripSizeHelper() {
	const t = useTranslations("paddleSize");
	const [length, setLength] = useState("");
	const [isEditing, setIsEditing] = useState(false);
	const grip = gripFor(Number(length));
	// 太小的數字可能只是還沒打完（「10.8」的「1」），離開欄位才提醒
	const isIncomplete = isEditing && Number(length) < HAND_LENGTH_RANGE.min;

	let title = "";
	let note = "";
	if (grip !== null) {
		title = t("gripResult", { inches: String(grip.size.inches), cm: String(grip.size.cm) });
		if (grip.fit === "between") note = t("gripBetween");
		if (grip.fit === "smallest") note = t("gripSmallest");
	} else if (length !== "" && !isIncomplete) {
		note = t("gripInvalid", HAND_LENGTH_RANGE);
	}

	return (
		<div className="mt-4">
			<div className="max-w-60">
				<NumberField
					label={t("handLength")}
					value={length}
					step={0.1}
					onChange={(value) => {
						setLength(value);
						setIsEditing(true);
					}}
					onBlur={() => setIsEditing(false)}
				/>
			</div>
			{/* 預留最長結果的高度，下方的表格才不會移動 */}
			<div role="status" className="mt-3 min-h-32 sm:min-h-20">
				{title !== "" && <p className="text-2xl font-bold">{title}</p>}
				{note !== "" && <p className="mt-1">{note}</p>}
			</div>
		</div>
	);
}
