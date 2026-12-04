/**
 * 只挑出指定的頂層 namespace，避免把全部翻譯序列化進每一頁的 HTML。
 * 淺層挑選即可，namespace 的值原樣沿用。
 */
export function pickMessages<M extends Record<string, unknown>, K extends keyof M>(
	messages: M,
	namespaces: readonly K[],
): Pick<M, K> {
	const picked = {} as Pick<M, K>;
	for (const namespace of namespaces) {
		picked[namespace] = messages[namespace];
	}
	return picked;
}
