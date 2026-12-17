'use client';

import { useRef, useState } from 'react';
import type { LinkedInAssessment } from '../../lib/ops/linkedin-types';

type Props = {
  assessment?: LinkedInAssessment;
  busy: boolean;
  save: (value: LinkedInAssessment | null) => Promise<boolean>;
};

export default function Ranking({ assessment, busy, save }: Props) {
  const editor = useRef<HTMLDetailsElement>(null);
  const [dirty, setDirty] = useState(false);
  async function persist(value: LinkedInAssessment | null) {
    if (await save(value)) {
      setDirty(false);
      if (editor.current) editor.current.open = false;
    }
  }
  return <section className="li-ranking" aria-label="Private assessment" data-dirty={dirty}>
    {assessment && <>
      <div className="aq-eyebrow">{assessment.rank <= 3 ? 'LinkedIn shortlist' : 'Research'} · #{assessment.rank}</div>
      <p>{assessment.rationale}</p>
      <div className="li-sources">
        {assessment.sources.map((url, i) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">
          {i + 1} · {new URL(url).hostname.replace(/^www\./, '')} ↗
        </a>)}
      </div>
    </>}
    <details ref={editor}>
      <summary>{assessment ? 'Edit assessment' : 'Rank this person'}</summary>
      <form autoComplete="off" onChange={() => setDirty(true)} onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        void persist({ rank: Number(data.get('rank')), rationale: String(data.get('rationale')),
          sources: String(data.get('sources')).split(/\r?\n/).map(s => s.trim()).filter(Boolean) });
      }}>
        <fieldset disabled={busy}>
          <label>LinkedIn rank<input type="number" required min="1" max="80" name="rank" defaultValue={assessment?.rank} /></label>
          <small>Ranks 1 through 3 appear on the private LinkedIn shortlist. This does not approve a proposal.</small>
          <label>Evidence and uncertainties<textarea name="rationale" required maxLength={700} rows={5} defaultValue={assessment?.rationale} /></label>
          <label>Public sources<textarea name="sources" required maxLength={4100} rows={3} spellCheck={false} defaultValue={assessment?.sources.join('\n')} /></label>
          <small>One to four HTTPS links, one per line. Omit query parameters and fragments.</small>
          <div className="aq-row">
            <button type="submit" disabled={!dirty}>Save assessment</button>
            {assessment && <button type="button" className="aq-link" onClick={() => {
              if (window.confirm('Clear this rank, assessment and sources? The draft will stay saved.')) void persist(null);
            }}>Clear assessment</button>}
          </div>
        </fieldset>
      </form>
    </details>
  </section>;
}
