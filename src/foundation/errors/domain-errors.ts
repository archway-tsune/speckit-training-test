/**
 * 共通ドメインエラークラス
 * ECサイト向けアーキテクチャ基盤 - ドメイン横断エラー定義
 *
 * AppError を継承し、固定の ErrorCode を持つ。
 * handleError() が instanceof AppError で自動処理する。
 */
import { AppError, ErrorCode } from './handler';

/** リソースが見つからない場合にスローするエラー。handleError() が自動で 404 レスポンスに変換する */
export class NotFoundError extends AppError {
  constructor(message = 'リソースが見つかりません') {
    super(ErrorCode.NOT_FOUND, message);
    this.name = 'NotFoundError';
  }
}

/** ドメイン操作が未実装の場合にスローするエラー。handleError() が自動で 501 レスポンスに変換する */
export class NotImplementedError extends AppError {
  constructor(domain: string, operation: string) {
    super(
      ErrorCode.NOT_IMPLEMENTED,
      `${domain}.${operation} は未実装です`
    );
    this.name = 'NotImplementedError';
  }
}
