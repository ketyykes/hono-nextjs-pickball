import { useEffect, useRef, useSyncExternalStore } from "react";

interface ScoreVoiceOptions {
	enabled: boolean;
	text: string;
	/** 語音的語言，例如 zh-TW */
	lang: string;
	/** 每一球都不同的值；文字相同時（單打換發而同分）也要再念一次 */
	rallyKey: string;
}

/** 停掉舊的之後隔多久再念新的；有些瀏覽器在 cancel 之後立刻 speak 會漏掉那一句 */
const RESTART_DELAY_MS = 100;

const subscribe = () => () => {};

/** 停掉還沒念完或排隊中的內容，回傳是否真的有東西要停。 */
function stopSpeaking(): boolean {
	const { speechSynthesis } = window;
	if (!speechSynthesis.speaking && !speechSynthesis.pending) return false;
	speechSynthesis.cancel();
	return true;
}

/** 開啟時把比分念出來，並回傳瀏覽器是否支援。伺服器端一律視為不支援，載入後才更新。 */
export function useScoreVoice({ enabled, text, lang, rallyKey }: ScoreVoiceOptions): boolean {
	const isSupported = useSyncExternalStore(
		subscribe,
		() => typeof window.speechSynthesis === "object",
		() => false,
	);
	const isActive = enabled && isSupported;
	/** 停掉舊的之後，新的還沒念出來 */
	const isRestartingRef = useRef(false);

	// 由點擊引發的 effect 會在該次點擊內執行，符合 iOS 第一次出聲必須來自使用者操作的限制，
	// 所以沒有舊內容要停時必須立刻發聲，不能一律延後
	useEffect(() => {
		if (!isActive) return;
		const utterance = new SpeechSynthesisUtterance(text);
		utterance.lang = lang;
		const hasStopped = stopSpeaking();
		if (!hasStopped && !isRestartingRef.current) {
			window.speechSynthesis.speak(utterance);
			return;
		}
		isRestartingRef.current = true;
		const timer = setTimeout(() => {
			isRestartingRef.current = false;
			window.speechSynthesis.speak(utterance);
		}, RESTART_DELAY_MS);
		return () => clearTimeout(timer);
	}, [isActive, text, lang, rallyKey]);

	// 關閉、離開或畫面被提示取代時停止
	useEffect(() => {
		if (!isActive) return;
		return () => {
			isRestartingRef.current = false;
			stopSpeaking();
		};
	}, [isActive]);

	return isSupported;
}
