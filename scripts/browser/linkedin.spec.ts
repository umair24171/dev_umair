import { test, expect } from '@playwright/test';
import type { LinkedInState } from '../../lib/ops/linkedin-types';

const proposal = 'Compare the reference on two sample forms before manual review.';
const fixture: LinkedInState = {
  connected: false, managed: false, day: '2026-01-01', searches: 0, profiles: 0,
  leads: [{
    id: 'fixture', version: 1, name: 'Sample Buyer', company: 'Fictional Studio',
    headline: 'Director', about: '', location: '', url: '',
    assessment: { rank: 1, rationale: 'Synthetic review scenario.', sources: ['https://example.org/process'] },
    draft: {
      service: 'leads', context: 'Sample intake', proposal,
      demo: {
        title: 'Cross-check form references', intro: 'Compare the supplied references.', reviewer: 'Sample reviewer',
        nextStep: 'Review the pair.', holdStep: 'Check the original records.',
        fields: [
          { label: 'Reference', rule: 'required', sample: 'A1', exception: 'A1', issue: 'Missing reference.' },
          { label: 'Form ID', rule: 'match', expected: 'Reference', sample: 'A1', exception: 'B2', issue: 'IDs differ.' },
        ],
      },
    },
  }],
};

test('private LinkedIn shortlist displays a saved demo on mobile and desktop', async ({ page, baseURL }) => {
  test.skip(!baseURL || !/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/?$/.test(baseURL), 'Local test server only');
  const origin = new URL(baseURL!).origin;
  const blocked: string[] = [];
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (url.origin !== origin) return route.abort();
    if (method === 'GET' || (method === 'POST' && url.pathname === '/api/ops/session')) return route.continue();
    blocked.push(method);
    return route.abort();
  });
  await page.route('**/api/ops/linkedin', route => {
    if (route.request().method() !== 'GET') return route.fallback();
    return route.fulfill({ json: fixture });
  });
  await page.goto('/ops');
  await page.getByLabel('Operations password').fill(process.env.OPS_TEST_PASSWORD || 'controlled-ops-test-password');
  await page.getByRole('button', { name: 'Sign in securely' }).click();
  await expect(page.getByRole('heading', { name: 'Your next conversation.' })).toBeVisible();

  const demo = page.getByRole('region', { name: 'Interactive demo' });
  const run = demo.getByRole('button', { name: 'Run demo' });
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/ops?view=linkedin');
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByRole('button', { name: 'Shortlist (1)', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('Proposal draft')).toHaveValue(proposal);
    await expect(page.getByLabel('Proposal draft')).toBeEditable();
    await expect(demo.getByLabel('Form ID')).toHaveValue('A1');
    await fits();
    await demo.getByRole('button', { name: 'Try exception' }).click();
    await run.click();
    await expect(demo.getByText('On hold for human review')).toBeVisible();
    await expect(demo.getByText('IDs differ.')).toBeVisible();
    await fits();
    await demo.getByRole('button', { name: 'Reset example' }).click();
    await run.click();
    await expect(demo.getByText('Ready for human review')).toBeVisible();
    await expect(demo.getByText('IDs differ.')).toHaveCount(0);
    await fits();
  }
  expect(blocked).toEqual([]);
});
