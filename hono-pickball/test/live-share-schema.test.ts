import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
// 官方要求：import main 模組，src/ 改動時測試才會自動重跑。
import "../src/index";

// 直接以 SQL 驗證 migration 建出的 schema，不經 getDb，避免與查詢層耦合。
// storage 以測試檔隔離，同檔 it 共用資料，所以各 it 使用自己的 id／email。

function getTestDb(): D1Database {
	if (!env.DB) {
		throw new Error("env.DB 不存在：測試夾具未帶入 env.local 的 D1 binding");
	}
	return env.DB;
}

const NOW = 1_700_000_000_000;
const TTL_MS = 12 * 60 * 60 * 1000;

async function insertUser(db: D1Database, id: string, email: string) {
	await db
		.prepare(
			"INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)",
		)
		.bind(id, "測試使用者", email, NOW, NOW)
		.run();
}

async function countRows(db: D1Database, sql: string, ...params: unknown[]) {
	const row = await db.prepare(sql).bind(...params).first<{ n: number }>();
	return row?.n;
}

const INSERT_SHARE_SQL =
	"INSERT INTO matchmaker_live_shares (user_id, token_hash, version, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)";

function insertShare(db: D1Database, userId: string, tokenHash: string) {
	return db
		.prepare(INSERT_SHARE_SQL)
		.bind(userId, tokenHash, 1, NOW, NOW + TTL_MS, NOW)
		.run();
}

describe("matchmaker_live_shares 資料表", () => {
	it("matchmaker_live_shares 可由 migration 建立並寫入讀回", async () => {
		const db = getTestDb();
		await insertUser(db, "ls-rw-user", "ls-rw@example.com");
		await db
			.prepare(INSERT_SHARE_SQL)
			.bind("ls-rw-user", "hash-rw", 3, NOW + 1, NOW + 2, NOW + 3)
			.run();

		const row = await db
			.prepare(
				"SELECT user_id, token_hash, version, created_at, expires_at, updated_at FROM matchmaker_live_shares WHERE user_id = ?",
			)
			.bind("ls-rw-user")
			.first();

		expect(row).toEqual({
			user_id: "ls-rw-user",
			token_hash: "hash-rw",
			version: 3,
			created_at: NOW + 1,
			expires_at: NOW + 2,
			updated_at: NOW + 3,
		});
	});

	it("matchmaker_live_shares 每位使用者只能有一列", async () => {
		const db = getTestDb();
		await insertUser(db, "ls-pk-a", "ls-pk-a@example.com");
		await insertUser(db, "ls-pk-b", "ls-pk-b@example.com");
		await insertShare(db, "ls-pk-a", "hash-pk-a-1");

		// 比對完整訊息：表不存在時同樣會拋錯，只比對「拋錯」會在 migration 之前就先綠
		await expect(insertShare(db, "ls-pk-a", "hash-pk-a-2")).rejects.toThrow(
			/UNIQUE constraint failed: matchmaker_live_shares\.user_id|PRIMARY KEY/,
		);
		await insertShare(db, "ls-pk-b", "hash-pk-b-1");

		expect(
			await countRows(
				db,
				"SELECT COUNT(*) AS n FROM matchmaker_live_shares WHERE user_id IN (?, ?)",
				"ls-pk-a",
				"ls-pk-b",
			),
		).toBe(2);
	});

	it("matchmaker_live_shares 的 token_hash 不可重複", async () => {
		const db = getTestDb();
		await insertUser(db, "ls-hash-a", "ls-hash-a@example.com");
		await insertUser(db, "ls-hash-b", "ls-hash-b@example.com");
		await insertShare(db, "ls-hash-a", "hash-shared");

		await expect(insertShare(db, "ls-hash-b", "hash-shared")).rejects.toThrow(
			/UNIQUE constraint failed: matchmaker_live_shares\.token_hash/,
		);
		expect(
			await countRows(
				db,
				"SELECT COUNT(*) AS n FROM matchmaker_live_shares WHERE token_hash = ?",
				"hash-shared",
			),
		).toBe(1);
	});

	it("刪除使用者時其 matchmaker_live_shares 一併刪除", async () => {
		const db = getTestDb();
		const userId = "ls-cascade-user";
		await insertUser(db, userId, "ls-cascade@example.com");
		await insertShare(db, userId, "hash-cascade");
		// 先確認資料確實建立，避免刪除後的 0 是恆真
		expect(
			await countRows(db, "SELECT COUNT(*) AS n FROM matchmaker_live_shares WHERE user_id = ?", userId),
			"刪除前應有 1 列",
		).toBe(1);

		await db.prepare("DELETE FROM user WHERE id = ?").bind(userId).run();

		expect(
			await countRows(db, "SELECT COUNT(*) AS n FROM matchmaker_live_shares WHERE user_id = ?", userId),
			"刪除後應為 0 列",
		).toBe(0);
	});
});
