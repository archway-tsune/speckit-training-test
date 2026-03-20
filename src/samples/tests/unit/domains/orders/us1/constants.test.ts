/** 定数マッピングの網羅性テスト、it.each による全列挙値のラベル・カラー定義存在検証パターン */
import { describe, it, expect } from 'vitest';
import type { OrderStatus } from '@/contracts/orders';
import { orderStatusLabels, orderStatusColors } from '@/components/data-display/order-status';
const allStatuses: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

describe('orderStatusLabels', () => {
  it.each(allStatuses)('should have a label for status "%s"', (status) => {
    expect(orderStatusLabels[status]).toBeDefined();
    expect(typeof orderStatusLabels[status]).toBe('string');
    expect(orderStatusLabels[status].length).toBeGreaterThan(0);
  });
});

describe('orderStatusColors', () => {
  it.each(allStatuses)('should have a color class for status "%s"', (status) => {
    expect(orderStatusColors[status]).toBeDefined();
    expect(typeof orderStatusColors[status]).toBe('string');
    expect(orderStatusColors[status].length).toBeGreaterThan(0);
  });
});
