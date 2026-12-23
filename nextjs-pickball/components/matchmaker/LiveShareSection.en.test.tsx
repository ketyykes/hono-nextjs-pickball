// components/matchmaker/LiveShareSection.en.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSession } from "@/hooks/useSession";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { LiveShareSection } from "./LiveShareSection";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const text = en.matchStage.liveShare;

// 43 字元 base64url 的假分享碼（非真實值）
const TOKEN = "abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";
const NOW = new Date("2026-12-12T01:00:00.000Z");
const CREATED_AT = NOW.toISOString();
const EXPIRES_AT = new Date(NOW.getTime() + 12 * 60 * 60 * 1000).toISOString();

function jsonResponse(body: unknown): Response {
	return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

function fill(template: string, params: Record<string, string | number>): string {
	return Object.entries(params).reduce(
		(result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
		template,
	);
}

describe("LiveShareSection（英文語系）", () => {
	beforeEach(() => {
		sessionStorage.clear();
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(NOW);
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.clearAllMocks();
		sessionStorage.clear();
	});

	it("英文介面的分享即時看板對話框顯示英文文案", async () => {
		setTestLocale("en");
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: { id: "user-a", email: "a@example.com", name: "A" },
			hydrated: true,
			refresh: vi.fn(),
		});
		vi.stubGlobal(
			"fetch",
			vi
				.fn<typeof fetch>()
				.mockResolvedValueOnce(jsonResponse({ share: null }))
				.mockResolvedValueOnce(jsonResponse({ token: TOKEN, createdAt: CREATED_AT, expiresAt: EXPIRES_AT })),
		);
		const user = userEvent.setup();
		render(<LiveShareSection />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		const dialog = await screen.findByRole("dialog");
		expect(within(dialog).getByRole("heading", { name: text.title })).not.toBeNull();
		expect(within(dialog).getByText(text.description)).not.toBeNull();
		expect(await within(dialog).findByText(text.privacyTitle)).not.toBeNull();
		expect(within(dialog).getByText(text.privacyBody)).not.toBeNull();

		await user.click(within(dialog).getByRole("button", { name: text.create }));
		expect(await within(dialog).findByLabelText(text.linkLabel)).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.copy })).not.toBeNull();
		expect(within(dialog).getByRole("img", { name: text.qrLabel })).not.toBeNull();
		const time = new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
			new Date(EXPIRES_AT),
		);
		expect(within(dialog).getByText(fill(text.expiresAt, { time, hours: 12, minutes: 0 }))).not.toBeNull();
		expect(within(dialog).getByText(text.regenerateNote)).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.regenerate })).not.toBeNull();

		await user.click(within(dialog).getByRole("button", { name: text.stop }));
		const confirm = await screen.findByRole("alertdialog");
		expect(within(confirm).getByText(text.stopTitle)).not.toBeNull();
		expect(within(confirm).getByText(text.stopBody)).not.toBeNull();
		expect(within(confirm).getByRole("button", { name: text.cancel })).not.toBeNull();
		expect(within(confirm).getByRole("button", { name: text.stop })).not.toBeNull();

		// 對話框以 portal 渲染，整份文件都不能出現中日韓字元
		expect(document.body.textContent ?? "").not.toMatch(CJK_PATTERN);
	});

	it("公開範圍說明寫明大螢幕模式會顯示 QR code", async () => {
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: { id: "user-a", email: "a@example.com", name: "A" },
			hydrated: true,
			refresh: vi.fn(),
		});
		vi.stubGlobal("fetch", vi.fn<typeof fetch>(async () => jsonResponse({ share: null })));
		for (const [locale, messages] of [
			["zh-TW", zh],
			["en", en],
		] as const) {
			setTestLocale(locale);
			const { unmount } = render(<LiveShareSection />);
			await userEvent.click(screen.getByRole("button", { name: messages.matchStage.liveShare.trigger }));
			const dialog = await screen.findByRole("dialog");
			const scope = await within(dialog).findByText(/QR code/);
			expect(scope.textContent?.toLowerCase(), locale).toContain(messages.liveBoard.display.open.toLowerCase());
			unmount();
		}
	});
});
