import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const tool = '/tools/csv-column-mapper';
const sample = '/products/crm-import-preflight#sample';

test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!baseURL || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname), 'Local fixtures only');
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
});

test('mapping and reviewed CSV export work offline, changing choices invalidates review', async ({ page, context, baseURL }) => {
  const marker = 'LOCALFIXTURE73';
  const unexpected: string[] = [];
  const origin = new URL(baseURL!).origin;
  await page.route(/^https?:/, async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin || request.method() !== 'GET' || url.pathname.startsWith('/api/') ||
        (request.url() + request.postData() + JSON.stringify(request.headers())).includes(marker)) {
      unexpected.push(url.pathname);
      await route.abort();
    } else await route.continue();
  });
  await page.goto(tool);
  const main = page.getByRole('main');
  const headers = main.getByLabel('Header row');
  const map = main.getByRole('button', { name: 'Map headers' });
  const download = main.getByRole('button', { name: 'Download plan' });
  const checked = main.getByRole('checkbox', { name: /I checked the choices/ });
  const fields = main.getByRole('combobox');
  await expect(download).toBeDisabled();
  await context.setOffline(true);
  await headers.fill('Given Name,Surname,Work Email,Personal Email,External ID,' + marker);
  await map.click();
  await expect(fields).toHaveCount(6);
  await expect(fields.nth(0)).toHaveValue('First name');
  await expect(fields.nth(1)).toHaveValue('Last name');
  await expect(fields.nth(2)).toHaveValue('Review');
  await expect(fields.nth(3)).toHaveValue('Review');
  await expect(main.getByText(/external ID is unsafe/)).toBeVisible();
  await fields.nth(2).selectOption('Email');
  await fields.nth(3).selectOption('Email');
  await fields.nth(4).selectOption('Skip');
  await fields.nth(5).selectOption('Skip');
  await expect(main.getByText(/Use each CRM field once/)).toBeVisible();
  await expect(download).toBeDisabled();
  await fields.nth(3).selectOption('Additional email addresses');
  await checked.check();
  await expect(download).toBeEnabled();
  await fields.nth(3).selectOption('Skip');
  await expect(checked).not.toBeChecked();
  await expect(download).toBeDisabled();
  await checked.check();
  const pending = page.waitForEvent('download');
  await download.click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe('crm-mapping-plan.csv');
  const csv = await readFile(await file.path(), 'utf8');
  expect(csv.trim().split(/\r?\n/)).toHaveLength(7);
  expect(csv).toContain('"3","Work Email","Email"');
  expect(csv).toContain('"4","Personal Email","Skip"');
  expect(csv).toContain('"6","' + marker + '","Skip"');
  await headers.fill('Email,Company');
  await expect(download).toHaveCount(0);
  await map.click();
  await expect(checked).not.toBeChecked();
  await expect(download).toBeDisabled();
  await main.getByRole('button', { name: 'Clear' }).click();
  await expect(headers).toHaveValue('');
  await expect(fields).toHaveCount(0);
  expect(unexpected).toEqual([]);
});

test('malformed headers cannot be exported and changed columns keep their positions', async ({ page }) => {
  await page.goto(tool);
  const main = page.getByRole('main');
  for (const [input, message] of [
    ['Email,First name\nTEST,Fixture', 'one header row'],
    ['"Email,First name', 'double quotes'],
    ['Email,=123', 'formula symbols'],
  ]) {
    await main.getByLabel('Header row').fill(input);
    await main.getByRole('button', { name: 'Map headers' }).click();
    await expect(main.getByRole('alert')).toContainText(message);
    await expect(main.getByRole('button', { name: 'Download plan' })).toHaveCount(0);
  }
  await main.getByRole('button', { name: 'Changed export' }).click();
  await expect(main.getByRole('alert')).toHaveCount(0);
  await expect(main.getByText(/Repeated header\./)).toHaveCount(2);
  await expect(main.getByRole('combobox').nth(2)).toHaveValue('Review');
  await expect(main.getByRole('combobox').nth(2).locator('option').filter({ hasText: /^Email$/ })).toBeDisabled();
  await main.getByRole('button', { name: 'Two emails' }).click();
  await expect(main.getByText(/Multiple email columns/)).toHaveCount(2);
});

for (const width of [320, 390, 1440]) {
  test('mapper fits, passes axe and links to the CRM sample at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto(tool);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('AI CSV Column Mapper');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.buildzn.com' + tool);
    await expect(main.locator('a[href="/tools"]')).toBeVisible();
    await expect(main.locator('a[href="/blog/check-csv-before-hubspot-import"]')).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(scan.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) }))).toEqual([]);
    const link = main.getByRole('link', { name: /Try the CRM Import Preflight sample/ });
    await expect(link).toHaveAttribute('href', sample);
    await link.click();
    await expect(page).toHaveURL(sample);
    await expect(page.locator('#sample')).toBeInViewport();
    await expect(page.getByRole('heading', { name: 'Sample report' })).toBeVisible();
  });
}
