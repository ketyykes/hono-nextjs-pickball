import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { compile } from "tailwindcss";

// 路徑以 process.cwd() 為基準，原因見 app/globals.print.test.ts
const GLOBALS_CSS_PATH = join(process.cwd(), "app", "globals.css");
const NODE_MODULES = join(process.cwd(), "node_modules");

// tw-animate-css 的 exports 只有 style 條件，require.resolve 找不到，所以直接組路徑
const STYLESHEET_PATHS: Readonly<Record<string, string>> = {
	tailwindcss: join(NODE_MODULES, "tailwindcss", "index.css"),
	"tw-animate-css": join(NODE_MODULES, "tw-animate-css", "dist", "tw-animate.css"),
};

/** 以 Tailwind 編譯 app/globals.css，回傳含指定 class 的完整樣式表。 */
export async function compileGlobals(candidates: string[]): Promise<string> {
	const compiler = await compile(readFileSync(GLOBALS_CSS_PATH, "utf-8"), {
		base: dirname(GLOBALS_CSS_PATH),
		loadStylesheet: async (id) => {
			const path = STYLESHEET_PATHS[id];
			if (!path) throw new Error(`未知的樣式表 ${id}`);
			return { path, base: dirname(path), content: readFileSync(path, "utf-8") };
		},
	});
	return compiler.build(candidates);
}

function normalize(text: string): string {
	return text.replace(/\s+/g, " ").trim();
}

/** 取出第一個選擇器（或 @keyframes 名稱）完全相同的區塊內容；找不到就拋錯。 */
export function cssBlock(css: string, selector: string): string {
	const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const target = normalize(selector);
	// 選擇器是大括號前、上一個 {、} 或 ; 之後的文字
	for (const match of source.matchAll(/([^{};]+)\{/g)) {
		if (normalize(match[1]) !== target) continue;
		const start = match.index + match[0].length;
		let depth = 1;
		for (let index = start; index < source.length; index += 1) {
			if (source[index] === "{") depth += 1;
			if (source[index] === "}") depth -= 1;
			if (depth === 0) return source.slice(start, index);
		}
		throw new Error(`${selector} 的大括號不成對`);
	}
	throw new Error(`找不到 ${selector}`);
}
