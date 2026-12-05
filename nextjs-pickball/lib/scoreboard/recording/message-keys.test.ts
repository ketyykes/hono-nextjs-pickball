import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import ts from "typescript";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { describeScoreCaption } from "./captions";
import { RECORDING_SUPPORT_MESSAGE_KEYS } from "./support";

function playingState(overrides: Partial<ScoreboardState>): ScoreboardState {
	return { ...createInitialState(), status: "playing", ...overrides };
}

describe("錄影的翻譯 key", () => {
	it("字幕描述回傳 recording.caption 的 key 與語言中立的參數", () => {
		const doublesThem = describeScoreCaption(
			playingState({
				mode: "doubles",
				scores: { us: 7, them: 5 },
				servingTeam: "them",
				serverNumber: 2,
			}),
		);
		expect(doublesThem).toEqual([
			{ key: "score", params: { us: 7, them: 5 } },
			{ key: "servingDoubles", params: { team: "them", serverNumber: 2, side: "left" } },
		]);

		const singlesUs = describeScoreCaption(
			playingState({
				mode: "singles",
				scores: { us: 4, them: 3 },
				servingTeam: "us",
				serverNumber: 1,
			}),
		);
		expect(singlesUs[1]).toEqual({ key: "servingSingles", params: { team: "us", side: "right" } });

		const finishedUs = describeScoreCaption(
			playingState({ scores: { us: 11, them: 9 }, status: "finished", winner: "us" }),
		);
		expect(finishedUs[1]).toEqual({ key: "finished", params: { winner: "us" } });

		// winner 為 null 時依比分推得勝方
		const finishedThem = describeScoreCaption(
			playingState({ scores: { us: 9, them: 11 }, status: "finished", winner: null }),
		);
		expect(finishedThem[1]).toEqual({ key: "finished", params: { winner: "them" } });
		const finishedUsInferred = describeScoreCaption(
			playingState({ scores: { us: 11, them: 9 }, status: "finished", winner: null }),
		);
		expect(finishedUsInferred[1]).toEqual({ key: "finished", params: { winner: "us" } });

		const usedKeys = [doublesThem, singlesUs, finishedUs, finishedThem].flatMap((pair) =>
			pair.map((descriptor) => descriptor.key),
		);
		for (const key of usedKeys) {
			expect(Object.keys(zhTW.recording.caption), `zh-TW 缺 recording.caption.${key}`).toContain(key);
			expect(Object.keys(en.recording.caption), `en 缺 recording.caption.${key}`).toContain(key);
		}
	});

	it("每種不支援錄影的原因都對應 recording namespace 的 key", () => {
		expect(RECORDING_SUPPORT_MESSAGE_KEYS).toEqual({
			"insecure-context": "insecureContext",
			"unsupported-browser": "unsupportedBrowser",
		});

		for (const key of Object.values(RECORDING_SUPPORT_MESSAGE_KEYS)) {
			expect(Object.keys(zhTW.recording.support), `zh-TW 缺 recording.support.${key}`).toContain(key);
			expect(Object.keys(en.recording.support), `en 缺 recording.support.${key}`).toContain(key);
		}
	});

	// regression guard：變更前的 captions.ts、support.ts 本來就不匯入 next-intl 與翻譯檔，
	// 此 it 守的是之後不得以「匯入翻譯檔取字串」走捷徑。
	it("錄影的字幕與支援偵測模組只以型別匯入翻譯檔且不匯入 next-intl", () => {
		const files = ["lib/scoreboard/recording/captions.ts", "lib/scoreboard/recording/support.ts"];
		const violations: string[] = [];

		for (const file of files) {
			const source = readFileSync(resolve(process.cwd(), file), "utf-8");
			const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);

			// 逐行比對擋不住多行匯入與 export from，所以改走 AST 檢查每個模組路徑。
			const checkModulePath = (node: ts.Node, modulePath: string, typeOnly: boolean) => {
				const text = `${file}: ${node.getText(sourceFile)}`;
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
		}

		expect(violations, `違規敘述：${violations.join(" | ")}`).toEqual([]);
	});
});
