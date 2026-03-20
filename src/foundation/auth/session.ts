/**
 * セッション管理
 * ECサイト向けアーキテクチャ基盤 - 認証基盤
 */
import { z } from 'zod';

/** ユーザーロールの Zod スキーマ。buyer（購入者）と admin（管理者）の2種を定義する */
export const RoleSchema = z.enum(['buyer', 'admin']);
/** ユーザーロール型。'buyer' | 'admin' */
export type Role = z.infer<typeof RoleSchema>;

/** セッションデータの Zod スキーマ。userId と role のみ保持する最小構成 */
export const SessionDataSchema = z.object({
  userId: z.string().uuid(),
  role: RoleSchema,
});
export type SessionData = z.infer<typeof SessionDataSchema>;

/**
 * セッション生成入力
 */
const CreateSessionInputSchema = z.object({
  userId: z.string().min(1, 'ユーザーIDは必須です').uuid('有効なUUID形式で入力してください'),
  role: RoleSchema,
});

// インメモリセッションストア（本番では外部ストアに置き換え）
const sessionStore = new Map<string, { data: SessionData; expiresAt: Date }>();

/**
 * セキュアなセッションIDを生成
 */
function generateSessionId(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** ユーザーID・ロールからセッションを生成しインメモリストアに保存する。ログイン成功時に呼ぶ */
export async function createSession(input: {
  userId: string;
  role: Role;
}): Promise<SessionData> {
  // バリデーション
  const validated = CreateSessionInputSchema.parse(input);

  const sessionData: SessionData = {
    userId: validated.userId,
    role: validated.role,
  };

  // セッションIDを生成してストアに保存
  const sessionId = generateSessionId();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24時間後

  sessionStore.set(sessionId, { data: sessionData, expiresAt });

  return sessionData;
}

/** セッションIDからセッションデータを取得する。期限切れの場合は自動削除して null を返す */
export async function getSession(sessionId: string): Promise<SessionData | null> {
  const session = sessionStore.get(sessionId);

  if (!session) {
    return null;
  }

  // 有効期限チェック
  if (session.expiresAt < new Date()) {
    sessionStore.delete(sessionId);
    return null;
  }

  return session.data;
}

/** セッションをストアから削除する。ログアウト時に呼ぶ */
export async function destroySession(sessionId: string): Promise<void> {
  sessionStore.delete(sessionId);
}

/** セッションデータが有効か検証する型ガード。null/undefined や不正な構造を false として判定する */
export function isSessionValid(session: SessionData | null | undefined): session is SessionData {
  if (!session) {
    return false;
  }

  const result = SessionDataSchema.safeParse(session);
  return result.success;
}

/** 未認証（ログインが必要）時にスローするエラー。handleError() が自動で 401 レスポンスに変換する */
export class UnauthorizedError extends Error {
  constructor(message = 'ログインが必要です') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

/** セッションを検証し、無効なら UnauthorizedError をスローする。認証必須のAPIハンドラ先頭で呼ぶ */
export function requireSession(session: SessionData | null | undefined): SessionData {
  if (!isSessionValid(session)) {
    throw new UnauthorizedError();
  }
  return session;
}

/** SessionData に有効期限を追加した拡張型。ストア内部で使用する */
export interface Session extends SessionData {
  expiresAt: Date;
}
