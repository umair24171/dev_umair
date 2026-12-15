import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { test } from 'node:test';
const require = createRequire(import.meta.url);
const { checkoutConfig, offerFor, paymentState, readOrder, sealOrder, createOrder, verifyOrder,
  analyticsReceipt, orderLifetime } = require('../.test-build/lib/store/checkout.js');
const { readArchive } = require('../.test-build/lib/store/archives.js');
const env = {
  BUILDZN_CHECKOUT_MODE: 'sandbox', PADDLE_CLIENT_TOKEN: 'test_fake', PADDLE_API_KEY: 'pdl_sdbx_apikey_mock',
  PADDLE_INVOICE_PRICE: 'pri_' + 'a'.repeat(26), PADDLE_CRM_PRICE: 'pri_' + 'b'.repeat(26),
};
const config = checkoutConfig(env);
const id = 'txn_' + '1'.repeat(26);
const invoice = offerFor(config, 'invoice-batch-checker');
const crm = offerFor(config, 'crm-import-preflight');

test('partial credentials, mixed modes and invalid prices cannot enable checkout', () => {
  for (const key of Object.keys(env)) assert.equal(checkoutConfig({ ...env, [key]: '' }), null);
  assert.equal(checkoutConfig({ ...env, PADDLE_INVOICE_PRICE: env.PADDLE_CRM_PRICE }), null);
  assert.equal(checkoutConfig({ ...env, VERCEL: '1', VERCEL_ENV: 'production' }), null);
  assert.equal(checkoutConfig({ ...env, PADDLE_CLIENT_TOKEN: 'live_example' }), null);
  assert.equal(checkoutConfig({ ...env, BUILDZN_DOWNLOAD_KEY: 'd'.repeat(64) }).downloadKey, undefined);
  const live = { ...env, BUILDZN_CHECKOUT_MODE: 'live', PADDLE_CLIENT_TOKEN: 'live_example',
    PADDLE_API_KEY: 'pdl_live_apikey_example', VERCEL: '1', VERCEL_ENV: 'production' };
  assert.equal(checkoutConfig(live), null);
  live.BUILDZN_DOWNLOAD_KEY = 'd'.repeat(64);
  assert.equal(checkoutConfig(live).mode, 'live');
  assert.equal(checkoutConfig({ ...live, VERCEL_ENV: 'preview' }), null);
  assert.equal(offerFor(config, '__proto__'), null);
  assert.equal(offerFor(config, 'invoice-batch-checker.zip'), null);
  assert.deepEqual([invoice.cents, crm.cents], [2900, 1900]);
});

test('order cookies are bound to product, transaction, mode, server key and expiry', () => {
  const now = Date.now();
  const cookie = sealOrder(config, invoice, id, now);
  assert.equal(readOrder(config, invoice, cookie), id);
  assert.equal(readOrder(config, crm, cookie), null);
  assert.equal(readOrder(config, invoice, cookie, now + orderLifetime * 1000), null);
  assert.equal(readOrder({ ...config, mode: 'live' }, invoice, cookie), null);
  assert.equal(readOrder({ ...config, apiKey: 'other' }, invoice, cookie), null);
  for (const value of [undefined, id, cookie + '.', cookie.replace('txn_1', 'txn_2'), cookie.slice(0,-1), cookie.replace(/\.\d+\./, '.9999999999999.')]) {
    assert.equal(readOrder(config, invoice, value), null);
  }
  assert.match(analyticsReceipt(config, id), /^[0-9a-f]{64}$/);
});

function transaction(offer) {
  const total = String(offer.cents + 145);
  return {
    id, status: 'completed', collection_mode: 'automatic', currency_code: 'USD', custom_data: { buildzn_product: offer.slug },
    items: [{ quantity: 1, price: { id: offer.price, billing_cycle: null, unit_price: { amount: String(offer.cents), currency_code: 'USD' } } }],
    payments: [{ status: 'captured', amount: total }],
    details: { totals: { balance: '0', subtotal: String(offer.cents), total, discount: '0', currency_code: 'USD' } },
  };
}

for (const offer of [invoice, crm]) {
  test(offer.slug + ' requires the matching completed, captured and unrefunded transaction', () => {
    const tx = transaction(offer);
    const check = (overrides = {}) => paymentState({ ...tx, ...overrides }, offer, id);
    assert.equal(check(), 'paid');
    assert.equal(check({ status: 'paid' }), 'pending');
    assert.equal(check({ status: 'draft', payments: [] }), 'open');
    assert.equal(check({ status: 'canceled' }), 'canceled');
    for (const overrides of [{ id: id + 'x' }, { custom_data: null }, { status: 'past_due' },
      { currency_code: 'EUR' }, { items: [] }, { items: [...tx.items, ...tx.items] }, { items: [{ ...tx.items[0], quantity: 2 }] },
      { items: transaction(offer === crm ? invoice : crm).items }, { payments: [] }, { details: {} },
      { payments: [{ amount: '1', status: 'captured' }] }, { payments: [{ ...tx.payments[0], status: 'authorized' }] },
      { adjustments: [{ action: 'refund', status: 'approved' }] }, { adjustments: [{ action: 'chargeback', status: 'approved' }] },
      { adjustments: [{ action: 'refund', status: 'pending_approval' }] }]) assert.equal(check(overrides), 'blocked');
    for (const field of ['subtotal','balance','total','discount']) {
      assert.equal(check({ details: { totals: { ...tx.details.totals, [field]: '1' } } }), 'blocked');
    }
  });

  test(offer.slug + ' creates a single server-priced draft and checks Paddle with caching off', async t => {
    const tx = transaction(offer);
    const stub = t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(options.cache, 'no-store');
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers.Authorization, 'Bearer ' + config.apiKey);
      const base = 'https://sandbox-api.paddle.com/transactions';
      if (options.method === 'POST') {
        assert.equal(url, base);
        assert.deepEqual(JSON.parse(options.body), { items: [{ price_id: offer.price, quantity: 1 }],
          currency_code: 'USD', collection_mode: 'automatic', custom_data: { buildzn_product: offer.slug } });
        return Response.json({ data: { ...tx, status: 'draft' } });
      }
      assert.equal(url, base + '/' + id + '?include=adjustments');
      return Response.json({ data: tx });
    });
    assert.equal(await createOrder(config, offer), id);
    assert.equal(await verifyOrder(config, offer, id), 'paid');
    await assert.rejects(verifyOrder(config, offer, '../customers'));
    assert.equal(stub.mock.callCount(), 2);
    stub.mock.mockImplementation(async () => new Response('', {status:503}));
    await assert.rejects(verifyOrder(config, offer, id));
  });
}
test('download packages stay private and validate against both original hashes', () => {
  const file = 'work/checkout/release.env.local';
  const key = existsSync(file) && parseEnv(readFileSync(file, 'utf8')).BUILDZN_DOWNLOAD_KEY;
  for (const offer of [invoice, crm]) {
    assert.throws(() => readArchive(offer.slug, '0'.repeat(64)));
    const encoded = readFileSync('private-products/' + offer.slug + '.enc');
    assert.ok(encoded.length > 10000);
    assert.notEqual(encoded.subarray(0, 4).toString('hex'), '504b0304');
    if (key) {
      const { bytes, filename } = readArchive(offer.slug, key);
      assert.match(filename, /\.zip$/);
      assert.equal(bytes.subarray(0, 4).toString('hex'), '504b0304');
    }
  }
  assert.throws(() => readArchive('../secret', '0'.repeat(64)));
});
