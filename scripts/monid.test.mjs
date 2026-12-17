import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { inspectMonid, normalizePerson, runMonid } = require('../.test-build/lib/ops/monid.js');
const fakeKey = 'synthetic-only-monid-test-credential';
const requestId = 'manual-research-1';
const price = { type: 'PER_CALL', amount: { value: 0, currency: 'USD' } };
const lookup = { provider: 'sft', endpoint: '/free/linkedin/search' };
const profile = { provider: 'sft', endpoint: '/free/linkedin/enrich' };
const url = 'https://www.linkedin.com/in/synthetic-example';
const fields = { title: 'Founder', company: 'Sample', location: 'Boston', keywords: 'workflows' };
const fixture = { name: 'Example Person', linkedinUrl: url, title: fields.title, company: fields.company };
const normalized = { name: 'Example Person', url, headline: 'Founder', company: 'Sample', location: '', about: '' };

function inspected(target, names) {
  return {
    ...target, method: 'POST', price, tags: ['free'],
    input: { bodyType: 'json', body: {
      type: 'object', properties: Object.fromEntries(names.map(k => [k, { type: 'string' }])),
    } },
  };
}
const search = inspected(lookup, Object.keys(fields));
const finished = {
  ...lookup, price, status: 'COMPLETED', providerResponse: { httpStatus: 200 },
  billing: { reportedCost: { currency: 'USD', value: 0, unit: 'MICRO_DOLLAR' } },
  output: { people: [fixture] },
};

function mock(t) {
  const responses = [];
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, ...init, body: JSON.parse(init.body) });
    const response = responses.shift();
    if (response instanceof Error) throw response;
    if (!response) throw new Error('Unexpected request.');
    return response instanceof Response ? response : Response.json(response);
  });
  return { responses, calls };
}

test('Monid always inspects the exact free tool, then caps a single manual run at zero', async t => {
  const { responses, calls } = mock(t);
  responses.push(search, search, finished);
  await inspectMonid(fakeKey, 'search');
  assert.equal(calls.length, 1);
  assert.deepEqual(await runMonid(fakeKey, 'search', fields, requestId), [normalized]);
  assert.deepEqual(calls.map(c => c.url), ['inspect', 'inspect', 'run'].map(path => 'https://api.monid.ai/v1/' + path));
  for (const c of calls) {
    assert.equal(c.method, 'POST');
    assert.equal(c.redirect, 'error');
    assert.equal(c.cache, 'no-store');
    assert.equal(c.headers.Authorization, 'Bearer ' + fakeKey);
    assert.ok(c.signal instanceof AbortSignal);
  }
  assert.deepEqual(calls[1].body, lookup);
  assert.equal(calls[2].headers['Idempotency-Key'], requestId);
  assert.deepEqual(calls[2].body, { ...lookup, maxCost: 0, input: { body: fields } });
});

test('Monid enrich uses the inspected URL field and strips tracking, contact details and unrelated fields', async t => {
  const { responses, calls } = mock(t);
  for (const name of ['linkedinUrl', 'url']) {
    responses.push(inspected(profile, [name]), {
      ...finished, ...profile, output: { person: {
        ...fixture, bio: 'Research\nteam', avatarUrl: 'https://example.test/photo',
        email: 'hello@example.test', phone: '+1234567890', skills: ['demo'],
      } },
    });
    const result = await runMonid(fakeKey, 'enrich', { linkedinUrl: url + '/?trk=example#about' }, requestId);
    assert.deepEqual(result, [{ ...normalized, about: 'Research team' }]);
    assert.deepEqual(calls.at(-1).body, { ...profile, maxCost: 0, input: { body: { [name]: url } } });
  }
});

test('Enrichment keeps the original URL when omitted and rejects mismatched profiles', async t => {
  const { responses } = mock(t);
  const metadata = inspected(profile, ['linkedinUrl']);
  const bare = { ...finished, ...profile, output: { name: fixture.name, linkedinUrl: null } };
  responses.push(metadata, bare, metadata, { ...bare, output: { ...fixture, linkedinUrl: url + '-another' } });
  const [person] = await runMonid(fakeKey, 'enrich', { linkedinUrl: url }, requestId);
  assert.equal(person.url, url);
  await assert.rejects(runMonid(fakeKey, 'enrich', { linkedinUrl: url }, requestId), { status: 409 });
});

test('Monid never runs if discovery is stale, paid, metered, redirected, or has changed shape', async t => {
  const { responses, calls } = mock(t);
  const paid = { ...price, amount: { value: 0.001, currency: 'USD' } };
  for (const override of [
    { provider: 'ploid' }, { endpoint: '/linkedin/search' }, { tags: ['promotion'] },
    { price: null }, { price: paid }, { price: { ...price, type: 'METERED' } },
    { price: { ...price, type: 'PER_RESULT' } }, { price: { ...price, flatFee: paid.amount } },
    { price: { ...price, variants: [{ price: paid }] } }, { price: { ...price, default: paid } },
    { price: { ...price, amount: { value: '0', currency: 'USD' } } },
    { price: { ...price, amount: { value: 0, currency: 'EUR' } } },
    { method: 'GET' }, { deprecation: {} }, { input: {} }, inspected(lookup, ['title']),
    { input: { body: { properties: { title: {} }, required: ['foreign'] } } },
  ]) {
    responses.push({ ...search, ...override });
    const count = calls.length;
    await assert.rejects(runMonid(fakeKey, 'search', fields, requestId), { status: 409 });
    assert.equal(calls.length, count + 1);
    assert.deepEqual(calls.at(-1).body, lookup);
  }
});

test('Monid rejects account, error and billing responses, never retries and never exposes provider text', async t => {
  const { responses, calls } = mock(t);
  for (const [reply, status] of [
    [{ status: 'BLOCKED' }, 429],
    [{ ...finished, status: 'FAILED' }, 503],
    [{ ...finished, providerResponse: { httpStatus: 429 } }, 429],
    [{ ...finished, price: { ...price, type: 'METERED' } }, 409],
    [{ ...finished, billing: { reportedCost: { value: 1, currency: 'USD' } } }, 409],
    [{ ...finished, fallbackReason: 'rate_limited' }, 409],
    [{ ...finished, credentialSource: 'workspace' }, 409],
    [{ ...finished, endpoint: '/free/linkedin/enrich' }, 409],
    [{ ...finished, output: { error: fakeKey } }, 503],
    [new Response(fakeKey, { status: 401 }), 403],
    [new Response(fakeKey, { status: 429 }), 429],
    [new Response(fakeKey, { status: 400 }), 409],
    [new Response(fakeKey, { status: 402 }), 409],
    [new Response(fakeKey, { status: 302 }), 503],
    [new Response('x'.repeat(512 * 1024 + 1)), 503],
    [new Error(fakeKey), 503],
  ]) {
    responses.push(search, reply);
    const count = calls.length;
    await assert.rejects(runMonid(fakeKey, 'search', fields, requestId), error => {
      assert.equal(error.status, status);
      assert.equal(error.message.includes(fakeKey), false);
      return true;
    });
    assert.equal(calls.length, count + 2);
  }
});

test('Monid accepts empty searches, caps results at ten and handles an authenticated provider-level 404', async t => {
  const { responses } = mock(t);
  responses.push(search, { ...finished, output: [] }, search, {
    ...finished, output: { data: { results: Array(15).fill(fixture) } },
  }, search, Response.json({ ...finished, providerResponse: { httpStatus: 404 } }, { status: 404 }));
  assert.deepEqual(await runMonid(fakeKey, 'search', fields, requestId), []);
  assert.equal((await runMonid(fakeKey, 'search', fields, requestId)).length, 10);
  assert.deepEqual(await runMonid(fakeKey, 'search', fields, requestId), []);
});

test('Only the defined search filters and public LinkedIn profile URLs are accepted', async t => {
  const { calls } = mock(t);
  assert.deepEqual(normalizePerson(normalized), normalized);
  assert.deepEqual(normalizePerson({ ...fixture, linkedinUrl: null }), { ...normalized, url: '' });
  assert.deepEqual(normalizePerson({ ...fixture, linkedinUrl: 'uk.linkedin.com/in/synthetic-example/' }), normalized);
  assert.equal(normalizePerson({ name: '  ', linkedinUrl: url }), null);
  assert.equal(normalizePerson({ name: 'Test', bio: 'hello@example.test' }).about, '[address omitted]');
  for (const bad of [
    'https://linkedin.com.fake.test/in/slug', 'https://linkedin.com@evil.test/in/slug',
    'https://evil.test/linkedin.com/in/slug', 'https://linkedin.com/company/slug',
    url + '/other', url + '/..', url + '%2fother', url + '%0A', 'javascript:alert(1)', {},
  ]) {
    assert.equal(normalizePerson({ ...fixture, linkedinUrl: bad }), null);
    await assert.rejects(runMonid(fakeKey, 'enrich', { linkedinUrl: bad }, requestId));
  }
  for (const bad of [{}, { title: ' ' }, { ...fields, provider: 'ploid' }, { title: fakeKey }, { title: 'x'.repeat(101) }]) {
    await assert.rejects(runMonid(fakeKey, 'search', bad, requestId));
  }
  await assert.rejects(runMonid(fakeKey, 'send', fields, requestId));
  await assert.rejects(runMonid(fakeKey, 'search', fields, 'a\nb'));
  assert.deepEqual(calls, []);
});
