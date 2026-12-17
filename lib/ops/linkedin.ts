import { randomUUID } from 'node:crypto';
import { org } from './acquisition';
import { hash, OpsError, text, type State } from './core';
import type { LinkedInDraft, LinkedInLead, LinkedInPerson, LinkedInState } from './linkedin-types';
import { inspectMonid, normalizePerson, runMonid } from './monid';
import { readLinkedInDocument, readState, writeLinkedInDocument } from './store';

type Data = Record<string, unknown>;
type Attempt = { id: string; op: 'search' | 'enrich'; at: number };
type Research = {
  version: 1;
  key?: string;
  leads: LinkedInLead[];
  attempts: Attempt[];
};

const day = (at: number) => new Date(at).toISOString().slice(0, 10);
const managedKey = () => process.env.MONID_API_KEY?.trim();
const connection = (s: Research) => managedKey() || s.key;

async function read() {
  const file = await readLinkedInDocument();
  const data: Research = file ? JSON.parse(file.content) : { version: 1, leads: [], attempts: [] };
  if (data.version !== 1 || !Array.isArray(data.leads) || !Array.isArray(data.attempts))
    throw new OpsError('Invalid private research data.', 503);
  return { data, revision: file?.revision };
}

async function change<T>(apply: (data: Research) => T) {
  for (let i = 0; i < 5; i++) {
    const { data, revision } = await read();
    const result = apply(data);
    if (await writeLinkedInDocument(JSON.stringify(data), revision)) return result;
    await new Promise(resolve => setTimeout(resolve, 100 * (i + 1)));
  }
  throw new OpsError('Research changed in another session. Refresh before continuing.', 409);
}

// Explicit response fields keep API credentials, request IDs and unselected
// search results out of the browser's saved state and the main CRM.
function view(data: Research): LinkedInState {
  const today = day(Date.now());
  const used = data.attempts.filter(a => day(a.at) === today);
  return {
    day: today, connected: !!connection(data), managed: !!managedKey(),
    searches: used.filter(a => a.op === 'search').length,
    profiles: used.filter(a => a.op === 'enrich').length,
    leads: data.leads,
  };
}

export async function linkedInState() {
  return view((await read()).data);
}

function invalid(): never {
  throw new OpsError('Check the research fields and try again.');
}

function fields(value: unknown, allowed: string[]): Data {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(k => !allowed.includes(k))) invalid();
  return value as Data;
}

function safe(value: unknown, limit: number, required = false) {
  const result = text(value, 'research field', limit, required);
  if (/monid_(?:live|test)_/i.test(result)) throw new OpsError('Keep credentials out of research fields.');
  return result;
}

function profile(value: unknown) {
  const data = fields(value, ['name', 'company', 'headline', 'url', 'location', 'about']);
  const person = normalizePerson({
    name: safe(data.name, 120, true), headline: safe(data.headline, 300), company: safe(data.company, 160),
    location: safe(data.location, 120), url: safe(data.url, 1024), about: safe(data.about, 700),
  });
  if (!person || !org(person.name) || (!org(person.company) && !person.url))
    throw new OpsError('Provide a name and company or a valid LinkedIn profile URL.');
  return person;
}

function draft(value: unknown): LinkedInDraft {
  const row = fields(value, ['service', 'context', 'proposal']);
  const service = safe(row.service, 24, true);
  if (!['leads', 'documents', 'support'].includes(service)) invalid();
  return { service, context: safe(row.context, 400), proposal: safe(row.proposal, 2400, true) };
}

function blocked(person: LinkedInPerson, state: State) {
  const company = org(person.company);
  const same = (value: string) => !!company && org(value) === company;
  const name = org(person.name);
  return state.acquisition?.records.some(r => r.stage === 'blocked' &&
    (same(r.company) || (!!person.url && r.url.split(/[?#]/)[0].replace(/\/$/, '').toLowerCase() === person.url.toLowerCase()))) ||
    state.leads.some(l => !l.sample && (l.declined || l.optedOut || state.suppressed[hash(l.email.toLowerCase())]) &&
      (same(l.company) || (!!name && org(l.name) === name)));
}

function eligible(p: LinkedInPerson, state: State) {
  if (blocked(p, state)) throw new OpsError('This profile matches a do-not-contact record.', 409);
}

function unique(p: LinkedInPerson, leads: LinkedInLead[]) {
  if (leads.some(l => p.url && l.url
    ? l.url.toLowerCase() === p.url.toLowerCase()
    : p.company && org(p.company) === org(l.company) && org(p.name) === org(l.name)))
    throw new OpsError('This person is already saved.', 409);
}

function current(data: Research, input: Data) {
  const person = data.leads.find(l => l.id === input.id);
  if (!person || person.version !== input.version)
    throw new OpsError('The saved person changed. Refresh before continuing.', 409);
  return person;
}

function replace(data: Research, person: LinkedInLead) {
  const others = data.leads.filter(l => l.id !== person.id);
  unique(person, others);
  data.leads = [{ ...person, version: person.version + 1 }, ...others];
  return view(data);
}

function reserve(data: Research, op: Attempt['op'], id: string) {
  const now = Date.now();
  // Retain the previous day's IDs so a midnight retry cannot run twice.
  data.attempts = data.attempts.filter(a => a.at > now - 2 * 86400000);
  if (data.attempts.some(a => a.id === id)) throw new OpsError('Lookup already attempted. Check your results.', 409);
  const stats = view(data);
  if ((op === 'search' ? stats.searches : stats.profiles) >= 30)
    throw new OpsError('Daily free limit reached. Try after 00:00 UTC.', 429);
  if (data.attempts.filter(a => a.at > now - 3600000).length >= 50)
    throw new OpsError('Hourly free limit reached. Try again later.', 429);
  data.attempts.push({ id, op, at: now });
}

async function lookup(input: Data, op: Attempt['op']) {
  fields(input, op === 'search' ? ['op', 'fields', 'requestId'] : ['op', 'id', 'version', 'requestId']);
  const requestId = input.requestId;
  if (typeof requestId !== 'string' || !/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(requestId)) invalid();
  const query: Record<string, string> = {};
  if (op === 'search') {
    const raw = fields(input.fields, ['title', 'company', 'location', 'keywords']);
    for (const [key, value] of Object.entries(raw)) {
      const q = safe(value, 100);
      if (q) query[key] = q;
    }
    if (!Object.keys(query).length) throw new OpsError('Enter at least one search filter.');
  }
  const state = await readState();
  // Reserve before the only external run. Failed / uncertain lookups consume
  // one local attempt too. Neither storage retries nor reconnects reset limits.
  const { key, args, snapshot } = await change(data => {
    const key = connection(data);
    if (!key) throw new OpsError('Connect Monid to search public profiles.', 409);
    let args = query;
    if (op === 'enrich') {
      const person = current(data, input);
      eligible(person, state);
      if (!person.url) throw new OpsError('This person has no LinkedIn profile URL.');
      args = { linkedinUrl: person.url };
    }
    reserve(data, op, requestId);
    return { key, args, snapshot: view(data) };
  });
  const people = await runMonid(key, op, args, requestId);
  if (op === 'search') return { ...snapshot, results: people.filter(p => !blocked(p, state)) };
  const found = people[0];
  if (!found) throw new OpsError('No public profile was available. Saved details are unchanged.', 404);
  return change(data => {
    const person = current(data, input);
    if (key !== connection(data) || found.url.toLowerCase() !== person.url.toLowerCase())
      throw new OpsError('Profile or connection changed. No update was saved.', 409);
    const next = {
      ...person, name: found.name || person.name, company: found.company || person.company,
      headline: found.headline || person.headline, location: found.location || person.location,
      about: found.about || person.about,
    };
    if (person.draft && (person.name !== next.name || person.company !== next.company ||
        person.headline !== next.headline || person.about !== next.about || person.location !== next.location))
      next.reviewRequired = true;
    eligible(next, state);
    return replace(data, next);
  });
}

export async function linkedInAction(input: Data): Promise<LinkedInState> {
  const op = input.op;
  if (op === 'search' || op === 'enrich') return lookup(input, op);
  if (op === 'connect' || op === 'disconnect') {
    if (managedKey()) throw new OpsError('This connection is managed on the server.', 409);
    fields(input, op === 'connect' ? ['op', 'key'] : ['op']);
    const key = typeof input.key === 'string' ? input.key.trim() : '';
    if (op === 'connect') {
      if (!/^monid_(live|test)_[\w.-]{12,480}$/.test(key)) throw new OpsError('Enter a Monid API key.');
      await Promise.all([inspectMonid(key, 'search'), inspectMonid(key, 'enrich')]);
    }
    return change(data => {
      if (op === 'disconnect') delete data.key;
      else data.key = key;
      return view(data);
    });
  }
  if (op === 'save') {
    fields(input, ['op', 'person']);
    const person = profile(input.person);
    eligible(person, await readState());
    const id = randomUUID();
    return change(data => {
      if (data.leads.length >= 80) throw new OpsError('Remove a saved person before adding more. The limit is 80.', 409);
      return replace(data, { ...person, id, version: 0 });
    });
  }
  if (op === 'remove') {
    fields(input, ['op', 'id', 'version']);
    return change(data => {
      const person = current(data, input);
      data.leads = data.leads.filter(l => l !== person);
      return view(data);
    });
  }
  if (op === 'draft') {
    fields(input, ['op', 'id', 'version', 'draft']);
    const content = draft(input.draft);
    const state = await readState();
    return change(data => {
      const person = current(data, input);
      eligible(person, state);
      return replace(data, { ...person, draft: content, reviewRequired: false });
    });
  }
  throw new OpsError('Unknown research operation.');
}
