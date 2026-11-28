// 畫質級距、碼率、時間上限與提示提前量的唯一來源；
// iPhone 實測後若要調整，只改這一處。

export type RecordingQuality = "720p" | "1080p";

export const RECORDING_QUALITIES: readonly RecordingQuality[] = ["720p", "1080p"];

export const DEFAULT_RECORDING_QUALITY: RecordingQuality = "720p";

export interface QualityPreset {
	/** getUserMedia 的理想寬度 */
	width: number;
	/** getUserMedia 的理想高度 */
	height: number;
	videoBitsPerSecond: number;
	/** 單段錄影的時間上限（毫秒） */
	limitMs: number;
}

export const QUALITY_PRESETS: Record<RecordingQuality, QualityPreset> = {
	"720p": {
		width: 1280,
		height: 720,
		videoBitsPerSecond: 2_000_000,
		limitMs: 20 * 60 * 1000,
	},
	"1080p": {
		width: 1920,
		height: 1080,
		videoBitsPerSecond: 4_000_000,
		limitMs: 15 * 60 * 1000,
	},
};

/** 距離上限多久前開始提示「即將自動停止」 */
export const RECORDING_WARN_LEAD_MS = 2 * 60 * 1000;

/** 判定 1080p 的短邊門檻 */
const TIER_1080P_MIN_SHORT_SIDE = 1080;

export function buildCameraConstraints(quality: RecordingQuality): MediaStreamConstraints {
	const preset = QUALITY_PRESETS[quality];
	return {
		video: {
			// 用 ideal 而非 exact：沒有後鏡頭的裝置（桌機）仍要能開啟相機
			facingMode: { ideal: "environment" },
			width: { ideal: preset.width },
			height: { ideal: preset.height },
		},
		audio: true,
	};
}

/**
 * 以實際解析度的短邊判定級距（直向手機的寬高會對調，用長邊會誤判）。
 * 讀不到寬高時沿用所選畫質。
 */
export function resolveQualityTier(
	actual: { width?: number; height?: number } | null,
	selected: RecordingQuality,
): RecordingQuality {
	if (!actual || !actual.width || !actual.height) return selected;
	const shortSide = Math.min(actual.width, actual.height);
	return shortSide >= TIER_1080P_MIN_SHORT_SIDE ? "1080p" : "720p";
}
