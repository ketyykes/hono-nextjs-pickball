// i18n/hardcodedHan.test.ts
//
// 守門測試：前端原始碼中「會出現在介面上的文字」不得寫死漢字，允許清單內的路徑除外。
// 介面文字指字串常值、樣板字串各段與 JSX 文字（JSX 屬性的字串值也是字串常值）；
// 程式碼註解不是 AST 節點，不列入。判定走法與 app/emojiFree.test.ts 相同，
// 掃描函式刻意在此重寫而不共用，避免動到既有測試檔。
// 路徑以 process.cwd() 為基準（vitest root 即 nextjs-pickball/），repo root 為其上一層。
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import ts from "typescript";
import { HARDCODED_HAN_ALLOWLIST } from "./hardcoded-han-allowlist";

const WORKSPACE_ROOT = process.cwd();
const REPO_ROOT = resolve(WORKSPACE_ROOT, "..");
const WORKSPACE_NAME = relative(REPO_ROOT, WORKSPACE_ROOT);

const SCAN_TARGETS = [
	...["app", "components", "data", "lib", "hooks", "i18n"].map((dir) =>
		join(WORKSPACE_ROOT, dir),
	),
	join(WORKSPACE_ROOT, "middleware.ts"),
	join(REPO_ROOT, "packages", "pickball-core", "src"),
];

const HAN_PATTERN = /\p{Script=Han}/u;

const VALID_REMOVE_IN = [
	"i18n-site-shell",
	"core-error-codes",
	"i18n-scoreboard",
	"i18n-matchmaker-play",
	"i18n-matchmaker-data",
	"i18n-guide-tour",
	"i18n-quiz",
	"i18n-launch",
];

/**
 * 找出原始碼中「介面文字」含漢字的行號（1-based，去重並由小到大排序）。
 * @param source 原始碼內容
 * @param fileName 檔名，副檔名為 .tsx 時才會以 JSX 語法解析
 */
function findHanInUiText(source: string, fileName: string): number[] {
	const scriptKind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
	const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, scriptKind);
	const lineSet = new Set<number>();

	function isUiTextNode(node: ts.Node): boolean {
		return (
			ts.isStringLiteral(node) ||
			ts.isNoSubstitutionTemplateLiteral(node) ||
			ts.isTemplateHead(node) ||
			ts.isTemplateMiddle(node) ||
			ts.isTemplateTail(node) ||
			ts.isJsxText(node)
		);
	}

	function recordHits(node: ts.Node): void {
		// JsxText 的 getStart 會跳過前導空白，直接用 pos；其餘節點用 getStart 避開前導註解
		const start = ts.isJsxText(node) ? node.pos : node.getStart(sourceFile);
		const startLine = sourceFile.getLineAndCharacterOfPosition(start).line + 1;
		const rawLines = source.slice(start, node.end).split("\n");
		let found = false;
		rawLines.forEach((rawLine, offset) => {
			if (HAN_PATTERN.test(rawLine)) {
				lineSet.add(startLine + offset);
				found = true;
			}
		});
		// 原始碼用跳脫序列（如 "\u4e2d"）寫漢字時逐行比對不到，改回報節點起始行
		if (!found && HAN_PATTERN.test((node as ts.LiteralLikeNode).text)) {
			lineSet.add(startLine);
		}
	}

	function visit(node: ts.Node): void {
		if (isUiTextNode(node)) {
			recordHits(node);
		}
		ts.forEachChild(node, visit);
	}

	visit(sourceFile);
	return [...lineSet].sort((a, b) => a - b);
}

function collectSourceFiles(target: string): string[] {
	if (!existsSync(target)) {
		return [];
	}
	if (statSync(target).isFile()) {
		return isScannable(target) ? [target] : [];
	}
	const files: string[] = [];
	for (const entry of readdirSync(target, { withFileTypes: true })) {
		const fullPath = join(target, entry.name);
		if (entry.isDirectory()) {
			files.push(...collectSourceFiles(fullPath));
		} else if (isScannable(fullPath)) {
			files.push(fullPath);
		}
	}
	return files;
}

function isScannable(filePath: string): boolean {
	const name = filePath.split(sep).pop() ?? "";
	const isSource = /\.(ts|tsx)$/.test(name);
	const isDeclaration = name.endsWith(".d.ts");
	const isTest = /\.(test|spec)\./.test(name);
	return isSource && !isDeclaration && !isTest;
}

/** 掃描全部範圍，回傳「repo root 相對路徑（以 / 分隔）」對應含漢字的行號。 */
function scanAll(): { scannedCount: number; hitsByFile: Map<string, number[]> } {
	const hitsByFile = new Map<string, number[]>();
	let scannedCount = 0;
	for (const target of SCAN_TARGETS) {
		for (const file of collectSourceFiles(target)) {
			scannedCount += 1;
			const lines = findHanInUiText(readFileSync(file, "utf-8"), file);
			if (lines.length > 0) {
				hitsByFile.set(relative(REPO_ROOT, file).split(sep).join("/"), lines);
			}
		}
	}
	return { scannedCount, hitsByFile };
}

function covers(allowedPath: string, filePath: string): boolean {
	if (allowedPath.endsWith("/")) {
		return filePath.startsWith(allowedPath);
	}
	return filePath === allowedPath;
}

describe("hardcodedHan 守門", () => {
	it("註解中的漢字不列入", () => {
		const source = [
			"// 單行註解的漢字",
			"/* 區塊註解的漢字 */",
			"const label = \"label\";",
			"f(/* 前導註解的漢字 */ \"abc\");",
			"export const View = () => <div>{/* JSX 註解的漢字 */}text</div>;",
		].join("\n");
		expect(findHanInUiText(source, "fixture.tsx")).toEqual([]);
	});

	it("字串、樣板字串、JSX 文字與 JSX 屬性中的漢字會被找出", () => {
		const source = [
			"const a = \"字串\";",
			"const b = `樣板 ${count} 字串`;",
			"const V = () => <p>文字</p>;",
			"const W = () => <div title=\"屬性\">x</div>;",
			"const e = \"english\";",
			"const m = `a ${x} 中段 ${y} b`;",
			"const t = `${x} 尾段`;",
			"const n = `無插值`;",
		].join("\n");
		expect(findHanInUiText(source, "fixture.tsx")).toEqual([1, 2, 3, 4, 6, 7, 8]);
	});

	it("原始碼中寫死的漢字都在允許清單內", () => {
		const { scannedCount, hitsByFile } = scanAll();
		const uncovered: string[] = [];
		for (const [filePath, lines] of hitsByFile) {
			const isAllowed = HARDCODED_HAN_ALLOWLIST.some((item) => covers(item.path, filePath));
			if (!isAllowed) {
				for (const line of lines) {
					uncovered.push(`${filePath}:${line}`);
				}
			}
		}
		expect(scannedCount).toBeGreaterThan(0);
		expect(WORKSPACE_NAME).toBe("nextjs-pickball");
		expect(uncovered).toEqual([]);
	});

	it("允許清單的每一項都還涵蓋含漢字的原始碼", () => {
		const { hitsByFile } = scanAll();
		const hitFiles = [...hitsByFile.keys()];
		const stale = HARDCODED_HAN_ALLOWLIST.filter(
			(item) => !hitFiles.some((filePath) => covers(item.path, filePath)),
		).map((item) => item.path);
		expect(stale).toEqual([]);
	});

	it("允許清單的路徑不重複且永久項目寫明理由", () => {
		const paths = HARDCODED_HAN_ALLOWLIST.map((item) => item.path);
		expect(new Set(paths).size).toBe(paths.length);
		for (const item of HARDCODED_HAN_ALLOWLIST) {
			expect(item.reason.trim()).not.toBe("");
			if (item.removeIn !== null) {
				expect(VALID_REMOVE_IN).toContain(item.removeIn);
			}
		}
	});
});
