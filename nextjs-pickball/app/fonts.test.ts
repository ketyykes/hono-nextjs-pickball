import { describe, expect, it, vi } from "vitest";

// next/font/google 的函式由 Next 在編譯時轉換，單元測試中沒有實作；
// 替身直接回傳載入選項，讓測試檢查選項內容
vi.mock("next/font/google", () => {
	const returnOptions = (options: unknown) => options;
	return {
		Noto_Sans_TC: returnOptions,
		Bebas_Neue: returnOptions,
		Outfit: returnOptions,
	};
});

import { bebasNeue, notoSansTc, outfit } from "./fonts";

describe("字型載入設定", () => {
	it("中文字型以單一可變字重載入", () => {
		expect(notoSansTc).toMatchObject({ weight: "variable" });
	});

	it("三套字型的 CSS 變數名稱、字集與顯示方式不變", () => {
		const shared = { subsets: ["latin"], display: "swap" };
		expect(notoSansTc).toMatchObject({ ...shared, variable: "--font-noto-sans-tc" });
		expect(bebasNeue).toMatchObject({ ...shared, variable: "--font-bebas-neue" });
		expect(outfit).toMatchObject({ ...shared, variable: "--font-outfit" });
	});
});
