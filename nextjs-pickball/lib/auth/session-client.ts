// 瀏覽器端的登入狀態與登入／登出請求。
// 對應 hono-pickball 的 GET /api/session 與 better-auth 的 /api/auth/*（皆 same-origin）。
// 四個函式絕不 throw：呼叫端（store、表單）不需要 try/catch。
import { clearSignedInHint, writeSignedInHint } from "./session-hint";

export interface SessionUser {
	id: string;
	email: string;
	name: string;
}

export interface SignInMethods {
	google: boolean;
	emailPassword: boolean;
}

export interface SessionState {
	authEnabled: boolean;
	user: SessionUser | null;
	// 缺省代表 Google 登入上線前的後端（當時 authEnabled 只可能是測試帳號登入），不補預設值。
	signInMethods?: SignInMethods;
}

export type SignInResult =
	| { ok: true }
	| { ok: false; reason: "invalid-credentials" | "unavailable" | "failed" };

function isValidUser(value: unknown): value is SessionUser {
	if (typeof value !== "object" || value === null) return false;
	const user = value as Record<string, unknown>;
	return (
		typeof user.id === "string" &&
		typeof user.email === "string" &&
		typeof user.name === "string"
	);
}

function isValidSignInMethods(value: unknown): value is SignInMethods {
	if (typeof value !== "object" || value === null) return false;
	const methods = value as Record<string, unknown>;
	return (
		typeof methods.google === "boolean" &&
		typeof methods.emailPassword === "boolean"
	);
}

function isValidPayload(value: unknown): value is SessionState {
	if (typeof value !== "object" || value === null) return false;
	const payload = value as Record<string, unknown>;
	return (
		typeof payload.authEnabled === "boolean" &&
		(payload.user === null || isValidUser(payload.user)) &&
		(!("signInMethods" in payload) || isValidSignInMethods(payload.signInMethods))
	);
}

// 回傳 null 代表「這次無法確認登入狀態」（非 200、格式不符、網路錯誤），不等於未登入或未啟用。
// 是否降級為未啟用由 session store 依上次登入提示決定，避免登入者在不知情時改用本機資料。
export async function fetchSession(): Promise<SessionState | null> {
	try {
		// keepalive：hydration 晚於 beforeunload 時（快速整頁換頁），WebKit 會擋下一般 fetch
		// 並輸出 console 錯誤，catch 擋不住；keepalive 請求不受導覽中止。
		const res = await fetch("/api/session", { keepalive: true });
		if (!res.ok) return null;
		const payload: unknown = await res.json();
		if (!isValidPayload(payload)) return null;
		const session: SessionState = {
			authEnabled: payload.authEnabled,
			user: payload.user,
		};
		if (payload.signInMethods !== undefined) {
			session.signInMethods = payload.signInMethods;
		}
		return session;
	} catch {
		return null;
	}
}

export async function signInWithEmail(
	email: string,
	password: string,
): Promise<SignInResult> {
	try {
		const res = await fetch("/api/auth/sign-in/email", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email, password }),
		});
		if (res.status === 200) return { ok: true };
		if (res.status === 401) return { ok: false, reason: "invalid-credentials" };
		if (res.status === 404) return { ok: false, reason: "unavailable" };
		return { ok: false, reason: "failed" };
	} catch {
		return { ok: false, reason: "failed" };
	}
}

export async function signOut(): Promise<boolean> {
	try {
		const res = await fetch("/api/auth/sign-out", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: "{}",
		});
		// 不等之後的 refresh：期間重新整理也不該進入等待中
		if (res.ok) clearSignedInHint();
		return res.ok;
	} catch {
		return false;
	}
}

export type GoogleSignInResult = { ok: true } | { ok: false };

export interface GoogleSignInRedirects {
	callbackURL: string;
	errorCallbackURL: string;
}

// 本模組不讀語系（非 React 模組），帶語系前綴的網址由呼叫端算好傳入。
const DEFAULT_GOOGLE_REDIRECTS: GoogleSignInRedirects = {
	callbackURL: "/",
	errorCallbackURL: "/login",
};

// 只接受 https：後端回應被竄改或替身回傳 javascript: 等協定時，前端不能照導。
function isHttpsUrl(value: unknown): value is string {
	if (typeof value !== "string") return false;
	try {
		return new URL(value).protocol === "https:";
	} catch {
		return false;
	}
}

// navigate 參數只為讓單元測試替換導向（happy-dom 的 location.assign 無法可靠 spy）。
export async function startGoogleSignIn(
	navigate: (url: string) => void = (url) => window.location.assign(url),
	redirects: GoogleSignInRedirects = DEFAULT_GOOGLE_REDIRECTS,
): Promise<GoogleSignInResult> {
	try {
		const res = await fetch("/api/auth/sign-in/social", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				provider: "google",
				callbackURL: redirects.callbackURL,
				errorCallbackURL: redirects.errorCallbackURL,
			}),
		});
		if (res.status !== 200) return { ok: false };
		const payload: unknown = await res.json();
		const url =
			typeof payload === "object" && payload !== null
				? (payload as Record<string, unknown>).url
				: undefined;
		if (!isHttpsUrl(url)) return { ok: false };
		// 登入後整頁載入導回的頁面：先寫入提示，session 回應前顯示等待中，不會閃現訪客時期的本機資料。
		// 取消或失敗而回到本站時，session store 確認未登入後會清除
		writeSignedInHint();
		navigate(url);
		return { ok: true };
	} catch {
		return { ok: false };
	}
}
