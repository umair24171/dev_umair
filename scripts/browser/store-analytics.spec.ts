import { expect, test, type Page } from '@playwright/test';

const mapper = '/tools/csv-column-mapper';
const product = '/products/crm-import-preflight';
const guide = '/blog/check-csv-before-hubspot-import';

async function commands(page: Page) {
  return page.evaluate(() => {
    const data = (window as Window & { dataLayer?: ArrayLike<unknown>[] }).dataLayer || [];
    return data.map(entry => Array.from(entry as ArrayLike<unknown>));
  });
}

test.beforeEach(async ({ page }) => {
  await page.route(/https:\/\/[^/]*(?:google-analytics|googletagmanager)\.com\//,
    route => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
});

test('tool usage and order interest omit free text and never become purchases', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'accepted'));
  await page.goto(guide);
  await expect.poll(() => commands(page)).toContainEqual(['event', 'article_view', expect.anything()]);
  await page.locator('main .article-tool a[href="' + mapper + '"]').click();
  await expect.poll(() => commands(page)).toContainEqual(['event', 'article_to_demo', { page: guide, destination: mapper }]);
  await expect.poll(() => commands(page)).toContainEqual(['event', 'tool_view', expect.objectContaining({ page: mapper })]);
  await page.getByLabel('Header row').fill('Email,Confidential note');
  await page.getByRole('button', { name: 'Map headers' }).click();
  await expect.poll(() => commands(page)).toContainEqual(['event', 'tool_run', expect.objectContaining({ page: mapper })]);
  expect(JSON.stringify(await commands(page))).not.toContain('Confidential note');
  await page.locator('main a[href^="' + product + '"]').first().click();
  await expect.poll(() => commands(page)).toContainEqual(['event', 'tool_to_product', { page: mapper, destination: product }]);
  await expect.poll(() => commands(page)).toContainEqual(['event', 'view_item', expect.objectContaining({ value: 19 })]);

  await page.route('**/api/inquiries', route => route.fulfill({ status: 503, json: { error: 'Test outage' } }));
  const panel = page.locator('#order');
  await panel.getByLabel('Name', { exact: true }).fill('Fictional Buyer');
  await panel.getByLabel('Email', { exact: true }).fill('fictional@example.com');
  await panel.getByRole('button', { name: 'Send order request' }).click();
  const fallback = panel.getByRole('alert').getByRole('link');
  await expect(fallback).toHaveAttribute('href', /^mailto:/);
  expect(decodeURIComponent((await fallback.getAttribute('href')) || '')).not.toMatch(/fictional/i);

  // Cancel the default mail client action before exercising the intent listener.
  const email = page.locator('#order').getByRole('link', { name: 'Order by email', exact: true });
  await email.evaluate(el => el.addEventListener('click', event => event.preventDefault()));
  await email.click();
  const entries = await commands(page);
  expect(entries).toContainEqual(['event', 'product_email_click', expect.objectContaining({ page: product })]);
  expect(entries.some(([, name]) => ['begin_checkout', 'purchase', 'product_request_submit'].includes(String(name)))).toBe(false);
  expect(JSON.stringify(entries)).not.toMatch(/mailto:|@|Confidential note|Fictional Buyer/);
  expect(entries.filter(([op]) => op === 'config')).toMatchObject([
    ['config', 'G-FB9PXBHDW9', { send_page_view: false, allow_google_signals: false }],
  ]);
});

test('guide links distinguish paid tools from interactive samples', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'accepted'));
  await page.goto(guide);
  await expect.poll(() => commands(page)).toContainEqual(['event', 'article_view', expect.anything()]);
  for (const hash of ['', '#sample-report']) {
    const link = page.locator('.jn-body a[href="' + product + hash + '"]').first();
    await link.evaluate(el => el.addEventListener('click', event => event.preventDefault()));
    await link.click();
  }
  const entries = await commands(page);
  for (const name of ['article_to_product', 'article_to_demo']) {
    expect(entries).toContainEqual(['event', name, { page: guide, destination: product }]);
  }
});

test('unknown routes, private routes, searches and declining consent do not start analytics', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('buildzn-analytics-consent')) localStorage.setItem('buildzn-analytics-consent', 'accepted');
  });
  for (const url of ['/ops', '/blog/unpublished-article', '/blog?q=confidential', guide + '?q=confidential']) {
    await page.goto(url);
    await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0);
    expect(await commands(page)).toEqual([]);
  }
  await page.evaluate(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
  await page.goto(mapper);
  await page.getByRole('button', { name: 'Map headers' }).click();
  expect(await commands(page)).toEqual([]);
});
