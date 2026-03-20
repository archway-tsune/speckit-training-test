'use client';

import { LogoutPage } from '@/components/pages/logout';

/** 共通コンポーネント委譲パターン。LogoutPage 共通コンポーネントで管理者ログアウトを処理し /admin/login へリダイレクトする。 */
export default function AdminLogoutPage() {
  return (
    <LogoutPage
      title="管理者ログアウト"
      logoutEndpoint="/api/auth/logout"
      redirectUrl="/admin/login"
    />
  );
}
