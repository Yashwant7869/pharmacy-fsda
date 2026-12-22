/** Shared plumbing for API route handlers. */
import { getCloudflareContext } from '@opennextjs/cloudflare';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

export function getEnv(): CloudflareEnv {
  return getCloudflareContext().env;
}

/** Browsers send Origin on cross-site writes, so a mismatch means a forged request. */
function assertSameOrigin(request: Request): void {
  // Set by the browser itself (pages cannot fake it) and unaffected by proxies that rewrite Host.
  if (request.headers.get('sec-fetch-site') === 'same-origin') return;
  const origin = request.headers.get('origin');
  if (!origin) return;
  let originHost = '';
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, 'Request blocked');
  }
  const hosts = [request.headers.get('host'), request.headers.get('x-forwarded-host')];
  if (!hosts.includes(originHost)) throw new ApiError(403, 'Request blocked');
}

type RouteContext<P> = { params: Promise<P> };

export function route<P = Record<string, never>>(
  handler: (request: Request, context: { env: CloudflareEnv; params: P }) => Promise<Response>,
) {
  return async (request: Request, context: RouteContext<P>): Promise<Response> => {
    try {
      if (request.method !== 'GET' && request.method !== 'HEAD') assertSameOrigin(request);
      return await handler(request, { env: getEnv(), params: await context.params });
    } catch (error) {
      if (error instanceof ApiError) {
        return json({ error: error.message, code: error.code, fields: error.fields }, error.status);
      }
      console.error(`${request.method} ${new URL(request.url).pathname} failed:`, error);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  };
}

export async function readJson(request: Request, maxBytes = 100_000): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    throw new ApiError(415, 'Expected a JSON request');
  }
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) throw new ApiError(413, 'Request is too large');
  const text = await request.text();
  if (text.length > maxBytes) throw new ApiError(413, 'Request is too large');
  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // fall through to the error below
  }
  throw new ApiError(400, 'Invalid request body');
}

export function invalid(errors: Record<string, string>): ApiError {
  return new ApiError(400, Object.values(errors)[0] ?? 'Invalid input', 'invalid', errors);
}

export function parseId(value: string): number {
  if (!/^\d{1,12}$/.test(value)) throw new ApiError(404, 'Not found');
  return Number(value);
}

export function parsePage(url: URL): number {
  const page = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
  return Number.isFinite(page) ? Math.min(Math.max(page, 1), 10_000) : 1;
}

export function clientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip') ?? 'local';
}

export async function rateLimit(limiter: CloudflareEnv['LOGIN_LIMITER'], key: string): Promise<void> {
  if (!limiter) return;
  const { success } = await limiter.limit({ key });
  if (!success) throw new ApiError(429, 'Too many requests. Please wait a minute and try again.');
}
