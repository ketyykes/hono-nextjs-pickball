import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface NumberFieldProps {
	label: string;
	value: string;
	step: number;
	onChange: (value: string) => void;
	/** 離開欄位，代表已經打完 */
	onBlur: () => void;
}

/** 可輸入小數的數字欄；值以字串保存，輸入到一半（例如「10.」）才不會被改寫。 */
export function NumberField({ label, value, step, onChange, onBlur }: NumberFieldProps) {
	const id = useId();
	return (
		<div className="flex min-w-0 flex-col gap-1.5">
			<Label htmlFor={id}>{label}</Label>
			<Input
				id={id}
				type="number"
				inputMode="decimal"
				min={0}
				step={step}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				onBlur={onBlur}
				className="h-11"
			/>
		</div>
	);
}
