/** 分享碼的亂數長度（bytes）；編碼後為 43 字元的 base64url，共 256 bits。 */
const TOKEN_BYTES = 32;

function toBase64Url(bytes: Uint8Array): string {
	let binary = "";
	for (const byte of bytes) {
		binary += String.fromCharCode(byte);
	}
	return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** 以密碼學安全亂數產生分享碼；不可改用 Math.random，否則分享碼可被預測。 */
export function generateShareToken(): string {
	return toBase64Url(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)));
}

/** 分享碼的 SHA-256 小寫十六進位；資料庫只存這個值，查詢以它對 unique 索引做等值比對。 */
export async function hashShareToken(token: string): Promise<string> {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
