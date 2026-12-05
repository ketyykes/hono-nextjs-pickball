/** 非 React 模組回傳的「翻譯 key＋ICU 參數」；由元件或 hook 以 t(d.key, d.params) 翻譯 */
export interface MessageDescriptor<K extends string = string> {
	/** 相對於呼叫端 useTranslations(namespace) 的 key，例如 recording.caption 底下的 "score" */
	readonly key: K;
	/** ICU 參數；只放語言中立的值（列舉字串、數字），不放已翻譯的文字。不需要參數時省略 */
	readonly params?: Readonly<Record<string, string | number>>;
}
