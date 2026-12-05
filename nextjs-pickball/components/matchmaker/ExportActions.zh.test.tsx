// components/matchmaker/ExportActions.zh.test.tsx
// regression guard：文案搬進翻譯檔後，中文語系的停用說明與列印被阻擋提示必須逐字等於搬移前的原句，
// 避免搬移時悄悄改字或漏全形標點。字面量取自 main 原檔的 ExportActions.tsx 與 print-guard.ts。
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExportActions } from "./ExportActions";
import type { ExportScene } from "@/lib/matchmaker/export-scene";

const ORIGINAL_NO_ROUND = "需先產生本輪對戰才能匯出。";
const ORIGINAL_PRINT_BLOCKED =
	"目前無法開啟列印，請確認瀏覽器已允許本頁開啟彈出視窗權限後再試一次，或改用瀏覽器選單的列印功能（Ctrl／Cmd + P）。";

const scene: ExportScene = {
	background: "#FFFFFF",
	width: 800,
	height: 300,
	title: "標題",
	courts: [],
};

describe("ExportActions（中文語系）", () => {
	it("中文語系的停用說明與列印被阻擋提示逐字維持原句", async () => {
		const noRound = render(<ExportActions scene={null} fileName="round-1.jpg" exportJpg={vi.fn()} />);
		expect(screen.getByText(ORIGINAL_NO_ROUND)).not.toBeNull();
		noRound.unmount();

		const printer = vi.fn(() => {
			throw new Error("blocked");
		});
		const user = userEvent.setup();
		render(<ExportActions scene={scene} fileName="round-1.jpg" exportJpg={vi.fn()} printer={printer} />);
		await user.click(screen.getByRole("button", { name: "列印 PDF" }));
		expect(screen.getByRole("alert").textContent).toBe(ORIGINAL_PRINT_BLOCKED);
	});
});
