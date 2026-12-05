import { describe, it, expect } from "vitest";

import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";

const TAG_PATTERN = /<\/?([a-zA-Z][\w-]*)>/g;

/** 走訪所有葉節點，回傳 `a.b.c` 形式的 key 與字串值 */
function collectLeaves(node: unknown, path: string[] = [], out = new Map<string, string>()) {
	if (typeof node === "string") {
		out.set(path.join("."), node);
		return out;
	}
	if (node !== null && typeof node === "object") {
		for (const [key, child] of Object.entries(node)) {
			collectLeaves(child, [...path, key], out);
		}
	}
	return out;
}

function tagSet(value: string | undefined): string[] {
	if (value === undefined) return [];
	const names = new Set<string>();
	for (const match of value.matchAll(TAG_PATTERN)) {
		names.add(match[1]);
	}
	return [...names].sort();
}

const zhLeaves = collectLeaves(zhMessages);
const enLeaves = collectLeaves(enMessages);

describe("翻譯檔的 rich text 標籤", () => {
	it("每個 key 在兩個語系使用相同的 rich text 標籤", () => {
		// 只存在於單一語系的 key 由 messages.test.ts 的 key 對稱檢查負責，這裡只比對兩邊都有的 key
		const mismatches: string[] = [];
		for (const [key, zhValue] of zhLeaves) {
			if (!enLeaves.has(key)) continue;
			const zhTags = tagSet(zhValue);
			const enTags = tagSet(enLeaves.get(key));
			if (zhTags.join(",") !== enTags.join(",")) {
				mismatches.push(`${key}：zh-TW {${zhTags.join(", ")}} / en {${enTags.join(", ")}}`);
			}
		}
		expect(mismatches).toEqual([]);

		// 非空轉錨點：本身就帶標籤的 key，不依賴其他 namespace 是否已有含標籤的值
		for (const [locale, leaves] of [
			["zh-TW", zhLeaves],
			["en", enLeaves],
		] as const) {
			expect(leaves.has("home.heroTitle"), `${locale} 缺 home.heroTitle`).toBe(true);
			expect(tagSet(leaves.get("home.heroTitle")), `${locale} 的 home.heroTitle`).toEqual(["accent"]);
		}
	});
});
