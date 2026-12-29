import { useId } from "react";
import { Label } from "@/components/ui/label";

interface SelectFieldProps {
	label: string;
	value: string | number;
	options: readonly { value: string | number; label: string }[];
	onChange: (value: string) => void;
}

/** 帶標籤的原生下拉選單；手機會用系統的選單。 */
export function SelectField({ label, value, options, onChange }: SelectFieldProps) {
	const id = useId();
	return (
		<div className="flex min-w-0 flex-col gap-1.5">
			<Label htmlFor={id}>{label}</Label>
			<select
				id={id}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring md:text-sm"
			>
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
		</div>
	);
}
