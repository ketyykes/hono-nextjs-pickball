import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import ts from "typescript";
import { syncStatusMessageKey, type SyncMessageKey, type SyncStatus } from "./sync-status";

describe("syncStatusMessageKey", () => {
	it("syncStatusMessageKey 對需要提示的狀態回傳 sync namespace 的 key，其餘回傳 null", () => {
		const expected: Record<SyncStatus, SyncMessageKey | null> = {
			local: null,
			synced: null,
			saving: null,
			loading: "loading",
			retrying: "retrying",
			conflict: "conflict",
			"load-failed": "loadFailed",
			rejected: "rejected",
		};

		for (const [status, key] of Object.entries(expected)) {
			const actual = syncStatusMessageKey(status as SyncStatus);
			expect(actual, status).toBe(key);
			if (actual !== null) {
				expect(Object.keys(zhTW.sync), `zh-TW 缺 sync.${actual}`).toContain(actual);
				expect(Object.keys(en.sync), `en 缺 sync.${actual}`).toContain(actual);
			}
		}
		expect(Object.keys(expected)).toHaveLength(8);
	});

	// regression guard：變更前的 sync-status.ts 本來就不匯入 next-intl 與翻譯檔，
	// 此 it 守的是之後不得以「匯入翻譯檔取字串」走捷徑。
	it("sync-status 只以型別匯入翻譯檔且不匯入 next-intl", () => {
		const source = readFileSync(resolve(process.cwd(), "lib/sync/sync-status.ts"), "utf-8");
		const sourceFile = ts.createSourceFile("sync-status.ts", source, ts.ScriptTarget.Latest, true);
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
					checkModulePath(node, arg.text, false);
				}
			}
			ts.forEachChild(node, visit);
		};
		visit(sourceFile);

		expect(violations, `違規敘述：${violations.join(" | ")}`).toEqual([]);
	});
});
