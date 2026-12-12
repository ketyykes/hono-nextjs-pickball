import { encode } from "uqr";

// 容錯等級 M 在手機掃投影畫面時夠用，又不會讓版本（密度）膨脹；
// 靜區 2 格由元件的 viewBox 一併畫出，掃描器需要它來辨識邊界。
const ECC = "M";
const BORDER = 2;

/** 把文字編成 QR code 矩陣（true 為深色格）；元件自行以 SVG 繪製，不經字串注入。 */
export function qrMatrix(text: string): boolean[][] {
	return encode(text, { ecc: ECC, border: BORDER }).data;
}
