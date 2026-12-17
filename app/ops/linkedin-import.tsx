'use client';

import { useState } from 'react';
import type { LinkedInLead } from '../../lib/ops/linkedin-types';

type Addition = Pick<LinkedInLead, 'id' | 'version' | 'url' | 'assessment' | 'draft'>;

function preview(text: string, people: LinkedInLead[]): Addition[] {
  const file = JSON.parse(text);
  if (!Array.isArray(file) || file.length < 1 || file.length > 10) throw Error();
  const items = file.map(row => {
    if (!row || Object.keys(row).some(k => !['url', 'name', 'assessment', 'draft'].includes(k))) throw Error();
    const person = people.find(p => p.url && p.url === row.url && p.name === row.name);
    if (!person || (!row.assessment && !row.draft) || (row.draft && (person.draft || !row.draft.demo)) ||
        (row.assessment && (person.assessment || !Number.isInteger(row.assessment.rank)))) throw Error();
    return { id: person.id, version: person.version, url: person.url, assessment: row.assessment, draft: row.draft };
  });
  if (new Set(items.map(item => item.id)).size !== items.length || JSON.stringify(items).length > 59000) throw Error();
  return items;
}

export default function ImportReview({ people, busy, save }: {
  people: LinkedInLead[]; busy: boolean; save: (items: Addition[]) => Promise<boolean>;
}) {
  const [items, setItems] = useState<Addition[]>([]);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  return <details className="li-import">
    <summary>Import private review</summary>
    <p>Choose a JSON array with up to ten saved people. Each entry needs the exact name and LinkedIn URL, plus a new assessment or draft with a demo. Existing sections cannot be replaced.</p>
    <label>Review file
      <input type="file" accept=".json,application/json" disabled={busy || reading} onChange={async e => {
        const file = e.currentTarget.files?.[0];
        e.currentTarget.value = '';
        setItems([]);
        setError('');
        if (!file) return;
        setReading(true);
        try {
          if (file.size > 120000) throw Error();
          setItems(preview(await file.text(), people));
        } catch {
          setError('Check the file format, size, profile matches and existing sections. Nothing was saved.');
        } finally { setReading(false); }
      }} />
    </label>
    {error && <p role="alert">{error}</p>}
    {items.length > 0 && <>
      <p>Preview only. Saving adds all listed sections in one private update.</p>
      <ul>{items.map(item => <li key={item.id}>
        <strong>{people.find(p => p.id === item.id)?.name}</strong>
        {item.assessment && ' · Rank ' + item.assessment.rank}
        {item.draft && ' · Draft and demo'}
      </li>)}</ul>
      <div className="aq-row">
        <button type="button" disabled={busy} onClick={async () => {
          if (await save(items)) setItems([]);
        }}>Save private review</button>
        <button type="button" className="aq-link" disabled={busy} onClick={() => setItems([])}>Cancel preview</button>
      </div>
    </>}
  </details>;
}
