import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import ts from "typescript";

const LOGIC_MODULES = [
	"lib/matchmaker/section-nav.ts",
	"lib/matchmaker/round-store-failure.ts",
	"hooks/useRoundStore.ts",
	"hooks/useRemoteRoundStore.ts",
];

describe("對戰分配區段的邏輯模組", () => {
	// 這四個模組只能回傳翻譯 key，翻譯交給元件層；
	// 此 it 守的是之後不得以「匯入翻譯檔取字串」或在 hook 內直接翻譯走捷徑。
	it("對戰分配區段的四個邏輯模組只以型別匯入翻譯檔且不匯入 next-intl", () => {
		const violations: string[] = [];

		for (const relativePath of LOGIC_MODULES) {
			// 讀不到檔案會直接丟錯，等同「四檔皆存在」的斷言
			const source = readFileSync(resolve(process.cwd(), relativePath), "utf-8");
			const sourceFile = ts.createSourceFile(relativePath, source, ts.ScriptTarget.Latest, true);

			// 逐行比對擋不住多行匯入與 export from，所以改走 AST 檢查每個模組路徑。
			const checkModulePath = (node: ts.Node, modulePath: string, typeOnly: boolean) => {
				const text = `${relativePath}: ${node.getText(sourceFile)}`;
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
				} else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
					const [arg] = node.arguments;
					if (arg && ts.isStringLiteralLike(arg)) {
						checkModulePath(node, arg.text, false);
					}
				}
				ts.forEachChild(node, visit);
			};
			visit(sourceFile);
		}

		expect(violations, `違規敘述：${violations.join(" | ")}`).toEqual([]);
	});
});
