import { expect, test } from '@playwright/test';

const lead = '/blog/n8n-success-missing-lead';
const company = '/blog/hubspot-import-missing-company-associations';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
});

test('highlights preserve title and excerpt text and follow the current query', async ({ page }) => {
  await page.goto('/blog');
  const search = page.getByRole('searchbox');
  const row = page.locator('.jn-row').filter({ has: page.locator(`a[href^="${lead}"]`) });
  const title = row.locator('h3 a');
  const excerpt = row.locator('p');
  const original = await excerpt.textContent();
  await expect(page.locator('.jn-row mark')).toHaveCount(0);
  await search.fill('CRM, MiSSing missin missing');
  await expect(title.locator('mark')).toHaveText(['missing', 'CRM']);
  await expect(excerpt.locator('mark')).toHaveText(['CRM', 'missing', 'missing']);
  await expect(title).toHaveAccessibleName('n8n says Success. Why is a lead missing from my CRM?');
  expect(await excerpt.textContent()).toBe(original);
  await expect(row.locator('mark mark')).toHaveCount(0);
  await search.fill('súcc leads');
  await expect(title.locator('mark')).toHaveText(['Succ', 'lead']);
  await search.fill('zero items');
  await expect(row.locator('small mark')).toHaveText(['zero', 'items']);
  await search.fill('anonymized');
  await expect(title.locator('mark')).toHaveCount(0);
  await expect(excerpt.locator('mark')).toHaveText(['anonymized']);
  await search.clear();
  await expect(page.locator('.jn-row mark')).toHaveCount(0);
  expect(await excerpt.textContent()).toBe(original);
});

test('article search combines words in any order across metadata and article text', async ({ page }) => {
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
    ['queued anonymized', lead],
    // "zero" is a metadata keyword and "queued" occurs only in the article.
    ['queued zero', lead],
    ['zero queued', lead],
    ['UPPER(TRIM(A2))', '/blog/find-duplicate-invoices-in-excel'],
  ];
  for (const [query, path] of queries) {
    await search.fill(query);
    await expect(results.locator(`a[href="${path}?${new URLSearchParams({ q: query })}"]`), query).toBeVisible();
  }
  await search.fill('n8n success');
  await expect(results.locator('.jn-row a').first()).toHaveAttribute('href', lead + '?q=n8n+success');
  await search.fill('requestId');
  await expect(results.locator('.jn-row p').first()).toContainText('requestId');
  await search.fill('AI');
  await search.press('Enter');
  await expect(results.locator('a[href="/blog/agent-kill-boundary?q=AI"]')).toBeVisible();
  await expect(results.locator('a[href^="/blog/crm-record-id-email-conflict"]')).toHaveCount(0);
  await search.fill('n8n unmatchedkeyword123');
  await expect(results.getByText('No matching articles')).toBeVisible();
  await search.clear();
  await expect(page).toHaveURL('/blog');
  await expect(results.locator(`a[href="${lead}"]`)).toBeVisible();
});

test('mobile search finds table text on first render and paragraph text while typing', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const response = await page.goto('/blog?q=observation+800&topic=CRM');
  expect(await response?.text()).toContain(`href="${company}?q=observation+800"`);
  const results = page.getByRole('region', { name: 'Article index' });
  await expect(results.locator(`a[href="${company}?q=observation+800"]`)).toBeVisible();
  await expect(results.locator('.jn-row p').first()).toContainText('800');
  await expect(results.locator('.jn-row p mark').filter({ hasText: '800' }).first()).toBeVisible();
  await page.getByRole('searchbox').fill('queued anonymized');
  await expect(results.locator(`a[href^="${lead}"]`)).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Filter by topic' }).selectOption('Integrations');
  await expect(results.locator(`a[href="${lead}?q=queued+anonymized"]`)).toBeVisible();
  await expect(page).toHaveURL('/blog?q=queued+anonymized&topic=Integrations');
  await expect(results.locator('.jn-row p mark')).toHaveText(['queued', 'anonymized']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('pagination identifies the displayed page in HTML and after navigation', async ({ page }) => {
  const blog = 'https://www.buildzn.com/blog';
  const canonical = page.locator('head link[rel="canonical"]');
  const social = page.locator('head meta[property="og:url"]');
  const pager = page.getByRole('navigation', { name: 'Article pages' });
  const response = await page.goto('/blog?page=2&utm_source=test');
  const head = (await response!.text()).split('</head>')[0];
  expect(head).toContain(`rel="canonical" href="${blog}?page=2"`);
  await expect(canonical).toHaveAttribute('href', blog + '?page=2');
  await expect(social).toHaveAttribute('content', blog + '?page=2');
  await pager.getByRole('link', { name: 'Previous' }).click();
  await expect(canonical).toHaveAttribute('href', blog);
  await pager.getByRole('link', { name: 'Next' }).click();
  await expect(canonical).toHaveAttribute('href', blog + '?page=2');
  await page.getByRole('searchbox').fill('CRM');
  await expect(canonical).toHaveAttribute('href', blog);
  await expect(social).toHaveAttribute('content', blog);
});

test('keyword results survive reload and respect topic filters on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/blog?page=2');
  const search = page.getByRole('searchbox');
  const topic = page.getByRole('combobox', { name: 'Filter by topic' });
  const result = page.locator(`main a[href^="${company}"]`);
  await search.fill('associations company');
  await topic.selectOption({ label: 'CRM' });
  await expect(page).toHaveURL('/blog?q=associations+company&topic=CRM');
  const response = await page.reload();
  // Check the server-rendered link as well as the interactive results.
  expect(await response?.text()).toContain(`href="${company}?q=associations+company"`);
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
  await page.locator(`.jn-library a[href="${company}?q=associations+company"]`).click();
  await expect(page).toHaveURL(company + '?q=associations+company');
  await expect(page.locator('.jn-body mark').first()).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL('/blog?q=associations+company&topic=CRM');
  await expect(search).toHaveValue('associations company');
  await expect(topic).toHaveValue('CRM');
  await expect(page.locator(`.jn-library a[href="${company}?q=associations+company"]`)).toBeVisible();
  await expect(page.locator(`.jn-library a[href^="${lead}"]`)).toHaveCount(0);
});

for (const width of [1440, 390]) {
  test(`article search opens at the first body match at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    const body = page.locator('.jn-body');
    await page.goto(lead);
    const original = await body.textContent();
    await expect(body.locator('mark')).toHaveCount(0);
    const navigation = page.getByRole('navigation', { name: 'Search matches' });
    await expect(navigation).toHaveCount(0);
    await page.goto('/blog?q=ANONYMIZED%2C+queued');
    await page.locator(`.jn-row a[href^="${lead}?"]`).click();
    const marks = body.locator('mark');
    await expect(marks).toHaveText(['queued', 'anonymized']);
    const count = navigation.getByRole('status');
    const previous = navigation.getByRole('button', { name: 'Previous match' });
    const next = navigation.getByRole('button', { name: 'Next match' });
    const active = page.locator('article mark[aria-current="true"]');
    await expect(count).toContainText('1 of 2');
    await expect(active).toHaveText('queued');
    await expect(marks.first()).toBeInViewport({ ratio: 1 });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect(await body.textContent()).toBe(original);
    await expect(page.locator('aside mark, .jn-context mark, .jn-library mark')).toHaveCount(0);
    await next.click();
    await expect(count).toContainText('2 of 2');
    await expect(active).toHaveText('anonymized');
    await expect(active).toBeInViewport({ ratio: 1 });
    await next.press('Enter');
    await expect(count).toContainText('1 of 2');
    await expect(active).toHaveText('queued');
    await previous.press('Space');
    await expect(count).toContainText('2 of 2');
    await expect(active).toHaveText('anonymized');
    await expect(previous).toBeFocused();
    await page.reload();
    await expect(count).toContainText('1 of 2');
    await expect(marks.first()).toBeInViewport({ ratio: 1 });
    await page.goto(lead + '?q=alert+trigger');
    await expect(body.locator('a mark').first()).toHaveText(/trigger/i);
    await expect(body.locator('h2 mark').first()).toHaveText(/trigger/i);
    await expect(marks.first()).toBeInViewport({ ratio: 1 });
    const total = await marks.count();
    await previous.click();
    await expect(count).toContainText(`${total} of ${total}`);
    await expect(marks.last()).toHaveAttribute('aria-current', 'true');
    await expect(marks.last()).toBeInViewport({ ratio: 1 });
    await page.goto(lead + '?q=anonymized');
    await expect(count).toContainText('1 of 1');
    await expect(previous).toBeDisabled();
    await expect(next).toBeDisabled();
    await navigation.getByRole('button', { name: 'Clear highlights' }).click();
    await expect(page).toHaveURL(lead);
    await expect(page.locator('article mark')).toHaveCount(0);
    await expect(navigation).toHaveCount(0);
    expect(await body.textContent()).toBe(original);
  });

  test(`clearing highlights keeps the passage in place at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    const source = '/blog?q=missing+trigger&topic=Integrations';
    await page.goto(source);
    await page.locator(`.jn-row a[href^="${lead}?"]`).click();
    const clear = page.getByRole('button', { name: 'Clear highlights' });
    await expect(clear).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const passage = page.locator('.jn-body h2').last();
    await passage.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await expect(page.locator('article mark[aria-current="true"]')).not.toBeInViewport();
    const top = () => passage.evaluate(el => el.getBoundingClientRect().top);
    const before = await top();
    if (width === 1440) await clear.press('Enter');
    else await clear.click();
    await expect(page).toHaveURL(lead);
    await expect(page.locator('article mark, .jn-matches')).toHaveCount(0);
    expect(Math.abs(await top() - before)).toBeLessThanOrEqual(1);
    await page.goBack();
    await expect(page).toHaveURL(source);
    await expect(page.getByRole('searchbox')).toHaveValue('missing trigger');
    await expect(page.getByRole('combobox', { name: 'Filter by topic' })).toHaveValue('Integrations');
  });
}

test('clearing removes only the search query and survives a reload', async ({ page }) => {
  await page.goto(lead + '?q=alert&from=blog#jn-section-1');
  await page.getByRole('button', { name: 'Clear highlights' }).click();
  await expect(page).toHaveURL(lead + '?from=blog#jn-section-1');
  await page.reload();
  await expect(page.locator('#jn-section-1')).toBeInViewport();
  await expect(page.locator('article mark, .jn-matches')).toHaveCount(0);
});
