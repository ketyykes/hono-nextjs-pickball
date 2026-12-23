// app/globals.appearance.test.ts
//
// 全站外觀規則：以 Tailwind 實際編譯 app/globals.css 後檢查產出的樣式表，
// 不比對原始文字，才看得到 dark: 等變體最後編成什麼。
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { compileGlobals, cssBlock } from "@/tests/helpers/compile-globals";

const WORKSPACE_ROOT = process.cwd();
// shadcn 元件內建 dark: 樣式，由自訂變體統一停用，不列入掃描
const SHADCN_DIR = "components/ui/";

function collectComponentFiles(dir: string): string[] {
	return readdirSync(join(WORKSPACE_ROOT, dir), { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => relative(WORKSPACE_ROOT, join(entry.parentPath, entry.name)).split(sep).join("/"))
		.filter((path) => path.endsWith(".tsx") && !path.endsWith(".test.tsx"))
		.filter((path) => !path.startsWith(SHADCN_DIR));
}

describe("全站只有淺色外觀", () => {
	it("dark 樣式只在有 .dark 時生效，不看系統設定", async () => {
		const css = await compileGlobals(["dark:bg-red-950", "dark:hover:bg-input/50"]);

		for (const selector of [".dark\\:bg-red-950", ".dark\\:hover\\:bg-input\\/50"]) {
			expect(cssBlock(css, selector), selector).toContain(":where(.dark, .dark *)");
		}
		expect(css).not.toContain("prefers-color-scheme");
	});

	it("components/ui 以外的元件不使用 dark 樣式", () => {
		const files = ["app", "components"].flatMap(collectComponentFiles);
		expect(files.length).toBeGreaterThan(50);

		const filesWithDark = files.filter((path) =>
			readFileSync(join(WORKSPACE_ROOT, path), "utf-8").includes("dark:"),
		);
		expect(filesWithDark).toEqual([]);
	});
});
