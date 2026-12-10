import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, it, expect } from "vitest";
import ts from "typescript";

const SCAN_DIRS = ["components/guide", "components/tour"];
const GUIDE_DATA_PREFIX = "data/guide/";

/** Windows 的 node:path 以 \ 分隔，比對與前綴判定一律用 / */
function toPosixPath(filePath: string): string {
	return filePath.split(sep).join("/");
}

/** 遞迴列出目錄下的 .ts／.tsx 檔，排除測試檔 */
function listSourceFiles(directory: string): string[] {
	const result: string[] = [];
	for (const entry of readdirSync(resolve(process.cwd(), directory), { withFileTypes: true })) {
		const relativePath = toPosixPath(join(directory, entry.name));
		if (entry.isDirectory()) {
			result.push(...listSourceFiles(relativePath));
		} else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
			result.push(relativePath);
		}
	}
	return result;
}

/** 走訪 directive prologue（檔首連續的字串敘述），其中有 "use client" 即為 client 檔 */
function isClientFile(sourceFile: ts.SourceFile): boolean {
	for (const statement of sourceFile.statements) {
		if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) {
			return false;
		}
		if (statement.expression.text === "use client") {
			return true;
		}
	}
	return false;
}

/** 把匯入來源換算成相對於 nextjs-pickball/ 的路徑；@/ 別名與相對路徑都涵蓋 */
function toProjectPath(fromFile: string, specifier: string): string | null {
	if (specifier.startsWith("@/")) {
		return specifier.slice(2);
	}
	if (specifier.startsWith(".")) {
		return toPosixPath(relative(process.cwd(), resolve(dirname(resolve(process.cwd(), fromFile)), specifier)));
	}
	return null;
}

/** 以值匯入（或值再匯出、動態匯入）指南資料模組的來源清單；整句 import type 不計 */
function findGuideDataValueImports(filePath: string, sourceFile: ts.SourceFile): string[] {
	const found: string[] = [];

	function record(specifier: string) {
		const projectPath = toProjectPath(filePath, specifier);
		if (projectPath !== null && projectPath.startsWith(GUIDE_DATA_PREFIX)) {
			found.push(specifier);
		}
	}

	function visit(node: ts.Node) {
		if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
			const clause = node.importClause;
			// 只有整句 import type 會被抹除；import { type X } 在 verbatimModuleSyntax 下仍輸出副作用匯入
			if (clause?.isTypeOnly !== true) {
				record(node.moduleSpecifier.text);
			}
		} else if (
			ts.isExportDeclaration(node) &&
			node.moduleSpecifier !== undefined &&
			ts.isStringLiteral(node.moduleSpecifier) &&
			!node.isTypeOnly
		) {
			record(node.moduleSpecifier.text);
		} else if (
			ts.isCallExpression(node) &&
			node.expression.kind === ts.SyntaxKind.ImportKeyword &&
			node.arguments.length > 0 &&
			ts.isStringLiteral(node.arguments[0])
		) {
			record(node.arguments[0].text);
		}
		ts.forEachChild(node, visit);
	}

	visit(sourceFile);
	return found;
}

describe("client 元件的指南資料匯入", () => {
	it("client 元件不匯入指南資料模組（目錄列除外）", () => {
		const violations: { file: string; source: string }[] = [];
		let clientFileCount = 0;

		for (const filePath of SCAN_DIRS.flatMap(listSourceFiles)) {
			const source = readFileSync(resolve(process.cwd(), filePath), "utf-8");
			const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true);
			if (!isClientFile(sourceFile)) {
				continue;
			}
			clientFileCount += 1;
			for (const specifier of findGuideDataValueImports(filePath, sourceFile)) {
				violations.push({ file: filePath, source: specifier });
			}
		}

		// 非空轉：沒掃到足夠的 client 檔，代表掃描範圍或 "use client" 判定壞了
		expect(clientFileCount).toBeGreaterThanOrEqual(10);

		// 唯一例外：目錄列兩語系的標籤都由它自己匯入
		const sorted = [...violations].sort((a, b) => a.source.localeCompare(b.source));
		expect(sorted).toEqual([
			{ file: "components/guide/TocBar.tsx", source: "@/data/guide/tocItems" },
			{ file: "components/guide/TocBar.tsx", source: "@/data/guide/tocItems.en" },
		]);
	});
});
