/**
 * 商品詳細API（読み取り専用）
 */
import { NextRequest, NextResponse } from 'next/server';
import { getProductById } from '@/domains/catalog/api';
import { productReadRepository } from '@/infrastructure/repositories/product';
import { getServerSession, createGuestSession } from '@/infrastructure/auth/session';
import { success, error } from '@/foundation/errors/response';
import { handleError } from '@/foundation/errors/handler';
import { logger } from '@/foundation/logging/logger';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  try {
    // 商品詳細は公開API（認証不要）
    const session = await getServerSession();

    const { id } = await params;
    const result = await getProductById({ id }, {
      session: session || createGuestSession(),
      repository: productReadRepository,
    });

    return NextResponse.json(success(result));
  } catch (err) {
    const result = handleError(err);
    logger.error('GET /api/catalog/products/[id] error:', err instanceof Error ? err : undefined);
    return NextResponse.json(
      error(result.code, result.message, result.fieldErrors),
      { status: result.httpStatus }
    );
  }
}
