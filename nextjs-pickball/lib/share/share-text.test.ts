import { afterEach, describe, expect, it, vi } from "vitest";
import { browserShareDeps, shareText } from "./share-text";

const TEXT = "今天的規則測驗";
const URL_TO_SHARE = "https://example.com/live#token";

function rejectWith(name: string) {
	return vi.fn().mockRejectedValue(new DOMException("", name));
}

describe("shareText", () => {
	it("有系統分享時立即呼叫並回傳 shared，不寫入剪貼簿", async () => {
		const share = vi.fn().mockResolvedValue(undefined);
		const writeText = vi.fn().mockResolvedValue(undefined);
		const payload = { text: TEXT, url: URL_TO_SHARE };

		// 刻意不先 await：iPhone 只允許在使用者點擊的同一個呼叫堆疊內叫出分享選單
		const pending = shareText(payload, { share, writeText });
		expect(share).toHaveBeenCalledTimes(1);
		expect(share).toHaveBeenCalledWith(payload);

		expect(await pending).toBe("shared");
		expect(writeText).not.toHaveBeenCalled();
	});

	it("使用者取消時回傳 cancelled 且不改為複製", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);

		expect(await shareText({ url: URL_TO_SHARE }, { share: rejectWith("AbortError"), writeText })).toBe("cancelled");
		expect(writeText).not.toHaveBeenCalled();
	});

	it("沒有系統分享或分享失敗時複製文字與網址並回傳 copied", async () => {
		const cases = [
			{ payload: { url: URL_TO_SHARE }, expected: URL_TO_SHARE },
			{ payload: { text: TEXT }, expected: TEXT },
			{ payload: { text: TEXT, url: URL_TO_SHARE }, expected: `${TEXT}\n${URL_TO_SHARE}` },
		];

		for (const { payload, expected } of cases) {
			for (const share of [undefined, rejectWith("NotAllowedError")]) {
				const writeText = vi.fn().mockResolvedValue(undefined);

				expect(await shareText(payload, { share, writeText })).toBe("copied");
				expect(writeText.mock.calls).toEqual([[expected]]);
			}
		}
	});

	it("剪貼簿不存在或寫入失敗時回傳 failed", async () => {
		expect(await shareText({ url: URL_TO_SHARE }, {})).toBe("failed");
		expect(await shareText({ url: URL_TO_SHARE }, { writeText: rejectWith("NotAllowedError") })).toBe("failed");
	});
});

describe("browserShareDeps", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("browserShareDeps 只帶入瀏覽器提供的功能", async () => {
		const share = vi.fn().mockResolvedValue(undefined);
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal("navigator", { share, clipboard: { writeText } });

		const deps = browserShareDeps();
		await deps.share?.({ url: URL_TO_SHARE });
		await deps.writeText?.(TEXT);
		expect(share.mock.calls).toEqual([[{ url: URL_TO_SHARE }]]);
		expect(writeText.mock.calls).toEqual([[TEXT]]);

		vi.stubGlobal("navigator", {});
		expect(browserShareDeps()).toEqual({});
	});
});
