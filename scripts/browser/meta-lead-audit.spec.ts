import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';

const audit = '/tools/meta-lead-delivery-audit';
const repair = '/services/automation-repair';
const inquiry = '/contact?service=automation-repair&offer=meta-lead-audit';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('buildzn-analytics-consent', 'declined'));
});

async function download(page: Page, button: Locator, filename: string) {
  const pending = page.waitForEvent('download');
  await button.click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe(filename);
  return readFile(await file.path());
}

test('the fictional audit explains equal row counts and exports the full CSV and sample PDF', async ({ page }) => {
  await page.goto(audit);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.buildzn.com' + audit);
  const sample = page.getByRole('region', { name: 'Sample report' });
  await expect(sample).toContainText('100 Meta rows · 100 destination rows · 98 of 100 unique Meta IDs found');
  await expect(sample.getByRole('heading')).toHaveText('4 IDs need review');
  await expect(sample.locator('tbody tr')).toHaveCount(4);
  const csv = await download(page, sample.getByRole('button', { name: 'Download full CSV' }), 'meta-audit-sample.csv');
  const rows = csv.toString().trim().split(/\r?\n/);
  expect(rows).toHaveLength(101);
  expect(rows.filter(row => row.endsWith(',Matched'))).toHaveLength(96);
  expect(rows).toEqual(expect.arrayContaining([
    'ML-0017,1,0,,Missing', 'ML-0063,1,0,,Missing', 'ML-0042,1,3,,Repeated', 'ML-0086,1,1,47,Late',
  ]));
  await sample.getByRole('button', { name: 'All IDs (100)' }).click();
  await sample.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(sample.getByRole('status')).toHaveText('2 of 10');
  await expect(sample.getByRole('rowheader', { name: 'ML-0017' })).toBeVisible();
  await sample.getByRole('button', { name: 'Flagged (4)' }).click();
  await expect(sample.locator('tbody tr')).toHaveCount(4);
  const pdf = await download(page, page.getByRole('link', { name: 'Sample PDF' }), 'meta-lead-delivery-audit.pdf');
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  expect(pdf.length).toBeGreaterThan(1000);
});

test('masked files stay local, delays use time zones and reset removes the report at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const sent: string[] = [];
  page.on('request', request => {
    const payload = request.url() + (request.postData() || '');
    if (/MASKEDLEAD|masked-source|masked-log|\/api\/(store|inquiries)/i.test(payload)) sent.push(request.url());
  });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await page.goto(audit);
  expect(await fits()).toBe(true);
  const start = page.getByRole('button', { name: 'Check my files' });
  await start.click();
  const source = page.getByLabel('Meta leads', { exact: true });
  const dest = page.getByLabel('Destination log', { exact: true });
  await source.setInputFiles({
    name: 'masked-source.csv', mimeType: 'text/csv',
    buffer: Buffer.from('id,created_time\n' + ['MASKEDLEAD-01', 'MASKEDLEAD-02', 'MASKEDLEAD-03', '0009007199254740993']
      .map(id => id + ',2026-12-14T10:00:00+01:00').join('\n')),
  });
  await dest.setInputFiles({
    name: 'masked-log.tsv', mimeType: 'text/tab-separated-values',
    buffer: Buffer.from([
      'received_at\tlead_id',
      '2026-12-14T09:03:00Z\tMASKEDLEAD-02',
      '2026-12-14T09:04:00Z\tMASKEDLEAD-02',
      '2026-12-14T09:16:00Z\tMASKEDLEAD-03',
      '2026-12-14T09:15:00Z\t0009007199254740993',
    ].join('\n')),
  });
  const minutes = page.getByRole('spinbutton');
  await expect(minutes).toHaveValue('15');
  expect(await fits()).toBe(true);
  const run = page.getByRole('button', { name: 'Run audit' });
  await run.click();
  const report = page.getByRole('region', { name: 'Your audit report' });
  await expect(report.getByRole('heading')).toHaveText('3 IDs need review');
  for (const [id, status] of [['01', 'Missing'], ['02', 'Repeated'], ['03', 'Late']]) {
    await expect(report.getByRole('row').filter({ hasText: 'MASKEDLEAD-' + id })).toContainText(status);
  }
  await report.getByRole('button', { name: 'All IDs (4)' }).click();
  await expect(report.getByRole('row').filter({ hasText: '0009007199254740993' })).toContainText('Matched');
  expect(await fits()).toBe(true);
  const csv = await download(page, report.getByRole('button', { name: 'Download full CSV' }), 'meta-lead-audit.csv');
  expect(csv.toString()).toContain('0009007199254740993,1,1,15,Matched');
  expect(csv.toString()).toContain('MASKEDLEAD-03,1,1,16,Late');
  await minutes.fill('16');
  await expect(report).toHaveCount(0);
  await run.click();
  await expect(report.getByRole('heading')).toHaveText('2 IDs need review');
  await page.getByRole('button', { name: 'Clear files & show sample' }).click();
  await expect(page.getByRole('region', { name: 'Sample report' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('MASKEDLEAD');
  await start.click();
  await expect(source).toHaveValue('');
  await expect(dest).toHaveValue('');
  await expect(report).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('an empty destination needs confirmation and unsafe IDs never reach the report', async ({ page }) => {
  await page.goto(audit);
  await page.getByRole('button', { name: 'Check my files' }).click();
  const file = (text: string) => ({ name: 'masked.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  const source = page.getByLabel('Meta leads', { exact: true });
  await source.setInputFiles(file('id\n007'));
  await page.getByLabel('Destination log', { exact: true }).setInputFiles(file('lead_id\n'));
  const confirm = page.getByRole('checkbox', { name: /zero destination events/ });
  await expect(confirm).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Meta leads ID column' })).toHaveValue('0');
  const run = page.getByRole('button', { name: 'Run audit' });
  await run.click();
  await expect(page.locator('main [role="alert"]')).toContainText('Confirm');
  await confirm.check();
  await run.click();
  const report = page.getByRole('region', { name: 'Your audit report' });
  await expect(report).toContainText('Missing');
  await expect(report).toContainText('Timing not checked');
  await source.setInputFiles(file('id\n=1+1\n008'));
  await expect(page.getByText('2 data rows')).toBeVisible();
  await expect(confirm).not.toBeChecked();
  await confirm.check();
  await run.click();
  await expect(page.locator('main [role="alert"]')).toContainText('lead ID');
  await expect(report).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download full CSV' })).toHaveCount(0);
});

test('the audit connects to repair and maintenance and opens a safe, editable $99 inquiry', async ({ page }) => {
  const main = page.getByRole('main');
  const submissions: string[] = [];
  page.on('request', request => {
    if (/\/api\/(store|inquiries)|paddle\.com/.test(request.url())) submissions.push(request.url());
  });
  for (const path of ['/tools/form-delivery-check', repair, '/products']) {
    await page.goto(path);
    await expect(main.locator(`a[href="${audit}"]`)).toBeVisible();
  }
  await main.locator(`a[href="${audit}"]`).click();
  await expect(page).toHaveURL(audit);
  const services = page.getByRole('region', { name: 'Related services' });
  await expect(services.getByRole('link', { name: 'Automation repair' })).toHaveAttribute('href', repair);
  await expect(services.getByRole('link', { name: 'Monthly maintenance' })).toHaveAttribute('href', repair + '#monthly-maintenance');
  await page.getByRole('link', { name: '$99 investigation' }).click();
  await expect(page.locator('#investigation')).toBeInViewport();
  await page.getByRole('link', { name: 'Request investigation' }).click();
  await expect(page).toHaveURL(inquiry);
  await expect(page.getByLabel('What kind of work do you need?')).toHaveValue('Automation repair');
  const message = page.getByLabel('Workflow brief');
  await expect(message).toHaveValue(/\$99 Meta Lead Delivery Audit/);
  await message.fill('Please investigate the connection to my Google Sheet.');
  await expect(message).toHaveValue('Please investigate the connection to my Google Sheet.');
  for (const query of ['service=ai-agents&offer=meta-lead-audit', 'service=automation-repair&offer=unknown', 'service=automation-repair&offer=meta-lead-audit&offer=meta-lead-audit']) {
    await page.goto('/contact?' + query);
    await expect(message).toHaveValue('');
  }
  expect(submissions).toEqual([]);
});
