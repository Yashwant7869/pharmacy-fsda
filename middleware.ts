import { NextRequest, NextResponse } from 'next/server';

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - /api routes
     * - /_next (Next.js internals)
     * - /favicon.ico, /robots.txt, /sitemap.xml
     * - Static files (images, css, js)
     */
    '/((?!api|_next|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|woff|woff2)$).*)',
  ],
};

export default async function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const pathname = request.pathname;
  
  // Determine the app domain (strip port if present)
  const appDomain = process.env.APP_DOMAIN || 'localhost:3000';
  const baseDomain = appDomain.replace(/:\d+$/, '');

  // 1. Main app routes - yourdomain.com or app.yourdomain.com or localhost
  if (
    hostname === appDomain ||
    hostname === baseDomain ||
    hostname === `app.${baseDomain}` ||
    hostname === 'localhost:3000' ||
    hostname === 'localhost'
  ) {
    // Let it pass through to the normal Next.js routes
    return NextResponse.next();
  }

  // 2. Check if it's a subdomain of the app domain (*.yourdomain.com)
  const subdomainMatch = hostname.match(
    new RegExp(`^([a-z0-9-]+)\\.${baseDomain.replace(/\./g, '\\.')}$`)
  );

  if (subdomainMatch) {
    const subdomain = subdomainMatch[1];
    
    // Don't treat 'app', 'www', 'admin', 'superadmin' as tenant subdomains
    const reservedSubdomains = ['app', 'www', 'admin', 'superadmin', 'api'];
    if (reservedSubdomains.includes(subdomain)) {
      return NextResponse.next();
    }

    // Rewrite to tenant page
    const url = request.nextUrl.clone();
    url.pathname = `/tenant/${subdomain}`;
    return NextResponse.rewrite(url);
  }

  // 3. Custom domain (Cloudflare for SaaS)
  // Any domain that doesn't match the app domain pattern is treated as a custom domain
  if (hostname !== baseDomain && !hostname.includes('workers.dev') && !hostname.includes('pages.dev')) {
    const url = request.nextUrl.clone();
    url.pathname = `/tenant-domain/${hostname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}
