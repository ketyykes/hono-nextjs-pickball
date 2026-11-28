import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { useLeaveConfirm } from "./useLeaveConfirm";

let link: HTMLAnchorElement;
let linkListener: Mock<(event: Event) => void>;

beforeEach(() => {
	link = document.createElement("a");
	link.setAttribute("href", "/quiz");
	document.body.appendChild(link);
	// 模擬 React 掛在 root 的 bubble 階段 listener（例如 Next Link 的 onClick）：
	// 確認 hook 在它之前攔下、且不讓事件傳過去
	linkListener = vi.fn<(event: Event) => void>();
	link.addEventListener("click", linkListener);
});

afterEach(() => {
	link.remove();
});

function clickLink(init: MouseEventInit = {}): MouseEvent {
	const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init });
	link.dispatchEvent(event);
	return event;
}

describe("useLeaveConfirm", () => {
	it("啟用時攔截站內連結並在確認後才導航", () => {
		const onNavigate = vi.fn();
		const { result } = renderHook(() =>
			// 每次 render 都是新函式：listener 不可因此重新註冊或讀到過期的 onNavigate
			useLeaveConfirm({ active: true, onNavigate: (url) => onNavigate(url) }),
		);

		let event!: MouseEvent;
		act(() => {
			event = clickLink();
		});
		expect(event.defaultPrevented).toBe(true);
		expect(linkListener).not.toHaveBeenCalled();
		expect(onNavigate).not.toHaveBeenCalled();
		expect(result.current.pendingHref).toBe("/quiz");

		act(() => {
			result.current.stay();
		});
		expect(result.current.pendingHref).toBeNull();
		expect(onNavigate).not.toHaveBeenCalled();

		act(() => {
			clickLink();
		});
		act(() => {
			result.current.leave();
		});
		expect(onNavigate).toHaveBeenCalledTimes(1);
		expect(onNavigate).toHaveBeenCalledWith("/quiz");

		// 按住 Meta 是開新分頁，不攔截
		let metaEvent!: MouseEvent;
		act(() => {
			metaEvent = clickLink({ metaKey: true });
		});
		expect(metaEvent.defaultPrevented).toBe(false);
		expect(result.current.pendingHref).toBeNull();
	});

	it("未啟用時不攔截連結", () => {
		const onNavigate = vi.fn();
		// 先啟用再關閉：關閉後 listener 必須已移除
		const { result, rerender } = renderHook(
			({ active }: { active: boolean }) => useLeaveConfirm({ active, onNavigate }),
			{ initialProps: { active: true } },
		);
		rerender({ active: false });

		let event!: MouseEvent;
		act(() => {
			event = clickLink();
		});

		expect(event.defaultPrevented).toBe(false);
		expect(linkListener).toHaveBeenCalledTimes(1);
		expect(result.current.pendingHref).toBeNull();
		expect(onNavigate).not.toHaveBeenCalled();
	});
});
