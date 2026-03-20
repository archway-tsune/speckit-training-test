/**
 * エラーマスキング
 * ECサイト向けアーキテクチャ基盤 - クライアント向けエラーマスク
 */
import { maskErrorForClient, type ApiError } from './handler';

/**
 * 機密情報パターン（マスキング対象）
 */
const SENSITIVE_PATTERNS = [
  /password\s*[=:]\s*\S+/gi,
  /token\s*[=:]\s*\S+/gi,
  /secret\s*[=:]\s*\S+/gi,
  /api[_-]?key\s*[=:]\s*\S+/gi,
  /authorization\s*[=:]\s*\S+/gi,
  /bearer\s+\S+/gi,
];

/** メッセージ文字列からパスワード・トークン・APIキー等の機密情報を [REDACTED] に置換する。ログ出力前に使う */
export function maskSensitiveInfo(message: string): string {
  let masked = message;
  for (const pattern of SENSITIVE_PATTERNS) {
    masked = masked.replace(pattern, '[REDACTED]');
  }
  return masked;
}

/** エラーをログ出力用の文字列にフォーマットする。機密情報は自動マスキングされる */
export function formatErrorForLog(error: unknown): string {
  if (error instanceof Error) {
    const message = maskSensitiveInfo(error.message);
    const stack = error.stack ? maskSensitiveInfo(error.stack) : '';
    return `${error.name}: ${message}\n${stack}`;
  }
  return String(error);
}

// Re-export for convenience
export { maskErrorForClient, type ApiError };
