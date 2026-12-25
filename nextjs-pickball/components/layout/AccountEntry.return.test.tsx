import { cleanup, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useSession } from "@/hooks/useSession";
import zh from "@/messages/zh-TW.json";
import { AccountEntry } from "./AccountEntry";

const { usePathname } = vi.hoisted(() => ({ usePathname: vi.fn() }));
vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname }));

it("只有對戰分配頁的登入連結帶上來源頁", () => {
	vi.mocked(useSession).mockReturnValue({ status: "ready", authEnabled: true, user: null, refresh: vi.fn() });
	const hrefAt = (pathname: string) => {
		usePathname.mockReturnValue(pathname);
		render(<AccountEntry solid />);
		const href = screen.getByRole("link", { name: zh.account.signIn }).getAttribute("href");
		cleanup();
		return href;
	};
	expect(hrefAt("/matchmaker/players")).toBe("/login?from=/matchmaker/players");
	expect(hrefAt("/quiz")).toBe("/login");
});
