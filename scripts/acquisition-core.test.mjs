import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
const require = createRequire(import.meta.url);
const { command, initialState, report } = require('../.test-build/lib/ops/core.js');
const { businessDay, canExport } = require('../.test-build/lib/ops/acquisition.js');
const item = {
  company: 'Example Lab',
  segment: 'agency',
  kind: 'brief',
  url: 'https://example.com/project',
  signal: 'Request for an AI classifier',
  checked: businessDay(),
  channel: 'Invited only, on site',
  offer: 'Build a sample triage workflow.',
  draft: 'Could we test a sample conversation before deciding on a pilot?',
};
const person = {
  name: 'Fixture',
  email: 'fixture@example.com',
  company: 'Example Lab',
  message: 'A longer example conversation.',
};
const run = (s, action, data = {}) => command(s, action, data, randomUUID());
function pilot() {
  const s = initialState();
  const row = () => s.acquisition?.records[0];
  const change = (op, data = {}) => run(s, 'acquisition', { id: row()?.id, version: row()?.version, op, ...data });
  change('add', { items: [item] });
  change('plan', { confirm: true });
  return { s, row, change };
}
function approve(change) {
  change('approve', { confirm: true, reviewedText: item.draft });
}
test('discovery handover carries source and reply only after real submission, reply and buyer confirmation', () => {
  const { s, row, change } = pilot();
  assert.throws(() => change('qualify', { ...person, confirm: true }));
  approve(change);
  change('record', { when: businessDay(), confirm: true });
  change('reply', { note: 'A pilot is funded and the buyer requested a call.', confirm: true });
  assert.throws(() => change('qualify', { ...person, email: 'invalid', confirm: true }));
  assert.equal(row().stage, 'replied');
  const { leadId } = change('qualify', { ...person, confirm: true });
  assert.equal(s.leads.length, 1);
  assert.equal(row().leadId, leadId);
  assert.equal(s.leads[0].stage, 'discovery');
  assert.equal(s.leads[0].sourceDetail, item.url);
  assert.equal(s.leads[0].qualified, false);
  assert.equal(report(s).sources[0].source, 'acquisition-agency');
  assert.equal(s.inquiryNotifications, undefined);
  assert.equal(s.visitorReceipts, undefined);
  assert.equal(s.jobs.length, 0);
  assert.throws(() => change('qualify', { ...person, confirm: true }));
  run(s, 'opt-out', { leadId });
  assert.equal(row().stage, 'blocked');
});
test('a later opt-out revokes approved text, and a prior decline stops a new approval', () => {
  const { s, row, change } = pilot();
  const { leadId } = run(s, 'capture', { ...person, company: 'Example-Lab' });
  approve(change);
  assert.ok(canExport(s.acquisition, row(), businessDay()));
  run(s, 'opt-out', { leadId });
  assert.equal(row().stage, 'blocked');
  assert.equal(row().approved, undefined);
  assert.equal(canExport(s.acquisition, row(), businessDay()), false);
  const other = initialState();
  const lead = run(other, 'capture', person);
  run(other, 'decline', lead);
  run(other, 'acquisition', { op: 'plan', confirm: true });
  run(other, 'acquisition', { op: 'add', items: [item] });
  assert.throws(
    () =>
      run(other, 'acquisition', {
        op: 'approve',
        id: other.acquisition.records[0].id,
        version: 1,
        confirm: true,
        reviewedText: item.draft,
      }),
    /declined/,
  );
});
test('no public or scheduled write path, no dispatch and idempotent imports', () => {
  const s = initialState(),
    key = randomUUID(),
    body = { op: 'add', items: [item] };
  assert.throws(() => command(s, 'acquisition', body, key, 'intake'), /Owner/);
  assert.throws(() => run(s, 'acquisition', { op: 'send' }));
  command(s, 'acquisition', body, key);
  command(s, 'acquisition', body, key);
  assert.equal(s.acquisition.records.length, 1);
  assert.equal(s.audit.length, 1);
  assert.equal(s.leads.length, 0);
  assert.equal(s.config.jobsEnabled, false);
});
test('the same topic cannot be entered using both the full URL and ID', () => {
  const s = initialState();
  const prefix = 'https://community.n8n.io/t/';
  const body = {
    op: 'add',
    items: [
      { ...item, url: prefix + 'test-title/123' },
      { ...item, company: 'A second label', url: prefix + '123' },
    ],
  };
  assert.throws(() => run(s, 'acquisition', body), /tracked/);
  assert.equal(s.acquisition, undefined);
});
test('first review is bounded to three project requests and releases closed slots', () => {
  const s = initialState();
  const row = (i) => ({ ...item, company: 'Project ' + i, url: item.url + i, priority: true });
  const add = (items) => run(s, 'acquisition', { op: 'add', items });
  assert.throws(() => add([1, 2, 3, 4].map(row)), /shortlisted/);
  add([row(1), row(2), row(3), { ...row(4), kind: 'watch' }]);
  assert.ok(!s.acquisition.records[3].priority);
  run(s, 'acquisition', { op: 'close', id: s.acquisition.records[1].id, version: 1 });
  add([row(5)]);
  assert.equal(s.acquisition.records.filter((r) => r.priority).length, 3);
});
