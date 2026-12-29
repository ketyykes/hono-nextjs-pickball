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
	const { unit, value } = entry;
	const isEmpty = value === "";
	const grams = unit === "grams" ? Number(value) : ouncesToGrams(Number(value));
	const weightClass = weightClassOf(grams);

	const valueOf = (field: Unit) => {
		if (field === unit || isEmpty) return value;
		return String(field === "grams" ? grams : gramsToOunces(grams));
	};

	let message = "";
	if (!isEmpty) message = weightClass === null ? t("weightInvalid", PADDLE_WEIGHT_RANGE) : t(weightClass);

	return (
		<div className="mt-4">
			<div className="grid max-w-md grid-cols-2 gap-4">
				<NumberField label={t("ounces")} value={valueOf("ounces")} step={0.1} onChange={(next) => setEntry({ unit: "ounces", value: next })} />
				<NumberField label={t("grams")} value={valueOf("grams")} step={1} onChange={(next) => setEntry({ unit: "grams", value: next })} />
			</div>
			<p role="status" className="mt-3 min-h-12">
				{message}
			</p>
		</div>
	);
}
