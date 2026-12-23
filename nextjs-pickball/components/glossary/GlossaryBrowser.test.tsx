import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { GlossaryBrowser } from "./GlossaryBrowser";

const LABELS = { search: "搜尋", result: "符合的詞：", noResult: "找不到", jump: "選擇分類" };
const GROUPS = [
	{
		id: "shots",
		title: "擊球",
		terms: [
			{ id: "dink", name: "短吊球（丁克）", english: "Dink", text: "輕輕打過網。" },
			{ id: "speed-up", name: "突然加速", english: "Speed-up", text: "丁克對打時打出快球。" },
		],
	},
	{
		id: "court",
		title: "場地",
		terms: [{ id: "kitchen", name: "廚房（非截擊區）", english: "Kitchen (Non-Volley Zone, NVZ)", text: "網前區域。" }],
	},
];

describe("GlossaryBrowser", () => {
	it("依中英文名稱篩選，忽略大小寫、空白與連字號", () => {
		const { container } = render(<GlossaryBrowser groups={GROUPS} labels={LABELS} />);
		const input = screen.getByRole("searchbox", { name: LABELS.search });
		const status = screen.getByRole("status");
		const shown = () => Array.from(container.querySelectorAll("section [id]"), ({ id }) => id);
		const headings = () => screen.queryAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
		const search = (value: string) => fireEvent.change(input, { target: { value } });
		expect(shown()).toEqual(["dink", "speed-up", "kitchen"]);
		expect(status.textContent).toBe("");

		// 解釋裡也提到丁克的「突然加速」不該出現
		for (const [query, ids, titles] of [
			[" DiNk ", ["dink"], ["擊球"]],
			["丁克", ["dink"], ["擊球"]],
			["speedup", ["speed-up"], ["擊球"]],
			["speed up", ["speed-up"], ["擊球"]],
			["nvz", ["kitchen"], ["場地"]],
			["ＮＶＺ", ["kitchen"], ["場地"]],
		] as const) {
			search(query);
			expect(shown(), query).toEqual(ids);
			expect(headings(), query).toEqual(titles);
			expect(status.textContent, query).toBe("符合的詞：1");
			expect(screen.queryByRole("navigation"), query).toBeNull();
		}

		// 複製文字時中英名稱才不會黏在一起
		expect(container.querySelector("dt")?.textContent).toBe("廚房（非截擊區） Kitchen (Non-Volley Zone, NVZ)");

		search("排球");
		expect(shown()).toEqual([]);
		expect(status.textContent).toBe(LABELS.noResult);

		for (const blank of ["", "  "]) {
			search(blank);
			expect(shown()).toEqual(["dink", "speed-up", "kitchen"]);
			expect(status.textContent).toBe("");
			expect(screen.getByRole("navigation", { name: LABELS.jump })).not.toBeNull();
		}
	});

	it("注音組字中不篩選，選好字才篩選", () => {
		const { container } = render(<GlossaryBrowser groups={GROUPS} labels={LABELS} />);
		const input = screen.getByRole<HTMLInputElement>("searchbox", { name: LABELS.search });
		const shown = () => Array.from(container.querySelectorAll("section [id]"), ({ id }) => id);

		fireEvent.compositionStart(input);
		fireEvent.input(input, { target: { value: "ㄉㄧㄥ" }, isComposing: true });
		expect(input.value).toBe("ㄉㄧㄥ");
		expect(shown()).toHaveLength(3);
		expect(screen.getByRole("status").textContent).toBe("");

		fireEvent.input(input, { target: { value: "丁克" }, isComposing: true });
		fireEvent.compositionEnd(input);
		expect(shown()).toEqual(["dink"]);
	});
});
