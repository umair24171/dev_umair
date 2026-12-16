import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { scan, shortlist } from './prospect-research.mjs';

const require = createRequire(import.meta.url);
const {
  businessDay,
  plusDays,
  candidate,
  holdReason,
  reviewText,
  canExport,
  nextStep,
  updateCampaign,
} = require('../.test-build/lib/ops/acquisition.js');

const today = '2026-12-17';
const nextWeek = '2026-12-24';
const example = {
  company: 'Example Studio',
  segment: 'startup',
  kind: 'brief',
  url: 'https://example.com/project',
  checked: today,
  date: '2026-12-15',
  deadline: '',
  signal: 'Public call for an intake prototype.',
  channel: 'Project proposal form',
  offer: 'Build a reviewed intake queue.',
  caution: '',
  draft: 'Would it help to test one inquiry through to a reviewed draft?',
};
const followUp = 'Would a sample with one missing field help your review?';
const reply = { confirm: true, note: 'Interested in one prototype and a scope call.' };
function apply(campaign, op, data = {}, day = today) {
  const first = campaign.records[0];
  let serial = campaign.records.length;
  return updateCampaign(
    campaign,
    op,
    { id: first?.id, version: first?.version, ...data },
    Date.parse(day + 'T05:00:00Z'),
    () => 'record-' + ++serial,
  );
}
const start = (patch = {}) => apply({ records: [] }, 'add', { items: [{ ...example, ...patch }] });
const plan = (campaign) => apply(campaign, 'plan', { confirm: true });
const approve = (campaign, day = today) =>
  apply(
    campaign,
    'approve',
    {
      confirm: true,
      reviewedText: reviewText(campaign.records[0]),
    },
    day,
  );
const waiting = (patch = {}, allowFollow = true) =>
  apply(approve(plan(start(patch))), 'record', { confirm: true, when: today, allowFollow });

test('Karachi day changes at UTC 19:00 and business-day offsets skip the weekend', () => {
  assert.equal(businessDay(Date.parse('2026-12-16T18:59:59Z')), '2026-12-16');
  assert.equal(businessDay(Date.parse('2026-12-16T19:00:00Z')), today);
  assert.equal(plusDays('2026-12-18', 1, true), '2026-12-21');
  assert.equal(plusDays(today, 5, true), nextWeek);
  assert.equal(plusDays('2028-02-28', 1), '2028-02-29');
});

test('intake requires attributable evidence, public links, valid dates and supported categories', () => {
  assert.deepEqual(candidate({ ...example, company: ' Example Studio ', extra: 'ignored' }, today), example);
  for (const fields of [
    { date: '2026-02-29' },
    { checked: '' },
    { checked: '2026-12-18' },
    { date: '2026-12-18' },
    { deadline: '2026-12-14' },
    { deadline: 'invalid' },
    { signal: ' ' },
    { channel: '' },
    { kind: 'constructor' },
    { segment: '__proto__' },
    { company: ' !!! ' },
    { draft: 'x'.repeat(2001) },
    { signal: 'sample\u0000text' },
    { offer: 'sk-' + 'x'.repeat(26) },
  ])
    assert.throws(() => candidate({ ...example, ...fields }, today));
  for (const url of [
    'http://example.com',
    'https://127.0.0.1/path',
    'https://box.internal/info',
    'https://user@example.com',
    'https://example.com:9000',
    'https://example.com/?token=sample',
  ])
    assert.throws(() => candidate({ ...example, url }, today), /HTTPS/);
});

test('research-only, unnamed, incomplete, expired and stale records cannot pass approval', () => {
  for (const patch of [
    { kind: 'watch' },
    { company: 'n8n · 123 · Hiring AI developer' },
    { draft: '' },
    { draft: example.draft + ' [Add date]' },
    { draft: example.draft + ' {rate}' },
    { draft: 'TODO ' + example.draft },
    { deadline: '2026-12-16' },
    { checked: '2026-12-09', date: '' },
  ]) {
    const c = plan(start(patch));
    assert.ok(holdReason(c.records[0], today));
    assert.throws(() => approve(c));
  }
  const c = approve(plan(start({ deadline: today })));
  assert(canExport(c, c.records[0], today));
  assert(!canExport(c, c.records[0], '2026-12-18'));
  assert.equal(nextStep(c.records[0], '2026-12-18'), 'Past deadline');
  const open = approve(plan(start()));
  assert(canExport(open, open.records[0], nextWeek));
  assert(!canExport(open, open.records[0], '2026-12-25'));
  assert.equal(nextStep(open.records[0], '2026-12-25'), 'Recheck source');
  assert.throws(() => apply(open, 'record', { confirm: true, when: today }, '2026-12-25'));
});

test('plan and exact saved text require separate approval, and editing revokes it', () => {
  const original = start();
  assert.throws(() => apply(original, 'plan'));
  assert.throws(() => approve(original));
  const c = plan(original);
  assert.throws(() => apply(c, 'approve', { reviewedText: example.draft }));
  assert.throws(() => apply(c, 'approve', { confirm: true, reviewedText: example.draft + '!' }));
  const approved = approve(c);
  const row = approved.records[0];
  assert.equal(row.approved, row.version);
  assert(canExport(approved, row, today));
  assert(!canExport(original, row, today));
  assert(!canExport(approved, { ...row, version: row.version + 1 }, today));
  assert.throws(() => apply(approved, 'send'));
  assert.throws(() => apply(approved, 'edit', { item: example, version: 1 }), /changed/);
  const edited = apply(approved, 'edit', { item: { ...example, channel: 'Updated submission route' } });
  assert.equal(edited.records[0].stage, 'review');
  assert.equal(edited.records[0].approved, undefined);
  assert(!canExport(edited, edited.records[0], today));
  assert.equal(row.stage, 'approved');
  assert.equal(original.records[0].log.length, 1);
});

test('logging an external submission requires confirmation and a date between approval and today', () => {
  const c = approve(plan(start()), '2026-12-18');
  assert.throws(() => apply(c, 'record', { when: '2026-12-18' }, '2026-12-18'));
  for (const when of ['', today, '2026-12-19']) {
    assert.throws(() => apply(c, 'record', { confirm: true, when }, '2026-12-18'));
  }
  assert.throws(() => apply(c, 'reply', reply));
  const recorded = apply(c, 'record', { confirm: true, when: '2026-12-18' }, '2026-12-18');
  assert.equal(recorded.records[0].stage, 'waiting');
  assert.equal(recorded.records[0].first, '2026-12-18');
  assert(!canExport(recorded, recorded.records[0], '2026-12-18'));
});

test('only an explicitly permitted project brief can receive one separately approved follow-up', () => {
  for (const c of [waiting({ kind: 'partner' }), waiting({}, false)]) {
    assert.equal(c.records[0].due, undefined);
    assert.throws(() => apply(c, 'follow', { body: followUp }, nextWeek));
  }
  const c = waiting();
  assert.equal(c.records[0].due, nextWeek);
  assert.throws(() => apply(c, 'follow', { body: followUp }, '2026-12-23'));
  assert.equal(nextStep(c.records[0], nextWeek), 'Follow-up due');
  const follow = apply(c, 'follow', { body: followUp }, nextWeek);
  assert.equal(follow.records[0].stage, 'review');
  assert.equal(reviewText(follow.records[0]), followUp);
  assert.equal(follow.records[0].draft, example.draft);
  assert.throws(() => apply(follow, 'approve', { confirm: true, reviewedText: example.draft }, nextWeek));
  assert.throws(() => apply(follow, 'edit', { item: { ...example, channel: 'A different channel' } }, nextWeek));
  assert.throws(() => approve(follow, '2026-12-25'));
  const approved = approve(follow, nextWeek);
  assert(canExport(approved, approved.records[0], nextWeek));
  const completed = apply(approved, 'record', { confirm: true, when: nextWeek, allowFollow: true }, nextWeek);
  assert.equal(completed.records[0].second, nextWeek);
  assert.equal(completed.records[0].due, undefined);
  assert.throws(() => apply(completed, 'follow', { body: followUp }, '2027-01-04'));
});

test('a confirmed reply cancels a reminder or approved follow-up and requires separate qualification', () => {
  const c = waiting();
  assert.throws(() => apply(c, 'qualify', { confirm: true }));
  assert.throws(() => apply(c, 'reply', { note: reply.note }));
  const follow = apply(c, 'follow', { body: followUp }, nextWeek);
  for (const before of [c, follow, approve(follow, nextWeek)]) {
    const answered = apply(before, 'reply', reply, nextWeek);
    const row = answered.records[0];
    assert.equal(row.stage, 'replied');
    assert.equal(row.due, undefined);
    assert.equal(row.approved, undefined);
    assert.equal(row.reply, reply.note);
    assert(!canExport(answered, row, nextWeek));
    assert.throws(() => apply(answered, 'follow', { body: followUp }, nextWeek));
    assert.throws(() => apply(answered, 'qualify', {}, nextWeek));
    const qualified = apply(answered, 'qualify', { confirm: true }, nextWeek);
    assert.equal(qualified.records[0].stage, 'qualified');
    assert.equal(nextStep(qualified.records[0], nextWeek), 'Plan discovery');
  }
});

test('suppression survives reimport, changed labels and alternate forum links', () => {
  const closed = apply(waiting(), 'close');
  assert.equal(closed.records[0].due, undefined);
  assert.throws(() => apply(closed, 'reply', reply));
  const blocked = apply(closed, 'block');
  assert.equal(blocked.records[0].stage, 'blocked');
  for (const op of ['edit', 'approve', 'reply', 'record', 'follow', 'qualify', 'close']) {
    assert.throws(() => apply(blocked, op, { ...reply, item: example }), /do-not-contact/);
  }
  const variants = [
    { company: 'Ｅxample–STUDIO!', url: 'https://example.org/another' },
    { company: 'Another name', url: 'https://www.example.com/project/#details' },
  ];
  for (const patch of variants) {
    assert.throws(() => apply(blocked, 'add', { items: [{ ...example, ...patch }] }), /suppressed/);
  }
  for (const host of ['community.make.com', 'community.n8n.io', 'forum.bubble.io']) {
    const stored = start({ url: 'https://' + host + '/t/need-a-pro/451/2?source=feed' });
    const alias = { ...example, company: 'Other', url: 'https://' + host + '/t/451' };
    assert.throws(() => apply(stored, 'add', { items: [alias] }), /tracked/);
  }
});

test('imports are bounded and atomic, including duplicates within the same batch', () => {
  const c = { records: [] };
  const items = Array.from({ length: 16 }, (_, n) => ({
    ...example,
    company: 'Project ' + n,
    url: example.url + n,
  }));
  for (const batch of [[], items, [example, example], [example, { ...example, checked: '' }]]) {
    assert.throws(() => apply(c, 'add', { items: batch }));
    assert.deepEqual(c.records, []);
  }
  const many = apply(c, 'add', { items: items.slice(0, 15) });
  assert.equal(many.records.length, 15);
  assert.throws(() => apply(many, 'edit', { item: items[1] }), /tracked/);
  assert.throws(() => apply({ records: Array(80).fill(many.records[0]) }, 'add', { items: [example] }), /80/);
});

const now = Date.parse('2026-12-16T21:00:00Z');
const topic = { id: 8, title: 'Seeking AI MVP developer', visible: true, created_at: new Date(now).toISOString() };
const forum = 'https://community.n8n.io';
test('scanner drops restricted, stale, future, seller and irrelevant listings', () => {
  const ignored = [
    { archived: true },
    { pinned: true },
    { visible: false },
    { id: 0 },
    { id: '123' },
    { title: null },
    { created_at: 'invalid' },
    { created_at: new Date(now + 1).toISOString() },
    { created_at: new Date(now - 30 * 864e5 - 1).toISOString() },
    ...[
      'AI consultant for hire',
      'Hiring AI developer (no agencies)',
      'Hiring full-time n8n engineer',
      'Hiring AI co-founder',
      'Hiring unpaid AI intern',
      'Hiring AI engineer, position filled',
      'Looking for work in automation',
      'Need a designer',
      'AI announcement',
    ].map((title) => ({ title })),
  ];
  assert.deepEqual(shortlist([{ ...topic, closed: true }], 'https://community.make.com', now), []);
  const [held] = shortlist([{ ...topic, closed: true }], forum, now);
  assert.equal(held.kind, 'watch');
  assert.match(held.channel, /Replies closed/);
  assert.deepEqual(
    shortlist(
      ignored.map((fields) => ({ ...topic, ...fields })),
      forum,
      now,
    ),
    [],
  );
});

test('scanner emits only redacted research leads with empty drafts and canonical topic links', () => {
  const result = shortlist(
    [
      { ...topic, title: topic.title + ' example@example.com https://example.com/post +1 202 555 0123' },
      { ...topic, id: 9, title: 'Agency hiring an n8n specialist' },
      { ...topic, id: 10, title: 'Need help with SaaS integration' },
    ],
    forum,
    now,
  );
  assert.deepEqual(
    result.map((p) => p.segment),
    ['startup', 'agency', 'saas'],
  );
  assert.doesNotMatch(JSON.stringify(result), /example\.com|555 0123/);
  for (const p of result) {
    assert.equal(p.kind, 'watch');
    assert.equal(p.draft, '');
    assert.equal(p.checked, today);
    assert.match(p.url, /^https:\/\/community\.n8n\.io\/t\/\d+$/);
    assert(holdReason(candidate(p, today), today));
    assert(holdReason({ ...p, kind: 'brief' }, today, example.draft));
  }
});

test('offline scan reads only configured public feeds and caps, deduplicates and sorts its results', async (t) => {
  const fetched = [];
  const topics = Array.from({ length: 44 }, (_, i) => ({
    ...topic,
    id: i + 1,
    created_at: new Date(Date.now() - i * 864e5).toISOString(),
    title: 'Seeking AI MVP developer for pilot ' + i,
  }));
  topics[40] = { ...topics[0], id: 41, title: 'Hiring AI developer beyond page limit' };
  t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    fetched.push({ url, opts });
    if (fetched.length === 2) return Response.json({}, { status: 503 });
    return Response.json({
      topic_list: {
        topics: fetched.length === 1 ? topics : [{ ...topics[0], title: topics[0].title.toUpperCase() + '!' }],
      },
    });
  });
  const rows = await scan();
  assert.deepEqual(
    fetched.map((r) => r.url),
    [
      forum + '/c/jobs/13.json?order=created',
      'https://community.make.com/c/hire-a-pro/hire-help/74.json?order=created',
      'https://forum.bubble.io/c/jobs-freelance/13.json?order=created',
    ],
  );
  for (const { opts } of fetched) {
    assert.equal(opts.method ?? 'GET', 'GET');
    assert.equal(opts.body, undefined);
    assert.equal(opts.redirect, 'error');
    assert.doesNotMatch(JSON.stringify(opts.headers), /authorization|cookie/i);
  }
  assert.deepEqual(
    rows.map((row) => row.signal),
    topics.slice(0, 15).map((t) => t.title),
  );
  assert(rows.every((row) => row.kind === 'watch' && !row.draft));
});

test('offline scan distinguishes an empty result from every feed failing', async (t) => {
  t.mock.method(console, 'error', () => {});
  const stub = t.mock.method(globalThis, 'fetch', async () => Response.json({ topic_list: { topics: [] } }));
  assert.deepEqual(await scan(), []);
  stub.mock.mockImplementation(async () => {
    throw Error('offline');
  });
  await assert.rejects(scan, /No public feeds/);
});
