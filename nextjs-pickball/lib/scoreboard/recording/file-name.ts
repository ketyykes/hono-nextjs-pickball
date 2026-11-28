function pad2(value: number): string {
	return String(value).padStart(2, "0");
}

/** `pickleball-{YYYYMMDD}-{HHmm}`，取本地時間；影片與字幕共用，不含副檔名。 */
export function buildRecordingBaseName(date: Date): string {
	const day = `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
	const time = `${pad2(date.getHours())}${pad2(date.getMinutes())}`;
	return `pickleball-${day}-${time}`;
}
