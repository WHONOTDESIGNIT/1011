/**
 * Shared JSON-LD builders (Schema.org).
 *
 * Rules enforced by scripts/check-jsonld.mjs and B2B reality:
 *  - Every url / item / @id value is an absolute https URL.
 *  - Never emit empty / placeholder string values ("", "none", "n/a", etc.).
 *  - Do not attach consumer-retail Offer shipping / return templates to B2B
 *    made-to-order products, and keep unauthenticated factory pricing out of JSON-LD.
 */
export const SITE_ORIGIN = 'https://iplmanufacturer.com';
export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

export type CrumbInput = { label: string; href?: string };

export function absoluteSiteUrl(value: string): string {
  if (/^https?:\/\//.test(value)) return value.replace(/\/+$/, '');
  const withSlash = value.startsWith('/') ? value : `/${value}`;
  return `${SITE_ORIGIN}${withSlash}`.replace(/\/+$/, '');
}

export function buildBreadcrumbList(items: CrumbInput[], pageUrl: string) {
  const cleanUrl = absoluteSiteUrl(pageUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: item.href ? absoluteSiteUrl(item.href) : cleanUrl,
    })),
  };
}

export function buildWebPageNode(opts: {
  type?: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  url: string;
  name: string;
  description?: string;
  inLanguage: string;
}) {
  const url = absoluteSiteUrl(opts.url);
  return {
    '@context': 'https://schema.org',
    '@type': opts.type ?? 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: opts.name,
    ...(opts.description ? { description: opts.description } : {}),
    inLanguage: opts.inLanguage,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORGANIZATION_ID },
  };
}

export function buildServiceNode(opts: {
  url: string;
  name: string;
  description?: string;
  inLanguage: string;
  serviceType?: string;
}) {
  const url = absoluteSiteUrl(opts.url);
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}#service`,
    url,
    name: opts.name,
    ...(opts.description ? { description: opts.description } : {}),
    ...(opts.serviceType ? { serviceType: opts.serviceType } : {}),
    inLanguage: opts.inLanguage,
    provider: { '@id': ORGANIZATION_ID },
    areaServed: 'Worldwide',
  };
}
