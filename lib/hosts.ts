/** Decides what a request's Host header points at: the platform or a pharmacy's page. */

export type HostInfo =
  | { kind: 'platform' }
  | { kind: 'tenant'; subdomain: string }
  | { kind: 'custom'; domain: string };

const PLATFORM_LABELS = new Set(['www', 'app']);
const PLACEHOLDER_DOMAINS = new Set(['', 'yourdomain.com', 'example.com']);

export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
}

/** The configured platform domain, or '' when it has not been set up. */
export function configuredDomain(value: string | undefined): string {
  const domain = normalizeHost(value ?? '');
  return PLACEHOLDER_DOMAINS.has(domain) ? '' : domain;
}

export function classifyHost(
  hostHeader: string,
  appDomainValue: string | undefined,
  platformHosts: string[] = [],
): HostInfo {
  const host = normalizeHost(hostHeader);
  const appDomain = configuredDomain(appDomainValue);
  const isLocal = !host || host === 'localhost' || host.startsWith('[') || /^\d{1,3}(\.\d{1,3}){3}$/.test(host);

  if (
    !appDomain ||
    isLocal ||
    host === appDomain ||
    host.endsWith('.workers.dev') ||
    platformHosts.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))
  ) {
    return { kind: 'platform' };
  }

  if (host.endsWith(`.${appDomain}`)) {
    const label = host.slice(0, -(appDomain.length + 1));
    return PLATFORM_LABELS.has(label) ? { kind: 'platform' } : { kind: 'tenant', subdomain: label };
  }

  return { kind: 'custom', domain: host };
}
