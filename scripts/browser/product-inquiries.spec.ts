import { expect, test } from '@playwright/test';
import { analyticsParameters } from '../../lib/analytics';
import { capture, initialState } from '../../lib/ops/core';

const offers = [
  ['ai-product-development', 'AI product development', 'What should we build?'],
  ['ai-mvp-development', 'AI MVP development', 'What do you want to test?'],
  ['ai-product-rescue', 'AI product rescue', 'Where are you stuck?'],
  ['maintenance-support', 'Maintenance & support', 'What needs ongoing care?'],
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
});

for (const [slug, name, heading] of offers) {
  test(name + ' links to a tailored brief with a valid service category', async ({ page }) => {
    const submitted = initialState();
    // Exercise real validation in memory. Nothing reaches the intake or email endpoints.
    await page.route('**/api/inquiries', async route => {
      capture(submitted, route.request().postDataJSON());
      await route.fulfill({ json: { accepted: true, ownerNotification: 'disabled' } });
    });
    await page.goto('/services/' + slug);
    const contact = '/contact?service=' + slug;
    await page.locator('main a[href="' + contact + '"]').first().click();
    await expect(page).toHaveURL(contact);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page.getByLabel('What kind of work do you need?')).toHaveValue(name);
    await expect(page.getByLabel('Project brief')).toHaveValue('');
    await page.getByLabel('Name', { exact: true }).fill('Test user');
    await page.getByLabel('Email', { exact: true }).fill('user@example.com');
    await page.getByLabel('Project brief').fill('Fictional project request for a local form test.');
    await page.getByRole('button', { name: 'Send project brief' }).click();
    await expect(page.getByRole('status')).toContainText('Your brief was accepted.');
    expect(submitted.leads).toHaveLength(1);
    expect(submitted.leads[0].projectType).toBe(name);
    expect(analyticsParameters('/contact', { service: name })).toEqual({ page: '/contact', demo: 'none', service: slug });
    expect(analyticsParameters('/services/' + slug).service).toBe(slug);
  });
}

test('changing service keeps a typed brief and removes the stock Meta investigation request', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/contact?service=automation-repair&offer=meta-lead-audit');
  const chooser = page.getByLabel('What kind of work do you need?');
  await expect(page.getByLabel('Workflow brief')).toHaveValue(/Meta Lead Delivery Audit/);
  await chooser.selectOption('AI product development');
  const brief = page.getByLabel('Project brief');
  await expect(brief).toHaveValue('');
  await brief.fill('A private test case for my team.');
  for (const [, name, heading] of offers) {
    await chooser.selectOption(name);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(brief).toHaveValue('A private test case for my team.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await chooser.selectOption('AI agents');
  await expect(page.getByLabel('Workflow brief')).toHaveValue('A private test case for my team.');
});
