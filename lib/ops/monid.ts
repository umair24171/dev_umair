import { OpsError, text } from './core';
import type { LinkedInPerson } from './linkedin-types';

type Operation = 'search' | 'enrich';
type Data = Record<string, unknown>;
const filters = ['title', 'company', 'location', 'keywords'];
const endpoint = (op: Operation) => {
  if (op !== 'search' && op !== 'enrich') throw new OpsError('Unknown research operation.');
  return { provider: 'sft', endpoint: '/free/linkedin/' + op };
};

function object(value: unknown): Data {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Data : {};
}

function profileLink(value: unknown): string {
  if (typeof value !== 'string' || value.length > 1024) return '';
  const match = value.trim().match(/^(?:https:\/\/)?(?:www\.|[a-z]{2}\.)?linkedin\.com\/in\/([^/?#\\\s]+)\/?(?:[?#].*)?$/i);
  if (!match) return '';
  try {
    const slug = decodeURIComponent(match[1]);
    if (!/^[\p{L}\p{M}\p{N}_-]{1,150}$/u.test(slug)) return '';
    return 'https://www.linkedin.com/in/' + encodeURIComponent(slug);
  } catch {
    return '';
  }
}

function plain(limit: number, ...values: unknown[]) {
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const cleaned = value.slice(0, 5000)
      .replace(/<[^>]*>/g, ' ')
      .replace(/[\w.+-]+@[\w.-]+\.[a-z]+/gi, '[address omitted]')
      .replace(/\+?\d[\d ()-]{8,}\d/g, '[number omitted]')
      .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ')
      .replace(/\s+/g, ' ').trim();
    if (cleaned) return cleaned.slice(0, limit);
  }
  return '';
}

// Never forward the original response, avatar links, contact details or work history.
export function normalizePerson(value: unknown): LinkedInPerson | null {
  const row = object(value);
  const name = plain(120, row.name, row.fullName);
  const source = row.linkedinUrl ?? row.url;
  const url = profileLink(source);
  if (!name || (source != null && source !== '' && !url)) return null;
  return {
    name, url,
    headline: plain(300, row.headline, row.title, row.currentTitle),
    company: plain(160, row.company, object(row.company).name, row.currentCompany, object(row.currentCompany).name),
    location: plain(120, row.location),
    about: plain(700, row.about, row.bio),
  };
}

function unavailable(): never {
  throw new OpsError('Monid could not complete this lookup. No automatic retry was made.', 503);
}

function refuse(): never {
  throw new OpsError('Free LinkedIn access could not be verified. No paid alternatives are allowed.', 409);
}

function exhausted(): never {
  throw new OpsError('Monid blocked this request or its shared free limit was reached. Try later.', 429);
}

// A zero estimate alone is unsafe for per-result, metered or tiered tools.
// Only the fixed, flat zero-dollar endpoints in Monid's published schema qualify.
function verifyPrice(data: Data, op: Operation) {
  const expected = endpoint(op);
  const price = object(data.price);
  const amount = object(price.amount);
  if (data.provider !== expected.provider || data.endpoint !== expected.endpoint ||
      price.type !== 'PER_CALL' || amount.value !== 0 || amount.currency !== 'USD' ||
      Object.keys(price).some(key => !['type', 'amount', 'notes'].includes(key)) ||
      Object.keys(amount).some(key => !['value', 'currency'].includes(key))) refuse();
}

async function post(path: 'inspect' | 'run', key: string, payload: Data, requestId?: string): Promise<Data> {
  if (!key || /[\s\p{Cc}]/u.test(key)) throw new OpsError('Connect a Monid API key first.');
  try {
    const res = await fetch('https://api.monid.ai/v1/' + path, {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(path === 'inspect' ? 12000 : 30000),
      headers: {
        Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Accept: 'application/json',
        ...(requestId ? { 'Idempotency-Key': requestId } : {}),
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 401 || res.status === 403) throw new OpsError('Monid rejected this key. Check its access and reconnect.', 403);
    if (res.status === 429) exhausted();
    if (res.status === 402 || res.status === 400) refuse();
    if (res.status !== 200 && !(path === 'run' && res.status === 404)) unavailable();

    // Cap the untrusted response even if its length was omitted or compressed.
    const reader = res.body?.getReader();
    if (!reader) unavailable();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512 * 1024) {
        await reader.cancel();
        unavailable();
      }
      chunks.push(value);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    if (raw.includes(key)) unavailable();
    const data = object(JSON.parse(raw));
    if (res.status === 404 && object(data.providerResponse).httpStatus !== 404) unavailable();
    return data;
  } catch (error) {
    // Provider errors may contain authorization headers, request data or personal information.
    if (error instanceof OpsError) throw error;
    unavailable();
  }
}

// https://monid.ai/openapi.json — InspectResponse and EndpointInput.
async function inspect(key: string, op: Operation) {
  const data = await post('inspect', key, endpoint(op));
  verifyPrice(data, op);
  if (data.method !== 'POST' || !Array.isArray(data.tags) || !data.tags.includes('free') || data.deprecation) refuse();
  const input = object(data.input);
  const body = object(input.body);
  const properties = object(body.properties);
  if (input.bodyType && input.bodyType !== 'json') refuse();
  const allowed = op === 'search' ? filters : ['linkedinUrl', 'url', 'profileUrl', 'linkedin_url', 'profile_url'];
  const fields = allowed.filter(k => Object.prototype.hasOwnProperty.call(properties, k));
  if (!fields.length || (body.required !== undefined &&
      (!Array.isArray(body.required) || body.required.some(k => !fields.includes(k))))) refuse();
  return fields;
}

export async function inspectMonid(key: string, op: Operation): Promise<void> {
  await inspect(key, op);
}

function parseInput(op: Operation, fields: Record<string, string>, key: string) {
  const allowed = op === 'search' ? filters : ['linkedinUrl'];
  const body: Record<string, string> = {};
  for (const [k, raw] of Object.entries(fields)) {
    if (!allowed.includes(k)) throw new OpsError('Unexpected lookup field.');
    const value = text(raw, 'lookup field', op === 'search' ? 100 : 1024);
    if (value.includes(key) || /monid_(live|test)_/i.test(value)) throw new OpsError('Keep API keys out of searches.');
    if (value) body[k] = value;
  }
  if (op === 'enrich') {
    const link = profileLink(body.linkedinUrl);
    if (!link) throw new OpsError('Enter a public LinkedIn personal profile URL.');
    return { linkedinUrl: link };
  }
  if (!Object.keys(body).length) throw new OpsError('Add a title, company, location or keyword.');
  return body;
}

function people(output: unknown, op: Operation): LinkedInPerson[] {
  const data = object(output);
  const inner = object(data.data);
  const list = op === 'search'
    ? [output, data.people, data.results, data.items, data.profiles, data.data, inner.people, inner.results, inner.items].find(Array.isArray)
    : [data.person ?? data.profile ?? inner.person ?? inner.profile ?? data.data ?? output];
  if (!Array.isArray(list)) unavailable();
  const selected = list.slice(0, 10).map(normalizePerson).filter(p => p !== null);
  if (list.length && !selected.length) unavailable();
  return selected;
}

export async function runMonid(key: string, op: Operation, fields: Record<string, string>, requestId: string): Promise<LinkedInPerson[]> {
  if (!/^[\w:.-]{1,128}$/.test(requestId)) throw new OpsError('Invalid lookup ID.');
  const target = endpoint(op);
  const values = parseInput(op, fields, key);
  const allowed = await inspect(key, op);
  if (op === 'search' && Object.keys(values).some(k => !allowed.includes(k))) refuse();
  const body = op === 'search' ? values : { [allowed[0]]: values.linkedinUrl };

  // maxCost is enforced provider-side even if pricing changes after inspection.
  const run = await post('run', key, { ...target, maxCost: 0, input: { body } }, requestId);
  if (run.status === 'BLOCKED') exhausted();
  verifyPrice(run, op);
  const cost = object(object(run.billing).reportedCost);
  if (run.fallbackReason || run.byok || run.credentialSource === 'workspace' ||
      (run.billing !== undefined && (cost.value !== 0 || cost.currency !== 'USD'))) refuse();
  const http = object(run.providerResponse).httpStatus;
  if (run.status !== 'COMPLETED') unavailable();
  if (http === 429) exhausted();
  if (http === 404) return [];
  if (http !== 200) unavailable();
  const results = people(run.output, op);
  if (op === 'enrich') {
    const person = results[0];
    if (person.url && person.url.toLowerCase() !== values.linkedinUrl.toLowerCase()) {
      throw new OpsError('Monid returned a different LinkedIn profile. Check the original profile link.', 409);
    }
    person.url = values.linkedinUrl;
  }
  return results;
}
