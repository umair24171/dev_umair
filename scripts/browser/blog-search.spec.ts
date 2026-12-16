import { expect, test } from '@playwright/test';

const lead = '/blog/n8n-success-missing-lead';
const company = '/blog/hubspot-import-missing-company-associations';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
});

test('article search combines words in any order across titles and keywords', async ({ page }) => {
  await page.goto('/blog');
  const search = page.getByRole('searchbox');
  const results = page.getByRole('region', { name: 'Article index' });
  const queries = [
    ['n8n success', lead],
    ['company associations', company],
    ['SUCCESS,    N8N', lead],
    ['assoc hubsp', company],
    ['n8n zero items', lead],
    ['CRM missing leads', lead],
    ['automation-repair n8n', lead],
    ['duplicate excel invoices', '/blog/find-duplicate-invoices-in-excel'],
  ];
  for (const [query, path] of queries) {
    await search.fill(query);
    await expect(results.locator(`a[href="${path}"]`), query).toBeVisible();
  }
  await search.fill('AI');
  await search.press('Enter');
  await expect(results.locator('a[href="/blog/agent-kill-boundary"]')).toBeVisible();
  await expect(results.locator('a[href="/blog/crm-record-id-email-conflict"]')).toHaveCount(0);
  await search.fill('n8n unmatchedkeyword123');
  await expect(results.getByText('No matching articles')).toBeVisible();
  await search.clear();
  await expect(page).toHaveURL('/blog');
  await expect(results.locator(`a[href="${lead}"]`)).toBeVisible();
});

test('keyword results survive reload and respect topic filters on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/blog?page=2');
  const search = page.getByRole('searchbox');
  const topic = page.getByRole('combobox', { name: 'Filter by topic' });
  const result = page.locator(`main a[href="${company}"]`);
  await search.fill('associations company');
  await topic.selectOption({ label: 'CRM' });
  await expect(page).toHaveURL('/blog?q=associations+company&topic=CRM');
  const response = await page.reload();
  // Check the server-rendered link as well as the interactive results.
  expect(await response?.text()).toContain(`href="${company}"`);
  await expect(search).toHaveValue('associations company');
  await expect(topic).toHaveValue('CRM');
  await expect(result).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await topic.selectOption({ label: 'Integrations' });
  await expect(result).toHaveCount(0);
  await expect(page.getByText('No matching articles')).toBeVisible();
  await page.getByRole('link', { name: 'clear the filters' }).click();
  await expect(page).toHaveURL('/blog');
  await expect(search).toHaveValue('');
  await expect(topic).toHaveValue('');
  await expect(result).toBeVisible();
});

test('Back restores the search and topic used to open an article', async ({ page }) => {
  await page.goto('/blog?q=n8n');
  const search = page.getByRole('searchbox');
  const topic = page.getByRole('combobox', { name: 'Filter by topic' });
  await search.fill('associations company');
  await topic.selectOption('CRM');
  await page.locator(`.jn-library a[href="${company}"]`).click();
  await expect(page).toHaveURL(company);
  await page.goBack();
  await expect(page).toHaveURL('/blog?q=associations+company&topic=CRM');
  await expect(search).toHaveValue('associations company');
  await expect(topic).toHaveValue('CRM');
  await expect(page.locator(`.jn-library a[href="${company}"]`)).toBeVisible();
  await expect(page.locator(`.jn-library a[href="${lead}"]`)).toHaveCount(0);
});
