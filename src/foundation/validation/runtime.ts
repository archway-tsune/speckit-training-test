/**
 * Runtime Validation
 * ECサイト向けアーキテクチャ基盤 - Zodベースのruntime validation
 */
import { ZodError, type ZodSchema } from 'zod';
import { type FieldError } from '../errors/types';

/** バリデーション失敗時にスローするエラー。フィールドごとのエラー詳細を持ち、handleError() が 400 レスポンスに変換する */
export class ValidationError extends Error {
  readonly fieldErrors: FieldError[];

  constructor(fieldErrors: FieldError[], message = '入力内容に誤りがあります') {
    super(message);
    this.name = 'ValidationError';
    this.fieldErrors = fieldErrors;
  }
}

/**
 * ZodErrorをFieldErrorに変換する
 */
function zodErrorToFieldErrors(error: ZodError): FieldError[] {
  return error.errors.map((issue) => ({
    field: issue.path.join('.') || 'root',
    message: issue.message,
  }));
}

/** Zod スキーマで同期バリデーションを行い、失敗時は ValidationError をスローする。ユースケース入力検証で使う */
export function validate<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    const fieldErrors = zodErrorToFieldErrors(result.error);
    throw new ValidationError(fieldErrors);
  }

  return result.data;
}

/** Zod スキーマで非同期バリデーションを行い、失敗時は ValidationError をスローする。非同期リファインを含むスキーマ用 */
export async function validateAsync<T>(
  schema: ZodSchema<T>,
  data: unknown
): Promise<T> {
  const result = await schema.safeParseAsync(data);

  if (!result.success) {
    const fieldErrors = zodErrorToFieldErrors(result.error);
    throw new ValidationError(fieldErrors);
  }

  return result.data;
}

/** Zod スキーマでバリデーションし、スローせず success/errors の結果オブジェクトを返す。フォームのインライン検証等で使う */
export function validateSafe<T>(
  schema: ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: FieldError[] } {
  const result = schema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      errors: zodErrorToFieldErrors(result.error),
    };
  }

  return {
    success: true,
    data: result.data,
  };
}
