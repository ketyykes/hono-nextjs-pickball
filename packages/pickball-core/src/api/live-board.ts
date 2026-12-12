import { z } from "zod";

/** 分享碼：32 bytes 亂數的 base64url（無 padding），固定 43 字元。 */
export const LIVE_BOARD_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** 分享連結的有效期間：12 小時。 */
export const LIVE_SHARE_TTL_MS = 12 * 60 * 60 * 1000;

/** 公開看板端點讀取 body 的上限；分享碼本身只有 43 字元，超過就不必解析。 */
export const LIVE_BOARD_READ_BODY_LIMIT_BYTES = 1024;

/**
 * 公開看板端點所有失敗共用的錯誤碼。
 * 不併入 API_ERROR_CODES：後者是使用者資料 API 的傳輸層錯誤類別，只屬於需登入的路由。
 */
export const LIVE_BOARD_UNAVAILABLE = "LIVE_BOARD_UNAVAILABLE";

const IsoDateTimeSchema = z.iso.datetime();

// 看板內序號：指向 players 陣列的索引，取代參賽者 id，避免把資料庫的鍵外露。
const PlayerIndexSchema = z.number().int().nonnegative();

// 每個物件都用 strictObject：投影日後多帶任何欄位（例如強度分數）都會在解析時被擋下，
// 而不是被靜默放行到公開回應。
const LiveBoardPlayerSchema = z.strictObject({
  // 已離開名單的參賽者三者皆為 null。
  name: z.string().nullable(),
  colorFrom: z.string().nullable(),
  colorTo: z.string().nullable(),
});

const LiveBoardMatchSchema = z.strictObject({
  courtNumber: z.number().int().positive(),
  // 計分中視為 pending：進行中的比分不外露。
  status: z.enum(["pending", "completed"]),
  teams: z.tuple([z.array(PlayerIndexSchema), z.array(PlayerIndexSchema)]),
  score: z.strictObject({ teamA: z.number().int().nonnegative(), teamB: z.number().int().nonnegative() }).nullable(),
  winner: z.enum(["teamA", "teamB", "draw"]).nullable(),
});

const LiveBoardRoundSchema = z.strictObject({
  roundNumber: z.number().int().positive(),
  matches: z.array(LiveBoardMatchSchema),
  resting: z.array(PlayerIndexSchema),
});

const LiveBoardNextUpTierSchema = z.strictObject({
  players: z.array(PlayerIndexSchema),
  outlook: z.enum(["play", "partial", "rest", "unknown"]),
});

/** 公開看板：只含白名單欄位。 */
export const LiveBoardSchema = z.strictObject({
  expiresAt: IsoDateTimeSchema,
  players: z.array(LiveBoardPlayerSchema),
  round: LiveBoardRoundSchema.nullable(),
  nextUp: z.array(LiveBoardNextUpTierSchema),
});

/** POST /api/live-board 的成功回應。 */
export const LiveBoardResponseSchema = z.strictObject({ board: LiveBoardSchema });

/** 分享的時間資訊；不含分享碼與雜湊。 */
export const LiveShareSchema = z.strictObject({
  createdAt: IsoDateTimeSchema,
  expiresAt: IsoDateTimeSchema,
});

/** GET /api/matchmaker/live-share：沒有分享或已過期為 null。 */
export const LiveShareGetResponseSchema = z.strictObject({ share: LiveShareSchema.nullable() });

/** POST /api/matchmaker/live-share：分享碼只在這個回應出現一次。 */
export const LiveShareCreateResponseSchema = z.strictObject({
  token: z.string().regex(LIVE_BOARD_TOKEN_PATTERN),
  createdAt: IsoDateTimeSchema,
  expiresAt: IsoDateTimeSchema,
});

/** 公開看板端點的統一失敗 body。 */
export const LiveBoardUnavailableBodySchema = z.strictObject({ error: z.literal(LIVE_BOARD_UNAVAILABLE) });

export type LiveBoard = z.infer<typeof LiveBoardSchema>;
export type LiveBoardResponse = z.infer<typeof LiveBoardResponseSchema>;
export type LiveShare = z.infer<typeof LiveShareSchema>;
export type LiveShareGetResponse = z.infer<typeof LiveShareGetResponseSchema>;
export type LiveShareCreateResponse = z.infer<typeof LiveShareCreateResponseSchema>;
export type LiveBoardUnavailableBody = z.infer<typeof LiveBoardUnavailableBodySchema>;
