import { describe, it, expect, beforeEach, vi } from "vitest";
import { readOverlayEnabled, writeOverlayEnabled } from "./overlay-storage";

describe("recording overlay storage", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it("未存過或存了無效值時影片顯示比分預設為關閉", () => {
		expect(readOverlayEnabled()).toBe(false);

		localStorage.setItem("scoreboard:recording-overlay:v1", "yes");
		expect(readOverlayEnabled()).toBe(false);
	});

	it("寫入的影片顯示比分選擇會在下次讀取時取回", () => {
		writeOverlayEnabled(true);
		expect(readOverlayEnabled()).toBe(true);
		expect(localStorage.getItem("scoreboard:recording-overlay:v1")).toBe("on");

		writeOverlayEnabled(false);
		expect(readOverlayEnabled()).toBe(false);
		expect(localStorage.getItem("scoreboard:recording-overlay:v1")).toBe("off");

		// 私密模式或配額已滿時讀寫會丟例外：讀回預設、寫入不拋錯
		// （happy-dom 的 localStorage 不走 Storage.prototype，改以替身整個取代）
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new Error("denied");
			},
			setItem: () => {
				throw new Error("quota");
			},
		});
		try {
			expect(readOverlayEnabled()).toBe(false);
			expect(() => writeOverlayEnabled(true)).not.toThrow();
		} finally {
			vi.unstubAllGlobals();
		}
	});
});
