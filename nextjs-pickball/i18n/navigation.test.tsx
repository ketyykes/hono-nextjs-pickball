import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";

// 需要驗證真實 next-intl 的導覽行為，所以解除全域替身
vi.unmock("next-intl");
vi.unmock("@/i18n/navigation");

const { linkProps, push } = vi.hoisted(() => ({
	linkProps: [] as Array<Record<string, unknown>>,
	push: vi.fn(),
}));

vi.mock("next/link", () => ({
	default: (props: Record<string, unknown> & { children?: React.ReactNode }) => {
		linkProps.push(props);
		return <a href={String(props.href)}>{props.children}</a>;
	},
}));

// createNavigation 建立時就會讀取 redirect 等匯出，所以保留原模組其餘部分
vi.mock("next/navigation", async (importOriginal) => ({
	...(await importOriginal<typeof import("next/navigation")>()),
	useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
	usePathname: () => "/en",
}));

function renderInEnglish(ui: React.ReactNode) {
	return render(
		<NextIntlClientProvider locale="en" messages={{}}>
			{ui}
		</NextIntlClientProvider>,
	);
}

describe("真實 next-intl 導覽", () => {
	it("Link 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes", () => {
		linkProps.length = 0;
		renderInEnglish(
			<Link href="/tour" transitionTypes={["nav-forward"]}>
				tour
			</Link>,
		);
		const last = linkProps[linkProps.length - 1];
		expect(last.href).toBe("/en/tour");
		expect(last.transitionTypes).toEqual(["nav-forward"]);
	});

	it("useRouter().push 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes", () => {
		push.mockClear();
		function Pusher() {
			const router = useRouter();
			router.push("/", { transitionTypes: ["nav-back"] });
			return null;
		}
		renderInEnglish(<Pusher />);
		expect(push).toHaveBeenCalledTimes(1);
		const [href, options] = push.mock.calls[0];
		expect(href).toBe("/en");
		expect(options).toEqual(
			expect.objectContaining({ transitionTypes: ["nav-back"] }),
		);
	});
});
