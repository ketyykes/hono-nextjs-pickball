"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { gramsToOunces, ouncesToGrams, PADDLE_WEIGHT_RANGE, weightClassOf } from "@/lib/paddle-size/weight";
import { NumberField } from "./NumberField";

type Unit = "ounces" | "grams";

/** 盎司與公克互換。只保存正在輸入的那一格，另一格由它算出，不會來回換算而失準。 */
export function WeightConverter() {
	const t = useTranslations("paddleSize");
	const [entry, setEntry] = useState<{ unit: Unit; value: string }>({ unit: "ounces", value: "" });
	const [isEditing, setIsEditing] = useState(false);
	const { unit, value } = entry;
	const isEmpty = value === "";
	const grams = unit === "grams" ? Number(value) : ouncesToGrams(Number(value));
	const weightClass = weightClassOf(grams);
	// 太小的數字可能只是還沒打完，離開欄位才提醒
	const isIncomplete = isEditing && grams < PADDLE_WEIGHT_RANGE.min;

	function handleChange(changedUnit: Unit, next: string) {
		setEntry({ unit: changedUnit, value: next });
		setIsEditing(true);
	}

	const valueOf = (field: Unit) => {
		if (field === unit || isEmpty) return value;
		return String(field === "grams" ? grams : gramsToOunces(grams));
	};

	let message = "";
	if (!isEmpty && !isIncomplete) message = weightClass === null ? t("weightInvalid", PADDLE_WEIGHT_RANGE) : t(weightClass);

	return (
		<div className="mt-4">
			<div className="grid max-w-md grid-cols-2 gap-4">
				{(["ounces", "grams"] as const).map((field) => (
					<NumberField
						key={field}
						label={t(field)}
						value={valueOf(field)}
						step={field === "ounces" ? 0.1 : 1}
						onChange={(next) => handleChange(field, next)}
						onBlur={() => setIsEditing(false)}
					/>
				))}
			</div>
			<p role="status" className="mt-3 min-h-12">
				{message}
			</p>
		</div>
	);
}
