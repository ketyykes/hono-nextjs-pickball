// 休息次數基準與開新球聚的純函式。規則只決定 restCount 的「取得方式」，
// 候選排序（candidates／allocation）不受影響，因此新人與恢復出場者的值在寫入時就定下。

import type { RestSettlement } from "./round";
import type { Round } from "./round-types";
import type { Player } from "./types";

/**
 * 其他出場中參賽者休息次數的最小值；沒有時為 null。
 * 排除本人是因為本人的值正是要被決定的對象；排除暫停出場者是因為他們的次數不會增加，
 * 不能代表目前輪轉的位置。
 * 前提：restCount 為非負整數（PlayerSchema 已保證）；不對 NaN 等非法值做額外處理。
 */
export function restBaseline(players: readonly Player[], selfId: string): number | null {
	let baseline: number | null = null;
	for (const player of players) {
		if (player.id === selfId || !player.isActive) continue;
		if (baseline === null || player.restCount < baseline) baseline = player.restCount;
	}
	return baseline;
}

/**
 * 新增或恢復出場時應採用的休息次數：只升不降。
 * 直接改成基準會讓短暫暫停的人被降級，回來後反而要多休息，等於懲罰暫停；
 * 取較大者則保留本人已累積的次數。沒有基準時原樣保留本人的值。
 */
export function restCountOnJoin(players: readonly Player[], selfId: string, ownRestCount: number): number {
	const baseline = restBaseline(players, selfId);
	return baseline === null ? ownRestCount : Math.max(ownRestCount, baseline);
}

/**
 * 開新球聚時要歸零的休息次數，依名單順序、只列次數大於 0 者。
 * 暫停出場者也要歸零，否則他們恢復出場時會帶著上一場球聚的舊次數。
 */
export function newSessionRestResets(players: readonly Player[]): RestSettlement[] {
	return players.filter((player) => player.restCount > 0).map((player) => ({ id: player.id, restCount: 0 }));
}

/** 有進行中的回合，或任一參賽者仍帶有休息次數時，開新球聚才有東西可清。 */
export function canStartNewSession(players: readonly Player[], round: Round | null): boolean {
	return round !== null || players.some((player) => player.restCount > 0);
}
