export interface DisplayLayout {
	columns: number;
	/** 場地卡的字級；卡片內的尺寸都以 em 計算，跟著它縮放。 */
	fontSize: string;
	/** 直放時的欄數與字級：寬度少、高度多，最多兩欄。 */
	portraitColumns: number;
	portraitFontSize: string;
}

/** 大螢幕模式的場地版面：場地越多，欄數越多、字越小，讓 8 面場地不必捲動就看得完。 */
export function displayLayout(courtCount: number): DisplayLayout {
	if (courtCount <= 1) {
		return {
			columns: 1,
			fontSize: "max(16px, min(6vh, 3.6vw))",
			portraitColumns: 1,
			portraitFontSize: "max(16px, min(4.5vh, 6vw))",
		};
	}
	if (courtCount === 2) {
		return {
			columns: 2,
			fontSize: "max(16px, min(5vh, 2.8vw))",
			portraitColumns: 2,
			portraitFontSize: "max(16px, min(4vh, 3vw))",
		};
	}
	if (courtCount <= 4) {
		return {
			columns: 2,
			fontSize: "max(16px, min(3.6vh, 2.4vw))",
			portraitColumns: 2,
			portraitFontSize: "max(16px, min(2.6vh, 3vw))",
		};
	}
	if (courtCount <= 6) {
		return {
			columns: 3,
			fontSize: "max(16px, min(3.2vh, 1.9vw))",
			portraitColumns: 2,
			portraitFontSize: "max(16px, min(2vh, 3vw))",
		};
	}
	return {
		columns: 4,
		fontSize: "max(16px, min(3vh, 1.7vw))",
		portraitColumns: 2,
		portraitFontSize: "max(16px, min(1.5vh, 3vw))",
	};
}
