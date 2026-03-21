/**
 * 管理者向け商品一覧・登録API
 */
import { NextRequest, NextResponse } from 'next/server';
import { listProducts, createProduct } from '@/domains/product/api';
import { productReadRepository } from '@/infrastructure/repositories/product';
import { productWriteRepository } from '@/infrastructure/repositories/product';
import { getServerSession } from '@/infrastructure/auth/session';
import { success } from '@/foundation/errors/response';
import { createRouteHandler } from '@/templates/api/route-handler';
import type { Session } from '@/foundation/auth/session';

const authHandler = createRouteHandler<Session>({ getSession: getServerSession });

export async function GET(request: NextRequest) {
  return authHandler.handler(request, async (req, ctx) => {
    const { searchParams } = new URL(req.url);
    const input = {
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
      status: searchParams.get('status') || undefined,
    };

    const result = await listProducts(input, {
      session: ctx.session,
      readRepository: productReadRepository,
      writeRepository: productWriteRepository,
    });

    return NextResponse.json(success(result));
  });
}

export async function POST(request: NextRequest) {
  return authHandler.handler(request, async (req, ctx) => {
    const body = await req.json();
    const result = await createProduct(body, {
      session: ctx.session,
      readRepository: productReadRepository,
      writeRepository: productWriteRepository,
    });

    return NextResponse.json(success(result), { status: 201 });
  });
}
