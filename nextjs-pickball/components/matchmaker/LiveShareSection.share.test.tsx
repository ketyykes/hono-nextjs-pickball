// components/matchmaker/LiveShareSection.share.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSession } from "@/hooks/useSession";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { LiveShareSection } from "./LiveShareSection";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const text = zhTW.matchStage.liveShare;
const closeLabel = zhTW.ui.dialog.close;

// 43 字元 base64url 的假分享碼（非真實值）
const TOKEN = "abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";
const NOW = new Date("2026-12-12T01:00:00.000Z");
const CREATED_AT = NOW.toISOString();
const EXPIRES_AT = new Date(NOW.getTime() + 12 * 60 * 60 * 1000).toISOString();
const BOARD_URL = `${window.location.origin}/live#${TOKEN}`;

function jsonResponse(body: unknown): Response {
	return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

const noShare = () => jsonResponse({ share: null });
const activeShare = () => jsonResponse({ share: { createdAt: CREATED_AT, expiresAt: EXPIRES_AT } });
const created = () => jsonResponse({ token: TOKEN, createdAt: CREATED_AT, expiresAt: EXPIRES_AT });

function stubFetch(...responses: Response[]): void {
	const fetchMock = vi.fn<typeof fetch>();
	for (const response of responses) fetchMock.mockResolvedValueOnce(response);
	vi.stubGlobal("fetch", fetchMock);
}

type ShareFn = (data: ShareData) => Promise<void>;

// happy-dom 的 navigator 沒有 share，設定後即代表瀏覽器支援系統分享
function stubShare() {
	const share = vi.fn<ShareFn>().mockResolvedValue(undefined);
	Object.defineProperty(navigator, "share", { configurable: true, value: share });
	return share;
}

// 由測試決定何時結束的系統分享，用來檢查分享進行中的畫面
// 不帶錯誤名稱代表分享成功
function pendingShare(share: ReturnType<typeof stubShare>): (errorName?: string) => void {
	let resolveShare: () => void = () => {};
	let rejectShare: (reason: unknown) => void = () => {};
	share.mockReturnValueOnce(
		new Promise<void>((resolve, reject) => {
			resolveShare = resolve;
			rejectShare = reject;
		}),
	);
	return (errorName) => {
		if (errorName === undefined) resolveShare();
		else rejectShare(new DOMException("", errorName));
	};
}

// userEvent.setup() 會換掉 clipboard，所以監看一律在它之後建立
function setupUser() {
	const user = userEvent.setup();
	const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
	return { user, writeText };
}

async function openCreatedShare(
	user: ReturnType<typeof userEvent.setup>,
	labels: { trigger: string; create: string; linkLabel: string } = text,
): Promise<HTMLElement> {
	render(<LiveShareSection />);
	await user.click(screen.getByRole("button", { name: labels.trigger }));
	await user.click(await screen.findByRole("button", { name: labels.create }));
	await screen.findByLabelText(labels.linkLabel);
	return screen.getByRole("dialog");
}

function shareButton(dialog: HTMLElement): HTMLButtonElement {
	return within(dialog).getByRole<HTMLButtonElement>("button", { name: text.share });
}

describe("LiveShareSection 的系統分享", () => {
	beforeEach(() => {
		sessionStorage.clear();
		// 只固定 Date：剩餘時間要可預期，userEvent 與 waitFor 仍用真實計時器
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(NOW);
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: { id: "user-a", email: "a@example.com", name: "A" },
			hydrated: true,
			refresh: vi.fn(),
		});
	});

	afterEach(() => {
		Reflect.deleteProperty(navigator, "share");
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		sessionStorage.clear();
	});

	it("支援系統分享時顯示分享鈕與公開範圍提醒，按下即以看板連結分享", async () => {
		const share = stubShare();
		const { user, writeText } = setupUser();
		stubFetch(noShare(), created());
		const dialog = await openCreatedShare(user);

		const button = shareButton(dialog);
		const noteId = button.getAttribute("aria-describedby") ?? "";
		expect(document.getElementById(noteId)?.textContent).toBe(text.shareNote);
		const input = within(dialog).getByLabelText<HTMLInputElement>(text.linkLabel);
		expect(input.value).toBe(BOARD_URL);

		// 刻意用同步的 fireEvent 且不 await：iPhone 只允許在使用者點擊的同一個呼叫堆疊內叫出分享選單
		fireEvent.click(button);
		expect(share.mock.calls).toEqual([[{ url: input.value }]]);

		await waitFor(() => expect(button.disabled).toBe(false));
		expect(within(dialog).getByRole("status").textContent).toBe("");
		expect(writeText).not.toHaveBeenCalled();
	});

	it("分享進行中按鈕停用，使用者取消後不顯示任何結果", async () => {
		const share = stubShare();
		const finishShare = pendingShare(share);
		const { user, writeText } = setupUser();
		stubFetch(noShare(), created());
		const dialog = await openCreatedShare(user);

		const button = shareButton(dialog);
		await user.click(button);
		expect(button.disabled).toBe(true);

		await act(async () => finishShare("AbortError"));
		expect(button.disabled).toBe(false);
		expect(within(dialog).getByRole("status").textContent).toBe("");
		expect(writeText).not.toHaveBeenCalled();
	});

	it("分享進行中按了複製，分享取消或完成後仍顯示已複製", async () => {
		const share = stubShare();
		const { user } = setupUser();
		stubFetch(noShare(), created());
		const dialog = await openCreatedShare(user);
		const button = shareButton(dialog);
		const status = within(dialog).getByRole("status");

		for (const errorName of ["AbortError", undefined]) {
			const finishShare = pendingShare(share);
			await user.click(button);
			// 重新分享時清掉上一次的結果，下面的「已複製」才確定來自這一次
			expect(status.textContent).toBe("");
			await user.click(within(dialog).getByRole("button", { name: text.copy }));
			expect(status.textContent).toBe(text.copied);

			await act(async () => finishShare(errorName));
			expect(button.disabled).toBe(false);
			expect(status.textContent).toBe(text.copied);
		}
	});

	it("系統分享失敗時改為複製連結，連複製也失敗時顯示無法複製", async () => {
		const share = stubShare();
		share.mockRejectedValue(new DOMException("", "NotAllowedError"));
		const { user, writeText } = setupUser();
		stubFetch(noShare(), created());
		const dialog = await openCreatedShare(user);
		const status = within(dialog).getByRole("status");

		await user.click(shareButton(dialog));
		await waitFor(() => expect(status.textContent).toBe(text.copied));
		expect(writeText.mock.calls).toEqual([[BOARD_URL]]);

		writeText.mockRejectedValue(new DOMException("", "NotAllowedError"));
		await user.click(shareButton(dialog));
		await waitFor(() => expect(status.textContent).toBe(text.copyFailed));
		expect(share).toHaveBeenCalledTimes(2);
	});

	it("不支援系統分享時對話框的按鈕與變更前相同", async () => {
		const { user } = setupUser();
		stubFetch(noShare(), created());
		const dialog = await openCreatedShare(user);

		expect(within(dialog).getAllByRole("button").map((button) => button.textContent)).toEqual([
			text.copy,
			text.regenerate,
			text.stop,
			closeLabel,
		]);
		expect(within(dialog).queryByText((content) => content === text.shareNote)).toBeNull();
		expect(within(dialog).getByRole("img", { name: text.qrLabel })).not.toBeNull();
	});

	it("分享途中關閉再重開對話框，晚到的結果不影響新畫面", async () => {
		const share = stubShare();
		const finishShare = pendingShare(share);
		const { user, writeText } = setupUser();
		stubFetch(noShare(), created(), activeShare());
		const firstDialog = await openCreatedShare(user);
		await user.click(shareButton(firstDialog));

		await user.click(screen.getByRole("button", { name: closeLabel }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await user.click(screen.getByRole("button", { name: text.trigger }));
		await screen.findByLabelText(text.linkLabel);
		const reopened = screen.getByRole("dialog");
		expect(shareButton(reopened).disabled).toBe(false);

		await act(async () => finishShare("NotAllowedError"));
		// 先確認晚到的結果真的走完，下面的「沒有變化」才有意義
		await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
		await act(async () => {});
		expect(within(reopened).getByRole("status").textContent).toBe("");
		expect(shareButton(reopened).disabled).toBe(false);
	});

	it("英文語系的分享鈕與公開範圍提醒為英文", async () => {
		setTestLocale("en");
		stubShare();
		const { user } = setupUser();
		stubFetch(noShare(), created());
		const enText = en.matchStage.liveShare;
		const dialog = await openCreatedShare(user, enText);

		const button = within(dialog).getByRole("button", { name: enText.share });
		const note = document.getElementById(button.getAttribute("aria-describedby") ?? "");
		expect(button.textContent).toBe(enText.share);
		expect(note?.textContent).toBe(enText.shareNote);
		expect(enText.share).not.toMatch(CJK_PATTERN);
		expect(enText.shareNote).not.toMatch(CJK_PATTERN);
	});
});
