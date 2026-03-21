/**
 * 商品一覧API（読み取り専用）
 */
import { NextRequest, NextResponse } from 'next/server';
import { getProducts } from '@/domains/catalog/api';
import { productReadRepository } from '@/infrastructure/repositories/product';
import { getServerSession } from '@/infrastructure/auth/session';
import { createGuestSession } from '@/infrastructure/auth/session';
import { success } from '@/foundation/errors/response';
import { createRouteHandler } from '@/templates/api/route-handler';
import type { Session } from '@/foundation/auth/session';

const publicHandler = createRouteHandler<Session>({ getSession: getServerSession, requireAuth: false });

export async function GET(request: NextRequest) {
  return publicHandler.handler(request, async (req, ctx) => {
    const session = ctx.session as Session | null;
    const { searchParams } = new URL(req.url);
    const input = {
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '12',
      // 未認証の場合はpublishedのみ表示
      status: session ? (searchParams.get('status') || undefined) : 'published',
      keyword: searchParams.get('keyword') || undefined,
    };

    const result = await getProducts(input, {
      session: session || createGuestSession(),
      repository: productReadRepository,
    });

    return NextResponse.json(success(result));
  });
}
