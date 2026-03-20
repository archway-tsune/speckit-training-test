/**
 * 共通レスポンス形式
 * クライアント向けの統一されたAPIレスポンス
 */
import { z } from 'zod';
import { ErrorCode, type FieldError } from './types';

/** API成功レスポンス型。success: true と data を持つ */
export interface SuccessResponse<T> {
  success: true;
  data: T;
}

/** APIエラーレスポンス型。success: false と error（コード・メッセージ・フィールドエラー）を持つ */
export interface ErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: FieldError[];
  };
}

/** 統一APIレスポンス型。SuccessResponse | ErrorResponse のユニオンで、success フラグで判別する */
export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse;

/** データを SuccessResponse でラップして返す。APIハンドラの正常系で使う */
export function success<T>(data: T): SuccessResponse<T> {
  return {
    success: true,
    data,
  };
}

/** ErrorCode・メッセージから ErrorResponse を生成する。APIハンドラの異常系で使う */
export function error(
  code: ErrorCode,
  message: string,
  fieldErrors?: FieldError[]
): ErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      fieldErrors,
    },
  };
}

/** データスキーマを受け取り、対応する SuccessResponse の Zod スキーマを生成する。契約テスト用 */
export function createSuccessResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    success: z.literal(true),
    data: dataSchema,
  });
}

/** ErrorResponse の Zod スキーマ。APIレスポンスの契約テストで使う */
export const ErrorResponseSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.nativeEnum(ErrorCode),
    message: z.string(),
    fieldErrors: z
      .array(
        z.object({
          field: z.string(),
          message: z.string(),
        })
      )
      .optional(),
  }),
});
