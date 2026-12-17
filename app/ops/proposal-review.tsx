'use client';

import { useEffect, useState } from 'react';
import type { Campaign, MaterialMeta, MaterialPack, Prospect } from '@/lib/ops/acquisition';
import './proposal-review.css';

const views = ['Proposal', 'Demo', 'Video', 'Message'] as const;
type View = typeof views[number];
type Preview = { pages: string[]; pdf: string; video: string; demo: string };
type Props = {
  campaign: Campaign;
  selectedId: string;
  select: (id: string) => void;
  openProspect: (id: string) => void;
};

function bytes(encoded: string) {
  const data = atob(encoded);
  const result = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) result[i] = data.charCodeAt(i);
  return result;
}

function ViewIcon({ name }: { name: View }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {name === 'Proposal' ? <path d="M5 3h9l5 5v13H5z M13 3v6h6M9 13h6M9 17h4"/> :
        name === 'Demo' ? <path d="M20 11V4H3v14h7 M12 11l9 4-4 1-1 5z M3 8h17"/> :
        name === 'Video' ? <><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/></> :
        <path d="M4 4h16v13H9l-5 4z M8 9h8M8 13h5"/>}
    </svg>
  );
}

function FileViewer({ media, view, title }: { media: Preview; view: View; title: string }) {
  const [zoom, setZoom] = useState(false);
  if (view === 'Demo') {
    return <iframe className="aq-demo" title={title + ' interactive demo'} sandbox="allow-scripts"
      referrerPolicy="no-referrer" srcDoc={media.demo} />;
  }
  if (view === 'Video') {
    return (
      <div className="aq-film">
        <video aria-label={title + ' walkthrough'} controls playsInline muted preload="metadata" src={media.video} />
        <small>Silent walkthrough with on-screen explanations. Use the player controls to pause or expand.</small>
      </div>
    );
  }
  return (
    <>
      <div className="aq-row aq-doc-tools">
        <button aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? 'Fit width' : 'Zoom in'}</button>
        <a download={title + '.pdf'} href={media.pdf}>Save draft PDF ↓</a>
      </div>
      <div className={'aq-sheets' + (zoom ? ' aq-zoomed' : '')} tabIndex={zoom ? 0 : undefined}
        role="region" aria-label="Proposal pages">
        {media.pages.map((src, i) => (
          <figure key={src}>
            <figcaption>{i === 0 ? 'Scope and estimate' : 'Technical demonstration'} · {i + 1} of 2</figcaption>
            {/* Private blobs must stay out of shared image optimization and caching. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={title + (i ? ' demonstration results' : ' proposed scope and estimates')} />
          </figure>
        ))}
      </div>
    </>
  );
}

function Reader({ meta, prospect, view, openProspect }: {
  meta: MaterialMeta; prospect: Prospect; view: View; openProspect: Props['openProspect'];
}) {
  const [media, setMedia] = useState<Preview>();
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    function file(data: string, type: string) {
      const url = URL.createObjectURL(new Blob([bytes(data)], { type }));
      urls.push(url);
      return url;
    }
    async function load() {
      const res = await fetch('/api/ops/materials?id=' + encodeURIComponent(meta.id), {
        signal: controller.signal, cache: 'no-store', credentials: 'same-origin', redirect: 'error',
      });
      if (res.status === 401) {
        setProblem('Your session has expired. Reload the workspace to sign in again.');
        return;
      }
      if (!res.ok) throw Error();
      const pack: MaterialPack = await res.json();
      if (controller.signal.aborted) return;
      if (pack.id !== meta.id || pack.version !== meta.version || pack.pages.length !== 2) throw Error();
      setMedia({
        pages: pack.pages.map(page => file(page, 'image/webp')),
        pdf: file(pack.pdf, 'application/pdf'),
        video: file(pack.video, 'video/mp4'),
        demo: new TextDecoder().decode(bytes(pack.demo)),
      });
    }
    load().catch(() => {
      if (!controller.signal.aborted) setProblem('Could not load the private files. Check your connection and retry.');
    });
    return () => {
      controller.abort();
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [meta.id, meta.version, attempt]);

  return (
    <div className="aq-review-panel">
      <div className="aq-row aq-review-heading">
        <h3>{prospect.company}</h3>
        <button className="aq-link" onClick={() => openProspect(prospect.id)}>View prospect →</button>
      </div>
      {prospect.version !== meta.version && (
        <p className="aq-warn" role="status">The files were prepared for version {meta.version}. The prospect has since changed. Recheck the scope and message together.</p>
      )}
      {view === 'Message' ? (
        <div className="aq-message">
          <div className="aq-eyebrow">Initial message · {meta.language}</div>
          <p>{prospect.draft}</p>
          <h4>Before contacting anyone</h4>
          <p>{prospect.caution}</p>
          <h4>Channel</h4>
          <p>{prospect.channel}</p>
        </div>
      ) : (
        <>
          <p className="aq-proof-note">{view === 'Proposal' ? prospect.offer : meta.summary}</p>
          {problem ? (
            <div className="aq-warn" role="alert">{problem}{' '}
              <button onClick={() => { setProblem(''); setAttempt(n => n + 1); }}>Retry</button>
            </div>
          ) : !media ? (
            <div role="status" className="aq-media-loading">Loading private files…</div>
          ) : <FileViewer key={view} media={media} view={view} title={meta.title} />}
        </>
      )}
    </div>
  );
}

export default function ProposalReview({ campaign, selectedId, select, openProspect }: Props) {
  const [view, setView] = useState<View>('Proposal');
  const choices = campaign.records.flatMap(prospect => {
    const meta = campaign.materials?.[prospect.id];
    return meta ? [{ prospect, meta }] : [];
  });
  const current = choices.find(c => c.prospect.id === selectedId) || choices[0];
  return (
    <section className="aq-review">
      <div className="aq-row">
        <h2>Proposals <i>for review.</i></h2>
        <small>Estimates only · Viewing never grants approval</small>
      </div>
      {!current ? <p>No proposals have been attached yet.</p> : (
        <>
          <div className="aq-choices" role="group" aria-label="Choose a proposal">
            {choices.map(({ meta, prospect }, i) => (
              <button key={meta.id} aria-pressed={meta.id === current.meta.id} onClick={() => select(meta.id)}>
                <span>{String(i + 1).padStart(2, '0')} · {prospect.company}</span>
                <strong>{meta.title}</strong>
                <span>{meta.price} · {meta.days} business days · {meta.language}</span>
              </button>
            ))}
          </div>
          <div className="aq-formats" role="group" aria-label="Review format">
            {views.map(name => (
              <button key={name} aria-pressed={view === name} onClick={() => setView(name)}>
                <ViewIcon name={name} />{name}
              </button>
            ))}
          </div>
          <Reader key={current.meta.id} {...current} view={view} openProspect={openProspect} />
        </>
      )}
    </section>
  );
}
