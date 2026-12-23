import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import ts from "typescript";

const ROOT = process.cwd();
const QUIZ_COMPONENTS_DIR = join(ROOT, "components/quiz");
const BANK_DIR = "data/quiz";

// 受檢檔：hook、兩個 client wrapper，以及 components/quiz/ 與 lib/quiz/ 下所有非測試檔。
// 以目錄走訪取得，日後新增元件自動納入。
function collectComponentFiles(dir: string): string[] {
	const files: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const full = join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...collectComponentFiles(full));
		} else if (/\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name)) {
			files.push(full);
		}
	}
	return files;
}

function inspectedFiles(): string[] {
	return [
		join(ROOT, "hooks/useQuiz.ts"),
		join(ROOT, "app/[locale]/quiz/QuizClient.tsx"),
		join(ROOT, "app/[locale]/quiz/daily/DailyQuizClient.tsx"),
		...collectComponentFiles(join(ROOT, "lib/quiz")),
		...collectComponentFiles(QUIZ_COMPONENTS_DIR),
	];
}

// 把 "@/…" 與相對路徑都解析成相對專案根目錄的路徑，才抓得到 "../../data/quiz/x" 這類寫法。
function resolvesIntoBank(filePath: string, modulePath: string): boolean {
	let target: string;
	if (modulePath.startsWith("@/")) {
		target = modulePath.slice(2);
	} else if (modulePath.startsWith(".")) {
		target = relative(ROOT, resolve(dirname(filePath), modulePath));
	} else {
		return false;
	}
	const normalized = target.split("\\").join("/");
	return normalized === BANK_DIR || normalized.startsWith(`${BANK_DIR}/`);
}

function isTypeOnlyImport(node: ts.ImportDeclaration): boolean {
	// 只認整句 import type：import { type X } 在 verbatimModuleSyntax 下仍輸出 import {} from "…"，模組照樣被載入
	// （與 components/guide/client-data-imports.test.ts 的判定一致）
	return node.importClause?.isTypeOnly === true;
}

// 回傳以值（含 export … from、動態 import）指向題庫目錄的敘述
function findBankValueImports(files: string[]): string[] {
	const violations: string[] = [];

	for (const filePath of files) {
		const source = readFileSync(filePath, "utf-8");
		const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true);
		const displayName = relative(ROOT, filePath);

		const visit = (node: ts.Node) => {
			if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
				if (resolvesIntoBank(filePath, node.moduleSpecifier.text) && !isTypeOnlyImport(node)) {
					violations.push(`${displayName}: ${node.getText(sourceFile)}`);
				}
			} else if (
				ts.isExportDeclaration(node) &&
				node.moduleSpecifier &&
				ts.isStringLiteral(node.moduleSpecifier)
			) {
				// export … from 不算型別匯入的替代，指向題庫就是違規
				if (resolvesIntoBank(filePath, node.moduleSpecifier.text)) {
					violations.push(`${displayName}: ${node.getText(sourceFile)}`);
				}
			} else if (
				ts.isCallExpression(node) &&
				node.expression.kind === ts.SyntaxKind.ImportKeyword
			) {
				const [arg] = node.arguments;
				if (arg && ts.isStringLiteralLike(arg) && resolvesIntoBank(filePath, arg.text)) {
					violations.push(`${displayName}: ${node.getText(sourceFile)}`);
				}
			}
			ts.forEachChild(node, visit);
		};
		visit(sourceFile);
	}

	return violations;
}

describe("client 端測驗模組的題庫匯入", () => {
	it("client 端的測驗模組只以型別匯入題庫模組", () => {
		const files = inspectedFiles();
		expect(files.length).toBeGreaterThan(0);
		expect(files).toEqual(
			expect.arrayContaining([
				join(ROOT, "lib/quiz/daily/challenge.ts"),
				join(ROOT, "app/[locale]/quiz/daily/DailyQuizClient.tsx"),
			]),
		);
		const violations = findBankValueImports(files);
		expect(violations, `違規敘述：\n${violations.join("\n")}`).toEqual([]);
	});

	// spec「題庫依語系分為資料模組」：英文題庫只取中文題庫的型別，不得以值匯入（否則兩份題庫綁在一起載入）
	it("英文題庫只以型別匯入中文題庫", () => {
		const violations = findBankValueImports([join(ROOT, "data/quiz/questions.en.ts")]);
		expect(violations, `違規敘述：\n${violations.join("\n")}`).toEqual([]);
	});
});
