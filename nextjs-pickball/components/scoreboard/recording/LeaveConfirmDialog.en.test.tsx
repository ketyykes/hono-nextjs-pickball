import { describe, expect, it, vi } from "vitest";
import { getDefaultNormalizer, render, screen, within } from "@testing-library/react";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import en from "@/messages/en.json";
import { LeaveConfirmDialog } from "./LeaveConfirmDialog";

// 中文比對不可合併空白也不可修剪，才抓得到「多一個空白」「少一個句號」這類變異
const EXACT_TEXT = { normalizer: getDefaultNormalizer({ collapseWhitespace: false, trim: false }) };

function renderDialog(recording: boolean) {
	return render(
		<LeaveConfirmDialog open recording={recording} onStay={vi.fn()} onLeave={vi.fn()} />,
	);
}

describe("LeaveConfirmDialog 英文語系", () => {
	it("英文語系錄影中與已停止的離開確認各為完整英文句子", () => {
		setTestLocale("en");

		const recordingView = renderDialog(true);
		const recordingDialog = screen.getByRole("alertdialog", { name: "Recording not saved" });
		const recordingDescription = within(recordingDialog).getByText(
			en.recording.leave.descriptionRecording,
		);
		expect(recordingDescription.textContent).toBe(en.recording.leave.descriptionRecording);
		expect(recordingDescription.textContent).toContain("Leaving stops the recording.");
		expect(within(recordingDialog).getByRole("button", { name: "Stay on this page" })).toBeTruthy();
		expect(within(recordingDialog).getByRole("button", { name: "Leave anyway" })).toBeTruthy();
		expect(recordingDialog.textContent).not.toMatch(CJK_PATTERN);
		recordingView.unmount();

		const stoppedView = renderDialog(false);
		const stoppedDialog = screen.getByRole("alertdialog", { name: "Recording not saved" });
		const stoppedDescription = within(stoppedDialog).getByText(
			en.recording.leave.descriptionStopped,
		);
		expect(stoppedDescription.textContent).toBe(en.recording.leave.descriptionStopped);
		expect(stoppedDescription.textContent).toMatch(/^The video is kept for now/);
		expect(stoppedDescription.textContent).not.toContain("Leaving stops");
		expect(within(stoppedDialog).getByRole("button", { name: "Stay on this page" })).toBeTruthy();
		expect(within(stoppedDialog).getByRole("button", { name: "Leave anyway" })).toBeTruthy();
		expect(stoppedDialog.textContent).not.toMatch(CJK_PATTERN);
		stoppedView.unmount();
	});

	it("中文語系的離開確認說明與變更前逐字相同", () => {
		const recordingView = renderDialog(true);
		const recordingDialog = screen.getByRole("alertdialog", { name: "錄影尚未存檔" });
		expect(
			within(recordingDialog).getByText(
				"離開後錄影會停止。影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。",
				EXACT_TEXT,
			),
		).toBeTruthy();
		expect(within(recordingDialog).getByRole("button", { name: "留在此頁" }).textContent).toBe("留在此頁");
		expect(within(recordingDialog).getByRole("button", { name: "仍要離開" }).textContent).toBe("仍要離開");
		recordingView.unmount();

		renderDialog(false);
		const stoppedDialog = screen.getByRole("alertdialog", { name: "錄影尚未存檔" });
		expect(
			within(stoppedDialog).getByText(
				"影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。",
				EXACT_TEXT,
			),
		).toBeTruthy();
	});
});
