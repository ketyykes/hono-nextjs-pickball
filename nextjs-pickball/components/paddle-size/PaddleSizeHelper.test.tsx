import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { GripSizeHelper } from "./GripSizeHelper";
import { WeightConverter } from "./WeightConverter";

const text = zh.paddleSize;
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const result = () => screen.getByRole("status").textContent;

describe("握把與重量換算元件", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("輸入手掌長度後給出尺寸，介於兩者之間時說明選小的", () => {
		render(<GripSizeHelper />);
		expect(result()).toBe("");
		type(text.handLength, "10.8");
		expect(result()).toBe("選 4.25 吋（10.8 公分）");
		type(text.handLength, "11");
		expect(result()).toBe(`選 4.25 吋（10.8 公分）${text.gripBetween}`);
		type(text.handLength, "9");
		expect(result()).toBe(`選 4 吋（10.2 公分）${text.gripSmallest}`);
		// 打到一半的「1」還不知道對不對，離開欄位才提醒；太大則一定是錯的
		type(text.handLength, "1");
		expect(result()).toBe("");
		fireEvent.blur(field(text.handLength));
		expect(result()).toBe("手掌長度多半在 7 到 15 公分之間，再量一次看看。");
		type(text.handLength, "110");
		expect(result()).toBe("手掌長度多半在 7 到 15 公分之間，再量一次看看。");
		type(text.handLength, "");
		expect(result()).toBe("");
	});

	it("填盎司或公克其中一格，另一格跟著換算並說明輕重", () => {
		render(<WeightConverter />);
		type(text.ounces, "8");
		expect(field(text.grams).value).toBe("227");
		expect(result()).toBe(text.medium);
		type(text.grams, "250");
		expect(field(text.ounces).value).toBe("8.8");
		// 正在輸入的那一格保留原樣，不被換算結果蓋掉
		expect(field(text.grams).value).toBe("250");
		expect(result()).toBe(text.heavy);
		type(text.grams, "2");
		expect(result()).toBe("");
		fireEvent.blur(field(text.grams));
		expect(result()).toBe("球拍多半在 140 到 400 公克之間，再確認一下數字。");
		type(text.grams, "");
		expect(field(text.ounces).value).toBe("");
		expect(result()).toBe("");
	});

	it("英文語系沒有中文", () => {
		setTestLocale("en");
		const { container } = render(
			<>
				<GripSizeHelper />
				<WeightConverter />
			</>,
		);
		type(en.paddleSize.handLength, "11.4");
		type(en.paddleSize.ounces, "7");
		expect(container.textContent).toContain("Get a 4.5-inch grip (11.4 cm)");
		expect(container.textContent).toContain(en.paddleSize.light);
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
