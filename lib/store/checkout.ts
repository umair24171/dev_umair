import { createHmac, timingSafeEqual } from 'node:crypto';
import { products } from '../products';

export const orderLifetime = 7 * 24 * 60 * 60;
const transactionId = /^txn_[a-z0-9]{26}$/;
const priceId = /^pri_[a-z0-9]{26}$/;
type Mode = 'sandbox' | 'live';

export function checkoutConfig(env: NodeJS.ProcessEnv = process.env) {
  const mode = env.BUILDZN_CHECKOUT_MODE;
  if (mode !== 'live' && mode !== 'sandbox') return null;
  if (env.VERCEL && (env.VERCEL_ENV === 'production' ? mode !== 'live' : mode !== 'sandbox')) return null;
  const token = env.PADDLE_CLIENT_TOKEN;
  const apiKey = env.PADDLE_API_KEY;
  const downloadKey = mode === 'live' ? env.BUILDZN_DOWNLOAD_KEY : undefined;
  const invoice = env.PADDLE_INVOICE_PRICE;
  const crm = env.PADDLE_CRM_PRICE;
  if (!token || !token.startsWith(mode === 'live' ? 'live_' : 'test_')
    || !apiKey || !apiKey.startsWith(mode === 'live' ? 'pdl_live_apikey_' : 'pdl_sdbx_apikey_')
    || !invoice || !priceId.test(invoice) || !crm || !priceId.test(crm) || invoice === crm
    || (mode === 'live' && !/^[a-f0-9]{64}$/.test(downloadKey ?? ''))) return null;
  return { mode: mode as Mode, apiKey, token, downloadKey, invoice, crm };
}
export type Config = NonNullable<ReturnType<typeof checkoutConfig>>;

export function offerFor(config: Config, slug: string) {
  const item = products.find(p => p.slug === slug);
  const id = slug === 'invoice-batch-checker' ? config.invoice : slug === 'crm-import-preflight' ? config.crm : null;
  return item && id ? { slug, price: id, cents: item.price * 100 } : null;
}
export type Offer = NonNullable<ReturnType<typeof offerFor>>;

// A transaction ID or a browser checkout event alone never grants access.
// Only this server issues an order cookie, for a transaction it just created.
function sign(config: Config, purpose: string, value: string) {
  return createHmac('sha256', config.downloadKey ?? config.apiKey).update(['buildzn-v1', config.mode, purpose, value].join('|')).digest('hex');
}
export function sealOrder(config: Config, offer: Offer, id: string, now = Date.now()) {
  if (!transactionId.test(id)) throw new Error('Invalid transaction');
  const payload = id + '.' + (now + orderLifetime * 1000);
  return payload + '.' + sign(config, offer.slug, payload);
}
export function readOrder(config: Config, offer: Offer, cookie = '', now = Date.now()) {
  const [id, expires, signature, ...rest] = cookie.split('.');
  if (rest.length || !transactionId.test(id) || !/^\d{13}$/.test(expires) || Number(expires) <= now ||
    !/^[a-f0-9]{64}$/.test(signature ?? '')) return null;
  const hash = sign(config, offer.slug, id + '.' + expires);
  return timingSafeEqual(Buffer.from(signature), Buffer.from(hash)) ? id : null;
}

type Transaction = {
  id: string;
  status: string;
  currency_code: string;
  collection_mode: string;
  custom_data?: { buildzn_product: string };
  items?: { quantity: number; price?: { id: string; billing_cycle: unknown; unit_price?: { amount: string; currency_code: string } } }[];
  payments?: { status: string; amount: string }[];
  adjustments?: { status: string; action: string }[] | null;
  details?: { totals?: { subtotal: string; total: string; discount: string; balance: string; currency_code: string } };
};

async function paddle(config: Config, path: string, body?: unknown): Promise<Transaction> {
  const origin = config.mode === 'live' ? 'https://api.paddle.com' : 'https://sandbox-api.paddle.com';
  const response = await fetch(origin + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + config.apiKey, 'Content-Type': 'application/json', 'Paddle-Version': '1' },
    body: body ? JSON.stringify(body) : undefined, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8500),
  });
  if (!response.ok) throw new Error('Payment service unavailable');
  return (await response.json()).data;
}

function matches(tx: Transaction, offer: Offer) {
  const line = tx.items?.[0];
  return transactionId.test(tx.id) && tx.custom_data?.buildzn_product === offer.slug
    && tx.currency_code === 'USD' && tx.collection_mode === 'automatic'
    && tx.items?.length === 1 && line?.quantity === 1 && line.price?.id === offer.price
    && line.price.billing_cycle === null && line.price.unit_price?.currency_code === 'USD'
    && line.price.unit_price.amount === String(offer.cents);
}
export async function createOrder(config: Config, offer: Offer) {
  const tx = await paddle(config, '/transactions', {
    items: [{ price_id: offer.price, quantity: 1 }], currency_code: 'USD', collection_mode: 'automatic',
    custom_data: { buildzn_product: offer.slug },
  });
  if (!matches(tx, offer) || tx.status !== 'draft') throw new Error('Check product configuration');
  return tx.id;
}

export function paymentState(tx: Transaction, offer: Offer, id: string) {
  if (tx.id !== id || !matches(tx, offer)) return 'blocked';
  if (tx.status === 'canceled') return 'canceled';
  if (tx.status === 'paid') return 'pending';
  if (tx.status === 'draft' || tx.status === 'ready') {
    return tx.payments?.some(p => !['error', 'canceled', 'failed'].includes(p.status)) ? 'pending' : 'open';
  }
  if (tx.status !== 'completed') return 'blocked';
  const totals = tx.details?.totals;
  if (!totals || totals.currency_code !== 'USD' || totals.subtotal !== String(offer.cents)
    || totals.discount !== '0' || totals.balance !== '0' || !/^\d+$/.test(totals.total)
    || Number(totals.total) < offer.cents || !tx.payments?.some(p => p.status === 'captured' && p.amount === totals.total)) return 'blocked';
  if (tx.adjustments?.some(a => a.status !== 'rejected')) return 'blocked';
  return 'paid';
}
export async function verifyOrder(config: Config, offer: Offer, id: string) {
  if (!transactionId.test(id)) throw new Error('Invalid transaction');
  const tx = await paddle(config, '/transactions/' + id + '?include=adjustments');
  return paymentState(tx, offer, id);
}
export function analyticsReceipt(config: Config, id: string) {
  return sign(config, 'analytics', id);
}
