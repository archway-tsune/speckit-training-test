/**
 * 管理者向け商品詳細・更新・削除API
 */
import { NextRequest, NextResponse } from 'next/server';
import { getProduct, updateProduct, deleteProduct } from '@/domains/product/api';
import { productReadRepository } from '@/infrastructure/repositories/product';
import { productWriteRepository } from '@/infrastructure/repositories/product';
import { getServerSession } from '@/infrastructure/auth/session';
import { success } from '@/foundation/errors/response';
import { createRouteHandler } from '@/templates/api/route-handler';
import type { Session } from '@/foundation/auth/session';

const authHandler = createRouteHandler<Session>({ getSession: getServerSession });

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, routeParams: Params) {
  return authHandler.handler(request, async (_req, ctx) => {
    const result = await getProduct({ id: ctx.params.id }, {
      session: ctx.session,
      readRepository: productReadRepository,
      writeRepository: productWriteRepository,
    });

    return NextResponse.json(success(result));
  }, routeParams);
}

export async function PUT(request: NextRequest, routeParams: Params) {
  return authHandler.handler(request, async (req, ctx) => {
    const body = await req.json();
    const result = await updateProduct({ ...body, id: ctx.params.id }, {
      session: ctx.session,
      readRepository: productReadRepository,
      writeRepository: productWriteRepository,
    });

    return NextResponse.json(success(result));
  }, routeParams);
}

export async function DELETE(request: NextRequest, routeParams: Params) {
  return authHandler.handler(request, async (_req, ctx) => {
    const result = await deleteProduct({ id: ctx.params.id }, {
      session: ctx.session,
      readRepository: productReadRepository,
      writeRepository: productWriteRepository,
    });

    return NextResponse.json(success(result));
  }, routeParams);
}
