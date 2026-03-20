'use client';

import { LogoutPage } from '@/components/pages/logout';

/** 共通コンポーネント委譲パターン。LogoutPage 共通コンポーネントでログアウト処理を実行し /login へリダイレクトする。 */
export default function BuyerLogoutPage() {
  return (
    <LogoutPage
      title="ログアウト"
      logoutEndpoint="/api/auth/logout"
      redirectUrl="/login"
    />
  );
}
