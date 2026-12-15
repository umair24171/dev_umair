import { products } from './products';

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
const serviceNames: Record<string, string> = { 'Workflow automation': 'workflow-automation', 'AI agents': 'ai-agents', 'API integrations': 'api-integrations', 'Automation repair': 'automation-repair' };
const serviceSlugs = Object.values(serviceNames);
export function analyticsService(value: string) { return serviceNames[value] || (serviceSlugs.includes(value) ? value : 'unspecified'); }
export function analyticsParameters(pathname: string, input: Record<string, string> = {}) {
  const fixedPages = ['/', '/about', '/blog', '/contact', '/pricing', '/privacy', '/security', '/evidence', '/samples', '/services', '/work'];
  const page = fixedPages.includes(pathname) || pathname === '/products' || products.some(item => pathname === '/products/' + item.slug) ? pathname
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
