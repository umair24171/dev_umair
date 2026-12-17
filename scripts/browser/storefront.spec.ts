import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { catalog } from '../../lib/catalog';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
});

test('product discovery works with filters, ordering, search and local bookmarks', async ({ page }) => {
  await page.goto('/');
  const stock = page.locator('#catalog');
  await expect(stock.locator('article')).toHaveCount(5);
  await stock.getByRole('button', { name: 'Free tools' }).click();
  await expect(stock.locator('article')).toHaveCount(3);
  await stock.getByRole('button', { name: 'CRM', exact: true }).click();
  await expect(stock.locator('article')).toHaveCount(2);
  await stock.getByLabel('Sort products').selectOption('Price: high to low');
  await expect(stock.locator('article h2').first()).toHaveText('CRM Import Preflight');
  await stock.getByRole('button', { name: 'Save CRM Import Preflight' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Saved tools, 1' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: /CRM Import Preflight/ })).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove CRM Import Preflight from saved' }).click();
  await expect(dialog.getByRole('status')).toContainText('Use the bookmark');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  const search = dialog.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('invoice');
  await expect(dialog.getByRole('link', {name:/Invoice Batch Checker/})).toBeVisible();
  await search.fill('EXISTING hubspot');
  await dialog.getByRole('link', {name:/existing HubSpot contacts/}).click();
  await expect(page).toHaveURL('/blog/check-csv-before-hubspot-import');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('main .article-tool a')).toHaveAttribute('href','/tools/csv-column-mapper');
});

test('all listings are crawlable before hydration and drafts, operations and private files are excluded', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /ops');
  expect(robots).toContain('Disallow: /api/');
  expect(sitemap).not.toMatch(/\/ops|\/api\/|private-products|\.zip|drafts/);
  const privateResponse = await request.get('/ops');
  expect(privateResponse.headers()['x-robots-tag']).toMatch(/noindex/);
  expect(privateResponse.headers()['cache-control']).toMatch(/no-store/);
  for (const route of ['/', '/products', '/tools']) {
    const main = (await (await request.get(route)).text()).split('<main')[1].split('</main>')[0];
    for (const {href, name, price} of catalog) {
      if (price && route === '/tools') continue;
      expect(main).toContain('href="' + href + '"');
      expect(main).toContain(name);
      expect(sitemap).toContain('https://www.buildzn.com' + href + '</loc>');
    }
    expect(main).not.toMatch(/\/ops|\.zip"|private-products|PADDLE_API_KEY/);
  }
});

for (const width of [320,390,768,1440]) {
  test('storefront navigation and catalog accessibility at ' + width, async ({page}) => {
    await page.setViewportSize({width, height:900});
    for (const url of ['/', '/tools','/products','/products/crm-import-preflight','/products/invoice-batch-checker','/blog/check-csv-before-hubspot-import',
      '/blog/hubspot-import-blank-column-header', '/blog/hubspot-import-multiple-email-addresses']) {
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),url).toBe(true);
      const scan = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      expect(scan.violations.map(v => [v.id, v.nodes.map(n => n.target)]),url).toEqual([]);
    }
    const trigger = page.getByRole('button', {name:'Search tools and guides'});
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('searchbox')).toBeFocused();
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });
}
