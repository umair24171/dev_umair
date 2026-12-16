import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { initialState } = require('../.test-build/lib/ops/core.js');
const { captureWithNotification, claimNotification, finishNotification, deliverNotification, notificationsEnabled, notificationPayload } = require('../.test-build/lib/ops/inquiry-mail.js');
const sample = {
  name: 'Controlled inquiry', email: 'visitor@example.com', message: 'Controlled inquiry for mail pipeline verification only.',
  projectType: 'AI product rescue', company: 'Sample company', budget: 'A private budget',
  to: 'ignored@example.com', from: 'ignored@example.com', subject: 'Ignored subject',
};
const config = {
  VERCEL: '1', VERCEL_ENV: 'production', OPS_INQUIRY_NOTIFICATIONS: 'enabled',
  RESEND_API_KEY: 're_mock_no_network', BUILDZN_INQUIRY_FROM: 'BuildZn <alerts@example.com>', BUILDZN_INQUIRY_TO: 'owner@example.com',
};
const emailId = 'a3d48983-cb56-41e0-85e8-e43fc96c73e6';
const success = () => Response.json({ id: emailId });

beforeEach(t => {
  const original = process.env;
  process.env = { ...original, ...config };
  t.after(() => { process.env = original; });
  // Guard against unmocked network calls, including a second provider or fallback.
  const unexpected = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected external call'); });
  t.after(() => assert.equal(unexpected.mock.callCount(), 0));
});

function setup() {
  const state = initialState();
  const { leadId } = captureWithNotification(state, sample);
  return { state, leadId, transact: async fn => fn(state) };
}

test('storage capture queues one owner alert and identical retries retain the same record', () => {
  const { state, leadId } = setup();
  assert.equal(captureWithNotification(state, sample).leadId, leadId);
  assert.equal(Object.keys(state.inquiryNotifications).length, 1);
  assert.equal(state.leads.length, 1);
  assert.equal(state.inquiryNotifications[leadId].attempts, 0);
  assert.equal(state.inquiryNotifications[leadId].status, 'pending');
  assert.equal(state.visitorReceipts[leadId].status, 'disabled');
  const disabled = initialState();
  const result = captureWithNotification(disabled, sample, false);
  assert.equal(disabled.inquiryNotifications[result.leadId].status, 'disabled');
});

test('no send or claim outside production, when disabled or with missing or unsafe config', async () => {
  let calls = 0;
  const forbidden = async () => { calls++; throw new Error('Unexpected side effect'); };
  for (const overrides of [
    { VERCEL: '' }, { VERCEL_ENV: 'preview' }, { VERCEL_ENV: 'development' }, { VERCEL_ENV: '' },
    { OPS_INQUIRY_NOTIFICATIONS: 'disabled' }, { RESEND_API_KEY: '' }, { RESEND_API_KEY: 'invalid\nkey' },
    { BUILDZN_INQUIRY_FROM: '' }, { BUILDZN_INQUIRY_TO: '' }, { BUILDZN_INQUIRY_TO: 'owner@example.com,other@example.com' },
    { BUILDZN_INQUIRY_FROM: 'alerts@example.com\r\nBcc: other@example.com' },
  ]) {
    Object.assign(process.env, config, overrides);
    assert.equal(notificationsEnabled(), false);
    const { state, leadId } = setup();
    assert.equal(state.leads[0].message, sample.message);
    assert.equal(state.inquiryNotifications[leadId].status, 'disabled');
    assert.equal(await deliverNotification(leadId, { transact: forbidden, send: forbidden, enabled: true }), 'disabled');
  }
  assert.equal(calls, 0);
});

test('a disabled record stays closed after enabling and a missing lead cannot trigger an alert', async () => {
  delete process.env.RESEND_API_KEY;
  const { state, leadId, transact } = setup();
  Object.assign(process.env, config);
  assert.equal(notificationsEnabled(), true);
  assert.equal(captureWithNotification(state, sample).duplicate, true);
  assert.equal(await deliverNotification(leadId, { transact }), 'disabled');
  const next = setup();
  next.state.leads = [];
  assert.equal(await deliverNotification(next.leadId, { transact: next.transact }), 'disabled');
  assert.equal(await deliverNotification('invalid-reference', { transact }), 'disabled');
});

test('Resend receives a reference-only owner alert and a stable per-lead key', async () => {
  const { state, leadId, transact } = setup();
  const requests = [];
  const send = async (url, options) => { requests.push({ url, options }); return success(); };
  assert.equal(await deliverNotification(leadId, { transact, send, allowRetry: false }), 'accepted');
  assert.equal(requests.length, 1);
  const [{ url, options }] = requests;
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(options.method, 'POST');
  assert.equal(options.cache, 'no-store');
  assert.equal(options.redirect, 'error');
  assert.ok(options.signal instanceof AbortSignal);
  assert.deepEqual(options.headers, {
    Authorization: 'Bearer ' + config.RESEND_API_KEY,
    'Content-Type': 'application/json',
    'Idempotency-Key': 'buildzn-inquiry/' + leadId,
  });
  const payload = JSON.parse(options.body);
  assert.deepEqual(payload, { from: config.BUILDZN_INQUIRY_FROM, to: [config.BUILDZN_INQUIRY_TO], ...notificationPayload(leadId) });
  assert.equal(payload.subject, 'New BuildZn inquiry · ' + leadId);
  assert.ok(payload.text.includes(leadId));
  assert.ok(payload.text.includes('https://www.buildzn.com/ops'));
  for (const value of Object.values(sample)) assert.ok(!JSON.stringify(requests).includes(value));
  assert.ok(!options.body.includes(config.RESEND_API_KEY));
  assert.ok(!JSON.stringify(state).includes(config.RESEND_API_KEY));
  assert.equal(state.leads[0].drafts.length, 0);
  process.env.BUILDZN_INQUIRY_FROM = 'alerts@example.com';
  const next = captureWithNotification(state, { ...sample, message: 'A second private inquiry for the same visitor.' });
  assert.equal(await deliverNotification(next.leadId, { transact, send }), 'accepted');
  assert.notEqual(requests[1].options.headers['Idempotency-Key'], options.headers['Idempotency-Key']);
  assert.equal(JSON.parse(requests[1].options.body).from, 'alerts@example.com');
});

test('concurrent attempts and repeated submissions send only once after provider acceptance', async () => {
  const { state, leadId, transact } = setup();
  let calls = 0;
  const send = async () => { calls++; await new Promise(resolve => setTimeout(resolve, 5)); return success(); };
  await Promise.all([deliverNotification(leadId, { transact, send }), deliverNotification(leadId, { transact, send })]);
  assert.equal(await deliverNotification(leadId, { transact, send }), 'accepted');
  assert.equal(calls, 1);
  assert.equal(state.inquiryNotifications[leadId].status, 'accepted');
  assert.equal(state.leads.length, 1);
});

test('known rejection keeps the lead and allows at most three inspected attempts, never a public retry', async () => {
  const { state, leadId, transact } = setup();
  const keys = [];
  const send = async (_url, options) => {
    keys.push(options.headers['Idempotency-Key']);
    return Response.json({ error: config.RESEND_API_KEY }, { status: 429 });
  };
  assert.equal(await deliverNotification(leadId, { transact, send, allowRetry: false }), 'failed');
  assert.equal(captureWithNotification(state, sample).duplicate, true);
  assert.equal(await deliverNotification(leadId, { transact, send, allowRetry: false }), 'failed');
  assert.equal(keys.length, 1);
  for (let i = 0; i < 5; i++) assert.equal(await deliverNotification(leadId, { transact, send }), 'failed');
  assert.deepEqual(keys, Array(3).fill('buildzn-inquiry/' + leadId));
  assert.equal(state.leads.length, 1);
  assert.equal(state.inquiryNotifications[leadId].attempts, 3);
  assert.ok(!JSON.stringify(state).includes(config.RESEND_API_KEY));
});

test('timeouts, 5xx, conflicts and invalid success bodies are uncertain and cannot be resent', async () => {
  for (const response of [
    () => { throw new Error(config.RESEND_API_KEY); },
    () => new Response('unavailable', { status: 503 }),
    () => new Response('pending', { status: 409 }),
    () => new Response('not-json'),
    () => Response.json({ ok: true }),
    () => Response.json({ id: null }),
    () => Response.json({ id: 'not-an-email-id' }),
    () => Response.json({ id: emailId, error: config.RESEND_API_KEY }),
  ]) {
    const { state, leadId, transact } = setup();
    let calls = 0;
    const send = async () => { calls++; return response(); };
    assert.equal(await deliverNotification(leadId, { transact, send }), 'uncertain');
    assert.equal(await deliverNotification(leadId, { transact, send }), 'uncertain');
    assert.equal(calls, 1);
    assert.ok(!JSON.stringify(state).includes(config.RESEND_API_KEY));
    assert.equal(state.leads.length, 1);
  }
});

test('lost delivery-status write preserves the sending claim and never repeats the external send', async () => {
  const { state, leadId } = setup();
  let writes = 0, calls = 0;
  const send = async () => { calls++; return success(); };
  const transact = async fn => { if (++writes === 2) throw new Error('storage outage'); return fn(state); };
  await assert.rejects(() => deliverNotification(leadId, { transact, send }), /storage outage/);
  assert.equal(state.inquiryNotifications[leadId].status, 'sending');
  await deliverNotification(leadId, { transact, send });
  assert.equal(calls, 1);
  assert.equal(state.leads.length, 1);
});

test('stale claims require reconciliation and stale completion tokens cannot override state', () => {
  const { state, leadId } = setup();
  const now = Date.now(), attempt = claimNotification(state, leadId, now);
  assert.equal(claimNotification(state, leadId, now + 120001).status, 'uncertain');
  finishNotification(state, leadId, attempt.claim, 'accepted');
  assert.equal(state.inquiryNotifications[leadId].status, 'uncertain');
});
