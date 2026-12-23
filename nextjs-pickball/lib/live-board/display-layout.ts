export interface DisplayLayout {
	columns: number;
	/** 場地卡的字級；卡片內的尺寸都以 em 計算，跟著它縮放。 */
	fontSize: string;
}

/** 大螢幕模式的場地版面：場地越多，欄數越多、字越小，讓 8 面場地不必捲動就看得完。 */
export function displayLayout(courtCount: number): DisplayLayout {
	if (courtCount <= 1) return { columns: 1, fontSize: "max(16px, min(6vh, 3.6vw))" };
	if (courtCount === 2) return { columns: 2, fontSize: "max(16px, min(5vh, 2.8vw))" };
	if (courtCount <= 4) return { columns: 2, fontSize: "max(16px, min(3.6vh, 2.4vw))" };
	if (courtCount <= 6) return { columns: 3, fontSize: "max(16px, min(3.2vh, 1.9vw))" };
	return { columns: 4, fontSize: "max(16px, min(3vh, 1.7vw))" };
}
