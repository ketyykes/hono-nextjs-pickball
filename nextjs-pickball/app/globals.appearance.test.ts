// app/globals.appearance.test.ts
//
// 全站外觀規則：以 Tailwind 實際編譯 app/globals.css 後檢查產出的樣式表，
// 不比對原始文字，才看得到 dark: 等變體最後編成什麼。
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { contrastRatio } from "@/lib/matchmaker/colors";
import { compileGlobals, cssBlock } from "@/tests/helpers/compile-globals";
import { themeColor } from "@/tests/helpers/theme-colors";

const WORKSPACE_ROOT = process.cwd();
// shadcn 元件內建 dark: 樣式，由自訂變體統一停用，不列入掃描
const SHADCN_DIR = "components/ui/";

// 含 .ts：共用的 class 字串可能放在非元件檔（例如 navItemStyles.ts）
function collectSourceFiles(dir: string): string[] {
	return readdirSync(join(WORKSPACE_ROOT, dir), { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => relative(WORKSPACE_ROOT, join(entry.parentPath, entry.name)).split(sep).join("/"))
		.filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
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
		const files = ["app", "components"].flatMap(collectSourceFiles);
		expect(files.length).toBeGreaterThan(50);

		const filesWithDark = files.filter((path) =>
			readFileSync(join(WORKSPACE_ROOT, path), "utf-8").includes("dark:"),
		);
		expect(filesWithDark).toEqual([]);
	});
});

describe("鍵盤焦點框", () => {
	it("焦點框顏色不透明且對淺色底至少 3:1", async () => {
		const ring = themeColor("ring");
		// lime-50 是計分板發球方面板的底色
		for (const background of ["white", "lime-50"]) {
			expect(contrastRatio(ring, themeColor(background)), background).toBeGreaterThanOrEqual(3);
		}

		const outline = cssBlock(await compileGlobals([]), "*");
		expect(outline).toContain("outline-color: var(--ring);");
		expect(outline).not.toContain("color-mix");
	});

	it("鍵盤焦點的預設外框為 2px 實線", async () => {
		const rule = cssBlock(await compileGlobals([]), ":focus-visible");

		expect(rule).toContain("outline: 2px solid var(--ring);");
		expect(rule).toContain("outline-offset: 2px;");
	});

	it("深色底區塊的焦點框為白色", async () => {
		const css = await compileGlobals(["focus-on-dark"]);

		expect(cssBlock(css, ".focus-on-dark")).toContain("--ring: white;");
	});
});

describe("標題與首屏動畫", () => {
	it("h1 到 h3 的標題平衡斷行", async () => {
		// Tailwind 預設樣式另有 h1～h6 的規則，這裡只取選擇器恰為 h1, h2, h3 的那條
		const rule = cssBlock(await compileGlobals([]), "h1, h2, h3");

		expect(rule).toContain("text-wrap: balance;");
	});

	it("向下箭頭的動畫只移動垂直位置", async () => {
		// 水平置中由元素的 -translate-x-1/2 負責，動畫再位移一次就會偏左
		const keyframes = cssBlock(await compileGlobals(["animate-bounce-down"]), "@keyframes bounceDown");

		expect(keyframes).toContain("translateY(10px)");
		expect(keyframes).not.toContain("translateX");
		expect(keyframes).not.toContain("%)");
	});
});
