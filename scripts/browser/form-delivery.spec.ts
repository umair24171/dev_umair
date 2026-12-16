import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const tool = '/tools/form-delivery-check';
const repair = '/services/automation-repair';
const support = repair + '#monthly-maintenance';
const articles = ['/blog/n8n-success-missing-lead', '/blog/hubspot-import-missing-company-associations'];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
});

test('checker matches only event IDs, resets, handles late arrival and exports locally', async ({ page }) => {
  const transmitted: string[] = [];
  page.on('request', r => { if ((r.url() + (r.postData() || '')).includes('DEMO-0037')) transmitted.push(r.url()); });
  await page.goto(tool);
  await expect(page.getByText('2 IDs to review')).toBeVisible();
  await page.getByRole('button', { name: 'Simulate late C' }).click();
  await expect(page.getByText('1 ID to review')).toBeVisible();
  await expect(page.getByText('Repeated in tracker')).toBeVisible();
  await page.getByRole('button', { name: 'Reset example' }).click();
  await expect(page.getByText('Absent from tracker')).toBeVisible();
  await page.getByRole('button', { name: 'Clear lists' }).click();
  const report = page.getByRole('button', {name: 'Download CSV'});
  await expect(report).toHaveCount(0);
  const run = page.getByRole('button', {name:'Compare IDs'});
  await page.fill('#form', 'DEMO-0037\n007\nX\nX');
  await page.fill('#tracker', 'DEMO-0037\n7\nX');
  await run.click();
  await expect(page.getByText('3 IDs to review')).toBeVisible();
  const download = page.waitForEvent('download');
  await report.click();
  const csv = await readFile(await (await download).path(), 'utf8');
  expect(csv).toContain('007,1,0,Absent from tracker');
  expect(csv).toContain('7,0,1,Tracker only');
  expect(csv).toContain('X,2,1,Repeated source ID');
  await page.fill('#tracker', '');
  await run.click();
  await page.getByRole('button', {name:'Confirm zero tracker events'}).click();
  await expect(page.getByText('3 IDs to review')).toBeVisible();
  await page.fill('#tracker', '=1+1');
  await run.click();
  await expect(page.locator('main').getByRole('alert')).toContainText('data row 1');
  await expect(report).toHaveCount(0);
  await page.fill('#tracker','ID\n'.repeat(1001));
  await run.click();
  await expect(page.locator('main').getByRole('alert')).toContainText('1,000');
  expect(transmitted).toEqual([]);
});

test('free tool, articles and service route the reader to the correct inquiry', async ({ page }) => {
  const main = page.getByRole('main');
  await page.goto('/products');
  await main.locator('a[href="' + tool + '"]').click();
  await expect(page).toHaveURL(tool);
  await expect(main.locator('form')).toHaveCount(0);
  for (const path of [tool, ...articles]) {
    await page.goto(path);
    for (const dest of [repair, support, ...(path === tool ? articles : [tool])]) {
      await expect(main.locator('a[href="' + dest + '"]').first()).toBeVisible();
    }
    await main.locator('a[href="' + support + '"]').first().click();
    await expect(page).toHaveURL(support);
    await expect(page.locator('#monthly-maintenance')).toBeInViewport();
  }
  await main.getByRole('link', {name:'Discuss monthly maintenance'}).click();
  await expect(page).toHaveURL('/contact?service=automation-repair');
  await expect(main.locator('select').first()).toHaveValue('Automation repair');
});

test('new pages and the revised catalog fit a narrow screen', async ({page}) => {
  await page.setViewportSize({width:320,height:750});
  for (const path of [tool, ...articles, '/products', repair]) {
    await page.goto(path);
    await expect(page.locator('main h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://www.buildzn.com'+path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
  }
});
