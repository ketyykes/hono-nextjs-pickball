import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import ts from "typescript";
import { CJK_PATTERN } from "@/tests/cjk";
import { skillLevels } from "./skillLevels";
import { skillLevelsEn } from "./skillLevels.en";

describe("skillLevelsEn", () => {
	it("英文實力分級與中文版筆數相同且逐筆 level 一致", () => {
		expect(skillLevels).toHaveLength(10);
		expect(skillLevelsEn).toHaveLength(skillLevels.length);
		expect(skillLevelsEn.map((skill) => skill.level)).toEqual(
			skillLevels.map((skill) => skill.level),
		);
	});

	it("英文實力分級的名稱與說明皆為非空且不含中日韓字元", () => {
		const violations: string[] = [];

		for (const skill of skillLevelsEn) {
			for (const field of ["name", "description"] as const) {
				const value = skill[field];
				if (value.trim() === "") {
					violations.push(`${skill.level} 的 ${field} 為空`);
				}
				if (CJK_PATTERN.test(value)) {
					violations.push(`${skill.level} 的 ${field} 含中日韓字元`);
				}
			}
		}

		expect(violations, `違規：${violations.join("、")}`).toEqual([]);
	});

	it("英文實力分級只以型別匯入中文模組", () => {
		const relativePath = "data/guide/skillLevels.en.ts";
		// 讀不到檔案會直接丟錯，等同「檔案存在」的斷言
		const source = readFileSync(resolve(process.cwd(), relativePath), "utf-8");
		const sourceFile = ts.createSourceFile(relativePath, source, ts.ScriptTarget.Latest, true);
		const violations: string[] = [];

		// 逐行比對擋不住多行匯入與 export from，所以走 AST 檢查每個宣告。
		// 以路徑樣式比對，連 `@/data/guide/skillLevels` 這類別名匯入也攔得到（skillLevels.en 自身不算）。
		const isChineseModule = (modulePath: string) => /(^|\/)skillLevels(\.ts)?$/.test(modulePath);

		const visit = (node: ts.Node) => {
			if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
				if (isChineseModule(node.moduleSpecifier.text) && node.importClause?.isTypeOnly !== true) {
					violations.push(node.getText(sourceFile));
				}
			} else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
				violations.push(node.getText(sourceFile));
			} else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
				// 動態 import 一律是值匯入
				const [arg] = node.arguments;
				if (arg && ts.isStringLiteralLike(arg) && isChineseModule(arg.text)) {
					violations.push(node.getText(sourceFile));
				}
			}
			ts.forEachChild(node, visit);
		};
		visit(sourceFile);

		expect(violations, `違規敘述：${violations.join(" | ")}`).toEqual([]);
	});
});
