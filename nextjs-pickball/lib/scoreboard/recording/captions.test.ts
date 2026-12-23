import { describe, it, expect } from "vitest";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { playRallies } from "@/tests/helpers/play-rallies";
import { describeScoreCaption } from "@/tests/zh-text/captions";
import {
	buildCaptionCues,
	describeScoreCaption as describeCaptionDescriptors,
	formatSrtTimestamp,
	serializeSrt,
} from "./captions";

function playingState(overrides: Partial<ScoreboardState>): ScoreboardState {
	return { ...createInitialState(), status: "playing", ...overrides };
}

describe("captions", () => {
	it("雙打字幕顯示比分、發球方、發球員編號與發球位置", () => {
		const state = playingState({
			mode: "doubles",
			scores: { us: 7, them: 5 },
			servingTeam: "them",
			serverNumber: 2,
		});

		// 沒有得分歷史，退回分數奇偶：對方 5 分為奇數 → 左場
		expect(describeScoreCaption(state)).toBe("我方 7 : 5 對方\n對方發球 #2 · 左場");
	});

	it("雙打字幕的發球位置依得分歷史判定", () => {
		// 我方連得 3 分後失去發球權，再以 3 分拿回：總分是奇數，但換發後一律由右場先發
		const state = playRallies(["us", "us", "us", "them", "us", "us"]);

		expect(describeScoreCaption(state)).toBe("我方 3 : 0 對方\n我方發球 #1 · 右場");
	});

	it("單打字幕不顯示發球員編號", () => {
		const state = playingState({
			mode: "singles",
			scores: { us: 4, them: 3 },
			servingTeam: "us",
			serverNumber: 1,
		});

		expect(describeScoreCaption(state)).toBe("我方 4 : 3 對方\n我方發球 · 右場");
	});

	it("落地得分制雙打字幕不顯示發球員編號", () => {
		const state = playingState({
			mode: "doubles",
			scoringMode: "rally",
			scores: { us: 7, them: 5 },
			servingTeam: "them",
			serverNumber: 2,
		});

		expect(describeCaptionDescriptors(state)[1]).toStrictEqual({
			key: "servingSingles",
			params: { team: "them", side: "left" },
		});
	});

	it("比賽結束的字幕顯示勝方", () => {
		const state = playingState({
			scores: { us: 11, them: 9 },
			status: "finished",
			winner: "us",
		});

		expect(describeScoreCaption(state)).toBe("我方 11 : 9 對方\n比賽結束 · 我方獲勝");
		expect(describeScoreCaption({ ...state, scores: { us: 9, them: 11 }, winner: "them" })).toBe(
			"我方 9 : 11 對方\n比賽結束 · 對方獲勝",
		);
	});

	it("連續相同字幕合併、零長度字幕略去，最後一則結束於錄影長度", () => {
		const cues = buildCaptionCues(
			[
				{ atMs: 0, text: "A" },
				{ atMs: 3000, text: "A" },
				{ atMs: 5000, text: "B" },
				{ atMs: 5000, text: "C" },
				{ atMs: 9000, text: "D" },
			],
			12000,
		);

		expect(cues).toEqual([
			{ startMs: 0, endMs: 5000, text: "A" },
			{ startMs: 5000, endMs: 9000, text: "C" },
			{ startMs: 9000, endMs: 12000, text: "D" },
		]);

		// atMs 來自 performance.now()，會帶小數；SRT 只有毫秒解析度，
		// 取整後同一毫秒的段落必須視為零長度而略去
		expect(
			buildCaptionCues(
				[
					{ atMs: 0, text: "A" },
					{ atMs: 5000.2, text: "B" },
					{ atMs: 5000.7, text: "C" },
				],
				8000.4,
			),
		).toEqual([
			{ startMs: 0, endMs: 5000, text: "A" },
			{ startMs: 5000, endMs: 8000, text: "C" },
		]);
	});

	it("SRT 時間格式為時:分:秒,毫秒且序號從 1 開始", () => {
		expect(formatSrtTimestamp(0)).toBe("00:00:00,000");
		expect(formatSrtTimestamp(65432)).toBe("00:01:05,432");
		expect(formatSrtTimestamp(3723004)).toBe("01:02:03,004");

		const srt = serializeSrt([
			{ startMs: 0, endMs: 65432, text: "我方 0 : 0 對方\n我方發球 · 右場" },
			{ startMs: 65432, endMs: 3723004, text: "我方 1 : 0 對方\n我方發球 · 左場" },
		]);

		expect(srt).toBe(
			[
				"1",
				"00:00:00,000 --> 00:01:05,432",
				"我方 0 : 0 對方",
				"我方發球 · 右場",
				"",
				"2",
				"00:01:05,432 --> 01:02:03,004",
				"我方 1 : 0 對方",
				"我方發球 · 左場",
				"",
			].join("\n"),
		);
		expect(srt).not.toContain("\r");
		expect(srt.startsWith("﻿")).toBe(false);
	});
});
