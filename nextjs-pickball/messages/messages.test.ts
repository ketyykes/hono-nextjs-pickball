import { describe, it, expect } from "vitest";
import zhTW from "@/messages/zh-TW.json";
import en from "@/messages/en.json";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { icuArgumentNames } from "@/i18n/icu-arguments";
import { CJK_PATTERN } from "@/tests/cjk";

interface Leaf {
	path: string[];
	value: unknown;
}

/** 走訪翻譯物件，收集每個葉節點的 key 路徑與值；空物件也算葉節點，才會被「非空字串」檢查攔下。 */
function collectLeaves(node: unknown, path: string[] = []): Leaf[] {
	if (typeof node === "object" && node !== null && Object.keys(node).length > 0) {
		return Object.entries(node).flatMap(([key, child]) => collectLeaves(child, [...path, key]));
	}
	return [{ path, value: node }];
}

/** 走訪翻譯物件，收集每一層的 key（含中間節點）與所在路徑。 */
function collectKeyPaths(node: unknown, path: string[] = []): string[][] {
	if (typeof node !== "object" || node === null) {
		return [];
	}
	return Object.entries(node).flatMap(([key, child]) => [[...path, key], ...collectKeyPaths(child, [...path, key])]);
}

function leafMap(messages: unknown): Map<string, unknown> {
	return new Map(collectLeaves(messages).map((leaf) => [leaf.path.join("."), leaf.value]));
}

const KEY_PATTERN = /^[a-z][a-zA-Z0-9]*$/;
const MAX_DEPTH = 3;

describe("翻譯檔", () => {
	it("namespace 與各層 key 皆為 camelCase 且深度不超過 3 層", () => {
		const violations: string[] = [];
		for (const keyPath of collectKeyPaths(zhTW)) {
			const key = keyPath[keyPath.length - 1];
			if (!KEY_PATTERN.test(key)) {
				violations.push(`${keyPath.join(".")}（不是 camelCase）`);
			}
			if (keyPath.length > MAX_DEPTH) {
				violations.push(`${keyPath.join(".")}（深度 ${keyPath.length} 超過 ${MAX_DEPTH}）`);
			}
		}
		expect(violations).toEqual([]);
	});

	it("zh-TW 與 en 的 key 集合完全相同", () => {
		const zhKeys = new Set(leafMap(zhTW).keys());
		const enKeys = new Set(leafMap(en).keys());
		const onlyInZh = [...zhKeys].filter((key) => !enKeys.has(key));
		const onlyInEn = [...enKeys].filter((key) => !zhKeys.has(key));
		expect({ onlyInZh, onlyInEn }).toEqual({ onlyInZh: [], onlyInEn: [] });
	});

	it("每個 key 在兩個語系的 ICU 參數名稱相同", () => {
		const enLeaves = leafMap(en);
		const mismatches: string[] = [];
		for (const [key, zhValue] of leafMap(zhTW)) {
			const enValue = enLeaves.get(key);
			if (typeof zhValue !== "string" || typeof enValue !== "string") {
				continue;
			}
			const zhNames = [...icuArgumentNames(zhValue)].sort();
			const enNames = [...icuArgumentNames(enValue)].sort();
			if (zhNames.join(",") !== enNames.join(",")) {
				mismatches.push(`${key}：zh-TW {${zhNames.join(", ")}} / en {${enNames.join(", ")}}`);
			}
		}
		expect(mismatches).toEqual([]);
	});

	it("en 翻譯不含中日韓字元", () => {
		const hits = collectLeaves(en)
			.filter((leaf) => typeof leaf.value === "string" && CJK_PATTERN.test(leaf.value))
			.map((leaf) => leaf.path.join("."));
		expect(hits).toEqual([]);
	});

	it("每個值都是非空字串且不含 TODO", () => {
		const violations: string[] = [];
		for (const [fileName, messages] of [
			["zh-TW", zhTW],
			["en", en],
		] as const) {
			for (const leaf of collectLeaves(messages)) {
				const location = `${fileName}:${leaf.path.join(".")}`;
				if (typeof leaf.value !== "string" || leaf.value.trim() === "") {
					violations.push(`${location}（不是非空字串）`);
				} else if (leaf.value.includes("TODO")) {
					violations.push(`${location}（含 TODO）`);
				}
			}
		}
		expect(violations).toEqual([]);
	});

	it("client namespace 登記表列出的 namespace 都存在於翻譯檔", () => {
		const missing: string[] = [];
		for (const [scope, namespaces] of Object.entries(CLIENT_NAMESPACES)) {
			for (const namespace of namespaces) {
				if (!(namespace in zhTW) || !(namespace in en)) {
					missing.push(`${scope}:${namespace}`);
				}
			}
		}
		expect(missing).toEqual([]);
	});
});
