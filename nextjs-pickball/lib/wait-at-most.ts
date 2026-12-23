/** 等 task 完成，最多等 ms 毫秒。逾時也正常結束，由呼叫端以當下的狀態繼續。 */
export async function waitAtMost(task: Promise<unknown>, ms: number): Promise<void> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<void>((resolve) => {
		timer = setTimeout(resolve, ms);
	});
	try {
		await Promise.race([task, timeout]);
	} finally {
		clearTimeout(timer);
	}
}
