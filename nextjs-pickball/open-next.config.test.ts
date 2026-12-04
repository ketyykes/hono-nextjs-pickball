import { describe, expect, it } from "vitest";
import config from "./open-next.config";

const EXPECTED_CACHE_NAME = "cf-static-assets-incremental-cache";

/**
 * 解析 incrementalCache override：必須是（可能為非同步的）載入函式，
 * 呼叫後回傳帶有 name 的快取實作物件。
 */
async function resolveCacheName(override: unknown): Promise<string | undefined> {
	if (typeof override !== "function") {
		return undefined;
	}
	const loaded: unknown = await override();
	if (typeof loaded === "object" && loaded !== null && "name" in loaded) {
		return String(loaded.name);
	}
	return undefined;
}

/** middleware 為聯集型別，只有 external 變體帶 override，需先窄化 */
function getMiddlewareIncrementalCache(): unknown {
	const middleware = config.middleware;
	if (middleware && "override" in middleware) {
		return middleware.override?.incrementalCache;
	}
	return undefined;
}

describe("open-next.config", () => {
	it("預產頁使用 Workers 靜態資源快取並啟用快取攔截", async () => {
		// default server 與 middleware 都要掛上靜態資源快取
		expect(typeof config.default.override?.incrementalCache).toBe("function");
		expect(typeof getMiddlewareIncrementalCache()).toBe("function");
		expect(await resolveCacheName(config.default.override?.incrementalCache)).toBe(EXPECTED_CACHE_NAME);
		expect(await resolveCacheName(getMiddlewareIncrementalCache())).toBe(EXPECTED_CACHE_NAME);
		expect(config.dangerous?.enableCacheInterception).toBe(true);
	});
});
