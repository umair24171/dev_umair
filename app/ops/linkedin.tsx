'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { LinkedInState, LinkedInPerson, LinkedInLead } from '../../lib/ops/linkedin-types';
import LinkedInProof from './linkedin-proof';
import ImportReview from './linkedin-import';
import Ranking from './linkedin-rank';
import './linkedin.css';

const views = ['Find people', 'Saved', 'Shortlist', 'Add manually'] as const;
type View = typeof views[number];
const filters = [
  ['title', 'Job title', 'Head of operations'],
  ['company', 'Company', 'Company name'],
  ['location', 'Location', 'New York'],
  ['keywords', 'Keywords', 'E-commerce'],
];
class RequestError extends Error {}

async function request(action?: Record<string, unknown>, signal?: AbortSignal): Promise<LinkedInState> {
  const response = await fetch('/api/ops/linkedin', {
    method: action ? 'POST' : 'GET', cache: 'no-store', credentials: 'same-origin', redirect: 'error', signal,
    ...(action ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action) } : {}),
  });
  const data = await response.json();
  if (response.status === 401) throw new RequestError('Reload this page and sign in to the private dashboard.');
  if (!response.ok) throw new RequestError(action?.op === 'connect'
    ? 'Could not connect. Check the Monid key and access to both free LinkedIn tools.'
    : data.error || 'Could not complete this action.');
  return data;
}

function message(error: unknown) {
  return error instanceof RequestError ? error.message : 'Could not reach the workspace. Reload to check its latest state.';
}

function Summary({ person }: { person: LinkedInPerson }) {
  return (
    <div className="li-summary">
      <strong>{person.name}</strong>
      {person.headline && <p>{person.headline}</p>}
      <small>{[person.company, person.location].filter(Boolean).join(' · ')}</small>
      {person.url && <a href={person.url} target="_blank" rel="noopener noreferrer">View on LinkedIn ↗</a>}
    </div>
  );
}

function match(p: LinkedInPerson, leads: LinkedInLead[]) {
  return leads.find(l => p.url && l.url ? p.url.toLowerCase() === l.url.toLowerCase() :
    p.company && p.company.toLowerCase() === l.company.toLowerCase() && p.name.toLowerCase() === l.name.toLowerCase());
}

export default function LinkedIn() {
  const [state, setState] = useState<LinkedInState>();
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<View>('Find people');
  const [results, setResults] = useState<LinkedInPerson[]>();
  const [selected, setSelected] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState('');
  const locked = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const busy = !!pending;
  const ranked = [...(state?.leads || [])].sort((a, b) => (a.assessment?.rank ?? 81) - (b.assessment?.rank ?? 81));
  const shortlist = ranked.filter(p => p.assessment && p.assessment.rank <= 3);
  const people = view === 'Shortlist' ? shortlist : ranked;
  const person = people.find(p => p.id === selected) || people[0];

  useEffect(() => {
    const controller = new AbortController();
    request(undefined, controller.signal).then(data => {
      setState(data);
      if (data.leads.some(p => p.assessment && p.assessment.rank <= 3)) setView('Shortlist');
      else if (data.leads.length && !data.connected) setView('Saved');
    }).catch(e => { if (!controller.signal.aborted) setError(message(e)); });
    return () => controller.abort();
  }, [attempt]);

  function warn(text: string) {
    setNotice('');
    setError(text);
    requestAnimationFrame(() => alert.current?.scrollIntoView({ block: 'nearest' }));
  }

  async function run(action: { op: string; [key: string]: unknown }, success = '') {
    if (locked.current) return;
    locked.current = true;
    setPending(action.op);
    setError('');
    setNotice('');
    setConfirm('');
    try {
      const data = await request(action);
      setState(data);
      setNotice(success);
      return data;
    } catch (e) {
      warn(message(e));
      // A failed attempt may still have used a slot. Never replay a request.
      if (action.op === 'search' || action.op === 'enrich') {
        await request().then(latest => setState(prev => prev && {
          ...prev, searches: latest.searches, profiles: latest.profiles, day: latest.day,
        })).catch(() => {});
      }
    } finally {
      locked.current = false;
      setPending('');
    }
  }

  function switchView(next: View) {
    if (next === 'Shortlist' && person && !shortlist.includes(person) && !canChangePerson()) return;
    if (person) setSelected(person.id);
    setView(next);
    setConfirm('');
    setError('');
    setNotice('');
  }

  function canChangePerson() {
    return !panel.current?.querySelector('[data-dirty=true]') ||
      window.confirm('Discard unsaved edits and switch people?');
  }

  function show(id: string, next: View = 'Saved') {
    setSelected(id);
    setView(next);
    setConfirm('');
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }));
  }

  async function savePerson(value: LinkedInPerson) {
    if (!canChangePerson()) return false;
    const data = await run({ op: 'save', person: value }, 'Person saved privately.');
    if (!data?.leads.length) return false;
    show(data.leads[0].id);
    return true;
  }

  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const inputs = new FormData(e.currentTarget);
    const fields = Object.fromEntries(filters.map(([field]) => [field, String(inputs.get(field) || '').trim()]));
    if (!Object.values(fields).some(Boolean)) return warn('Enter at least one search filter.');
    setResults(undefined);
    const data = await run({ op: 'search', fields, requestId: crypto.randomUUID() });
    if (data) setResults(data.results || []);
  }

  async function manual(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const input = new FormData(form);
    const field = (name: string) => String(input.get(name) || '').trim();
    if (!field('name') || (!field('company') && !field('url'))) return warn('Add a name and either a company or a LinkedIn profile URL.');
    if (await savePerson({ name: field('name'), company: field('company'), headline: field('headline'),
      location: field('location'), url: field('url'), about: '' })) form.reset();
  }

  if (!state) return error ? (
    <div className="aq-warn" role="alert">{error} <button onClick={() => { setError(''); setAttempt(n => n + 1); }}>Retry</button></div>
  ) : <div className="aq-media-loading" role="status">Loading private LinkedIn research…</div>;

  const full = state.leads.length >= 80;
  const target = person && { id: person.id, version: person.version };
  return (
    <section className="li-discovery" aria-label="LinkedIn prospecting">
      <div className="aq-row">
        <h2>LinkedIn <i>prospecting.</i></h2>
        <span className="li-free">Free only · $0 limit</span>
      </div>
      <p>Find potential clients and prepare a private proposal and demo. No messages are sent.</p>

      <div className="li-meter">
        <div>
          <strong>{state.connected ? 'Monid connected' : 'Connect Monid'}</strong>
          {state.connected && !state.managed && <button className="aq-link" disabled={busy}
            onClick={() => setConfirm(confirm === 'key' ? '' : 'key')}>Disconnect</button>}
          {!state.connected && <a href="https://app.monid.ai/access/api-keys" target="_blank" rel="noopener noreferrer">Get a Monid key ↗</a>}
        </div>
        <div><b>{state.searches} / 30</b> searches</div>
        <div><b>{state.profiles} / 30</b> profile reads</div>
      </div>
      {!state.connected && (
        <form className="li-connect" autoComplete="off" onSubmit={e => {
          e.preventDefault();
          const form = e.currentTarget;
          const key = String(new FormData(form).get('key') || '').trim();
          form.reset();
          if (key) run({ op: 'connect', key }, 'Connected. No searches have run.');
        }}>
          <label>Monid API key<input maxLength={500} name="key" type="password" autoComplete="off" spellCheck={false} required disabled={busy} /></label>
          <button className="aq-primary" disabled={busy}>{pending === 'connect' ? 'Checking…' : 'Connect Monid'}</button>
          <small>The key is stored encrypted on the server. You can also add someone manually without a key.</small>
        </form>
      )}
      {confirm === 'key' && <div className="aq-warn aq-controls">
        <span>Disconnect removes the active key here. Revoke the key in Monid to disable it everywhere.</span>
        <button className="aq-red" onClick={async () => {
          if (await run({ op: 'disconnect' }, 'Disconnected. Your saved people and drafts are still here.')) setResults(undefined);
        }}>Confirm disconnect</button>
        <button onClick={() => setConfirm('')}>Cancel</button>
      </div>}
      <small>Monid receives search filters or the profile URL you choose. Attempts reset at 00:00 UTC. Shared limits may be lower.</small>
      <div className="li-views" role="group" aria-label="LinkedIn views">
        {views.map(item => <button key={item} disabled={busy} aria-pressed={view === item}
          onClick={() => switchView(item)}>{item}{item === 'Saved' && ' (' + state.leads.length + ')'}{item === 'Shortlist' && ' (' + shortlist.length + ')'}</button>)}
      </div>
      {error && <div ref={alert} className="aq-warn" role="alert">{error}</div>}
      {notice && <div role="status" className="li-notice">{notice}</div>}
      {full && <div className="aq-warn">All 80 spaces are in use. Remove a saved person to make room.</div>}

      <div hidden={view !== 'Find people'}>
        <form className="li-box" autoComplete="off" onSubmit={search}>
          <div className="aq-eyebrow">People search</div>
          <div className="li-grid">
            {filters.map(([name, label, example]) =>
              <label key={name}>{label}<input name={name} placeholder={example} maxLength={100} disabled={busy} /></label>)}
          </div>
          <div className="aq-row">
            <small>{!state.connected ? 'Connect Monid to search.' : state.searches >= 30 ? 'Daily search limit reached.' :
              'Enter one or more filters. Each search returns up to 10 people.'}</small>
            <button className="aq-primary" disabled={!state.connected || busy || state.searches >= 30}>
              {pending === 'search' ? 'Searching…' : 'Search LinkedIn'}
            </button>
          </div>
        </form>
        {results && <>
          <div className="aq-title aq-row" role="status">
            {results.length ? <h3>Search results · {results.length}</h3> : <p>No people matched. Try fewer filters.</p>}
            {!!results.length && <button className="aq-link" onClick={() => setResults(undefined)}>Clear results</button>}
          </div>
          {results.map((p, index) => {
            const saved = match(p, state.leads);
            return <div className="aq-row li-result" key={index}>
              <Summary person={p} />
              {saved ? <button disabled={busy} onClick={() => {
                if (saved.id === person?.id || canChangePerson()) { switchView('Saved'); show(saved.id); }
              }}>Open saved</button> : <button disabled={busy || full} onClick={() => savePerson(p)}>Save person</button>}
            </div>;
          })}
        </>}
      </div>

      <div hidden={view !== 'Add manually'}>
        <form className="li-box" autoComplete="off" onSubmit={manual}>
          <div className="aq-eyebrow">Manual entry</div>
          <p>Add a name and either a company or a public profile URL. This uses no Monid calls.</p>
          <fieldset className="aq-fields" disabled={busy || full}>
            <label>Full name<input name="name" required maxLength={120} /></label>
            <label>Company<input name="company" maxLength={160} /></label>
            <label>Job title or headline<input name="headline" maxLength={300} /></label>
            <label>Location<input name="location" maxLength={120} /></label>
            <label>LinkedIn profile URL<input type="url" name="url" maxLength={500} placeholder="https://www.linkedin.com/in/…" /></label>
          </fieldset>
          <button className="aq-primary" disabled={busy || full}>Save person</button>
        </form>
      </div>

      <div hidden={view !== 'Saved' && view !== 'Shortlist'}>
        {view === 'Saved' && people.length > 0 && <ImportReview people={people} busy={busy}
          save={async items => {
            if (panel.current?.querySelector('[data-dirty=true]')) {
              warn('Save or discard your edits before importing.');
              return false;
            }
            const data = await run({ op: 'prepare', items }, 'Private review saved. Check the shortlist and ranked people below.');
            if (data) setSelected(person.id);
            return !!data;
          }} />}
        {view === 'Shortlist' && <div className="li-explain">
          <strong>LinkedIn shortlist</strong>
          <p>Ranked by service fit, founder involvement, evidence of a specific project and feasibility for an outside studio. Interest and budgets are unconfirmed. Open Saved for the full ranking.</p>
        </div>}
        {person ? (
          <div className="aq-split">
            <aside aria-label="Saved people">
              {people.map(p => <button key={p.id} disabled={busy} aria-pressed={p.id === person.id}
                onClick={() => {
                  if (p.id === person.id || canChangePerson()) { switchView(view); show(p.id, view); }
                }}>
                <strong>{p.assessment && '#' + p.assessment.rank + ' · '}{p.name}</strong>
                <small>{p.company || p.headline}</small>
                {p.draft && <span>{p.reviewRequired ? 'Review draft' : p.draft.demo ? 'Draft & interactive demo' : 'Draft saved'}</span>}
              </button>)}
            </aside>
            <div className="li-box" ref={panel}>
              <Summary person={person} />
              <Ranking key={person.id + JSON.stringify(person.assessment)} assessment={person.assessment} busy={busy}
                save={async assessment => {
                  const result = await run({ op: 'assess', ...target, assessment }, 'Assessment saved privately.');
                  if (result) {
                    setSelected(person.id);
                    if (view === 'Shortlist' && (!assessment || assessment.rank > 3)) setView('Saved');
                  }
                  return !!result;
                }} />
              {person.about && <details className="li-bio" key={person.id}><summary>Public profile summary</summary><p>{person.about}</p></details>}
              <div className="aq-row li-actions">
                {person.url && state.connected && <button disabled={busy || state.profiles >= 30}
                  onClick={() => run({ op: 'enrich', ...target, requestId: crypto.randomUUID() }, 'Profile updated. Review the details before using them.')}>
                  {pending === 'enrich' ? 'Reading…' : state.profiles >= 30 ? 'Profile limit reached' : 'Read profile'}
                </button>}
                <button className="aq-link aq-red" disabled={busy} onClick={() => setConfirm('person')}>Remove</button>
              </div>
              {confirm === 'person' && <div className="aq-warn aq-controls">
                <span>Remove {person.name} and their private draft?</span>
                <button className="aq-red" onClick={() => run({ op: 'remove', ...target }, 'Person and draft removed.')}>Confirm removal</button>
                <button onClick={() => setConfirm('')}>Cancel</button>
              </div>}
              <LinkedInProof person={person} busy={busy} save={async draft => !!await run({ op: 'draft', ...target, draft })} />
            </div>
          </div>
        ) : <div className="li-box">
          {view === 'Shortlist' ? <p>Assign ranks 1 to 3 under Saved to shortlist people here.</p> : <>
            <strong>No saved people yet</strong>
            <p>Save a search result or add a person manually to start a proposal and demo.</p>
          </>}
        </div>}
      </div>
    </section>
  );
}
