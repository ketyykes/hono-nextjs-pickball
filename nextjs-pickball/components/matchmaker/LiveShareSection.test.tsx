// components/matchmaker/LiveShareSection.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSession } from "@/hooks/useSession";
import { EXPECTED_USER_ID_HEADER } from "@pickball/core/api/headers";
import zhTW from "@/messages/zh-TW.json";
import { LiveShareSection } from "./LiveShareSection";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const text = zhTW.matchStage.liveShare;
const closeLabel = zhTW.ui.dialog.close;

// 43 字元 base64url 的假分享碼（非真實值）
const TOKEN = "abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";
const NOW = new Date("2026-12-12T01:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const CREATED_AT = NOW.toISOString();
const EXPIRES_AT = new Date(NOW.getTime() + 12 * HOUR).toISOString();
const OTHER_CREATED_AT = new Date(NOW.getTime() + 60 * 1000).toISOString();
const CACHE_KEY = "matchmaker:live-share:v1";

function expiryTime(iso: string): string {
	return new Intl.DateTimeFormat("zh-TW", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
		new Date(iso),
	);
}

function fill(template: string, params: Record<string, string | number>): string {
	return Object.entries(params).reduce(
		(result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
		template,
	);
}

function jsonResponse(body: unknown): Response {
	return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

const noShare = () => jsonResponse({ share: null });
const activeShare = (createdAt = CREATED_AT) => jsonResponse({ share: { createdAt, expiresAt: EXPIRES_AT } });
const created = () => jsonResponse({ token: TOKEN, createdAt: CREATED_AT, expiresAt: EXPIRES_AT });
const revoked = () => new Response(null, { status: 204 });

function stubFetch(...responses: Response[]) {
	const fetchMock = vi.fn<typeof fetch>();
	for (const response of responses) fetchMock.mockResolvedValueOnce(response);
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
}

function signIn(): void {
	vi.mocked(useSession).mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: { id: "user-a", email: "a@example.com", name: "A" },
		hydrated: true,
		refresh: vi.fn(),
	});
}

function signInWithRefresh(userId = "user-a") {
	const refresh = vi.fn();
	vi.mocked(useSession).mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: { id: userId, email: `${userId}@example.com`, name: userId },
		hydrated: true,
		refresh,
	});
	return refresh;
}

function userIdsOf(fetchMock: ReturnType<typeof stubFetch>): (string | undefined)[] {
	return fetchMock.mock.calls.map(
		([, init]) => (init?.headers as Record<string, string> | undefined)?.[EXPECTED_USER_ID_HEADER],
	);
}

function methodsOf(fetchMock: ReturnType<typeof stubFetch>): (string | undefined)[] {
	return fetchMock.mock.calls.map(([, init]) => init?.method);
}

describe("LiveShareSection", () => {
	beforeEach(() => {
		sessionStorage.clear();
		// 只固定 Date：剩餘時間要可預期，userEvent 與 waitFor 仍用真實計時器
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(NOW);
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.clearAllMocks();
		sessionStorage.clear();
	});

	it("訪客、auth 停用與儲存模式未定時不顯示分享即時看板入口", () => {
		const fetchMock = stubFetch();

		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: null,
			hydrated: true,
			refresh: vi.fn(),
		});
		const guest = render(<LiveShareSection />);
		expect(guest.container.innerHTML).toBe("");
		guest.unmount();

		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: false,
			user: null,
			hydrated: true,
			refresh: vi.fn(),
		});
		const authDisabled = render(<LiveShareSection />);
		expect(authDisabled.container.innerHTML).toBe("");
		authDisabled.unmount();

		vi.mocked(useSession).mockReturnValue({
			status: "loading",
			signedInHint: true,
			hydrated: true,
			refresh: vi.fn(),
		});
		const pending = render(<LiveShareSection />);
		expect(pending.container.innerHTML).toBe("");

		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("建立分享前顯示公開範圍說明，確認後才建立並顯示連結、QR code 與到期時間", async () => {
		signIn();
		const user = userEvent.setup();
		const fetchMock = stubFetch(noShare(), created());
		const { container } = render(<LiveShareSection />);

		// 列印時隱藏，且頁面載入時不發請求
		expect(container.querySelector('[data-print="hide"]')).not.toBeNull();
		expect(fetchMock).not.toHaveBeenCalled();

		await user.click(screen.getByRole("button", { name: text.trigger }));
		const dialog = await screen.findByRole("dialog");
		expect(await within(dialog).findByText(text.privacyTitle)).not.toBeNull();
		expect(within(dialog).getByText(text.privacyBody)).not.toBeNull();
		expect(methodsOf(fetchMock)).toEqual(["GET"]);
		expect(within(dialog).queryByLabelText(text.linkLabel)).toBeNull();

		await user.click(within(dialog).getByRole("button", { name: text.create }));

		const input = (await within(dialog).findByLabelText(text.linkLabel)) as HTMLInputElement;
		expect(input.value).toBe(`${window.location.origin}/live#${TOKEN}`);
		expect(input.readOnly).toBe(true);
		expect(methodsOf(fetchMock)).toEqual(["GET", "POST"]);
		expect(within(dialog).getByRole("button", { name: text.copy })).not.toBeNull();

		const qr = within(dialog).getByRole("img", { name: text.qrLabel });
		expect(qr.tagName.toLowerCase()).toBe("svg");
		expect(qr.querySelectorAll("rect").length).toBeGreaterThan(1);

		expect(
			within(dialog).getByText(fill(text.expiresAt, { time: expiryTime(EXPIRES_AT), hours: 12, minutes: 0 })),
		).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.regenerate })).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.stop })).not.toBeNull();
		expect(within(dialog).queryByText(text.privacyBody)).toBeNull();

		// 分享碼只暫存在 sessionStorage，並綁定帳號與建立時間
		expect(JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? "null")).toEqual({
			userId: "user-a",
			token: TOKEN,
			createdAt: CREATED_AT,
			expiresAt: EXPIRES_AT,
		});
	});

	it("重新開啟時同一帳號且同一分享才重顯連結，否則提示重新產生", async () => {
		signIn();
		const user = userEvent.setup();
		const fetchMock = stubFetch(noShare(), created(), activeShare(CREATED_AT), activeShare(OTHER_CREATED_AT));
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		await screen.findByLabelText(text.linkLabel);
		await user.click(screen.getByRole("button", { name: closeLabel }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		// 同一分享：重顯同一連結
		await user.click(screen.getByRole("button", { name: text.trigger }));
		const sameLink = (await screen.findByLabelText(text.linkLabel)) as HTMLInputElement;
		expect(sameLink.value).toBe(`${window.location.origin}/live#${TOKEN}`);
		expect(methodsOf(fetchMock)).toEqual(["GET", "POST", "GET"]);
		await user.click(screen.getByRole("button", { name: closeLabel }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		// 伺服器上是另一個分享：不顯示連結，提示重新產生
		await user.click(screen.getByRole("button", { name: text.trigger }));
		const hidden = fill(text.hiddenLink, { time: expiryTime(EXPIRES_AT) });
		const dialog = await screen.findByRole("dialog");
		expect(await within(dialog).findByText(hidden)).not.toBeNull();
		expect(within(dialog).queryByLabelText(text.linkLabel)).toBeNull();
		expect(within(dialog).getByRole("button", { name: text.regenerate })).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.stop })).not.toBeNull();
	});

	it("停止分享需再確認，確認後呼叫撤銷並回到未分享狀態", async () => {
		signIn();
		const user = userEvent.setup();
		const fetchMock = stubFetch(noShare(), created(), revoked());
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		await screen.findByLabelText(text.linkLabel);

		// 取消：沒有撤銷請求，分享仍顯示
		await user.click(screen.getByRole("button", { name: text.stop }));
		let confirm = await screen.findByRole("alertdialog");
		expect(within(confirm).getByText(text.stopTitle)).not.toBeNull();
		expect(within(confirm).getByText(text.stopBody)).not.toBeNull();
		await user.click(within(confirm).getByRole("button", { name: text.cancel }));
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(methodsOf(fetchMock)).toEqual(["GET", "POST"]);
		expect(screen.getByLabelText(text.linkLabel)).not.toBeNull();

		// 確認：撤銷 1 次，回到未分享狀態並清除暫存
		await user.click(screen.getByRole("button", { name: text.stop }));
		confirm = await screen.findByRole("alertdialog");
		await user.click(within(confirm).getByRole("button", { name: text.stop }));

		expect(await screen.findByText(text.privacyTitle)).not.toBeNull();
		expect(methodsOf(fetchMock)).toEqual(["GET", "POST", "DELETE"]);
		expect(screen.queryByLabelText(text.linkLabel)).toBeNull();
		expect(screen.getByText(text.privacyBody)).not.toBeNull();
		expect(sessionStorage.getItem(CACHE_KEY)).toBeNull();
	});

	it("建立在途時關閉再重開，回應到達後仍寫入暫存，重開的畫面可取回連結", async () => {
		signIn();
		const user = userEvent.setup();
		let resolvePost: (response: Response) => void = () => {};
		let resolveSecondGet: (response: Response) => void = () => {};
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(noShare())
			.mockReturnValueOnce(new Promise<Response>((resolve) => (resolvePost = resolve)))
			.mockReturnValueOnce(new Promise<Response>((resolve) => (resolveSecondGet = resolve)));
		vi.stubGlobal("fetch", fetchMock);
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		await user.click(screen.getByRole("button", { name: closeLabel }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await user.click(screen.getByRole("button", { name: text.trigger }));
		expect(methodsOf(fetchMock)).toEqual(["GET", "POST", "GET"]);

		// 伺服器已建立分享：POST 的回應晚於重開才到，之後重開的查詢才回來
		await act(async () => {
			resolvePost(created());
		});
		await act(async () => {
			resolveSecondGet(activeShare(CREATED_AT));
		});

		const input = (await screen.findByLabelText(text.linkLabel)) as HTMLInputElement;
		expect(input.value).toBe(`${window.location.origin}/live#${TOKEN}`);
	});

	it("對話框開啟期間分享過期，重新讀取伺服器狀態並回到未分享", async () => {
		signIn();
		const user = userEvent.setup();
		const shortLived = jsonResponse({
			token: TOKEN,
			createdAt: CREATED_AT,
			expiresAt: new Date(NOW.getTime() + 90 * 1000).toISOString(),
		});
		const fetchMock = stubFetch(noShare(), shortLived, noShare());
		// 只固定 Date，計時器照舊是真的；改為攔下每分鐘的更新計時器，由測試手動觸發
		const ticks: Array<() => void> = [];
		const realSetInterval = globalThis.setInterval;
		const intervalSpy = vi.spyOn(globalThis, "setInterval").mockImplementation(((
			handler: () => void,
			delay?: number,
			...args: unknown[]
		) => {
			if (delay === 60 * 1000) {
				ticks.push(handler);
				return 0;
			}
			return (realSetInterval as (...params: unknown[]) => unknown)(handler, delay, ...args);
		}) as unknown as typeof setInterval);

		try {
			render(<LiveShareSection />);
			await user.click(screen.getByRole("button", { name: text.trigger }));
			await user.click(await screen.findByRole("button", { name: text.create }));
			await screen.findByLabelText(text.linkLabel);
			expect(methodsOf(fetchMock)).toEqual(["GET", "POST"]);

			// 剩 30 秒，不足 1 分鐘即視為已過期
			vi.setSystemTime(new Date(NOW.getTime() + 60 * 1000));
			await act(async () => {
				ticks[ticks.length - 1]();
			});

			expect(await screen.findByText(text.privacyTitle)).not.toBeNull();
			expect(methodsOf(fetchMock)).toEqual(["GET", "POST", "GET"]);
			expect(screen.queryByLabelText(text.linkLabel)).toBeNull();
			expect(sessionStorage.getItem(CACHE_KEY)).toBeNull();
		} finally {
			intervalSpy.mockRestore();
		}
	});

	it("讀取分享狀態遇到未授權時重新整理 session，並顯示失敗與重試", async () => {
		const refresh = signInWithRefresh();
		const user = userEvent.setup();
		stubFetch(new Response(null, { status: 401 }));
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));

		expect(await screen.findByText(text.failed)).not.toBeNull();
		expect(screen.getByRole("button", { name: text.retry })).not.toBeNull();
		expect(refresh).toHaveBeenCalledTimes(1);
	});

	it("建立分享遇到未授權時重新整理 session，其他失敗不重新整理", async () => {
		const refresh = signInWithRefresh();
		const user = userEvent.setup();
		stubFetch(noShare(), new Response(null, { status: 401 }), noShare(), new Response(null, { status: 500 }));
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		expect(await screen.findByText(text.failed)).not.toBeNull();
		expect(refresh).toHaveBeenCalledTimes(1);

		// 其他失敗（伺服器錯誤）只顯示失敗，不觸發 refresh
		await user.click(screen.getByRole("button", { name: text.retry }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		expect(await screen.findByText(text.failed)).not.toBeNull();
		expect(refresh).toHaveBeenCalledTimes(1);
	});

	it("停止分享遇到未授權時重新整理 session，並顯示失敗與重試", async () => {
		const refresh = signInWithRefresh();
		const user = userEvent.setup();
		stubFetch(noShare(), created(), new Response(null, { status: 401 }));
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		await screen.findByLabelText(text.linkLabel);
		await user.click(screen.getByRole("button", { name: text.stop }));
		const confirm = await screen.findByRole("alertdialog");
		await user.click(within(confirm).getByRole("button", { name: text.stop }));

		expect(await screen.findByText(text.failed)).not.toBeNull();
		expect(refresh).toHaveBeenCalledTimes(1);
	});

	it("重開對話框時暫存的分享不足 1 分鐘就到期，改顯示未分享而不是剩 0 分鐘的連結", async () => {
		signIn();
		const user = userEvent.setup();
		const expiresAt = new Date(NOW.getTime() + 90 * 1000).toISOString();
		stubFetch(
			noShare(),
			jsonResponse({ token: TOKEN, createdAt: CREATED_AT, expiresAt }),
			jsonResponse({ share: { createdAt: CREATED_AT, expiresAt } }),
		);
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		await screen.findByLabelText(text.linkLabel);
		await user.click(screen.getByRole("button", { name: closeLabel }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		// 剩 30 秒：伺服器仍回報有效，但剩餘時間已不足 1 分鐘
		vi.setSystemTime(new Date(NOW.getTime() + 60 * 1000));
		await user.click(screen.getByRole("button", { name: text.trigger }));

		const dialog = await screen.findByRole("dialog");
		expect(await within(dialog).findByText(text.privacyTitle)).not.toBeNull();
		expect(within(dialog).queryByLabelText(text.linkLabel)).toBeNull();
		expect(within(dialog).getByRole("button", { name: text.create })).not.toBeNull();
		expect(sessionStorage.getItem(CACHE_KEY)).toBeNull();
	});

	it("伺服器回報的分享不足 1 分鐘就到期且本分頁沒有分享碼，改顯示未分享而不是重新產生提示", async () => {
		signIn();
		const user = userEvent.setup();
		const expiresAt = new Date(NOW.getTime() + 30 * 1000).toISOString();
		stubFetch(jsonResponse({ share: { createdAt: CREATED_AT, expiresAt } }));
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));

		const dialog = await screen.findByRole("dialog");
		expect(await within(dialog).findByText(text.privacyTitle)).not.toBeNull();
		expect(within(dialog).queryByText(fill(text.hiddenLink, { time: expiryTime(expiresAt) }))).toBeNull();
		expect(within(dialog).queryByRole("button", { name: text.regenerate })).toBeNull();
		expect(within(dialog).getByRole("button", { name: text.create })).not.toBeNull();
	});

	it("對話框開啟期間換了帳號，不沿用前一帳號的連結並以新帳號重新讀取", async () => {
		signInWithRefresh("user-a");
		const user = userEvent.setup();
		const fetchMock = stubFetch(noShare(), created(), noShare());
		const { rerender } = render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		await screen.findByLabelText(text.linkLabel);

		signInWithRefresh("user-b");
		rerender(<LiveShareSection />);

		const dialog = await screen.findByRole("dialog");
		expect(await within(dialog).findByText(text.privacyTitle)).not.toBeNull();
		expect(within(dialog).queryByLabelText(text.linkLabel)).toBeNull();
		expect(within(dialog).queryByRole("img", { name: text.qrLabel })).toBeNull();
		expect(methodsOf(fetchMock)).toEqual(["GET", "POST", "GET"]);
		expect(userIdsOf(fetchMock)).toEqual(["user-a", "user-a", "user-b"]);
	});

	it("換帳號前在途的讀取回應到達時丟棄，只採用新帳號的結果", async () => {
		signInWithRefresh("user-a");
		const user = userEvent.setup();
		let resolveFirstGet: (response: Response) => void = () => {};
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockReturnValueOnce(new Promise<Response>((resolve) => (resolveFirstGet = resolve)))
			.mockResolvedValueOnce(noShare());
		vi.stubGlobal("fetch", fetchMock);
		const { rerender } = render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		signInWithRefresh("user-b");
		rerender(<LiveShareSection />);
		expect(await screen.findByText(text.privacyTitle)).not.toBeNull();

		// 前一帳號的分享狀態晚到：不得蓋過新帳號的畫面
		await act(async () => {
			resolveFirstGet(activeShare(CREATED_AT));
		});
		expect(screen.getByText(text.privacyTitle)).not.toBeNull();
		expect(screen.queryByRole("button", { name: text.regenerate })).toBeNull();
		expect(userIdsOf(fetchMock)).toEqual(["user-a", "user-b"]);
	});

	it("對話框開啟期間登出再以另一帳號登入，畫面重設並以新帳號重新讀取", async () => {
		signInWithRefresh("user-a");
		const user = userEvent.setup();
		const fetchMock = stubFetch(noShare(), created(), noShare());
		const { rerender, container } = render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		await user.click(await screen.findByRole("button", { name: text.create }));
		await screen.findByLabelText(text.linkLabel);

		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: null,
			hydrated: true,
			refresh: vi.fn(),
		});
		rerender(<LiveShareSection />);
		expect(container.innerHTML).toBe("");

		signInWithRefresh("user-b");
		rerender(<LiveShareSection />);

		expect(await screen.findByText(text.privacyTitle)).not.toBeNull();
		expect(screen.queryByLabelText(text.linkLabel)).toBeNull();
		expect(userIdsOf(fetchMock)).toEqual(["user-a", "user-a", "user-b"]);
	});
});
