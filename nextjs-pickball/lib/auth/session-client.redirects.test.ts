import { afterEach, describe, expect, it, vi } from "vitest";
import { startGoogleSignIn } from "./session-client";
import { clearSignedInHint, readSignedInHint } from "./session-hint";

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("startGoogleSignIn 的導回網址", () => {
	it("startGoogleSignIn 導向前寫入上次登入提示，失敗時不寫入", async () => {
		clearSignedInHint();
		vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 500 })));
		await startGoogleSignIn(vi.fn());
		expect(readSignedInHint()).toBe(false);

		vi.stubGlobal("fetch", vi.fn(async () => Response.json({ url: "https://accounts.google.com/o" })));
		let hintAtNavigation: boolean | null = null;
		await startGoogleSignIn(() => {
			hintAtNavigation = readSignedInHint();
		});
		expect(hintAtNavigation).toBe(true);
		clearSignedInHint();
	});

	it("startGoogleSignIn 以指定的 callbackURL 與 errorCallbackURL 送出", async () => {
		const url = "https://accounts.google.com/o/oauth2/v2/auth?client_id=x";
		const fetchMock = vi.fn(
			async () => new Response(JSON.stringify({ url, redirect: true }), { status: 200 }),
		);
		vi.stubGlobal("fetch", fetchMock);
		const navigate = vi.fn();

		await expect(
			startGoogleSignIn(navigate, { callbackURL: "/en", errorCallbackURL: "/en/login" }),
		).resolves.toEqual({ ok: true });

		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
		expect(JSON.parse(init.body as string)).toEqual({
			provider: "google",
			callbackURL: "/en",
			errorCallbackURL: "/en/login",
		});
		expect(navigate).toHaveBeenCalledTimes(1);
		expect(navigate).toHaveBeenCalledWith(url);
	});
});
