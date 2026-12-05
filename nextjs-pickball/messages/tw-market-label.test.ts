import { describe, it, expect } from "vitest";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { paddleMaterialsHeadersEn } from "@/data/guide/paddleMaterials.en";
import { twMarketHeadersEn } from "@/data/guide/twMarketPrices.en";

/** 遞迴走訪翻譯物件，收集每個字串值與其 key 路徑 */
function collectStrings(node: unknown, path: string, out: { path: string; text: string }[]) {
	if (typeof node === "string") {
		out.push({ path, text: node });
	} else if (node !== null && typeof node === "object") {
		for (const [key, child] of Object.entries(node)) {
			collectStrings(child, path === "" ? key : `${path}.${key}`, out);
		}
	}
}

// 幣別符號或代碼後接數字（例如 NT$ 1,000、USD 50）
const CURRENCY_BEFORE_NUMBER = /(NT\$|US\$|\$|NTD|TWD|USD)\s?\d/;
// 數字後接元、塊
const NUMBER_BEFORE_UNIT = /\d[\d,]*\s?(元|塊)/;

describe("台灣價位標示", () => {
	it("英文台灣市場段標題標示 Taiwan 與 NT$，中文標題不變", () => {
		expect(en.guide.twMarket.title).toContain("Taiwan");
		expect(en.guide.twMarket.title).toContain("NT$");
		expect(zhTW.guide.twMarket.title).toBe("台灣購買管道與價位參考");
		// 同一段的價位欄標題與材質表的價位欄標題也要標示台灣，讀者才不會當成國際行情
		expect(twMarketHeadersEn.some((header) => header.includes("Taiwan")), "台灣市場表的價位欄標題").toBe(true);
		expect(paddleMaterialsHeadersEn.some((header) => header.includes("Taiwan")), "材質表的價位欄標題").toBe(true);
	});

	it("翻譯檔不含金額", () => {
		const violations: string[] = [];
		let hasCurrencyLabel = false;

		for (const [locale, messages] of [
			["zh-TW", zhTW],
			["en", en],
		] as const) {
			const strings: { path: string; text: string }[] = [];
			collectStrings(messages, "", strings);
			for (const { path, text } of strings) {
				if (text.includes("NT$")) {
					hasCurrencyLabel = true;
				}
				if (CURRENCY_BEFORE_NUMBER.test(text) || NUMBER_BEFORE_UNIT.test(text)) {
					violations.push(`${locale} ${path}：${text}`);
				}
			}
		}

		expect(violations).toEqual([]);
		// 非空轉：至少要有一個值以 NT$ 標示幣別，否則上面的掃描沒有守住任何事
		expect(hasCurrencyLabel).toBe(true);
	});
});
