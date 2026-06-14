'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Page() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return; // wait for session to resolve

    if (status === 'unauthenticated') {
      router.replace('/login');
      return;
    }

    const role = (session?.user as any)?.role?.toUpperCase();
    if (role === 'ADMIN') router.replace('/admin');
    else if (role === 'KAM') router.replace('/kam');
    else router.replace('/sales');
  }, [status, session, router]);

  return null;
}
