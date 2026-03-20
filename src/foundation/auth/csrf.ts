/**
 * CSRF対策
 * ECサイト向けアーキテクチャ基盤 - Double Submit Cookie パターン
 */

// トークンストア（本番では Redis 等に置き換え）
const tokenStore = new Map<string, Set<string>>();

/** CSRFトークン検証失敗時にスローするエラー。状態変更APIのリクエスト検証で使う */
export class CsrfError extends Error {
  constructor(message = 'CSRFトークンが無効です') {
    super(message);
    this.name = 'CsrfError';
  }
}

/**
 * セキュアなトークンを生成する
 */
function generateSecureToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** セッションに紐づくCSRFトークンを生成して返す。フォーム表示時に呼び、hidden フィールドに埋め込む */
export function generateCsrfToken(sessionId: string): string {
  const token = generateSecureToken();

  // セッションに紐づくトークンセットを取得または作成
  let tokens = tokenStore.get(sessionId);
  if (!tokens) {
    tokens = new Set();
    tokenStore.set(sessionId, tokens);
  }

  // 古いトークンを制限（最大10個）
  if (tokens.size >= 10) {
    const oldest = tokens.values().next().value;
    if (oldest) {
      tokens.delete(oldest);
    }
  }

  tokens.add(token);
  return token;
}

/** CSRFトークンを検証する。トークンはワンタイムで、検証成功後に自動削除される */
export function validateCsrfToken(sessionId: string, token: string): boolean {
  if (!token || token.length === 0) {
    return false;
  }

  const tokens = tokenStore.get(sessionId);
  if (!tokens) {
    return false;
  }

  const isValid = tokens.has(token);

  // 使用済みトークンを削除（ワンタイム）
  if (isValid) {
    tokens.delete(token);
  }

  return isValid;
}

/** セッションに紐づくすべてのCSRFトークンを無効化する。ログアウト時に呼ぶ */
export function invalidateAllCsrfTokens(sessionId: string): void {
  tokenStore.delete(sessionId);
}

/** CSRFトークンを検証し、無効な場合は CsrfError をスローする。状態変更APIハンドラの先頭で呼ぶ */
export function requireValidCsrfToken(sessionId: string, token: string): void {
  if (!validateCsrfToken(sessionId, token)) {
    throw new CsrfError();
  }
}
