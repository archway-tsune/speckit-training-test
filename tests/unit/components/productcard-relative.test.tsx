import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProductCard } from '@/components/product';

describe('ProductCard 画像ラッパー relative 配置', () => {
  describe('AC-1: 画像あり時の相対配置 (FR-005)', () => {
    it('画像ラッパーが relative クラスを持つ', () => {
      render(
        <ProductCard
          id="test-id"
          name="テスト商品"
          price={1000}
          imageUrl="https://example.com/image.jpg"
          linkHref="/catalog/test-id"
        />,
      );
      const img = screen.getByRole('img');
      const wrapper = img.parentElement;
      expect(wrapper).not.toBeNull();
      expect(wrapper!.className).toContain('relative');
    });
  });

  describe('AC-2: 画像なし時の相対配置 (FR-005)', () => {
    it('プレースホルダーラッパーが relative クラスを持つ', () => {
      render(
        <ProductCard
          id="test-id"
          name="テスト商品"
          price={1000}
          linkHref="/catalog/test-id"
        />,
      );
      const placeholder = screen.getByTestId('product-image-placeholder');
      const wrapper = placeholder.parentElement;
      expect(wrapper).not.toBeNull();
      expect(wrapper!.className).toContain('relative');
    });
  });
});
