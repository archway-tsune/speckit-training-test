'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LoginPage } from '@/components/pages/login';
import { validateCallbackUrl } from '@/foundation/auth/callback-url';

function BuyerLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <LoginPage
      title="ログイン"
      apiEndpoint="/sample/api/auth/login"
      onSuccess={() => {
        router.push(
          validateCallbackUrl(searchParams.get('callbackUrl'), {
            defaultUrl: '/sample/catalog',
            role: 'buyer',
          })
        );
        router.refresh();
      }}
    />
  );
}

export default function BuyerLoginPage() {
  return (
    <Suspense>
      <BuyerLoginContent />
    </Suspense>
  );
}
