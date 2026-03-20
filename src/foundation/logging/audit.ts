/**
 * 監査フック
 * ECサイト向けアーキテクチャ基盤 - 監査ログ拡張点
 */
import { logger } from './logger';

/** 監査ログのアクション種別定数。CREATE/UPDATE/DELETE/STATUS_CHANGE を定義する */
export const AuditAction = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  STATUS_CHANGE: 'status_change',
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

/** 監査ログの1エントリ。操作種別・実行者・対象・詳細・日時を含む */
export interface AuditLogEntry {
  /** 操作種別 */
  action: AuditAction;
  /** 実行者（ユーザーID） */
  actorId: string;
  /** 操作対象の種類 */
  targetType: string;
  /** 操作対象の識別子 */
  targetId: string;
  /** 追加情報（個人情報除外） */
  details?: Record<string, unknown>;
  /** 実行日時 */
  timestamp: Date;
}

/** 監査フックのコールバック型。recordAudit() 呼び出し時に登録済みフックが順次実行される */
export type AuditHook = (entry: AuditLogEntry) => Promise<void> | void;

/**
 * 登録された監査フック
 */
const auditHooks: AuditHook[] = [];

/** 監査フックを登録する。戻り値の関数を呼ぶと登録解除できる。外部ストアへの永続化等に使う */
export function registerAuditHook(hook: AuditHook): () => void {
  auditHooks.push(hook);
  return () => {
    const index = auditHooks.indexOf(hook);
    if (index > -1) {
      auditHooks.splice(index, 1);
    }
  };
}

/** 監査ログを記録する。タイムスタンプは自動付与され、logger.info で出力後、登録済みフックを順次実行する */
export async function recordAudit(
  entry: Omit<AuditLogEntry, 'timestamp'>
): Promise<void> {
  const fullEntry: AuditLogEntry = {
    ...entry,
    timestamp: new Date(),
  };

  // デフォルトのログ出力
  logger.info('Audit log', {
    action: fullEntry.action,
    actorId: fullEntry.actorId,
    targetType: fullEntry.targetType,
    targetId: fullEntry.targetId,
    details: fullEntry.details,
  });

  // 登録されたフックを実行
  for (const hook of auditHooks) {
    try {
      await hook(fullEntry);
    } catch (error) {
      logger.error('Audit hook failed', error as Error);
    }
  }
}

/** 登録済み監査フックをすべてクリアする。テストのセットアップ/ティアダウンで使う */
export function clearAuditHooks(): void {
  auditHooks.length = 0;
}
