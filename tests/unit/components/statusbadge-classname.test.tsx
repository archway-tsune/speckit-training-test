import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusBadge } from '@/components/data-display';

describe('StatusBadge className prop', () => {
  const statusColors = { active: 'bg-green-100 text-green-800' };
  const statusLabels = { active: 'アクティブ' };

  describe('AC-5: className が渡された場合 (FR-004)', () => {
    it('ルート要素のクラスリストに className が含まれる', () => {
      render(
        <StatusBadge
          status="active"
          statusColors={statusColors}
          statusLabels={statusLabels}
          className="mt-4"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('mt-4');
    });

    it('variant="overlay" でも className が含まれる', () => {
      render(
        <StatusBadge
          status="active"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="overlay"
          className="z-10"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('z-10');
      expect(badge.className).toContain('absolute');
    });
  });

  describe('AC-6: className 未指定時 (FR-004)', () => {
    it('badge variant のデフォルトクラスのみが適用される', () => {
      render(
        <StatusBadge
          status="active"
          statusColors={statusColors}
          statusLabels={statusLabels}
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('inline-block');
      expect(badge.className).not.toContain('undefined');
    });

    it('overlay variant のデフォルトクラスのみが適用される', () => {
      render(
        <StatusBadge
          status="active"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="overlay"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('absolute');
      expect(badge.className).not.toContain('undefined');
    });
  });
});
