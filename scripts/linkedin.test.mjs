import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { linkedInState, linkedInAction: submit } = require('../.test-build/lib/ops/linkedin.js');
const { evaluateDemo } = require('../.test-build/lib/ops/linkedin-demo.js');
const { transaction, readState, readLinkedInDocument, writeLinkedInDocument } = require('../.test-build/lib/ops/store.js');
const monid = require('../.test-build/lib/ops/monid.js');
const person = { name: 'Test Buyer', company: 'Fictional Agency', url: 'https://www.linkedin.com/in/fixture-123' };
const message = { service: 'leads', context: 'Synthetic workflow', proposal: 'Review the sample intake.' };
const assessment = { rank: 1, rationale: 'Synthetic assessment.', sources: ['https://example.org/process'] };
const demo = {
  title: 'Synthetic intake check', intro: 'Compare two sample records.', reviewer: 'Test reviewer',
  nextStep: 'Review the request.', holdStep: 'Reconcile discrepancies.',
  fields: [
    { label: 'Reference', sample: 'A1', exception: 'A1', rule: 'required', issue: 'Missing reference' },
    { label: 'Form ID', sample: 'A1', exception: 'A2', rule: 'match', expected: 'Reference', issue: 'IDs differ' },
    { label: 'Status', sample: 'Ready', exception: '', rule: 'equals', expected: 'Ready', issue: 'Check status' },
  ],
};
const key = 'monid_live_' + randomBytes(24).toString('hex');
const request = () => ({ op: 'search', fields: { title: 'Director' }, requestId: randomUUID() });
const change = p => ({ id: p.id, version: p.version });

async function setup(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ops-linkedin-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  delete process.env.VERCEL;
  delete process.env.OPS_STORE_REPO;
  delete process.env.MONID_API_KEY;
  process.env.OPS_DATA_KEY = randomBytes(32).toString('hex');
  process.env.OPS_LOCAL_STORE = path.join(dir, 'state.enc');
  t.mock.method(globalThis, 'fetch', () => { throw new Error('network disabled'); });
  t.mock.method(monid, 'inspectMonid', async () => {});
  t.mock.method(monid, 'runMonid', async () => [{ ...person, about: 'A synthetic biography.' }]);
}

test('Connection is private, validates both tools, and never starts a search', async t => {
  await setup(t);
  assert.equal((await linkedInState()).connected, false);
  await assert.rejects(submit(request()), { status: 409 });
  await assert.rejects(submit({ op: 'connect', key: 'not-a-key' }));
  const data = await submit({ op: 'connect', key });
  assert.equal(monid.inspectMonid.mock.calls.length, 2);
  assert.equal(monid.runMonid.mock.calls.length, 0);
  assert.equal(data.connected, true);
  assert.equal(JSON.stringify(data).includes(key), false);
  const stored = await fs.readFile(process.env.OPS_LOCAL_STORE + '.linkedin.enc');
  assert.equal(stored.includes(key), false);
  assert.equal((await submit({ op: 'disconnect' })).connected, false);
  assert.equal((await readLinkedInDocument()).content.includes(key), false);
  process.env.MONID_API_KEY = key;
  assert.equal((await linkedInState()).managed, true);
  await assert.rejects(submit({ op: 'disconnect' }), { status: 409 });
});

test('Manual entry, immutable identity, draft revisions, removal and storage isolation', async t => {
  await setup(t);
  const original = await readState();
  const saved = (await submit({ op: 'save', person })).leads[0];
  await assert.rejects(submit({ op: 'save', person: { ...person, url: person.url + '?tracking=test' } }), { status: 409 });
  const edit = { op: 'draft', ...change(saved), draft: message };
  const current = (await submit(edit)).leads[0];
  assert.deepEqual(current.draft, message);
  assert.equal(current.version, 2);
  await assert.rejects(submit(edit), { status: 409 });
  assert.deepEqual(await readState(), original);
  assert.equal((await fs.readFile(process.env.OPS_LOCAL_STORE + '.linkedin.enc')).includes(person.name), false);
  assert.equal((await submit({ op: 'remove', ...change(current) })).leads.length, 0);
  assert.equal(monid.runMonid.mock.calls.length, 0);
  assert.equal(globalThis.fetch.mock.calls.length, 0);
});

test('Research is opt-in and enrichment preserves any existing draft', async t => {
  await setup(t);
  process.env.MONID_API_KEY = key;
  const q = request();
  const results = await submit(q);
  assert.equal(results.results.length, 1);
  assert.equal((await linkedInState()).leads.length, 0);
  assert.equal((await readLinkedInDocument()).content.includes(person.name), false);
  await assert.rejects(submit(q), { status: 409 });
  const saved = (await submit({ op: 'save', person })).leads[0];
  const edited = (await submit({ op: 'draft', ...change(saved), draft: message })).leads[0];
  const enriched = await submit({ op: 'enrich', ...change(edited), requestId: randomUUID() });
  assert.deepEqual(enriched.leads[0].draft, message);
  assert.equal(enriched.leads[0].reviewRequired, true);
  const checked = await submit({ op: 'draft', ...change(enriched.leads[0]), draft: message });
  assert.equal(checked.leads[0].reviewRequired, false);
  assert.equal(enriched.leads[0].about, 'A synthetic biography.');
  assert.equal(enriched.searches, 1);
  assert.equal(enriched.profiles, 1);
  assert.equal(monid.runMonid.mock.calls.length, 2);
  assert.deepEqual(monid.runMonid.mock.calls[1].arguments[2], { linkedinUrl: person.url });
});

test('Rank and demo survive encrypted storage independently, without changing the main pipeline', async t => {
  await setup(t);
  const initial = await readState();
  const saved = (await submit({ op: 'save', person })).leads[0];
  const assess = { op: 'assess', ...change(saved), assessment };
  const ranked = (await submit(assess)).leads[0];
  assert.equal(ranked.version, saved.version + 1);
  await assert.rejects(submit(assess), { status: 409 });
  const draft = { ...message, demo };
  const edit = { op: 'draft', ...change(ranked), draft };
  await submit(edit);
  await assert.rejects(submit(edit), { status: 409 });
  const loaded = (await linkedInState()).leads[0];
  assert.deepEqual(loaded.assessment, assessment);
  assert.deepEqual(loaded.draft, draft);
  const stored = await fs.readFile(process.env.OPS_LOCAL_STORE + '.linkedin.enc');
  for (const text of [assessment.rationale, assessment.sources[0], demo.title]) assert.equal(stored.includes(text), false);
  const other = (await submit({ op: 'save', person: { name: 'Fixture Two', company: 'Second Fixture' } })).leads[0];
  await assert.rejects(submit({ ...assess, ...change(other) }), { status: 409 });
  const cleared = (await submit({ op: 'assess', ...change(loaded), assessment: null })).leads[0];
  assert.equal('assessment' in cleared, false);
  assert.deepEqual(cleared.draft, draft);
  await submit({ ...assess, ...change(other) });
  assert.deepEqual((await linkedInState()).leads[0].assessment, assessment);
  assert.deepEqual(await readState(), initial);
  assert.equal(monid.runMonid.mock.calls.length, 0);
  assert.equal(globalThis.fetch.mock.calls.length, 0);
});

test('Assessments reject private links, misplaced credentials, duplicate sources and unsupported fields', async t => {
  await setup(t);
  const saved = (await submit({ op: 'save', person })).leads[0];
  const action = { op: 'assess', ...change(saved), assessment };
  const invalid = patch => assert.rejects(submit({ ...action, assessment: { ...assessment, ...patch } }), { status: 400 });
  await assert.rejects(submit({ ...action, approved: true }), { status: 400 });
  await assert.rejects(submit({ op: 'assess', ...change(saved) }), { status: 400 });
  for (const rank of [0, 81, -2, 2.5, '1', null]) await invalid({ rank });
  for (const rationale of ['', 'x'.repeat(701), key]) await invalid({ rationale });
  await invalid({ publish: true });
  await invalid({ sources: [] });
  await invalid({ sources: ['https://example.org', 'https://example.org/'] });
  await invalid({ sources: Array.from({ length: 5 }, (_, i) => 'https://example.org/' + i) });
  for (const url of [
    'not a URL', 'javascript:void(0)', 'http://example.org', 'https://user:pw@example.org',
    'https://localhost', 'https://example.local', 'https://foo.internal', 'https://127.0.0.1',
    'https://0x7f000001', 'https://[::1]', 'https://10.0.0.1.nip.io', 'https://example.org:8443',
    'https://example.org/?token=x', 'https://example.org/#secret', 'https://example.org/' + key,
    'https://example.org/' + key.replaceAll('_', '%5F'),
  ]) await invalid({ sources: [url] });
  assert.deepEqual((await linkedInState()).leads, [saved]);
  assert.equal(globalThis.fetch.mock.calls.length, 0);
});

test('Demo rules check edited values, other fields and blank inputs on both paths', () => {
  assert.deepEqual(evaluateDemo(demo, demo.fields.map(f => f.sample)), []);
  assert.deepEqual(evaluateDemo(demo, demo.fields.map(f => f.exception)), ['IDs differ', 'Check status']);
  assert.deepEqual(evaluateDemo(demo, [' B2 ', 'b2', ' READY ']), []);
  assert.deepEqual(evaluateDemo(demo, ['B2', 'A1', 'pending']), ['IDs differ', 'Check status']);
  assert.deepEqual(evaluateDemo(demo, ['  ', '']), demo.fields.map(f => f.issue));
});

test('Demo validation rejects ambiguous rules, unsafe payloads and invalid sample paths', async t => {
  await setup(t);
  const saved = (await submit({ op: 'save', person })).leads[0];
  const action = { op: 'draft', ...change(saved) };
  const invalid = patch => assert.rejects(submit({ ...action, draft: { ...message, demo: { ...demo, ...patch } } }), { status: 400 });
  await invalid({ send: true });
  await invalid({ reviewer: key });
  await invalid({ intro: 'x'.repeat(401) });
  await invalid({ fields: [] });
  await invalid({ fields: Array.from({ length: 9 }, (_, i) => ({ ...demo.fields[0], label: String(i), exception: '' })) });
  await invalid({ fields: demo.fields.map(f => ({ ...f, exception: f.sample })) });
  for (const patch of [
    { rule: 'custom' }, { expected: 'Unknown' }, { expected: 'Form ID' }, { expected: '' }, { sample: '' },
    { sample: 'different' }, { label: 'reference' }, { exception: null }, { issue: key }, { approved: true },
  ]) await invalid({ fields: [demo.fields[0], { ...demo.fields[1], ...patch }, demo.fields[2]] });
  assert.deepEqual((await linkedInState()).leads, [saved]);
});

test('A later opt-out blocks new assessments and demo drafts', async t => {
  await setup(t);
  const saved = (await submit({ op: 'save', person })).leads[0];
  await transaction(s => { s.leads.push({ ...person, email: 'fixture@example.org', optedOut: true }); });
  await assert.rejects(submit({ op: 'assess', ...change(saved), assessment }), { status: 409 });
  await assert.rejects(submit({ op: 'draft', ...change(saved), draft: { ...message, demo } }), { status: 409 });
  assert.deepEqual((await linkedInState()).leads, [saved]);
  assert.equal(monid.runMonid.mock.calls.length, 0);
});

async function prepareTargets(count) {
  const targets = [];
  for (let i = 0; i < count; i++) {
    const fixture = { name: 'Sample ' + i, company: 'Fixture ' + i, url: person.url + '-' + i };
    const saved = (await submit({ op: 'save', person: fixture })).leads[0];
    targets.push({ ...change(saved), url: saved.url });
  }
  return targets;
}

test('Prepare adds up to ten private reviews, incrementing each version exactly once', async t => {
  await setup(t);
  const initial = await readState();
  const targets = await prepareTargets(11);
  const items = targets.map((target, i) => ({
    ...target, assessment: { ...assessment, rank: i + 1 }, ...(i < 3 ? { draft: { ...message, demo } } : {}),
  }));
  const before = await readLinkedInDocument();
  await assert.rejects(submit({ op: 'prepare', items }));
  assert.equal((await readLinkedInDocument()).revision, before.revision);
  const batch = { op: 'prepare', items: items.slice(0, 10) };
  const response = await submit(batch);
  const result = await linkedInState();
  assert.deepEqual(result, JSON.parse(JSON.stringify(response)));
  assert.equal(result.leads.length, 11);
  for (const [index, target] of targets.entries()) {
    const stored = result.leads.find(p => p.id === target.id);
    assert.equal(stored.url, target.url);
    assert.equal(stored.version, target.version + (index < 10 ? 1 : 0));
    assert.deepEqual(stored.assessment, batch.items[index]?.assessment);
    assert.deepEqual(stored.draft, batch.items[index]?.draft);
  }
  await assert.rejects(submit(batch));
  assert.deepEqual(await linkedInState(), result);
  assert.deepEqual(await readState(), initial);
  assert.equal(monid.runMonid.mock.calls.length, 0);
  assert.equal(globalThis.fetch.mock.calls.length, 0);
});

test('Prepare rejects the entire batch on stale, repeated, mismatched, blocked or conflicting targets', async t => {
  await setup(t);
  const [a, b, c] = await prepareTargets(3);
  const first = { ...a, assessment };
  const second = { ...b, assessment: { ...assessment, rank: 2 } };
  await submit({ op: 'assess', ...change(c), assessment: { ...assessment, rank: 3 } });
  const before = await readLinkedInDocument();
  const reject = async item => {
    await assert.rejects(submit({ op: 'prepare', items: [first, item] }));
    assert.equal((await readLinkedInDocument()).revision, before.revision);
  };
  await reject({ ...second, version: b.version + 1 });
  await reject({ ...second, id: randomUUID() });
  await reject({ ...second, url: c.url });
  await reject({ ...second, url: b.url + '?tracking=test' });
  await reject({ ...a, draft: { ...message, demo } });
  await reject({ ...a, version: a.version + 1, draft: { ...message, demo } });
  await reject({ ...b, assessment });
  await reject({ ...b, assessment: { ...assessment, rank: 3 } });
  await transaction(s => { s.acquisition = { records: [{ company: 'Fixture 1', url: b.url, stage: 'blocked' }] }; });
  await reject(second);
});

test('Prepare validates each section, rejects replacement and allows adding a missing section', async t => {
  await setup(t);
  const [a, b] = await prepareTargets(2);
  const draft = { ...message, demo };
  const action = { op: 'prepare', items: [{ ...a, assessment }] };
  const before = await readLinkedInDocument();
  await assert.rejects(submit({ ...action, approve: true }));
  for (const items of [null, [], {}, [null], [a], [{ ...change(a), assessment }]])
    await assert.rejects(submit({ op: 'prepare', items }));
  for (const patch of [
    { assessment: null }, { assessment: { ...assessment, rationale: key } },
    { draft: message }, { draft: null }, { draft: { ...draft, demo: { ...demo, fields: [] } } },
    { draft: { ...draft, approved: true } }, { draft, send: true },
  ]) await assert.rejects(submit({ op: 'prepare', items: [...action.items, { ...b, ...patch }] }));
  assert.equal((await readLinkedInDocument()).revision, before.revision);
  const ranked = (await submit(action)).leads.find(p => p.id === a.id);
  const written = (await submit({ op: 'draft', ...change(b), draft: message })).leads[0];
  const next = { ...a, ...change(ranked), draft };
  const other = { ...b, ...change(written), assessment: { ...assessment, rank: 2 } };
  const prior = await readLinkedInDocument();
  await assert.rejects(submit({ op: 'prepare', items: [other, { ...next, assessment: { ...assessment, rank: 4 } }] }));
  await assert.rejects(submit({ op: 'prepare', items: [next, { ...other, draft }] }));
  assert.equal((await readLinkedInDocument()).revision, prior.revision);
  await submit({ op: 'prepare', items: [next, other] });
  const { leads } = await linkedInState();
  const filled = leads.find(p => p.id === a.id);
  const preserved = leads.find(p => p.id === b.id);
  assert.deepEqual(filled.assessment, assessment);
  assert.deepEqual(filled.draft, draft);
  assert.deepEqual(preserved.assessment, other.assessment);
  assert.deepEqual(preserved.draft, message);
  assert.equal(monid.runMonid.mock.calls.length, 0);
  assert.equal(globalThis.fetch.mock.calls.length, 0);
});

test('Invalid fields, opt-outs, duplicates and client-supplied prices never reach a run', async t => {
  await setup(t);
  process.env.MONID_API_KEY = key;
  for (const action of [
    { op: 'send' }, { op: 'approve' }, { ...request(), maxCost: 1 },
    { ...request(), fields: { keywords: key } }, { ...request(), fields: { endpoint: 'paid' } },
    { op: 'save', person: { ...person, url: 'https://linkedin.com.example.org/in/fixture' } },
    { op: 'draft', draft: { ...message, approved: true } },
  ]) await assert.rejects(submit(action));
  await transaction(s => { s.acquisition = { records: [{ ...person, stage: 'blocked' }] }; });
  await assert.rejects(submit({ op: 'save', person }), { status: 409 });
  assert.equal(monid.runMonid.mock.calls.length, 0);
  assert.deepEqual((await submit(request())).results, []);
});

test('Daily caps, one-hour cap and duplicate reservations survive disconnect and concurrent access', async t => {
  await setup(t);
  const now = Date.parse('2026-01-01T11:00:00Z');
  t.mock.method(Date, 'now', () => now);
  await submit({ op: 'connect', key });
  const same = request();
  const pair = await Promise.allSettled([submit(same), submit(same)]);
  assert.equal(pair.filter(r => r.status === 'fulfilled').length, 1);
  for (let n = 1; n < 30; n++) await submit(request());
  await submit({ op: 'disconnect' });
  await submit({ op: 'connect', key });
  await assert.rejects(submit(request()), { status: 429 });
  let p = (await submit({ op: 'save', person })).leads[0];
  const enrich = async () => { p = (await submit({ op: 'enrich', ...change(p), requestId: randomUUID() })).leads[0]; };
  for (let n = 0; n < 20; n++) await enrich();
  await assert.rejects(enrich(), { status: 429 });
  assert.equal(monid.runMonid.mock.calls.length, 50);
  Date.now.mock.mockImplementation(() => now + 3600001);
  for (let n = 20; n < 30; n++) await enrich();
  await assert.rejects(enrich(), { status: 429 });
  Date.now.mock.mockImplementation(() => now + 86400000);
  assert.equal((await submit(request())).searches, 1);
  assert.equal((await linkedInState()).profiles, 0);
});

test('Uncertain runs count once, and tampered or stale storage fails closed', async t => {
  await setup(t);
  process.env.MONID_API_KEY = key;
  monid.runMonid.mock.mockImplementation(() => { throw new Error('timeout'); });
  const q = request();
  await assert.rejects(submit(q));
  await assert.rejects(submit(q), { status: 409 });
  assert.equal((await linkedInState()).searches, 1);
  assert.equal(monid.runMonid.mock.calls.length, 1);
  assert.equal(await writeLinkedInDocument('{}', 'stale'), false);
  const path = process.env.OPS_LOCAL_STORE + '.linkedin.enc';
  const bytes = await fs.readFile(path);
  bytes[bytes.length - 1] ^= 1;
  await fs.writeFile(path, bytes);
  await assert.rejects(linkedInState());
  await assert.rejects(submit(request()));
  assert.equal(monid.runMonid.mock.calls.length, 1);
});

test('Private storage verifies binary data and recovers the same immutable Git blob after text transcoding', async t => {
  await setup(t);
  await submit({ op: 'connect', key });
  const bytes = await fs.readFile(process.env.OPS_LOCAL_STORE + '.linkedin.enc');
  const sha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  const file = { sha, size: bytes.length, encoding: 'base64', content: bytes.toString('base64') };
  const corrupt = Buffer.from(bytes);
  corrupt[0] ^= 0x80;
  let contents = file, blob = file, reads = 0;
  process.env.OPS_STORE_REPO = 'example/private-test';
  process.env.OPS_STORE_TOKEN = 'fixture-only';
  t.after(() => { delete process.env.OPS_STORE_TOKEN; delete process.env.OPS_STORE_REPO; });
  const base = 'https://api.github.com/repos/example/private-test';
  globalThis.fetch.mock.mockImplementation(async (url, options) => {
    assert.equal(options.method, 'GET');
    if (url === base) return Response.json({ private: true });
    if (url === base + '/contents/linkedin.enc?ref=main') return Response.json(contents);
    assert.equal(url, base + '/git/blobs/' + sha);
    reads++;
    return Response.json(blob);
  });
  assert.equal((await linkedInState()).connected, true);
  assert.equal(reads, 0);
  for (const damaged of [Buffer.from(bytes.toString('latin1'), 'utf8'), corrupt]) {
    contents = { ...file, content: damaged.toString('base64') };
    assert.equal((await linkedInState()).connected, true);
  }
  assert.equal(reads, 2);
  blob = { ...file, content: corrupt.toString('base64') };
  await assert.rejects(linkedInState(), { status: 503 });
  blob = { ...file, sha: '0'.repeat(40) };
  await assert.rejects(linkedInState(), { status: 503 });
  assert.equal(monid.runMonid.mock.calls.length, 0);
});

test('A research write reports the storage cooldown or failure without replaying it', async t => {
  await setup(t);
  process.env.OPS_STORE_REPO = 'example/private-test';
  process.env.OPS_STORE_TOKEN = 'fixture-only';
  t.after(() => { delete process.env.OPS_STORE_REPO; delete process.env.OPS_STORE_TOKEN; });
  for (const status of [429, 503]) {
    let writes = 0;
    globalThis.fetch.mock.mockImplementation(async (url, options) => {
      if (options.method === 'GET') return Response.json({ private: true });
      writes++;
      return new Response('private diagnostic', { status, headers: { 'retry-after': '120' } });
    });
    await assert.rejects(writeLinkedInDocument('{}'), err => {
      assert.equal(err.status, status);
      assert.match(err.message, status === 429 ? /120 seconds/ : /503/);
      assert.doesNotMatch(err.message, /private diagnostic/);
      return true;
    });
    assert.equal(writes, 1);
  }
});
