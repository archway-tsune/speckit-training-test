/**
 * エラーハンドラ
 * ECサイト向けアーキテクチャ基盤 - 共通エラー処理
 */
import {
  ErrorCode,
  ErrorCodeToHttpStatus,
  DefaultErrorMessages,
  type FieldError,
  type ApiError,
} from './types';
import { ForbiddenError } from '../auth/authorize';
import { ValidationError } from '../validation/runtime';

// Re-export types
export { ErrorCode, type FieldError, type ApiError };

/** アプリケーション共通エラー基底クラス。ErrorCode を持ち、handleError() で HTTP ステータスに自動変換される */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly fieldErrors?: FieldError[];
  readonly originalError?: Error;

  constructor(
    code: ErrorCode,
    message?: string,
    fieldErrors?: FieldError[],
    originalError?: Error
  ) {
    super(message ?? DefaultErrorMessages[code]);
    this.name = 'AppError';
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.originalError = originalError;
  }
}

/** ErrorCode を指定して AppError を生成するファクトリ。カスタムメッセージやフィールドエラーを付与できる */
export function createError(
  code: ErrorCode,
  message?: string,
  fieldErrors?: FieldError[]
): AppError {
  return new AppError(code, message, fieldErrors);
}

/** handleError() の戻り値。エラーコード・メッセージ・HTTPステータス・フィールドエラーを含む */
export interface ErrorHandleResult {
  code: ErrorCode;
  message: string;
  httpStatus: number;
  fieldErrors?: FieldError[];
}

/** 任意のエラーを ErrorHandleResult に変換する。AppError/ForbiddenError/ValidationError を自動判別し、未知のエラーは 500 にする。APIハンドラの catch 節で使う */
export function handleError(error: unknown): ErrorHandleResult {
  if (error instanceof AppError) {
    return {
      code: error.code,
      message: error.message,
      httpStatus: ErrorCodeToHttpStatus[error.code],
      fieldErrors: error.fieldErrors,
    };
  }

  // ForbiddenError は AppError を継承していないため個別処理
  if (error instanceof ForbiddenError) {
    return {
      code: ErrorCode.FORBIDDEN,
      message: error.message,
      httpStatus: ErrorCodeToHttpStatus[ErrorCode.FORBIDDEN],
    };
  }

  // ValidationError は AppError を継承していないため個別処理
  if (error instanceof ValidationError) {
    return {
      code: ErrorCode.VALIDATION_ERROR,
      message: error.message,
      httpStatus: ErrorCodeToHttpStatus[ErrorCode.VALIDATION_ERROR],
      fieldErrors: error.fieldErrors,
    };
  }

  // 予期しないエラーは INTERNAL_ERROR として処理
  return {
    code: ErrorCode.INTERNAL_ERROR,
    message: DefaultErrorMessages[ErrorCode.INTERNAL_ERROR],
    httpStatus: 500,
  };
}

/** エラーをクライアント向けにマスキングして ApiError を返す。INTERNAL_ERROR の詳細は隠蔽し、VALIDATION_ERROR のフィールドエラーは保持する */
export function maskErrorForClient(error: AppError | unknown): ApiError {
  const result = handleError(error);

  // INTERNAL_ERRORの場合は詳細を隠蔽
  if (result.code === ErrorCode.INTERNAL_ERROR) {
    return {
      code: ErrorCode.INTERNAL_ERROR,
      message: DefaultErrorMessages[ErrorCode.INTERNAL_ERROR],
    };
  }

  // VALIDATION_ERRORの場合はフィールドエラーを保持
  if (result.code === ErrorCode.VALIDATION_ERROR && result.fieldErrors) {
    return {
      code: result.code,
      message: result.message,
      fieldErrors: result.fieldErrors,
    };
  }

  return {
    code: result.code,
    message: result.message,
  };
}
