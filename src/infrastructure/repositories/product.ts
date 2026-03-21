/**
 * インメモリ商品リポジトリ
 * デモ・テスト用
 *
 * 注意: Next.js開発モードではHMRによりモジュールが再読み込みされるため、
 * グローバル変数を使用してデータを保持しています。
 */
import type { Product } from '@/contracts/catalog';
import type { ProductReadRepository } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import { generateId } from '@/infrastructure/id';
import { createStore } from '@/infrastructure/store';

/**
 * 商品データ（本番用）
 * 本番機能実装時に自由に変更可能。
 */
export const PRODUCTS: Product[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'E2Eテスト商品',
    price: 3000,
    description: 'E2Eテスト用のデモ商品です。',
    imageUrl: 'https://picsum.photos/seed/test/400/400',
    stock: 10,
    status: 'published',
    createdAt: new Date('2024-12-31'),
    updatedAt: new Date('2024-12-31'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    name: 'ミニマルTシャツ',
    price: 4980,
    description: 'シンプルで上質なコットン100%のTシャツ。どんなスタイルにも合わせやすい定番アイテムです。',
    imageUrl: 'https://picsum.photos/seed/tshirt/400/400',
    stock: 25,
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
    stock: 8,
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
    stock: 15,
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
    stock: 0,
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
    stock: 12,
    status: 'draft',
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-05'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440006',
    name: 'シルクスカーフ',
    price: 8900,
    description: '上質なシルク素材のスカーフ。エレガントな装いを演出します。',
    imageUrl: 'https://picsum.photos/seed/scarf/400/400',
    stock: 20,
    status: 'published',
    createdAt: new Date('2024-01-06'),
    updatedAt: new Date('2024-01-06'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440007',
    name: 'コットンハンカチセット',
    price: 2400,
    description: '今治タオル製法のコットンハンカチ3枚セット。吸水性抜群です。',
    imageUrl: 'https://picsum.photos/seed/handkerchief/400/400',
    stock: 50,
    status: 'published',
    createdAt: new Date('2024-01-07'),
    updatedAt: new Date('2024-01-07'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440008',
    name: 'リネンシャツ',
    price: 11800,
    description: 'フレンチリネン100%の涼しいシャツ。夏の定番アイテムです。',
    imageUrl: 'https://picsum.photos/seed/linen/400/400',
    stock: 7,
    status: 'published',
    createdAt: new Date('2024-01-08'),
    updatedAt: new Date('2024-01-08'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440009',
    name: 'カシミヤマフラー',
    price: 19800,
    description: 'モンゴル産カシミヤ100%の上質なマフラー。軽くて暖かい冬の必需品。',
    imageUrl: 'https://picsum.photos/seed/cashmere/400/400',
    stock: 0,
    status: 'published',
    createdAt: new Date('2024-01-09'),
    updatedAt: new Date('2024-01-09'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440010',
    name: 'オーガニックコットンソックス',
    price: 1800,
    description: 'オーガニックコットン使用の肌に優しい靴下。3足セットでお得です。',
    imageUrl: 'https://picsum.photos/seed/socks/400/400',
    stock: 100,
    status: 'published',
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-10'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440011',
    name: 'レザーベルト',
    price: 7800,
    description: 'イタリアンレザーを使用したクラシックなベルト。ビジネスにもカジュアルにも。',
    imageUrl: 'https://picsum.photos/seed/belt/400/400',
    stock: 18,
    status: 'published',
    createdAt: new Date('2024-01-11'),
    updatedAt: new Date('2024-01-11'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440012',
    name: 'ステンレスウォッチ',
    price: 32000,
    description: '日本製ムーブメント搭載のステンレス腕時計。シンプルで洗練されたデザイン。',
    imageUrl: 'https://picsum.photos/seed/watch/400/400',
    stock: 5,
    status: 'published',
    createdAt: new Date('2024-01-12'),
    updatedAt: new Date('2024-01-12'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440013',
    name: 'ナイロンバックパック',
    price: 14800,
    description: '軽量で耐久性のあるナイロン素材のバックパック。通勤・通学に最適です。',
    imageUrl: 'https://picsum.photos/seed/backpack/400/400',
    stock: 22,
    status: 'published',
    createdAt: new Date('2024-01-13'),
    updatedAt: new Date('2024-01-13'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440014',
    name: 'サングラス',
    price: 8500,
    description: 'UV400カットのファッションサングラス。軽量フレームで長時間かけても快適。',
    imageUrl: 'https://picsum.photos/seed/sunglasses/400/400',
    stock: 30,
    status: 'published',
    createdAt: new Date('2024-01-14'),
    updatedAt: new Date('2024-01-14'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440015',
    name: '画像なしサンプル商品',
    price: 5000,
    description: '画像が設定されていない商品のテスト用です。',
    imageUrl: undefined,
    stock: 3,
    status: 'published',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440016',
    name: 'ボーダーカットソー',
    price: 5980,
    description: 'フレンチボーダー柄のカットソー。カジュアルな着こなしに欠かせない一枚。',
    imageUrl: 'https://picsum.photos/seed/border/400/400',
    stock: 20,
    status: 'published',
    createdAt: new Date('2024-01-16'),
    updatedAt: new Date('2024-01-16'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440017',
    name: 'チノパンツ',
    price: 8800,
    description: 'ストレッチ素材のチノパンツ。オフィスカジュアルにも最適です。',
    imageUrl: 'https://picsum.photos/seed/chino/400/400',
    stock: 14,
    status: 'published',
    createdAt: new Date('2024-01-17'),
    updatedAt: new Date('2024-01-17'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440018',
    name: 'スウェットパーカー',
    price: 7800,
    description: '裏起毛のスウェットパーカー。リラックスタイムのお供に。',
    imageUrl: 'https://picsum.photos/seed/hoodie/400/400',
    stock: 16,
    status: 'published',
    createdAt: new Date('2024-01-18'),
    updatedAt: new Date('2024-01-18'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440019',
    name: 'ポロシャツ',
    price: 6500,
    description: '鹿の子素材のポロシャツ。ビジネスカジュアルからスポーツまで幅広く活躍。',
    imageUrl: 'https://picsum.photos/seed/polo/400/400',
    stock: 25,
    status: 'draft',
    createdAt: new Date('2024-01-19'),
    updatedAt: new Date('2024-01-19'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440020',
    name: 'コーデュロイジャケット',
    price: 18800,
    description: '太畝コーデュロイのジャケット。秋冬の羽織りに最適な一着。',
    imageUrl: 'https://picsum.photos/seed/corduroy/400/400',
    stock: 6,
    status: 'published',
    createdAt: new Date('2024-01-20'),
    updatedAt: new Date('2024-01-20'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440021',
    name: 'ウールキャップ',
    price: 3800,
    description: 'メリノウール混のニットキャップ。冬のコーディネートのアクセントに。',
    imageUrl: 'https://picsum.photos/seed/cap/400/400',
    stock: 40,
    status: 'archived',
    createdAt: new Date('2024-01-21'),
    updatedAt: new Date('2024-01-21'),
  },
];

// インメモリストア（HMR 対応: createStore で globalThis に保持）
const products = createStore<Product>('products', () =>
  new Map(PRODUCTS.map((p) => [p.id, p]))
);

export const productReadRepository: ProductReadRepository = {
  async findAll(params) {
    let items = Array.from(products.values());

    if (params.status) {
      items = items.filter((p) => p.status === params.status);
    }

    if (params.keyword) {
      const kw = params.keyword.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(kw) ||
          (p.description && p.description.toLowerCase().includes(kw))
      );
    }

    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return items.slice(params.offset, params.offset + params.limit);
  },

  async findById(id) {
    return products.get(id) || null;
  },

  async count(status, keyword) {
    let items = Array.from(products.values());
    if (status) {
      items = items.filter((p) => p.status === status);
    }
    if (keyword) {
      const kw = keyword.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(kw) ||
          (p.description && p.description.toLowerCase().includes(kw))
      );
    }
    return items.length;
  },
};

export const productWriteRepository: ProductWriteRepository = {
  async create(data) {
    const now = new Date();
    const product: Product = {
      id: generateId(),
      name: data.name,
      price: data.price,
      description: data.description,
      imageUrl: data.imageUrl,
      stock: data.stock,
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
};

// テスト用：商品ストアをリセット（サンプルデータを再投入）
export function resetProductStore(): void {
  products.clear();
  PRODUCTS.forEach((p) => products.set(p.id, { ...p }));
}
