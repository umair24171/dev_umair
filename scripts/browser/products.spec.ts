import { expect, test, type Page } from '@playwright/test';

const origin = 'https://www.buildzn.com';
const products = [
  { slug: 'invoice-batch-checker', name: 'Invoice Batch Checker', price: 29 },
  { slug: 'crm-import-preflight', name: 'CRM Import Preflight', price: 19 },
];
const buyer = { name: 'Sample Product Buyer', email: 'order-check@example.com', note: 'Private note about our workflow' };

async function events(page: Page) {
  return page.evaluate(() => {
    const entries = (window as Window & { dataLayer?: unknown[] }).dataLayer || [];
    return entries.flatMap(entry => {
      const row = Array.from(entry as ArrayLike<unknown>);
      return row[0] === 'event' ? [{ name: row[1], parameters: row[2] }] : [];
    });
  });
}

test('the sitemap and catalog link to each canonical product and its USD offer', async ({ page, request }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toContain(`<loc>${origin}/products</loc>`);
  await page.goto('/products');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', origin + '/products');
  for (const product of products) {
    const path = '/products/' + product.slug;
    expect(xml).toContain(`<loc>${origin}${path}</loc>`);
    await page.getByRole('main').locator(`a[href="${path}"]`).first().click();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', origin + path);
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    const nodes = scripts.flatMap(text => {
      const data = JSON.parse(text);
      return data['@graph'] ?? data;
    });
    const offer = nodes.find(node => [node['@type']].flat().includes('Product'));
    expect(offer).toMatchObject({ name: product.name, offers: { priceCurrency: 'USD' } });
    expect(Number(offer.offers.price)).toBe(product.price);
    await expect(page.locator('#order')).toContainText(`$${product.price} USD`);
    await page.goto('/products');
  }
});

for (const product of products) {
  test(product.name + ' sample rows fit on mobile and remain filterable', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
    await page.setViewportSize({ width: 320, height: 650 });
    await page.goto('/products/' + product.slug);
    await page.getByRole('link', { name: 'See sample report' }).click();
    const section = page.locator('#sample-report');
    await expect(section.locator('tbody tr')).toHaveCount(8);
    expect(await section.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    await section.getByRole('button', { name: /Review/ }).click();
    await expect(section.locator('tbody tr')).toHaveCount(5);
    await expect(section.getByRole('status')).toHaveText('Showing 5 of 8 rows');
  });

  for (const consent of ['accepted', 'declined']) {
    test(`${product.name} order request with analytics ${consent}: simulated failure and retry`, async ({ page }) => {
      const path = '/products/' + product.slug;
      const attempts: Record<string, string>[] = [];
      const googleRequests: string[] = [];
      await page.route(/https:\/\/[^/]*(?:google-analytics|googletagmanager)\.com\//, route => {
        googleRequests.push(route.request().url());
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
      });
      await page.route('**/api/inquiries', async route => {
        attempts.push(route.request().postDataJSON());
        if (attempts.length === 1) {
          await route.fulfill({ status: 503, json: { error: 'Simulated outage' } });
          return;
        }
        await route.fulfill({ json: { accepted: true, ownerNotification: 'accepted', receipt: 'on-screen' } });
      });
      await page.addInitScript(value => localStorage.setItem('buildzn-analytics-consent', value), consent);
      if (consent === 'declined') await page.setViewportSize({ width: 320, height: 900 });
      await page.goto(path);
      if (consent === 'accepted') {
        await expect.poll(async () => (await events(page)).some(event => event.name === 'product_view')).toBe(true);
      }
      const order = page.locator('#order');
      const submit = order.getByRole('button', { name: 'Send order request' });
      const email = order.getByLabel('Email', { exact: true });
      const note = order.getByLabel('Note', { exact: false });
      const mailto = await order.getByRole('link', { name: 'Order by email' }).getAttribute('href');
      expect(decodeURIComponent(mailto || '')).toContain(product.name);
      await order.getByLabel('Name', { exact: true }).fill(buyer.name);
      await email.fill(buyer.email);
      await note.fill(buyer.note);
      await submit.click();
      await expect(order.getByRole('alert')).toBeVisible();
      await expect(email).toHaveValue(buyer.email);
      await expect(note).toHaveValue(buyer.note);
      expect(attempts).toHaveLength(1);
      expect(attempts[0]).toMatchObject({
        name: buyer.name, email: buyer.email, sourceDetail: 'Product order: ' + product.slug,
        projectType: 'Something else', source: 'direct', _gotcha: '',
      });
      for (const value of [product.name, `$${product.price} USD`, buyer.note]) expect(attempts[0].message).toContain(value);
      expect((await events(page)).some(event => event.name === 'product_request_submit')).toBe(false);
      await submit.click();
      await expect(order.getByRole('status')).toContainText('Request saved.');
      await expect(order.getByRole('status')).toContainText('No payment has been taken.');
      await expect(order.getByRole('alert')).toHaveCount(0);
      expect(attempts).toHaveLength(2);
      expect(attempts[1]).toEqual(attempts[0]);
      const recorded = await events(page);
      if (consent === 'accepted') {
        const requests = recorded.filter(event => String(event.name).startsWith('product_request_'));
        expect(requests.map(event => event.name)).toEqual(['product_request_start', 'product_request_submit']);
        for (const event of requests) expect(event.parameters).toEqual({ page: path, service: 'unspecified', demo: 'none' });
        for (const value of Object.values(buyer)) expect(JSON.stringify(recorded)).not.toContain(value);
      } else {
        expect(recorded).toEqual([]);
        expect(googleRequests).toEqual([]);
      }
    });
  }
}
