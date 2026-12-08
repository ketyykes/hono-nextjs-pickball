import type { Round } from "@pickball/core/matchmaker/round-types";

export function subscribePageRevisit(
	_onRevisit: () => void,
	_options: { watchLocalRound: boolean },
): () => void {
	return () => {};
}

export function createRemoteRoundReader(
	_userId: string,
	_handlers: { onRound: (round: Round) => void; onUnauthorized: () => void },
): { read: () => void; dispose: () => void } {
	return { read: () => {}, dispose: () => {} };
}
