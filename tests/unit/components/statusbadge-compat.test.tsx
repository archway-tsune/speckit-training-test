import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusBadge } from '@/components/data-display';

describe('StatusBadge badge variant 後方互換性', () => {
  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
  };
  const statusLabels = {
    pending: '処理待ち',
  };

  describe('AC-3: variant 未指定時の従来スタイル維持 (FR-002)', () => {
    it('inline-block rounded-full px-3 py-1 text-xs font-medium が適用される', () => {
      render(
        <StatusBadge
          status="pending"
          statusColors={statusColors}
          statusLabels={statusLabels}
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('inline-block');
      expect(badge.className).toContain('rounded-full');
      expect(badge.className).toContain('px-3');
      expect(badge.className).toContain('py-1');
      expect(badge.className).toContain('text-xs');
      expect(badge.className).toContain('font-medium');
    });

    it('statusColors で指定された色が適用される', () => {
      render(
        <StatusBadge
          status="pending"
          statusColors={statusColors}
          statusLabels={statusLabels}
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('bg-yellow-100');
      expect(badge.className).toContain('text-yellow-800');
    });

    it('statusLabels で指定されたラベルが表示される', () => {
      render(
        <StatusBadge
          status="pending"
          statusColors={statusColors}
          statusLabels={statusLabels}
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.textContent).toBe('処理待ち');
    });

    it('キー不在時にデフォルト色 bg-base-100 text-base-900 が適用される', () => {
      render(
        <StatusBadge
          status="unknown"
          statusColors={{}}
          statusLabels={{}}
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('bg-base-100');
      expect(badge.className).toContain('text-base-900');
    });
  });

  describe('AC-4: variant="badge" 明示指定 (FR-002)', () => {
    it('variant 未指定時と同じスタイルが適用される', () => {
      render(
        <StatusBadge
          status="pending"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="badge"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('inline-block');
      expect(badge.className).toContain('rounded-full');
      expect(badge.className).toContain('px-3');
      expect(badge.className).toContain('py-1');
      expect(badge.className).toContain('text-xs');
      expect(badge.className).toContain('font-medium');
      expect(badge.className).toContain('bg-yellow-100');
    });
  });
});
