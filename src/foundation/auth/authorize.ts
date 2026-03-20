/**
 * 認可（RBAC）基盤
 * ECサイト向けアーキテクチャ基盤 - 認可チェック
 */
import type { SessionData, Role } from './session';

/**
 * ロール階層（adminはbuyerを包含）
 */
const ROLE_HIERARCHY: Record<Role, Role[]> = {
  buyer: ['buyer'],
  admin: ['admin', 'buyer'],
};

/** 認可失敗時にスローするエラー。API ハンドラの handleError() が自動で 403 レスポンスに変換する */
export class ForbiddenError extends Error {
  constructor(message = 'この操作を行う権限がありません') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

/** セッションが指定ロールを持つか判定する。ロール階層（admin は buyer を包含）を考慮する */
export function hasRole(session: SessionData, requiredRole: Role): boolean {
  const userRoles = ROLE_HIERARCHY[session.role];
  return userRoles.includes(requiredRole);
}

/** セッションが必要ロールを満たすか検証し、不足時は ForbiddenError をスローする。ユースケース先頭で呼ぶ */
export function authorize(
  session: SessionData,
  requiredRole: Role | Role[]
): void {
  if (!session) {
    throw new ForbiddenError('セッションが無効です');
  }

  const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
  const hasRequiredRole = roles.some((role) => hasRole(session, role));

  if (!hasRequiredRole) {
    throw new ForbiddenError();
  }
}

/** ユースケースごとの認可要件を宣言するメタデータ。defineAuthorization() と組み合わせて使う */
export interface AuthorizeMetadata {
  /** 必要なロール */
  requiredRole: Role | Role[];
  /** 操作説明（監査ログ用） */
  action: string;
}

/** ドメインごとの認可要件マップを型安全に定義するヘルパー。各操作の必要ロールと監査ログ用アクション名を宣言する */
export function defineAuthorization<T extends Record<string, AuthorizeMetadata>>(
  config: T
): T {
  return config;
}

// Re-export Role type
export type { Role };

/** ForbiddenError の別名。コード上で「認可エラー」を明示したい場合に使う */
export const AuthorizationError = ForbiddenError;
export type AuthorizationError = ForbiddenError;
