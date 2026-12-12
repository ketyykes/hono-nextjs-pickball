// 模擬腳本專用的 Node 解析鉤子：核心套件以無副檔名的相對路徑互相匯入（例：`./allocation`），
// Node 的 ESM 解析器不會自動補 `.ts`，這裡補上後即可直接載入核心原始碼（Node 22 內建型別剝除）。
// 只供 simulation/ 使用，不進產品碼。

export async function resolve(specifier, context, nextResolve) {
	const isRelative = specifier.startsWith("./") || specifier.startsWith("../");
	const hasExtension = /\.[cm]?[jt]s$/.test(specifier);
	if (isRelative && !hasExtension) {
		try {
			return await nextResolve(`${specifier}.ts`, context);
		} catch {
			// 補 .ts 仍找不到時交回預設解析，讓錯誤訊息維持原樣
		}
	}
	return nextResolve(specifier, context);
}
