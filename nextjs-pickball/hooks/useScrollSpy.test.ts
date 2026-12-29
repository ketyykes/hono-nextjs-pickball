import { afterEach, beforeEach, describe, it, expect } from "vitest";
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

	it("回傳開頭已越過判定線的最後一段，都還沒越過時為 null", () => {
		const sections = ["court", "serve", "scoring"].map((id) => {
			const section = document.createElement("section");
			section.id = id;
			return section;
		});
		document.body.append(...sections);
		const [court, serve, scoring] = sections;
		// 清單的參考改變會重新觀察，所以和 TocBar 一樣用固定的陣列
		const ids = sections.map(({ id }) => id);
		const { result } = renderHook(() => useScrollSpy(ids));
		const trigger = (section: Element, passed: boolean) => act(() => mock.triggerIntersect(section, passed));

		trigger(court, true);
		// 跳到後面時，瀏覽器回報的順序不固定，以段落順序為準
		trigger(scoring, true);
		trigger(serve, true);
		expect(result.current).toBe("scoring");
		// 往回讀
		trigger(scoring, false);
		expect(result.current).toBe("serve");
		// 回到首屏
		trigger(serve, false);
		trigger(court, false);
		expect(result.current).toBeNull();

		document.body.replaceChildren();
	});
});
