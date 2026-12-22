/** Small fetch wrapper for the app's own JSON API. */

export class ClientError extends Error {
  constructor(
    message: string,
    public status = 0,
    public code?: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** A session that ended while a portal page was open sends the user to sign in. */
function leaveIfSignedOut(code: string | undefined) {
  if (code !== 'unauthenticated') return;
  const portal = /^\/(admin|superadmin)(?!\/login)(\/|$)/.exec(window.location.pathname)?.[1];
  if (portal) window.location.replace(`/${portal}/login`);
}

export async function api<T = unknown>(
  url: string,
  { method = 'GET', body, form, signal }: { method?: string; body?: unknown; form?: FormData; signal?: AbortSignal } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ClientError('Network error. Check your connection and try again.');
  }
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string; code?: string; fields?: Record<string, string> })
    | null;
  if (response.status === 401) leaveIfSignedOut(data?.code);
  if (!response.ok || data === null) {
    throw new ClientError(
      data?.error ?? (response.status === 503 ? 'The service is busy. Try again shortly.' : 'Something went wrong. Please try again.'),
      response.status,
      data?.code,
      data?.fields,
    );
  }
  return data;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

/** A pharmacy's public address: its domain if it has one, otherwise the free address this app is running on. */
export function pageUrl(publicUrl: string | null, subdomain: string): string {
  return publicUrl ?? `${window.location.origin}/tenant/${subdomain}`;
}
