import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { setupIntersectionObserverMock } from "@/tests/helpers/intersectionObserver";
import { useScrollSpy } from "./useScrollSpy";

describe("useScrollSpy", () => {
	let mock: ReturnType<typeof setupIntersectionObserverMock>;

	beforeEach(() => {
		mock = setupIntersectionObserverMock();
	});

	afterEach(() => {
		mock.cleanup();
	});

	it("應回傳目前可視 section 的 id", () => {
		const courtEl = document.createElement("section");
		courtEl.id = "court";
		const serveEl = document.createElement("section");
		serveEl.id = "serve";
		document.body.append(courtEl, serveEl);

		const { result } = renderHook(() => useScrollSpy(["court", "serve"]));

		act(() => {
			mock.triggerIntersect(serveEl, true);
		});

		expect(result.current).toBe("serve");

		document.body.replaceChildren();
	});

	it("以視窗內的一條線判定，不要求段落露出一定比例", () => {
		const observe = vi.spyOn(globalThis, "IntersectionObserver");
		const section = document.createElement("section");
		section.id = "court";
		document.body.append(section);

		renderHook(() => useScrollSpy(["court"]));
		// 上下邊界合計 100%，判定區是一條線；比例為 0，比視窗高很多的段落碰到線就算
		expect(observe.mock.calls[0][1]).toEqual({ rootMargin: "-40% 0px -60% 0px", threshold: 0 });

		document.body.replaceChildren();
	});
});
