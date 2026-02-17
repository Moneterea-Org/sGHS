import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_DURATION = 2 * 60 * 1000; // 2 minutes in milliseconds

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  
  // Skip static files and Next.js internals
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/assets/') ||
    pathname === '/favicon.ico' ||
    pathname.match(/\.(ico|png|jpg|jpeg|gif|svg|css|js|woff|woff2|ttf|eot)$/)
  ) {
    return NextResponse.next();
  }

  // Get the password from cookie
  const passwordCookie = request.cookies.get('sghs_internal_access');
  const sessionTimeCookie = request.cookies.get('sghs_session_time');
  const password = process.env.INTERNAL_DOCS_PASSWORD;
  if (!password && process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  // Check if accessing the login page
  if (pathname === '/internal-auth') {
    // If already authenticated and session is valid, redirect to home
    if (passwordCookie?.value === password && sessionTimeCookie) {
      const sessionTime = parseInt(sessionTimeCookie.value);
      const now = Date.now();
      const timeElapsed = now - sessionTime;
      
      if (timeElapsed < SESSION_DURATION) {
        return NextResponse.redirect(new URL('/', request.url));
      }
    }
    return NextResponse.next();
  }

  // Check if password is set
  if (passwordCookie?.value === password) {
    // Check session timeout
    if (sessionTimeCookie) {
      const sessionTime = parseInt(sessionTimeCookie.value);
      const now = Date.now();
      const timeElapsed = now - sessionTime;

      if (timeElapsed < SESSION_DURATION) {
        // Session is valid, continue without updating the time
        return NextResponse.next();
      } else {
        // Session expired, clear cookies and redirect to login
        const response = NextResponse.redirect(new URL('/internal-auth?expired=true', request.url));
        response.cookies.delete('sghs_internal_access');
        response.cookies.delete('sghs_session_time');
        return response;
      }
    } else {
      // No session time cookie, redirect to login
      const response = NextResponse.redirect(new URL('/internal-auth', request.url));
      response.cookies.delete('sghs_internal_access');
      response.cookies.delete('sghs_session_time');
      return response;
    }
  }

  // Not authenticated, redirect to login page
  const url = request.nextUrl.clone();
  url.pathname = '/internal-auth';
  if (pathname !== '/') {
    url.searchParams.set('redirect', pathname);
  }
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Match all paths except Next.js internals and static files
    {
      source: '/:path*',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
