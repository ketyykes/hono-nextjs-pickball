import { useEffect, useSyncExternalStore } from "react";

interface ScoreVoiceOptions {
	enabled: boolean;
	text: string;
	/** 語音的語言，例如 zh-TW */
	lang: string;
	/** 每一球都不同的值；文字相同時（單打換發而同分）也要再念一次 */
	rallyKey: string;
}

const subscribe = () => () => {};

/** 開啟時把比分念出來，並回傳瀏覽器是否支援。伺服器端一律視為不支援，載入後才更新。 */
export function useScoreVoice({ enabled, text, lang, rallyKey }: ScoreVoiceOptions): boolean {
	const isSupported = useSyncExternalStore(
		subscribe,
		() => typeof window.speechSynthesis === "object",
		() => false,
	);

	// 由點擊引發的 effect 會在該次點擊內執行，符合 iOS 第一次出聲必須來自使用者操作的限制
	useEffect(() => {
		if (!enabled || !isSupported) return;
		const utterance = new SpeechSynthesisUtterance(text);
		utterance.lang = lang;
		window.speechSynthesis.speak(utterance);
		// 下一球、關閉或離開時，還沒念完的舊比分就不必再念。
		// 沒在念時不呼叫：有些瀏覽器在 cancel 之後立刻 speak 會漏掉那一句
		return () => {
			if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
		};
	}, [enabled, isSupported, text, lang, rallyKey]);

	return isSupported;
}
