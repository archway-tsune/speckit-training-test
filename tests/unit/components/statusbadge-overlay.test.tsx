import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusBadge } from '@/components/data-display';

describe('StatusBadge overlay variant', () => {
  const statusColors = {
    out_of_stock: 'bg-red-100 text-red-800',
  };
  const statusLabels = {
    out_of_stock: '在庫切れ',
  };

  describe('AC-1: overlay variant 右上配置 (FR-001)', () => {
    it('absolute top-2 right-2 で右上に配置される', () => {
      render(
        <StatusBadge
          status="out_of_stock"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="overlay"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('absolute');
      expect(badge.className).toContain('top-2');
      expect(badge.className).toContain('right-2');
    });
  });

  describe('AC-2: overlay variant ピル型形状 (FR-002)', () => {
    it('badge variant と同じピル型形状が適用される', () => {
      render(
        <StatusBadge
          status="out_of_stock"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="overlay"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('rounded-full');
      expect(badge.className).toContain('px-3');
      expect(badge.className).toContain('py-1');
      expect(badge.className).toContain('text-xs');
      expect(badge.className).toContain('font-medium');
    });
  });

  describe('AC-3: overlay デフォルト色 (FR-003)', () => {
    it('statusColors にキーがない場合、bg-gray-600 text-white が適用される', () => {
      render(
        <StatusBadge
          status="unknown_status"
          statusColors={{}}
          statusLabels={{}}
          variant="overlay"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('bg-gray-600');
      expect(badge.className).toContain('text-white');
    });
  });

  describe('statusColors/statusLabels 動作', () => {
    it('statusColors で指定された色が適用される', () => {
      render(
        <StatusBadge
          status="out_of_stock"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="overlay"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('bg-red-100');
      expect(badge.className).toContain('text-red-800');
    });

    it('statusLabels で指定されたラベルが表示される', () => {
      render(
        <StatusBadge
          status="out_of_stock"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="overlay"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.textContent).toBe('在庫切れ');
    });

    it('statusLabels にキーがない場合、ステータス値がそのまま表示される', () => {
      render(
        <StatusBadge
          status="unknown"
          statusColors={{}}
          statusLabels={{}}
          variant="overlay"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.textContent).toBe('unknown');
    });
  });
});
