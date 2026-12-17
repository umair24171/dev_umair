import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { materialBody, loadMaterials, saveMaterials } = require('../.test-build/lib/ops/materials.js');
const { readState, transaction } = require('../.test-build/lib/ops/store.js');
const base64 = value => Buffer.from(value).toString('base64');
const demo = '<!doctype html><p>Synthetic demo</p>';
const pack = {
  id: crypto.randomUUID(), version: 1, title: 'Synthetic project', price: '100 USD',
  days: 7, language: 'English', summary: 'Synthetic proposal',
  pdf: base64('%PDF-1.7'), pages: [base64('RIFF0000WEBP1'), base64('RIFF0000WEBP2')],
  demo: base64(demo), video: base64('0000ftypisom'),
};

test('materials requests require JSON and enforce both declared and streamed size', async () => {
  const request = (body, headers) => new Request('https://example.test', {
    method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body,
  });
  assert.deepEqual(await materialBody(request(JSON.stringify(pack))), pack);
  await assert.rejects(materialBody(request('[]', { 'content-type': 'text/plain' })), { status: 415 });
  await assert.rejects(materialBody(request('{')), { status: 400 });
  await assert.rejects(materialBody(request('{}', { 'content-length': '4000001' })), { status: 413 });
  await assert.rejects(materialBody(request('x'.repeat(4_000_001))), { status: 413 });
});

test('materials are private, version-bound, immutable and safe to retry', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ops-materials-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  delete process.env.VERCEL;
  delete process.env.OPS_STORE_REPO;
  process.env.OPS_LOCAL_STORE = path.join(dir, 'state.enc');
  process.env.OPS_DATA_KEY = crypto.randomBytes(32).toString('hex');

  // The production allowlist must reject this synthetic HTML. Substitute a
  // known digest only inside this test so private files never enter the suite.
  await assert.rejects(saveMaterials(pack), { status: 400 });
  const hash = crypto.hash;
  t.mock.method(crypto, 'hash', (algorithm, bytes, encoding) =>
    algorithm === 'sha256' && Buffer.isBuffer(bytes) && bytes.equals(Buffer.from(demo))
      ? 'cd86b349542716cb8d98485adc4720304e8b08bfbd37ade32b11c450654790ea'
      : hash(algorithm, bytes, encoding));

  for (const invalid of [
    { id: '../state' }, { version: 0 }, { title: 'x'.repeat(141) }, { language: 'x'.repeat(65) },
    { days: 0 }, { days: 366 }, { days: 1.2 }, { price: 'x'.repeat(81) }, { summary: 'x'.repeat(2001) },
    { pdf: pack.pdf + '\n' }, { pdf: pack.video }, { video: pack.pdf }, { pages: [pack.pages[0]] },
    { pages: [pack.pdf, pack.pages[1]] }, { demo: base64(demo + ' ') }, { approved: true },
  ]) await assert.rejects(saveMaterials({ ...pack, ...invalid }), { status: 400 });
  await assert.rejects(loadMaterials('../private'), { status: 400 });
  await assert.rejects(loadMaterials(pack.id), { status: 404 });
  await assert.rejects(saveMaterials(pack), { status: 404 });

  const row = { id: pack.id, version: 1, priority: true, stage: 'review', draft: 'Example' };
  const seed = changes => transaction(state => {
    state.acquisition = { records: [{ ...row, ...changes }] };
  });
  for (const changes of [{ priority: false }, { stage: 'sent' }, { approved: {} }, { version: 2 }]) {
    await seed(changes);
    await assert.rejects(saveMaterials(pack), { status: 409 });
  }
  await seed({});
  assert.equal(await saveMaterials(pack), true);
  const state = await readState();
  assert.equal(await saveMaterials(pack), false);
  await assert.rejects(saveMaterials({ ...pack, title: 'Overwrite' }), { status: 409 });
  await assert.rejects(saveMaterials({ ...pack, pdf: base64('%PDF-1.4') }), { status: 409 });
  assert.deepEqual(await readState(), state);
  assert.deepEqual(state.acquisition.records, [row]);
  assert.equal(state.audit.length, 1);
  assert.equal(state.audit[0].action, 'acquisition.materials');
  assert.equal(state.audit[0].detail, '1 package added');
  assert.equal(JSON.stringify(state).includes(pack.demo), false);
  assert.deepEqual(await loadMaterials(pack.id), pack);

  await transaction(s => { s.acquisition.records[0].version++; });
  assert.deepEqual(await loadMaterials(pack.id), pack);
  await assert.rejects(saveMaterials({ ...pack, version: 2 }), { status: 409 });
  const folder = process.env.OPS_LOCAL_STORE + '.materials';
  const names = await fs.readdir(folder);
  assert.equal(names.length, 1);
  const file = path.join(folder, names[0]);
  const bytes = await fs.readFile(file);
  assert.equal(bytes.includes(pack.demo), false);
  bytes[bytes.length - 1] ^= 1;
  await fs.writeFile(file, bytes);
  await assert.rejects(loadMaterials(pack.id));
});
