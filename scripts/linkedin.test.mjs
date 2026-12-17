import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { linkedInState, linkedInAction: submit } = require('../.test-build/lib/ops/linkedin.js');
const { transaction, readState, readLinkedInDocument, writeLinkedInDocument } = require('../.test-build/lib/ops/store.js');
const monid = require('../.test-build/lib/ops/monid.js');
const person = { name: 'Test Buyer', company: 'Fictional Agency', url: 'https://www.linkedin.com/in/fixture-123' };
const message = { service: 'leads', context: 'Synthetic workflow', proposal: 'Review the sample intake.' };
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
