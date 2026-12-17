import { products } from './products';
import { services, site } from './site';

const commerceEvents = ['view_item', 'begin_checkout', 'purchase'] as const;
export type CommerceEvent = typeof commerceEvents[number];
export function isCommerceEvent(event: string): event is CommerceEvent {
  return commerceEvents.some(name => name === event);
}

export function commerceParameters(pathname: string, event: CommerceEvent, slug: string, transactionId?: string) {
  const product = products.find(item => item.slug === slug);
  if (!product || pathname !== '/products/' + product.slug || !isCommerceEvent(event)) return null;
  const { name, price } = product;
  const order = {
    currency: 'USD', value: price,
    items: [{ item_id: product.slug, item_name: name, price, quantity: 1 }],
  };
  if (event !== 'purchase') return order;
  // Only the digest returned by the verified payment endpoint belongs in GA4.
  if (typeof transactionId !== 'string' || !/^[a-f0-9]{64}$/i.test(transactionId)) return null;
  return { ...order, transaction_id: transactionId.toLowerCase() };
}

const sentPurchases = new Set<string>();
export function sendPurchaseOnce(digest: string, send: () => void) {
  if (sentPurchases.has(digest)) return;
  const marker = 'buildzn-ga-purchase-' + digest;
  try {
    if (localStorage.getItem(marker) === '1') return;
  } catch { /* Storage may be disabled. Keep deduplication for this visit. */ }
  send();
  sentPurchases.add(digest);
  try { localStorage.setItem(marker, '1'); } catch { /* GA4 also deduplicates by transaction_id. */ }
}

const demos = ['inquiry-assistant', 'support-assistant', 'document-processing'];
const serviceSlugs = services.map(service => service.slug);
export function analyticsService(value: string) {
  return services.find(service => service.name === value || service.slug === value)?.slug ?? 'unspecified';
}
export function analyticsParameters(pathname: string, input: Record<string, string> = {}) {
  const fixedPages = ['/', '/about', '/blog', '/contact', '/pricing', '/privacy', '/security', '/evidence', '/samples', '/services', '/work'];
  const page = fixedPages.includes(pathname) || tools.includes(pathname) || pathname === '/products' || products.some(item => pathname === '/products/' + item.slug) ? pathname
    : pathname.startsWith('/blog/') ? '/blog/[slug]'
    : serviceSlugs.some(s => pathname === '/services/' + s) ? pathname
    : pathname.startsWith('/work/agents/') ? '/work/agents/[slug]'
    : pathname.startsWith('/work/') ? '/work/[slug]'
    : pathname.startsWith('/samples/') ? '/samples/[slug]' : '/other';
  const pathDemo = pathname.split('/').pop() || '';
  const demo = demos.includes(input.demo) ? input.demo : demos.includes(pathDemo) ? pathDemo : 'none';
  const service = analyticsService(input.service || (pathname.startsWith('/services/') ? pathDemo : ''));
  return { page, demo, service };
}

const tools = ['/tools/csv-column-mapper', '/tools/form-delivery-check', '/tools/meta-lead-delivery-audit'];
const productPaths = products.map(({ slug }) => '/products/' + slug);

// Paths come from the server's sitemap. Never report an arbitrary URL, title,
// on-page text, search term, order form value or uploaded column name.
export function pageFields(pathname: string, publicPaths: string[], referrer: string) {
  if (!publicPaths.includes(pathname) || pathname.startsWith('/ops') || pathname.startsWith('/api/')) return null;
  let referringSite = '';
  try {
    const source = new URL(referrer);
    if (source.protocol === 'https:' || source.protocol === 'http:') {
      referringSite = source.origin + '/';
      if (source.origin === site.url && publicPaths.includes(source.pathname)) referringSite = site.url + source.pathname;
    }
  } catch { /* No referrer. */ }
  return {
    page_location: site.url + pathname,
    page_referrer: referringSite,
    page_title: pathname === '/' ? 'BuildZn' : 'BuildZn ' + pathname,
  };
}

// Only named transitions count. Ignore navigation chrome, unknown products,
// arbitrary hashes and tracking parameters, and never infer a sale from a click.
export function storeTransition(from: string, to: string, hash: string, publicPaths: string[]) {
  if (!publicPaths.includes(from) || !publicPaths.includes(to)) return null;
  const isSample = hash === '#sample-report' || hash === '#sample';
  if (from.startsWith('/blog/')) {
    if (tools.includes(to) || demos.some(slug => to === '/work/' + slug)) return 'article_to_demo';
    if (productPaths.includes(to)) return isSample ? 'article_to_demo' : 'article_to_product';
  }
  if (tools.includes(from) && productPaths.includes(to)) return 'tool_to_product';
  if (productPaths.includes(from) && from === to) {
    if (hash === '#order') return 'product_order_click';
    if (isSample) return 'product_sample_click';
  }
  return null;
}
