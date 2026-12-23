import { afterEach, describe, expect, it, vi } from "vitest";
import { loadMyName, saveMyName } from "./my-name-storage";

describe("看板上自己的名字", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		localStorage.clear();
	});

	it("名字存在這台裝置，取消即移除，儲存不可用時當作沒有選", () => {
		expect(loadMyName()).toBe("");
		saveMyName("王小明");
		expect(localStorage.getItem("live-board:my-name:v1")).toBe("王小明");
		expect(loadMyName()).toBe("王小明");
		saveMyName("");
		expect(localStorage.getItem("live-board:my-name:v1")).toBeNull();
		expect(loadMyName()).toBe("");

		const blocked = () => {
			throw new Error("儲存不可用");
		};
		vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
		expect(() => saveMyName("王小明")).not.toThrow();
		expect(() => saveMyName("")).not.toThrow();
		expect(loadMyName()).toBe("");
	});
});
