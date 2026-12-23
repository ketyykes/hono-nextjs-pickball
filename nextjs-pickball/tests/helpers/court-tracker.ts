import type { Team } from "@pickball/core/scoreboard/types";

// 只依規則書 5.B 搬動四位球員的站位追蹤器：刻意不看分數，也不使用被測模組的任何函式，
// 才能獨立驗證 resolveServeSide
export interface CourtTracker {
	right: Record<Team, string>;
	left: Record<Team, string>;
	servingTeam: Team;
	server: string;
	isSecondServer: boolean;
}

export function startTracker(firstServer: Team): CourtTracker {
	const right = { us: "us-A", them: "them-A" };
	return {
		right,
		left: { us: "us-B", them: "them-B" },
		servingTeam: firstServer,
		server: right[firstServer],
		isSecondServer: true, // 開局的先發球員視為第二發球員（5.B.2）
	};
}

export function trackRally(court: CourtTracker, winner: Team): CourtTracker {
	const { servingTeam, right, left } = court;
	// 發球方得分：兩位隊友互換左右，同一人續發
	if (winner === servingTeam) {
		return {
			...court,
			right: { ...right, [servingTeam]: left[servingTeam] },
			left: { ...left, [servingTeam]: right[servingTeam] },
		};
	}
	// 第一發球員失球：隊友在原地接著發
	if (!court.isSecondServer) {
		const partner = court.server === right[servingTeam] ? left[servingTeam] : right[servingTeam];
		return { ...court, server: partner, isSecondServer: true };
	}
	// 換發：由對方站在右側的球員先發
	return { ...court, servingTeam: winner, server: right[winner], isSecondServer: false };
}
