import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import ts from "typescript";

describe("roll-call 的翻譯檔匯入", () => {
	// regression guard：變更前的 roll-call.ts 本來就只以型別匯入翻譯檔、不匯入 next-intl，
	// 此 it 守的是之後不得以「匯入翻譯檔取字串」走捷徑，不是紅燈。
	it("roll-call 只以型別匯入翻譯檔且不匯入 next-intl", () => {
		const source = readFileSync(resolve(process.cwd(), "lib/matchmaker/roll-call.ts"), "utf-8");
		const sourceFile = ts.createSourceFile("roll-call.ts", source, ts.ScriptTarget.Latest, true);
		const violations: string[] = [];

		// 逐行比對擋不住多行匯入與 export from，所以改走 AST 檢查每個模組路徑。
		const checkModulePath = (node: ts.Node, modulePath: string, typeOnly: boolean) => {
			const text = node.getText(sourceFile);
			if (modulePath.startsWith("next-intl")) {
				violations.push(text);
			} else if (modulePath.includes("messages/") && !typeOnly) {
				violations.push(text);
			}
		};

		const visit = (node: ts.Node) => {
			if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
				checkModulePath(node, node.moduleSpecifier.text, node.importClause?.isTypeOnly === true);
			} else if (
				ts.isExportDeclaration(node) &&
				node.moduleSpecifier &&
				ts.isStringLiteral(node.moduleSpecifier)
			) {
				// export 一律不算型別匯入的替代，指向 messages/ 就是違規
				checkModulePath(node, node.moduleSpecifier.text, false);
			} else if (
				ts.isCallExpression(node) &&
				node.expression.kind === ts.SyntaxKind.ImportKeyword
			) {
				const [arg] = node.arguments;
				if (arg && ts.isStringLiteralLike(arg)) {
					checkModulePath(arg, arg.text, false);
				}
			}
			ts.forEachChild(node, visit);
		};
		visit(sourceFile);

		expect(violations, `違規敘述：${violations.join(" | ")}`).toEqual([]);
	});
});
