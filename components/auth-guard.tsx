'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

interface AuthGuardProps {
  requiredRole: string;
  children: React.ReactNode;
}

export function AuthGuard({ requiredRole, children }: AuthGuardProps) {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Kill browser back/forward cache for this page so it's never served stale.
  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        // Page was restored from bfcache — force a real reload so
        // the session check runs fresh and we never show a logged-out
        // user a cached dashboard.
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  useEffect(() => {
    if (status === 'loading') return;

    if (status === 'unauthenticated') {
      router.replace('/login');
      return;
    }

    const role = (session?.user as any)?.role?.toUpperCase();
    if (role !== requiredRole.toUpperCase()) {
      // Logged in but wrong role — send to their actual dashboard
      if (role === 'ADMIN') router.replace('/admin');
      else if (role === 'KAM') router.replace('/kam');
      else router.replace('/sales');
    }
  }, [status, session, requiredRole, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Verifying session…
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') return null;

  const role = (session?.user as any)?.role?.toUpperCase();
  if (role !== requiredRole.toUpperCase()) return null;

  return <>{children}</>;
}
