import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { commerceParameters, sendPurchaseOnce, pageFields, storeTransition, analyticsParameters } = require('../.test-build/lib/analytics.js');
const digest = 'ab'.repeat(32);

for (const [slug, name, price] of [
  ['invoice-batch-checker', 'Invoice Batch Checker', 29],
  ['crm-import-preflight', 'CRM Import Preflight', 19],
]) {
  test(name + ' analytics uses the catalog price and one license', () => {
    const path = '/products/' + slug;
    const expected = {
      currency: 'USD', value: price,
      items: [{ item_id: slug, item_name: name, price, quantity: 1 }],
    };
    for (const event of ['view_item', 'begin_checkout']) {
      assert.deepEqual(commerceParameters(path, event, slug, 'ignored@example.com'), expected);
    }
    assert.deepEqual(commerceParameters(path, 'purchase', slug, digest.toUpperCase()), {
      ...expected, transaction_id: digest,
    });
  });
}

test('rejects unknown or mismatched pages, unsupported events and raw payment details', () => {
  const slug = 'invoice-batch-checker';
  const path = '/products/' + slug;
  for (const location of ['/ops', '/products', '/products/crm-import-preflight', path + '/extra']) {
    assert.equal(commerceParameters(location, 'purchase', slug, digest), null);
  }
  assert.equal(commerceParameters('/products/unknown', 'view_item', 'unknown'), null);
  assert.equal(commerceParameters(path, 'unapproved_event', slug), null);
  for (const id of [undefined, '', 'order_123', 'buyer@example.com', 'a'.repeat(63), 'z'.repeat(64), digest + '0', [digest]]) {
    assert.equal(commerceParameters(path, 'purchase', slug, id), null);
  }
});

test('a transaction is counted only once across retries and visits, even if storage later fails', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  const previous = 'c'.repeat(64);
  const saved = new Map([['buildzn-ga-purchase-' + previous, '1']]);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) },
  });
  const send = t.mock.fn();
  for (const id of [previous, digest, digest]) sendPurchaseOnce(id, send);
  assert.equal(send.mock.callCount(), 1);
  assert.equal(saved.get('buildzn-ga-purchase-' + digest), '1');

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, get() { throw new Error('Storage unavailable'); },
  });
  for (const id of [digest, 'd'.repeat(64), 'd'.repeat(64)]) sendPurchaseOnce(id, send);
  assert.equal(send.mock.callCount(), 2);
});

const mapper = '/tools/csv-column-mapper';
const article = '/blog/check-csv-before-hubspot-import';
const product = '/products/crm-import-preflight';
const paths = [article, mapper, product, '/products', '/'];

test('analytics uses public paths and strips referrer text, user information and queries', () => {
  assert.deepEqual(pageFields(article, paths, 'https://me:private@www.google.com/search?q=secret#name'), {
    page_location: 'https://www.buildzn.com' + article,
    page_title: 'BuildZn ' + article,
    page_referrer: 'https://www.google.com/',
  });
  assert.equal(pageFields(mapper, paths, 'https://www.buildzn.com' + article + '?q=private').page_referrer,
    'https://www.buildzn.com' + article);
  for (const path of ['/ops', '/api/ops', article + '?q=private', '/blog/private', '/products/buyer']) {
    assert.equal(pageFields(path, paths, ''), null);
  }
  assert.deepEqual(analyticsParameters(mapper, { header: 'Name', search: 'private', email: 'buyer@example.org' }),
    { page: mapper, demo: 'none', service: 'unspecified' });
});

test('funnel distinguishes a demonstration, a product page and order interest', () => {
  assert.equal(storeTransition(article, mapper, '', paths), 'article_to_demo');
  assert.equal(storeTransition(article, product, '#sample-report', paths), 'article_to_demo');
  assert.equal(storeTransition(article, product, '', paths), 'article_to_product');
  assert.equal(storeTransition(mapper, product, '#sample-report', paths), 'tool_to_product');
  assert.equal(storeTransition(product, product, '#order', paths), 'product_order_click');
  assert.equal(storeTransition(product, product, '#sample-report', paths), 'product_sample_click');
  assert.equal(storeTransition(product, product, '#unknown', paths), null);
  assert.equal(storeTransition('/ops', mapper, '', paths), null);
  assert.equal(storeTransition(article, '/products/existing-contacts.csv', '', paths), null);
  assert.equal(storeTransition('/blog/private', product, '', paths), null);
});
