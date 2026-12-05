// 對戰分配綁定計分板時，名單查無此人的球員會以這個佔位值寫進計分板槽。
// 它已存在使用者的 LocalStorage 與雲端計分板槽，所以維持為儲存值、不遷移；
// 顯示時才由元件依語系翻譯（辨識用 isMissingPlayerName）。

export const MISSING_PLAYER_NAME = "已離開名單";

/** 該名稱是否為「查無此人」的佔位值；顯示端據此改用當前語系的文字。 */
export function isMissingPlayerName(name: string): boolean {
	return name === MISSING_PLAYER_NAME;
}
