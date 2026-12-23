import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { compileGlobals, cssBlock } from "@/tests/helpers/compile-globals";
import { ComparisonTable } from "./ComparisonTable";

describe("比較表的焦點框", () => {
	it("可捲動的比較表焦點框畫在外框內側", async () => {
		const { container } = render(<ComparisonTable headers={["甲"]} rows={[["乙"]]} />);
		const frame = container.firstElementChild;
		const scroller = container.querySelector('[data-slot="table-container"]');

		// 外框以 overflow-hidden 做圓角，畫在外側的焦點框會被裁掉
		expect(frame?.classList).toContain("overflow-hidden");
		expect(scroller?.parentElement).toBe(frame);
		const insetClass = "*:-outline-offset-2";
		expect(frame?.classList).toContain(insetClass);
		expect(cssBlock(await compileGlobals([insetClass]), ".\\*\\:-outline-offset-2")).toContain("outline-offset: calc(2px * -1);");
	});
});
