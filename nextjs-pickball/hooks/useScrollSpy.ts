import { useEffect, useState } from "react";

// 判定區為視窗高度 40% 處的線以上，往上不設限：段落開頭越過這條線就一直算在內。
// 不能要求露出比例，比視窗高很多的段落（手機上常見）永遠達不到。
const OBSERVER_OPTIONS: IntersectionObserverInit = { rootMargin: "1000000px 0px -60% 0px", threshold: 0 };

// 觀察一組 section id（依畫面順序），回傳開頭已越過判定線的最後一段；都還沒越過時為 null。
// 用於 sticky TOC 的 active link 切換。
export function useScrollSpy(ids: string[]): string | null {
	const [activeId, setActiveId] = useState<string | null>(null);

	useEffect(() => {
		const elements = ids
			.map((id) => document.getElementById(id))
			.filter((el): el is HTMLElement => el !== null);

		if (elements.length === 0) return;

		const passed = new Set<string>();
		const observer = new IntersectionObserver((entries) => {
			for (const { target, isIntersecting } of entries) {
				if (isIntersecting) passed.add(target.id);
				else passed.delete(target.id);
			}
			setActiveId(ids.findLast((id) => passed.has(id)) ?? null);
		}, OBSERVER_OPTIONS);

		for (const el of elements) observer.observe(el);

		return () => observer.disconnect();
	}, [ids]);

	return activeId;
}
