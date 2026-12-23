import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { contrastRatio } from "@/lib/matchmaker/colors";
import zh from "@/messages/zh-TW.json";
import { classColor, effectiveBackground } from "@/tests/helpers/theme-colors";
import { MythRow } from "./MythRow";
import { Section } from "./Section";
import { TipCard } from "./TipCard";

const SECTION_TAG = "段落標籤";
const TIP_LABEL = "提醒標籤";

describe("指南小字標籤", () => {
	it("橘色小字標籤對底色至少 4.5:1，色邊維持原色", () => {
		const { container } = render(
			<>
				<Section id="demo" tag={SECTION_TAG} title="標題">
					內文
				</Section>
				<MythRow myth="迷思內容" fact="事實內容" />
				<TipCard label={TIP_LABEL} variant="warn">
					提醒內容
				</TipCard>
			</>,
		);

		for (const text of [SECTION_TAG, zh.guide.common.mythLabel, TIP_LABEL]) {
			const label = screen.getByText(text);
			const color = classColor(label, "text");
			if (color === null) throw new Error(`${text} 沒有自己的文字色`);
			expect(contrastRatio(color, effectiveBackground(label)), text).toBeGreaterThanOrEqual(4.5);
		}
		// 迷思格與提醒卡的左側色邊是裝飾，不跟著加深
		expect(container.querySelectorAll(".border-l-orange-500")).toHaveLength(2);
	});
});
