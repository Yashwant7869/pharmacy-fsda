/**
 * Shows a pharmacy's page on its subdomain or custom domain, and sets security
 * headers. Authorization is enforced in the API routes, not here.
 *
 * Kept as middleware.ts rather than Next 16's proxy.ts: proxy.ts runs on the Node
 * runtime, which OpenNext on Cloudflare supports only experimentally.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { classifyHost, configuredDomain } from '@/lib/hosts';

export const config = {
  // Pages only. Certificate checks under /.well-known must not reach the Worker at
  // all, which needs a Cloudflare route with no Worker (see README).
  matcher: ['/((?!api/|_next/|\\.well-known/|.*\\.(?:ico|png|jpg|jpeg|svg|webp|txt|xml|webmanifest)$).*)'],
};

function securityHeaders(): Record<string, string> {
  const dev = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';
  return {
    'Content-Security-Policy': [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${dev}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      `frame-ancestors ${process.env.FRAME_ANCESTORS || "'none'"}`,
    ].join('; '),
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'X-Content-Type-Options': 'nosniff',
    'Strict-Transport-Security': 'max-age=31536000',
  };
}

/** Whether a pharmacy uses this domain. On a database error, assume so: its page then offers a retry. */
async function isPharmacyDomain(domain: string): Promise<boolean> {
  try {
    const { env } = getCloudflareContext();
    return (await env.DB.prepare('SELECT 1 FROM pharmacies WHERE custom_domain = ?').bind(domain).first()) !== null;
  } catch (error) {
    console.error('Custom domain lookup failed:', error);
    return true;
  }
}

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let host = classifyHost(
    request.headers.get('host') ?? '',
    process.env.APP_DOMAIN,
    (process.env.PLATFORM_HOSTS ?? '').split(',').map((h) => h.trim()).filter(Boolean),
  );

  // Without APP_DOMAIN, any attached domain that no pharmacy uses is the platform's own.
  if (host.kind === 'custom' && !configuredDomain(process.env.APP_DOMAIN) && !(await isPharmacyDomain(host.domain))) {
    host = { kind: 'platform' };
  }

  let response: NextResponse;
  const notFound = () => NextResponse.rewrite(new URL('/page-not-found', request.url));

  if (pathname.startsWith('/tenant-domain/')) {
    // Only reachable through the rewrite below.
    response = notFound();
  } else if (host.kind === 'platform') {
    response = NextResponse.next();
  } else if (pathname === '/') {
    const target =
      host.kind === 'tenant'
        ? `/tenant/${encodeURIComponent(host.subdomain)}`
        : `/tenant-domain/${encodeURIComponent(host.domain)}`;
    response = NextResponse.rewrite(new URL(target, request.url));
  } else if (pathname.startsWith('/superadmin') || pathname.startsWith('/tenant/')) {
    response = notFound();
  } else {
    response = NextResponse.next();
  }

  for (const [key, value] of Object.entries(securityHeaders())) response.headers.set(key, value);
  return response;
}
