/**
 * インメモリ商品リポジトリ
 * デモ・テスト用
 *
 * 注意: Next.js開発モードではHMRによりモジュールが再読み込みされるため、
 * グローバル変数を使用してデータを保持しています。
 */
import type { Product } from '@/samples/contracts/catalog';
import type { ProductRepository } from '@/samples/contracts/catalog';
import { createHmrSafeStore } from '@/templates/infrastructure/repository';
import { generateId } from '@/infrastructure/id';

/**
 * サンプル商品データ（凍結）
 * サンプルテストが依存するデータセット。変更禁止。
 */
export const PRODUCTS: Product[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'E2Eテスト商品',
    price: 3000,
    description: 'E2Eテスト用のデモ商品です。',
    imageUrl: 'https://picsum.photos/seed/test/400/400',
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    name: 'ミニマルTシャツ',
    price: 4980,
    description: 'シンプルで上質なコットン100%のTシャツ。どんなスタイルにも合わせやすい定番アイテムです。',
    imageUrl: 'https://picsum.photos/seed/tshirt/400/400',
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    name: 'レザーウォレット',
    price: 12800,
    description: '職人が一つ一つ手作りした本革財布。使い込むほど味わいが増します。',
    imageUrl: 'https://picsum.photos/seed/wallet/400/400',
    status: 'published',
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    name: 'キャンバストートバッグ',
    price: 6800,
    description: '丈夫なキャンバス生地を使用したシンプルなトートバッグ。A4サイズも余裕で収納できます。',
    imageUrl: 'https://picsum.photos/seed/bag/400/400',
    status: 'published',
    createdAt: new Date('2024-01-03'),
    updatedAt: new Date('2024-01-03'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440004',
    name: 'ウールニット',
    price: 15800,
    description: 'メリノウール100%の上質なニット。軽くて暖かく、チクチクしません。',
    imageUrl: 'https://picsum.photos/seed/knit/400/400',
    status: 'published',
    createdAt: new Date('2024-01-04'),
    updatedAt: new Date('2024-01-04'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440005',
    name: 'デニムパンツ',
    price: 9800,
    description: '日本製セルビッジデニムを使用したストレートパンツ。長く愛用できる一本です。',
    imageUrl: 'https://picsum.photos/seed/denim/400/400',
    status: 'draft',
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-05'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440006',
    name: 'シルクスカーフ',
    price: 8800,
    description: '天然シルク100%の上品なスカーフ。首元や髪のアレンジに。',
    imageUrl: 'https://picsum.photos/seed/scarf/400/400',
    status: 'published',
    createdAt: new Date('2024-01-06'),
    updatedAt: new Date('2024-01-06'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440007',
    name: 'レザースニーカー',
    price: 22000,
    description: 'イタリア製本革を使ったシンプルなローカットスニーカー。',
    imageUrl: 'https://picsum.photos/seed/sneaker/400/400',
    status: 'published',
    createdAt: new Date('2024-01-07'),
    updatedAt: new Date('2024-01-07'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440008',
    name: 'コットンキャップ',
    price: 3800,
    description: 'オーガニックコットン使用のシンプルなキャップ。UVカット機能付き。',
    imageUrl: 'https://picsum.photos/seed/cap/400/400',
    status: 'published',
    createdAt: new Date('2024-01-08'),
    updatedAt: new Date('2024-01-08'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440009',
    name: 'リネンシャツ',
    price: 11800,
    description: '上質なリネン素材のオーバーサイズシャツ。夏も快適に着られます。',
    imageUrl: 'https://picsum.photos/seed/linen/400/400',
    status: 'published',
    createdAt: new Date('2024-01-09'),
    updatedAt: new Date('2024-01-09'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440010',
    name: 'ウールコート',
    price: 48000,
    description: 'ウール80%のロングコート。寒い季節のアウターとして活躍します。',
    imageUrl: 'https://picsum.photos/seed/coat/400/400',
    status: 'published',
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-10'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440011',
    name: 'レザーベルト',
    price: 5800,
    description: '本革製のシンプルなベルト。ビジネスからカジュアルまで対応。',
    imageUrl: 'https://picsum.photos/seed/belt/400/400',
    status: 'published',
    createdAt: new Date('2024-01-11'),
    updatedAt: new Date('2024-01-11'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440012',
    name: 'ニットビーニー',
    price: 2800,
    description: 'ウール混のシンプルなニット帽。秋冬のコーディネートに。',
    imageUrl: 'https://picsum.photos/seed/beanie/400/400',
    status: 'published',
    createdAt: new Date('2024-01-12'),
    updatedAt: new Date('2024-01-12'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440013',
    name: 'スエードローファー',
    price: 18000,
    description: 'スエード素材のクラシックなローファー。カジュアルにもきれいめにも。',
    imageUrl: 'https://picsum.photos/seed/loafer/400/400',
    status: 'published',
    createdAt: new Date('2024-01-13'),
    updatedAt: new Date('2024-01-13'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440014',
    name: 'バックパック',
    price: 14800,
    description: '撥水加工のナイロン製バックパック。15インチノートPC収納可能。',
    imageUrl: 'https://picsum.photos/seed/backpack/400/400',
    status: 'published',
    createdAt: new Date('2024-01-14'),
    updatedAt: new Date('2024-01-14'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440015',
    name: 'コーデュロイパンツ',
    price: 8800,
    description: 'コーデュロイ素材のリラックスフィットパンツ。秋冬の定番。',
    imageUrl: 'https://picsum.photos/seed/corduroy/400/400',
    status: 'published',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  },
];


// HMR対応ストア（Layer 2 テンプレート利用）
const products = createHmrSafeStore<Product>('__sample_productStore', () =>
  new Map(PRODUCTS.map((p) => [p.id, p]))
);

export const productRepository: ProductRepository = {
  async findAll(params) {
    let items = Array.from(products.values());

    if (params.status) {
      items = items.filter((p) => p.status === params.status);
    }

    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return items.slice(params.offset, params.offset + params.limit);
  },

  async findById(id) {
    return products.get(id) || null;
  },

  async create(data) {
    const now = new Date();
    const product: Product = {
      id: generateId(),
      name: data.name,
      price: data.price,
      description: data.description,
      imageUrl: data.imageUrl,
      status: data.status,
      createdAt: now,
      updatedAt: now,
    };
    products.set(product.id, product);
    return product;
  },

  async update(id, data) {
    const existing = products.get(id);
    if (!existing) {
      throw new Error('Product not found');
    }

    const updated: Product = {
      ...existing,
      ...Object.fromEntries(
        Object.entries(data).filter(([_, v]) => v !== undefined)
      ),
      updatedAt: new Date(),
    };
    products.set(id, updated);
    return updated;
  },

  async delete(id) {
    products.delete(id);
  },

  async count(status) {
    let items = Array.from(products.values());
    if (status) {
      items = items.filter((p) => p.status === status);
    }
    return items.length;
  },
};

// テスト用：商品ストアをリセット（サンプルデータを再投入）
export function resetProductStore(): void {
  products.clear();
  PRODUCTS.forEach((p) => products.set(p.id, { ...p }));
}
