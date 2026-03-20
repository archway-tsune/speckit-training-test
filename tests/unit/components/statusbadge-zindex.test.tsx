import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusBadge } from '@/components/data-display';

const statusColors = { active: 'bg-green-100 text-green-800' };
const statusLabels = { active: 'アクティブ' };

describe('StatusBadge z-index', () => {
  describe('AC-1/AC-2: overlay バリアントに z-10 が含まれる (FR-001)', () => {
    it('overlay バリアントの描画要素に z-10 クラスが含まれる', () => {
      render(
        <StatusBadge
          status="active"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="overlay"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).toContain('z-10');
    });
  });

  describe('FR-002: badge バリアントに z-10 が含まれない', () => {
    it('badge バリアント（デフォルト）の描画要素に z-10 クラスが含まれない', () => {
      render(
        <StatusBadge
          status="active"
          statusColors={statusColors}
          statusLabels={statusLabels}
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).not.toContain('z-10');
    });

    it('明示的 variant="badge" の描画要素に z-10 クラスが含まれない', () => {
      render(
        <StatusBadge
          status="active"
          statusColors={statusColors}
          statusLabels={statusLabels}
          variant="badge"
        />,
      );
      const badge = screen.getByTestId('status-badge');
      expect(badge.className).not.toContain('z-10');
    });
  });
});
