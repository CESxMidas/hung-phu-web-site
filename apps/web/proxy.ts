import { type NextRequest, NextResponse } from 'next/server';

const EXCLUDED_PATHS = ['/maintenance', '/_next', '/images', '/favicon.ico', '/icon.webp'];

function isExcludedPath(pathname: string): boolean {
  return EXCLUDED_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function proxy(request: NextRequest) {
  if (process.env.MAINTENANCE_MODE !== 'true') {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (isExcludedPath(pathname)) {
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL('/maintenance', request.url), {
    status: 503,
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.webp|images/).*)'],
};
