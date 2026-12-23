import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import ts from "typescript";
import { CJK_PATTERN } from "@/tests/cjk";
import { tocItems } from "./tocItems";
import { courtComparisonHeaders, courtComparisonRows } from "./courtComparison";
import { kitchenMyths } from "./kitchenMyths";
import { paddleMaterialsHeaders, paddleMaterials } from "./paddleMaterials";
import { paddleWeightsHeaders, paddleWeights } from "./paddleWeights";
import { brands } from "./brands";
import { twMarketHeaders, twMarketPrices } from "./twMarketPrices";
import { shotTerms } from "./shotTerms";
import { playHabits } from "./playHabits";
import * as tocItemsEnModule from "./tocItems.en";
import * as courtComparisonEnModule from "./courtComparison.en";
import * as kitchenMythsEnModule from "./kitchenMyths.en";
import * as paddleMaterialsEnModule from "./paddleMaterials.en";
import * as paddleWeightsEnModule from "./paddleWeights.en";
import * as brandsEnModule from "./brands.en";
import * as twMarketPricesEnModule from "./twMarketPrices.en";
import * as shotTermsEnModule from "./shotTerms.en";
import * as playHabitsEnModule from "./playHabits.en";

const { tocItemsEn } = tocItemsEnModule;
const { courtComparisonHeadersEn, courtComparisonRowsEn } = courtComparisonEnModule;
const { kitchenMythsEn } = kitchenMythsEnModule;
const { paddleMaterialsHeadersEn, paddleMaterialsEn } = paddleMaterialsEnModule;
const { paddleWeightsHeadersEn, paddleWeightsEn } = paddleWeightsEnModule;
const { brandsEn } = brandsEnModule;
const { twMarketHeadersEn, twMarketPricesEn } = twMarketPricesEnModule;
const { shotTermsEn } = shotTermsEnModule;
const { playHabitsEn } = playHabitsEnModule;

// 9 個英文模組與其中文模組的檔名（不含副檔名）；模組檔名即資料模組名稱
const EN_MODULES = [
	{ name: "tocItems", exports: tocItemsEnModule },
	{ name: "courtComparison", exports: courtComparisonEnModule },
	{ name: "kitchenMyths", exports: kitchenMythsEnModule },
	{ name: "paddleMaterials", exports: paddleMaterialsEnModule },
	{ name: "paddleWeights", exports: paddleWeightsEnModule },
	{ name: "brands", exports: brandsEnModule },
	{ name: "twMarketPrices", exports: twMarketPricesEnModule },
	{ name: "shotTerms", exports: shotTermsEnModule },
	{ name: "playHabits", exports: playHabitsEnModule },
] as const;

/** 遞迴走訪值內所有字串，回傳「路徑與字串」的清單 */
function collectStrings(value: unknown, path: string, out: { path: string; text: string }[]) {
	if (typeof value === "string") {
		out.push({ path, text: value });
	} else if (Array.isArray(value)) {
		value.forEach((item, index) => collectStrings(item, `${path}[${index}]`, out));
	} else if (value !== null && typeof value === "object") {
		for (const [key, child] of Object.entries(value)) {
			collectStrings(child, `${path}.${key}`, out);
		}
	}
}

function collectAllEnStrings() {
	const out: { path: string; text: string }[] = [];
	for (const { name, exports } of EN_MODULES) {
		for (const [exportName, value] of Object.entries(exports)) {
			collectStrings(value, `${name}.en.ts ${exportName}`, out);
		}
	}
	return out;
}

// 廚房迷思逐筆的特徵片段，依中文版順序：迷思寫錯誤說法、事實寫正確規則，兩者不可對調
const EXPECTED_KITCHEN_MYTH_HINTS = [
	{ myth: "never step into", fact: "enter it any time" },
	{ myth: "must bounce in the Kitchen", fact: "whether or not the ball has bounced" },
	{ myth: "can't reach over", fact: "as long as neither you nor anything you wear or carry touches it" },
	{ myth: "no longer counts", fact: "can still be called" },
] as const;

// 好習慣「該做」逐條的特徵片段，依中文版順序
const EXPECTED_DO_HINTS = [
	"Kitchen line early",
	"soft dinks",
	"not your wrist",
	"front of your chest",
	"consistency",
	"weaker side",
	"half-crouched",
	"serves and returns deep",
	"feet in position first",
	"volley rules",
] as const;

// 好習慣「不該做」逐條的特徵片段，依中文版順序
const EXPECTED_DONT_HINTS = [
	"pop the ball up for your opponents",
	"linger at the baseline",
	"rely on power alone",
	"back up and defend",
	"partner's space",
	"too far from your body",
	"opponent's strengths",
	"stand upright",
	"footwork and positioning",
	"contact point fall behind",
] as const;

describe("英文指南資料模組", () => {
	it("英文資料模組與中文版的筆數、順序與識別欄位一致", () => {
		const violations: string[] = [];

		const checkLength = (module: string, zhLength: number, enLength: number) => {
			if (zhLength !== enLength) {
				violations.push(`${module}：筆數 zh-TW ${zhLength} / en ${enLength}`);
			}
		};
		const checkField = (module: string, index: number, field: string, zh: unknown, en: unknown) => {
			if (zh !== en) {
				violations.push(
					`${module}[${index}].${field}：zh-TW ${JSON.stringify(zh)} / en ${JSON.stringify(en)}`,
				);
			}
		};

		// 第 i 條須含第 i 個特徵片段，且該片段只出現在這一條：任兩條對調或錯位都會抓到
		const checkUniqueHints = (module: string, texts: readonly string[], hints: readonly string[]) => {
			checkLength(`${module}（特徵片段）`, hints.length, texts.length);
			hints.forEach((hint, index) => {
				const matchedIndexes = texts.flatMap((text, textIndex) => (text.includes(hint) ? [textIndex] : []));
				if (matchedIndexes.length !== 1 || matchedIndexes[0] !== index) {
					violations.push(
						`${module}[${index}]：特徵片段 ${JSON.stringify(hint)} 應只出現在第 ${index} 條，實際出現在 ${JSON.stringify(matchedIndexes)}`,
					);
				}
			});
		};

		// tocItems：id
		checkLength("tocItems", tocItems.length, tocItemsEn.length);
		tocItems.forEach((zh, index) => checkField("tocItems", index, "id", zh.id, tocItemsEn[index]?.id));

		// courtComparison：表頭欄數、values
		checkLength("courtComparisonHeaders", courtComparisonHeaders.length, courtComparisonHeadersEn.length);
		checkLength("courtComparisonRows", courtComparisonRows.length, courtComparisonRowsEn.length);
		courtComparisonRows.forEach((zh, index) => {
			const enValues = courtComparisonRowsEn[index]?.values;
			const isSame =
				enValues !== undefined &&
				zh.values.length === enValues.length &&
				zh.values.every((value, valueIndex) => value === enValues[valueIndex]);
			if (!isSame) {
				violations.push(
					`courtComparisonRows[${index}].values：zh-TW ${JSON.stringify(zh.values)} / en ${JSON.stringify(enValues)}`,
				);
			}
		});

		// kitchenMyths：筆數；每筆迷思與事實皆非空白且兩者不同，防空字串與複製貼上。
		// （不以字數長短比較：合法的措辭修訂會讓長短關係改變而誤報）
		checkLength("kitchenMyths", kitchenMyths.length, kitchenMythsEn.length);
		kitchenMythsEn.forEach((en, index) => {
			if (en.myth.trim() === "" || en.fact.trim() === "") {
				violations.push(`kitchenMyths[${index}]：myth 或 fact 為空白`);
			}
			if (en.myth === en.fact) {
				violations.push(`kitchenMyths[${index}]：myth 與 fact 相同（${JSON.stringify(en.myth)}）`);
			}
		});
		// 迷思與事實對調、整筆對調：每筆的迷思與事實各有一個只屬於自己的特徵片段
		// 攤平成「迷思 0、事實 0、迷思 1、事實 1…」，違規訊息的索引為攤平後的位置（偶數為迷思、奇數為事實）
		checkUniqueHints(
			"kitchenMyths（攤平）",
			kitchenMythsEn.flatMap((pair) => [pair.myth, pair.fact]),
			EXPECTED_KITCHEN_MYTH_HINTS.flatMap((hint) => [hint.myth, hint.fact]),
		);

		// paddleMaterials：表頭欄數、weight、priceStars、recommended
		checkLength("paddleMaterialsHeaders", paddleMaterialsHeaders.length, paddleMaterialsHeadersEn.length);
		checkLength("paddleMaterials", paddleMaterials.length, paddleMaterialsEn.length);
		paddleMaterials.forEach((zh, index) => {
			const en = paddleMaterialsEn[index];
			checkField("paddleMaterials", index, "weight", zh.weight, en?.weight);
			checkField("paddleMaterials", index, "priceStars", zh.priceStars, en?.priceStars);
			checkField("paddleMaterials", index, "recommended", zh.recommended, en?.recommended);
		});

		// paddleWeights：表頭欄數、range、recommended
		checkLength("paddleWeightsHeaders", paddleWeightsHeaders.length, paddleWeightsHeadersEn.length);
		checkLength("paddleWeights", paddleWeights.length, paddleWeightsEn.length);
		paddleWeights.forEach((zh, index) => {
			const en = paddleWeightsEn[index];
			checkField("paddleWeights", index, "range", zh.range, en?.range);
			checkField("paddleWeights", index, "recommended", zh.recommended, en?.recommended);
		});

		// brands：priceStars、英文品牌名為中文品牌名的前綴
		checkLength("brands", brands.length, brandsEn.length);
		brands.forEach((zh, index) => {
			const en = brandsEn[index];
			checkField("brands", index, "priceStars", zh.priceStars, en?.priceStars);
			if (en === undefined || en.name === "" || !zh.name.startsWith(en.name)) {
				violations.push(
					`brands[${index}].name：英文 ${JSON.stringify(en?.name)} 不是中文 ${JSON.stringify(zh.name)} 的前綴`,
				);
			}
		});

		// twMarketPrices：表頭欄數、priceStars、recommended
		checkLength("twMarketHeaders", twMarketHeaders.length, twMarketHeadersEn.length);
		checkLength("twMarketPrices", twMarketPrices.length, twMarketPricesEn.length);
		twMarketPrices.forEach((zh, index) => {
			const en = twMarketPricesEn[index];
			checkField("twMarketPrices", index, "priceStars", zh.priceStars, en?.priceStars);
			checkField("twMarketPrices", index, "recommended", zh.recommended, en?.recommended);
		});

		// shotTerms：英文名
		checkLength("shotTerms", shotTerms.length, shotTermsEn.length);
		shotTerms.forEach((zh, index) =>
			checkField("shotTerms", index, "english", zh.english, shotTermsEn[index]?.english),
		);

		// playHabits：筆數；英文「不該做」每條以 Don't 開頭、「該做」沒有任何一條，抓得到整組對調；
		// 組內兩條對調（與中文版逐條對應錯位）由下方特徵片段抓
		checkUniqueHints("playHabits.dos", playHabitsEn.dos, EXPECTED_DO_HINTS);
		checkUniqueHints("playHabits.donts", playHabitsEn.donts, EXPECTED_DONT_HINTS);
		checkLength("playHabits.dos", playHabits.dos.length, playHabitsEn.dos.length);
		checkLength("playHabits.donts", playHabits.donts.length, playHabitsEn.donts.length);
		playHabitsEn.dos.forEach((text, index) => {
			if (text.startsWith("Don't ")) {
				violations.push(`playHabits.dos[${index}]：「該做」不應以 Don't 開頭（${JSON.stringify(text)}）`);
			}
		});
		playHabitsEn.donts.forEach((text, index) => {
			if (!text.startsWith("Don't ")) {
				violations.push(`playHabits.donts[${index}]：「不該做」應以 Don't 開頭（${JSON.stringify(text)}）`);
			}
		});

		expect(violations, `不一致：\n${violations.join("\n")}`).toEqual([]);
	});

	it("英文資料模組只以型別匯入中文模組", () => {
		const violations: string[] = [];

		// 目錄裡的英文模組必須與守門清單一致，日後新增 .en.ts 而未納入守門會在這裡轉紅
		const expectedFiles = [...EN_MODULES.map(({ name }) => `${name}.en.ts`), "skillLevels.en.ts"];
		const actualFiles = readdirSync(resolve(process.cwd(), "data/guide")).filter(
			(file) => file.endsWith(".en.ts") && !file.includes(".test."),
		);
		const missingInGuard = actualFiles.filter((file) => !expectedFiles.includes(file));
		const missingOnDisk = expectedFiles.filter((file) => !actualFiles.includes(file));
		expect(
			{ missingInGuard, missingOnDisk },
			`英文模組清單與目錄不一致：未納入守門 ${missingInGuard.join(", ")}；清單內但檔案不存在 ${missingOnDisk.join(", ")}`,
		).toEqual({ missingInGuard: [], missingOnDisk: [] });

		for (const { name } of EN_MODULES) {
			const relativePath = `data/guide/${name}.en.ts`;
			// 讀不到檔案會直接丟錯，等同「檔案存在」的斷言
			const source = readFileSync(resolve(process.cwd(), relativePath), "utf-8");
			const sourceFile = ts.createSourceFile(relativePath, source, ts.ScriptTarget.Latest, true);
			// 以路徑樣式比對，連 `../guide/${name}` 這類別名或繞路的匯入也攔得到（`${name}.en` 自身不算）
			const chineseModulePattern = new RegExp(`(^|/)${name}(\\.ts)?$`);

			const visit = (node: ts.Node) => {
				if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
					const isChineseModule = chineseModulePattern.test(node.moduleSpecifier.text);
					if (isChineseModule && node.importClause?.isTypeOnly !== true) {
						violations.push(`${relativePath}：${node.getText(sourceFile)}`);
					}
				} else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
					// export … from 會把模組值帶進英文模組，一律不允許
					violations.push(`${relativePath}：${node.getText(sourceFile)}`);
				} else if (
					ts.isCallExpression(node) &&
					node.expression.kind === ts.SyntaxKind.ImportKeyword
				) {
					violations.push(`${relativePath}：${node.getText(sourceFile)}`);
				}
				ts.forEachChild(node, visit);
			};
			visit(sourceFile);
		}

		expect(violations, `違規敘述：${violations.join(" | ")}`).toEqual([]);
	});

	it("英文資料模組不含中日韓字元", () => {
		const strings = collectAllEnStrings();
		// 非空轉：確實走訪到字串
		expect(strings.length).toBeGreaterThan(100);

		const violations = strings
			.filter(({ text }) => CJK_PATTERN.test(text))
			.map(({ path, text }) => `${path}：${JSON.stringify(text)}`);

		expect(violations, `含中日韓字元：\n${violations.join("\n")}`).toEqual([]);
	});

	it("英文資料模組的 Kitchen 一律首字大寫", () => {
		const strings = collectAllEnStrings();

		// 只有目錄的 id 是錨點識別字（小寫 kitchen 與中文版相同），不是顯示文字；其他模組的 id 不豁免
		const isTocAnchorId = (path: string) => /^tocItems\.en\.ts tocItemsEn\[\d+\]\.id$/.test(path);
		const violations = strings
			.filter(({ path, text }) => !isTocAnchorId(path) && /\bkitchen\b/.test(text))
			.map(({ path, text }) => `${path}：${JSON.stringify(text)}`);
		expect(violations, `小寫 kitchen：\n${violations.join("\n")}`).toEqual([]);

		// 非空轉：至少有一個字串真的寫了 Kitchen
		expect(strings.some(({ text }) => text.includes("Kitchen"))).toBe(true);
	});
});
