// lib/scoreboard/recording/network-free.test.ts
//
// 守門測試：影片與字幕只存在使用者裝置，錄影相關程式碼不得發出任何網路請求，也不得接上雲端同步層。
// 以字串比對掃描非測試原始碼即可：這些 API 沒有別名可繞，命中就代表有人把錄影資料往外送。
// 路徑以 process.cwd() 為基準（vitest root 即本 workspace），理由同 app/emojiFree.test.ts。
import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const WORKSPACE_ROOT = process.cwd();
const SCAN_DIRS = ["lib/scoreboard/recording", "components/scoreboard/recording"];
const SCAN_FILES = [
	"hooks/useRecordingSession.ts",
	"hooks/useLeaveConfirm.ts",
	"hooks/useDraggablePosition.ts",
];
const FORBIDDEN = ["fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket", "EventSource", "@/lib/sync/"];

function isSourceFile(name: string): boolean {
	return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name);
}

function collectSources(): string[] {
	const files: string[] = [];
	for (const dir of SCAN_DIRS) {
		for (const name of readdirSync(join(WORKSPACE_ROOT, dir))) {
			if (isSourceFile(name)) files.push(join(dir, name));
		}
	}
	for (const file of SCAN_FILES) {
		if (existsSync(join(WORKSPACE_ROOT, file))) files.push(file);
	}
	return files;
}

describe("錄影模組網路守門", () => {
	it("錄影相關模組不發出任何網路請求", () => {
		const files = collectSources();
		// 少掃到任何一支 hook 或目錄為空都代表路徑失效，守門會空轉
		expect(files.length).toBeGreaterThan(SCAN_FILES.length);
		expect(files).toEqual(expect.arrayContaining(SCAN_FILES));

		const hits: string[] = [];
		for (const file of files) {
			const source = readFileSync(join(WORKSPACE_ROOT, file), "utf8");
			for (const word of FORBIDDEN) {
				if (source.includes(word)) hits.push(`${file}: ${word}`);
			}
		}
		expect(hits).toEqual([]);
	});
});
