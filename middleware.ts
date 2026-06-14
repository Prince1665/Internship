import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const { pathname } = req.nextUrl;

  // Allow public routes
  if (
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  // Not logged in — send to login
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  const role = (token.role as string | undefined)?.toUpperCase();

  // Root "/" — redirect to the correct dashboard
  if (pathname === '/') {
    const url = req.nextUrl.clone();
    if (role === 'ADMIN') url.pathname = '/admin';
    else if (role === 'KAM') url.pathname = '/kam';
    else url.pathname = '/sales';
    return NextResponse.redirect(url);
  }

  // Admin-only routes
  if (pathname.startsWith('/admin') && role !== 'ADMIN') {
    const url = req.nextUrl.clone();
    url.pathname = role === 'KAM' ? '/kam' : '/sales';
    return NextResponse.redirect(url);
  }

  // KAM-only routes
  if (pathname.startsWith('/kam') && role !== 'KAM') {
    const url = req.nextUrl.clone();
    url.pathname = role === 'ADMIN' ? '/admin' : '/sales';
    return NextResponse.redirect(url);
  }

  // Sales-only routes
  if (pathname.startsWith('/sales') && role !== 'SALES') {
    const url = req.nextUrl.clone();
    url.pathname = role === 'ADMIN' ? '/admin' : '/kam';
    return NextResponse.redirect(url);
  }

  // Add no-store cache headers to all protected pages.
  // This prevents the browser from caching dashboard pages, so pressing
  // the back button after logout (or after switching users) will NOT show
  // a stale cached version of p1's dashboard.
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  response.headers.set('Pragma', 'no-cache');
  return response;
}

export const config = {
  matcher: ['/', '/admin/:path*', '/sales/:path*', '/kam/:path*'],
};
