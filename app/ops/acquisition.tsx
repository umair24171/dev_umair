'use client';
import { useState, type FormEvent } from 'react';
import {
  candidate,
  sameProspect,
  segments,
  kinds,
  statusNames,
  businessDay,
  reviewText,
  holdReason,
  nextStep,
  canExport,
  type Campaign,
  type Segment,
  type Candidate,
  type Prospect,
  type ActionData,
} from '../../lib/ops/acquisition';
import './acquisition.css';
import LinkedIn from './linkedin';
import ProposalReview from './proposal-review';

type Page = 'Plan' | 'Prospects' | 'Proposals' | 'LinkedIn' | 'Activity';
type Run = (op: string, data: ActionData) => Promise<boolean>;
type Props = {
  scanPublic?: () => Promise<{ items: unknown[]; status: string[] }>;
  campaign: Campaign;
  run: Run;
  busy?: boolean;
  offline?: boolean;
  openProposals?: boolean;
  openLinkedIn?: boolean;
  showProposal?: (id: string) => void;
  refresh?: () => void;
};
const audiences = Object.keys(segments) as Segment[];
const offers = {
  startup: {
    title: 'A working first release',
    signal: 'A founder has a specific user problem and needs a prototype or MVP.',
    offer: 'Build one complete task with sample data, a human review step and a clear test for launch.',
    proof: 'Inquiry assistant',
    path: 'inquiry-assistant',
  },
  saas: {
    title: 'A reliable AI feature',
    signal: 'A software team needs to ship an AI feature or fix one that fails in use.',
    offer: 'Reproduce the failure, test the fix on real examples and plan for monitoring after release.',
    proof: 'Support assistant',
    path: 'support-assistant',
  },
  agency: {
    title: 'White-label delivery',
    signal: 'An agency has a client brief and needs an AI developer behind the scenes.',
    offer: 'Deliver one integration in agency-owned accounts, with handover notes and optional maintenance.',
    proof: 'Document review',
    path: 'document-processing',
  },
};
function Icon({ name }: { name: Segment | 'lock' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={name === 'lock' ? 15 : 23}
      height={name === 'lock' ? 15 : 23}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {name === 'lock' ? (
        <>
          <rect x="5" y="10" width="14" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3" />
        </>
      ) : name === 'startup' ? (
        <>
          <path d="m5 13 5-5 6 3 5-7m-6 0h6v6M3 4v16h18" />
        </>
      ) : name === 'saas' ? (
        <>
          <rect x="2" y="4" width="20" height="16" rx="3" />
          <path d="M2 9h20M6 6.5h.1M9 6.5h.1M10 12l-2 2.5 2 2.5m4-5 2 2.5-2 2.5" />
        </>
      ) : (
        <>
          <path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5" />
        </>
      )}
    </svg>
  );
}
const stamp = (day: string) =>
  day
    ? new Date(day.slice(0, 10) + 'T12:00Z').toLocaleDateString('en-GB', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Undated';
function Source({ url, label }: { url: string; label: string }) {
  return (
    <a href={url} rel="noreferrer noopener" target="_blank">
      {label} ↗
    </a>
  );
}
function Plan({ campaign, run, busy, offline, show, showProposal }: { show: (seg?: Segment, short?: boolean) => void } & Props) {
  const count = (seg: Segment) => campaign.records.filter((r) => r.segment === seg).length;
  const [agree, setAgree] = useState(false);
  return (
    <>
      <section className="aq-hero">
        <div className="aq-eyebrow">Two-week pilot &nbsp; / &nbsp; Owner review</div>
        <h1>
          Client <i>acquisition.</i>
        </h1>
        <p>Research 15 prospects. Shortlist up to three projects where BuildZn can solve a specific problem.</p>
        <button className="aq-primary" onClick={() => show()}>
          Review prospects <span>→</span>
        </button>
      </section>
      <div className="aq-row aq-title">
        <h2>Who to approach</h2>
        <small>Research goal · 5 per audience</small>
      </div>
      <div className="aq-audiences">
        {audiences.map((seg) => (
          <article key={seg}>
            <div className="aq-row">
              <span className="aq-symbol">
                <Icon name={seg} />
              </span>
              <small>{count(seg)} of 5 researched</small>
            </div>
            <h3>{segments[seg]}</h3>
            <p>{offers[seg].signal}</p>
            <div className="aq-spacer">
              <strong>{offers[seg].title}</strong>
              <p>{offers[seg].offer}</p>
            </div>
            <div className="aq-row">
              <button className="aq-link" onClick={() => show(seg)}>
                View {count(seg)} {count(seg) === 1 ? 'record' : 'records'} →
              </button>
              <Source label={offers[seg].proof} url={'https://www.buildzn.com/work/' + offers[seg].path} />
            </div>
          </article>
        ))}
      </div>
      {campaign.records.some((r) => r.priority) && (
        <section className="aq-picks">
          <div className="aq-row aq-title">
            <h2>First review</h2>
            <button className="aq-link" onClick={() => show(undefined, true)}>
              Open shortlist →
            </button>
          </div>
          {campaign.records
            .filter((r) => r.priority)
            .map((p) => (
              <div key={p.id} className="aq-short">
                <strong>{p.company}</strong>
                <div>
                  <p>{p.offer}</p>
                  {campaign.materials?.[p.id] && showProposal && (
                    <button className="aq-link" onClick={() => showProposal(p.id)}>Open proposal →</button>
                  )}
                </div>
                <span>{nextStep(p, businessDay())}</span>
              </div>
            ))}
        </section>
      )}
      <div className="aq-row aq-title">
        <h2>How the pilot works</h2>
        <small>Every submission stays manual</small>
      </div>
      <section className="aq-track">
        <div>
          <b>Days 1–3</b>
          <strong>Check the request</strong>
          <p>
            Find public project briefs and invitations. Verify the buyer, date, scope, budget, required skills and
            permitted contact route.
          </p>
        </div>
        <div>
          <b>Days 4–5</b>
          <strong>Review up to three</strong>
          <p>
            Choose a small paid milestone. Match one demo to the request. Review exact wording, terms, proof and
            availability before any contact.
          </p>
        </div>
        <div>
          <b>Week 2</b>
          <strong>Learn from replies</strong>
          <p>
            Allow one follow-up after five weekdays only where invited. Stop on a reply or opt-out. Move confirmed
            work to discovery and compare results.
          </p>
        </div>
      </section>
      <div className="aq-consent">
        <div>
          <h3>{campaign.planAt ? 'Plan reviewed' : 'Plan review'}</h3>
          <p>
            Partner pools stay separate from buyer requests. Research-only records cannot be approved. No email,
            bid, application or follow-up is sent here.
          </p>
        </div>
        {campaign.planAt ? (
          <strong>✓ {stamp(campaign.planAt)}</strong>
        ) : (
          <div>
            <label className="aq-check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />I approve this
              plan only{offline ? ' in this preview' : ''}.
            </label>
            <button
              className="aq-primary"
              disabled={busy || !agree}
              onClick={() => run('plan', { confirm: true })}
            >
              Record plan approval
            </button>
          </div>
        )}
      </div>
    </>
  );
}
function Editor({
  initial,
  save,
  cancel,
}: {
  initial?: Prospect;
  save: (c: ActionData) => void;
  cancel: () => void;
}) {
  const follow = !!initial?.first;
  const props = (k: Exclude<keyof Candidate, 'priority'>) => ({
    name: k,
    defaultValue: initial?.[k] || '',
    required: true,
  });
  return (
    <form
      className="aq-editor"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        save({ ...initial, ...Object.fromEntries(data), priority: data.has('priority') });
      }}
    >
      <div className="aq-row">
        <h3>{initial ? 'Edit for review' : 'New prospect'}</h3>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
      {!follow && (
        <>
          <label>
            Organization or project
            <input {...props('company')} maxLength={110} />
          </label>
          <div className="aq-fields">
            <label>
              Audience
              <select {...props('segment')} defaultValue={initial?.segment || 'startup'}>
                {audiences.map((s) => (
                  <option key={s} value={s}>
                    {segments[s]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Opportunity
              <select {...props('kind')} defaultValue={initial?.kind || 'watch'}>
                {Object.entries(kinds).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="aq-check">
            <input type="checkbox" name="priority" defaultChecked={initial?.priority} />
            Include in first review (up to three project requests only)
          </label>
          <label>
            Public request URL
            <input {...props('url')} type="url" placeholder="https://" maxLength={600} />
          </label>
          <div className="aq-fields">
            <label>
              Published, if known
              <input {...props('date')} type="date" required={false} />
            </label>
            <label>
              Deadline, if known
              <input {...props('deadline')} type="date" required={false} />
            </label>
          </div>
          <label>
            Evidence of need
            <textarea {...props('signal')} maxLength={800} />
          </label>
          <label>
            Permitted channel and instructions
            <textarea {...props('channel')} maxLength={400} />
          </label>
          <label>
            BuildZn offer
            <textarea {...props('offer')} maxLength={550} />
          </label>
          <label>
            Missing requirements or risks
            <textarea {...props('caution')} required={false} maxLength={700} />
          </label>
        </>
      )}
      <label>
        Last checked at source
        <input
          {...props('checked')}
          type="date"
          max={businessDay()}
          defaultValue={initial?.checked || businessDay()}
        />
      </label>
      <label>
        {follow ? 'Follow-up' : 'Draft'}
        <textarea name="draft" rows={7} maxLength={2000} defaultValue={initial ? reviewText(initial) : ''} />
      </label>
      <small>
        Use public business details only. Keep unconfirmed terms in square brackets. Saving requires a fresh
        review.
      </small>
      <div>
        <button className="aq-primary">Save for review</button>
      </div>
    </form>
  );
}
function download(p: Prospect) {
  const u = URL.createObjectURL(new Blob([reviewText(p)], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = u;
  a.download = 'BuildZn-draft-' + p.id.slice(0, 8) + '-v' + p.version + '.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}
function Review({ p, campaign, run, offline, busy, showProposal }: { p: Prospect } & Props) {
  const [editing, edit] = useState(false);
  const [agree, agreeTo] = useState(false);
  const today = businessDay();
  const current = reviewText(p);
  const reason = holdReason(p, today, current);
  const active = ['review', 'approved'].includes(p.stage);
  const useDraft = canExport(campaign, p, today);
  const change = (op: string, data: ActionData = {}) => run(op, { id: p.id, version: p.version, ...data });
  const form = (op: string) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    change(op, { ...Object.fromEntries(f), confirm: f.has('confirm'), allowFollow: f.has('allowFollow') });
  };
  if (editing)
    return (
      <Editor
        initial={p}
        cancel={() => edit(false)}
        save={async (item) => {
          if (await change('edit', { item })) edit(false);
        }}
      />
    );
  return (
    <>
      <div className="aq-row">
        <span className="aq-eyebrow">
          {segments[p.segment]} / {kinds[p.kind]}
        </span>
        <span className="aq-chip">{statusNames[p.stage]}</span>
      </div>
      <h2>{p.company}</h2>
      {campaign.materials?.[p.id] && showProposal && (
        <button className="aq-primary" onClick={() => showProposal(p.id)}>View proposal, demo &amp; video</button>
      )}
      <div className="aq-row">
        <Source url={p.url} label="Read original" />
        <small>
          {p.date ? 'Posted ' + stamp(p.date) : 'Publication date unknown'} · Checked {stamp(p.checked)}
        </small>
      </div>
      {p.deadline && <p className="aq-warn">Deadline · {stamp(p.deadline)}</p>}
      <h4>What they need</h4>
      <p>{p.signal}</p>
      <h4>Proposed first step</h4>
      <p>{p.offer}</p>
      <h4>Contact route</h4>
      <p>{p.channel}</p>
      {p.caution && (
        <div className="aq-warn">
          <strong>Check before proceeding</strong>
          <p>{p.caution}</p>
        </div>
      )}
      <section className="aq-note">
        <div className="aq-row">
          <strong>{p.first ? 'Original message' : 'First draft'}</strong>
          {active && (
            <button className="aq-link" onClick={() => edit(true)}>
              Edit {p.first ? 'follow-up' : 'details & draft'}
            </button>
          )}
        </div>
        <p>{p.draft || 'Research first. Add a draft only if a request is verified.'}</p>
        {p.follow && (
          <>
            <h4>Follow-up draft</h4>
            <p>{p.follow}</p>
          </>
        )}
      </section>
      {active && (
        <>
          {reason && <p className="aq-warn">{reason}</p>}
          {!campaign.planAt && <p>Review and approve the plan first. Every draft requires separate approval.</p>}
          {campaign.planAt && !reason && p.stage === 'review' && (
            <>
              <label className="aq-check">
                <input type="checkbox" checked={agree} onChange={(e) => agreeTo(e.target.checked)} />I verified
                this exact message, recipient, channel, eligibility, required proof, terms and contact preferences.
              </label>
              <button
                className="aq-primary"
                disabled={!agree || busy}
                onClick={() => change('approve', { confirm: agree, reviewedText: current })}
              >
                Approve this draft only
              </button>
            </>
          )}
          {useDraft && (
            <>
              <button
                className="aq-primary"
                onClick={() => {
                  if (canExport(campaign, p, businessDay())) download(p);
                }}
              >
                Download approved text
              </button>
              <details>
                <summary>Log a submission made elsewhere</summary>
                <form onSubmit={form('record')}>
                  <label>
                    Actual date in Karachi
                    <input required name="when" type="date" defaultValue={today} max={today} />
                  </label>
                  {!p.first && p.kind === 'brief' && (
                    <label className="aq-check">
                      <input type="checkbox" name="allowFollow" />
                      The channel allows one follow-up after five weekdays.
                    </label>
                  )}
                  <label className="aq-check">
                    <input type="checkbox" required name="confirm" />I already submitted this version manually.
                  </label>
                  <button>Log submission</button>
                </form>
              </details>
            </>
          )}
        </>
      )}
      {p.first && (
        <p>
          First submission · {stamp(p.first)}
          {p.second ? ' / Follow-up · ' + stamp(p.second) : ''}
        </p>
      )}
      {p.stage === 'waiting' && (
        <p>{p.due ? 'Optional follow-up review · ' + stamp(p.due) : 'No follow-up scheduled.'}</p>
      )}
      {p.first && (p.stage === 'waiting' || active) && (
        <details>
          <summary>Record a reply</summary>
          <form onSubmit={form('reply')}>
            <label>
              Summary without private details
              <textarea name="note" maxLength={600} required />
            </label>
            <label className="aq-check">
              <input name="confirm" type="checkbox" required />A reply came in. Stop reminders.
            </label>
            <button>Save reply</button>
          </form>
        </details>
      )}
      {p.stage === 'waiting' && p.due && p.due <= today && (
        <form onSubmit={form('follow')}>
          <label>
            One optional follow-up
            <textarea
              name="body"
              required
              maxLength={1600}
              defaultValue={
                'Is this project still open? I can outline a first test for [specific issue]. If the timing has changed, I’ll leave it here.\n\nUmair · BuildZn'
              }
            />
          </label>
          <button>Prepare for review</button>
        </form>
      )}
      {p.reply && (
        <>
          <h4>Reply</h4>
          <p>{p.reply}</p>
        </>
      )}
      {p.stage === 'replied' && (
        <form onSubmit={form('qualify')}>
          {!offline && (
            <>
              <label>
                Buyer’s supplied name
                <input name="name" required maxLength={120} />
              </label>
              <label>
                Buyer’s supplied email
                <input name="email" required type="email" />
              </label>
            </>
          )}
          <label className="aq-check">
            <input name="confirm" type="checkbox" required />
            Buyer interest, a concrete problem and a next step are confirmed.
          </label>
          <button className="aq-primary">
            {offline ? 'Mark for discovery locally' : 'Create discovery in Pipeline'}
          </button>
        </form>
      )}
      {p.stage === 'qualified' && (
        <p>
          {p.leadId ? 'Continue in Pipeline.' : 'Ready for a discovery conversation. This preview is local only.'}{' '}
          Confirm ownership, sample inputs, budget and timing before proposing terms.
        </p>
      )}
      <details>
        <summary>History · {p.log.length}</summary>
        {p.log
          .slice()
          .reverse()
          .map((l, i) => (
            <p key={i}>
              <small>
                {stamp(l.at)} · {l.action}
              </small>
            </p>
          ))}
      </details>
      {p.stage !== 'blocked' && !p.leadId && (
        <div className="aq-controls">
          {p.stage !== 'closed' && (
            <button
              onClick={() => {
                if (confirm('Close this record and cancel reminders?')) change('close');
              }}
            >
              Close opportunity
            </button>
          )}
          <button
            className="aq-red"
            onClick={() => {
              if (confirm('Block this organization and revoke approvals in this list?')) change('block');
            }}
          >
            Do not contact
          </button>
        </div>
      )}
    </>
  );
}
function Metrics({ campaign, show }: { campaign: Campaign; show: () => void }) {
  const rows = campaign.records,
    today = businessDay();
  const due = rows.filter((r) => r.due && r.due <= today);
  return (
    <>
      <div className="aq-row aq-title">
        <h2>Recorded activity</h2>
        <button onClick={() => show()}>View prospects →</button>
      </div>
      <p>Only manual entries count. An approval alone never counts as a submission. All dates use Karachi time.</p>
      <div className="aq-audiences">
        {audiences.map((s) => {
          const arr = rows.filter((r) => r.segment === s);
          return (
            <article key={s}>
              <h3>{segments[s]}</h3>
              {Object.entries({
                'Project requests': arr.filter((r) => r.kind === 'brief'),
                'Partner invitations': arr.filter((r) => r.kind === 'partner'),
                'Research only': arr.filter((r) => r.kind === 'watch'),
                'Project submissions': arr.filter((r) => r.first && r.kind === 'brief'),
                'Partner applications': arr.filter((r) => r.first && r.kind === 'partner'),
                'Follow-ups logged': arr.filter((r) => r.second),
                'Replies recorded': arr.filter((r) => r.reply),
                'Moved to discovery': arr.filter((r) => r.stage === 'qualified' || r.leadId),
                'Do not contact': arr.filter((r) => r.stage === 'blocked'),
              }).map(([label, set]) => (
                <div className="aq-row aq-stat" key={label}>
                  <span>{label}</span>
                  <strong>{set.length}</strong>
                </div>
              ))}
            </article>
          );
        })}
      </div>
      <h3>Follow-ups due · {due.length}</h3>
      {due.length === 0 && (
        <p>No reminders due. Follow-ups require an eligible project, permission and a separate review.</p>
      )}
      {due.map((r) => (
        <p key={r.id}>
          {r.company} · {stamp(r.due!)}
        </p>
      ))}
    </>
  );
}
export default function Acquisition(props: Props) {
  const { campaign, offline, busy, refresh, run, scanPublic } = props;
  const [pending, setPending] = useState<Candidate[]>([]),
    [scanning, setScanning] = useState(false),
    [feedInfo, info] = useState('');
  function preview(list: unknown[], status = '') {
    const clean: Candidate[] = [];
    if (list.length > 15) throw Error('Review no more than 15 records per import.');
    for (const value of list) {
      const item = candidate(value, businessDay());
      if (!rows.some((r) => sameProspect(item, r)) && !clean.some((r) => sameProspect(item, r))) clean.push(item);
    }
    setPending(clean);
    fail('');
    info(
      [status, clean.length + ' new records. ' + (list.length - clean.length) + ' duplicates skipped.']
        .filter(Boolean)
        .join(' · '),
    );
  }
  async function findProjects() {
    if (!scanPublic) return;
    setScanning(true);
    fail('');
    info('');
    setPending([]);
    try {
      const batch = await scanPublic();
      preview(batch.items, batch.status.join(' / '));
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Scan unavailable. Try again later.');
    } finally {
      setScanning(false);
    }
  }
  const [proposalId, setProposalId] = useState('');
  const [page, setPage] = useState<Page>(props.openLinkedIn && !offline ? 'LinkedIn' : props.openProposals && !offline ? 'Proposals' : 'Plan'),
    [segment, seg] = useState(''),
    [kind, setKind] = useState(''),
    [chosen, choose] = useState(''),
    [adding, add] = useState(false),
    [query, search] = useState(''),
    [error, fail] = useState('');
  const rows = campaign.records;
  const today = businessDay();
  const visible = rows.filter(
    (p) =>
      (!segment || p.segment === segment) &&
      (!kind ||
        (kind === 'short' && p.priority) ||
        p.kind === kind ||
        p.stage === kind ||
        (kind === 'due' && p.due && p.due <= today)) &&
      (p.company + ' ' + p.offer + ' ' + p.signal).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const selected = visible.find((p) => p.id === chosen) || visible[0];
  function changePage(where: Page, s?: Segment) {
    setPage(where);
    seg(s || '');
    search('');
    setKind('');
    add(false);
    choose('');
    fail('');
    window.scrollTo(0, 0);
  }
  const show = (s?: Segment, short = false) => {
    changePage('Prospects', s);
    if (short) setKind('short');
  };
  const proposalCount = rows.filter(p => campaign.materials?.[p.id]).length;
  const pages: Page[] = offline ? ['Plan', 'Prospects', 'Activity'] : ['Plan', 'Prospects', 'LinkedIn', 'Proposals', 'Activity'];
  function showProposal(id: string) {
    setProposalId(id);
    changePage('Proposals');
  }
  function focusDetail() {
    requestAnimationFrame(() => {
      const panel = document.querySelector('.bz-acq .aq-detail');
      if (panel && panel.getBoundingClientRect().top > window.innerHeight / 2)
        panel.scrollIntoView({ block: 'start' });
    });
  }
  async function load(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setPending([]);
    info('');
    try {
      if (file.size > 58000) throw Error('Import a smaller batch, under 58 KB.');
      const list: unknown = JSON.parse(await file.text());
      if (!Array.isArray(list)) throw Error('Expected a JSON array.');
      preview(list);
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Check the JSON file.');
    }
  }
  return (
    <div className="bz-acq">
      <div className="aq-header">
        <div className="aq-logo">
          <span />
          BuildZn
        </div>
        <nav className={offline ? undefined : 'aq-nav-live'} aria-label="Acquisition views">
          {pages.map((t) => (
            <button key={t} aria-current={page === t ? 'page' : undefined} onClick={() => changePage(t)}>
              {t}
              {t === 'Prospects' && <b>{rows.length}</b>}
              {t === 'Proposals' && proposalCount > 0 && <b>{proposalCount}</b>}
            </button>
          ))}
        </nav>
        <span className="aq-lock">
          <Icon name="lock" />
          {offline ? 'Local preview' : 'Private'} · No sending
        </span>
      </div>
      <div className="aq-body">
        {page === 'Plan' && <Plan {...props} show={show} showProposal={showProposal} />}
        {page === 'LinkedIn' && !offline && <LinkedIn />}
        {page === 'Proposals' && !offline && (
          <ProposalReview campaign={campaign} selectedId={proposalId} select={setProposalId} openProspect={id => {
            changePage('Prospects');
            choose(id);
            focusDetail();
          }} />
        )}
        {page === 'Activity' && <Metrics campaign={campaign} show={show} />}
        {page === 'Prospects' && (
          <>
            <div className="aq-row aq-title">
              <h2>
                Prospects <i>for review.</i>
              </h2>
              <div className="aq-controls">
                {refresh && <button onClick={refresh}>Refresh</button>}
                {scanPublic && (
                  <button disabled={scanning || busy} onClick={findProjects}>
                    {scanning ? 'Reading public listings…' : 'Scan public requests'}
                  </button>
                )}
                <label className="aq-file">
                  Import JSON
                  <input
                    aria-label="Import JSON"
                    type="file"
                    accept=".json,application/json"
                    disabled={busy}
                    onChange={(e) => load(e.currentTarget)}
                  />
                </label>
                <button
                  className="aq-primary"
                  onClick={() => {
                    add(true);
                    focusDetail();
                  }}
                >
                  + Add prospect
                </button>
              </div>
            </div>
            {feedInfo && (
              <div className="aq-note">
                <div className="aq-row">
                  <strong>{feedInfo}</strong>
                  <button
                    onClick={() => {
                      info('');
                      setPending([]);
                    }}
                  >
                    Dismiss
                  </button>
                </div>
                {pending.length > 0 && (
                  <>
                    <p>Check for cross-posts and remove repeats. Title matches remain research only.</p>
                    {pending.map((p) => (
                      <div key={p.url} className="aq-row aq-stat">
                        <Source label={p.company} url={p.url} />
                        <button className="aq-link" onClick={() => setPending(pending.filter((x) => x !== p))}>
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      className="aq-primary"
                      disabled={busy}
                      onClick={async () => {
                        if (await run('add', { items: pending })) {
                          setPending([]);
                          info('');
                          show();
                        }
                      }}
                    >
                      Add {pending.length} to review
                    </button>
                  </>
                )}
              </div>
            )}
            {error && (
              <p className="aq-warn" role="alert">
                {error}
              </p>
            )}
            <p>
              {rows.filter((r) => r.kind === 'brief').length} project requests ·{' '}
              {rows.filter((r) => r.kind === 'partner').length} partner invitations ·{' '}
              {rows.filter((r) => r.kind === 'watch').length} research only. Check the original source before
              acting.
            </p>
            <div className="aq-filter">
              <input
                type="search"
                value={query}
                placeholder="Search projects and offers"
                aria-label="Search prospects"
                onChange={(e) => search(e.target.value)}
              />
              <select aria-label="Audience filter" value={segment} onChange={(e) => seg(e.target.value)}>
                <option value="">All audiences</option>
                {audiences.map((s) => (
                  <option key={s} value={s}>
                    {segments[s]}
                  </option>
                ))}
              </select>
              <select aria-label="Opportunity filter" value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="">All records</option>
                {Object.entries({ short: 'First review', ...kinds, ...statusNames, due: 'Follow-up due' }).map(
                  ([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div className="aq-split">
              <aside aria-label="Matching prospects">
                <small>{visible.length} matching records</small>
                {visible.map((p) => (
                  <button
                    key={p.id}
                    aria-pressed={!adding && p.id === selected?.id}
                    onClick={() => {
                      choose(p.id);
                      add(false);
                      focusDetail();
                    }}
                  >
                    <small>
                      {segments[p.segment]} · {kinds[p.kind]}
                    </small>
                    <strong>{p.company}</strong>
                    <span>
                      {p.priority ? '★ First review · ' : ''}
                      {nextStep(p, today)}
                    </span>
                  </button>
                ))}
                {!visible.length && <p>Try another filter or add a public request.</p>}
              </aside>
              <fieldset className="aq-detail" disabled={busy}>
                {adding ? (
                  <Editor
                    cancel={() => add(false)}
                    save={async (item) => {
                      if (await run('add', { items: [item] })) {
                        show();
                        search(String(item.company));
                      }
                    }}
                  />
                ) : selected ? (
                  <Review key={selected.id + '-' + selected.version} {...props} p={selected} showProposal={showProposal} />
                ) : (
                  <h3>No selection</h3>
                )}
              </fieldset>
            </div>
          </>
        )}
        <footer className="aq-row">
          <span>BuildZn / Client acquisition</span>
          <span>{offline ? 'Local storage · Public business details only' : 'Owner access · Manual review'}</span>
        </footer>
      </div>
    </div>
  );
}
