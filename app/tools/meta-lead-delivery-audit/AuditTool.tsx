'use client';

import { useRef, useState } from 'react';
import { audit, parseFile, reportCsv, type Input, type Row } from './audit';
import { sampleFiles } from './sample';
import styles from './audit.module.css';

const actions: Record<Row['status'], string> = {
  Missing: 'Check the queue and export filters before retrying.',
  Repeated: 'Check for a retry or a duplicated export.',
  Late: 'Inspect the wait between submission and receipt.',
  'Source repeat': 'Review duplicate IDs in the Meta export first.',
  'Destination only': 'Check the form, time window and source export.',
  'Check time': 'Verify both timestamps and time zones.',
  Matched: 'One event appears on each side.',
};
const colors: Record<Row['status'], string> = {
  Missing: '#c23e33', Repeated: '#bb6a00', Late: '#8652c6', Matched: '#1547ed',
  'Source repeat': '#8652c6', 'Destination only': '#40516e', 'Check time': '#976006',
};

type Result = ReturnType<typeof audit>;
const [exampleSource, exampleTarget] = sampleFiles();
const example = audit({ file: parseFile(exampleSource), id: 0, time: 1 }, { file: parseFile(exampleTarget), id: 0, time: 1 }, 15);

function download(data: string, filename: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

function Arrow({ up = false }: { up?: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.65" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={up ? 'M10 13V2m-4 4 4-4 4 4' : 'M10 2v11m-4-4 4 4 4-4'}/><path d="M3 13v4h14v-4"/>
  </svg>;
}

function Summary({ editing }: { editing: boolean }) {
  return <aside className={styles.summary} aria-label="Fictional sample overview">
    <div className={styles.topline}><span>Fictional sample</span><span>14 Dec 2026 · UTC</span></div>
    <div className={styles.details}>
      <div>
        <p className={styles.fraction}><strong>98</strong> / 100</p>
        <p className={styles.found}>lead IDs found in the CRM</p>
        <ul className={styles.key}>
          {(['Matched', 'Missing', 'Repeated', 'Late'] as const).map(status =>
            <li key={status}><i style={{backgroundColor: colors[status]}}/>
              {status === 'Matched' ? 'On time, once' : status}
              <b>{example.rows.filter(r => r.status === status).length}</b>
            </li>)}
        </ul>
      </div>
      <div aria-hidden="true" className={styles.matrix}>{example.rows.map(row =>
        <i key={row.id} style={{backgroundColor: colors[row.status]}}/>)}</div>
    </div>
    <div className={styles.topline}>
      <a href="#report">{editing ? 'Go to my audit' : 'Review 4 flagged IDs'} <span aria-hidden="true">↓</span></a>
      <a href="/samples/meta-lead-delivery-audit.pdf" download><Arrow/> Sample PDF</a>
    </div>
  </aside>;
}

function Report({ result, sample, limit }: {result: Result; sample: boolean; limit: number | null}) {
  const [all, setAll] = useState(false);
  const [page, setPage] = useState(0);
  const exceptions = result.rows.filter(r => r.status !== 'Matched');
  const entries = all ? result.rows : exceptions;
  const source = result.rows.filter(r => r.source > 0);
  const found = source.filter(r => r.destination > 0).length;
  const pages = Math.ceil(entries.length / 10);
  const times = limit !== null;
  return <>
    <p className={styles.forPrint}>BuildZn · Meta Lead Delivery Audit</p>
    <div className={styles.reportHead}>
      <div>
        <p className={styles.overline}>{sample ? 'Fictional sample · Winter consultations' : 'Your report'}</p>
        <h2>{exceptions.length ? exceptions.length + (exceptions.length === 1 ? ' ID needs review' : ' IDs need review') : 'Every ID matched once'}</h2>
      </div>
      <div className={styles.buttons}>
        {!sample && <button type="button" className="text-link" onClick={() => window.print()}>Print this view</button>}
        <button type="button" className="btn secondary" onClick={() => download(reportCsv(result.rows), sample ? 'meta-audit-sample.csv' : 'meta-lead-audit.csv')}>
          <Arrow/> Download full CSV
        </button>
      </div>
    </div>
    <p className={styles.totals}>{result.sourceCount.toLocaleString('en-US')} Meta rows · {result.destinationCount.toLocaleString('en-US')} destination rows · {found} of {source.length} unique Meta IDs found · {times ? 'Late after ' + limit + (limit === 1 ? ' minute' : ' minutes') : 'Timing not checked'}</p>
    {!sample && <ul className={styles.breakdown}>
      {(Object.keys(actions) as Row['status'][]).map(status => {
        const count = result.rows.filter(row => row.status === status).length;
        return count > 0 && <li className={styles.finding} key={status}><i style={{ backgroundColor: colors[status] }}/>{status} · {count}</li>;
      })}
    </ul>}
    <p className={styles.forPrint}>{all ? 'All IDs' : 'Flagged IDs'} · Page {page + 1} of {pages || 1} · {entries.length} IDs in this view</p>
    <div className={styles.filters}>
      <button type="button" aria-pressed={!all} onClick={() => {setPage(0); setAll(false);}}>Flagged ({exceptions.length})</button>
      <button type="button" aria-pressed={all} onClick={() => {setPage(0); setAll(true);}}>All IDs ({result.rows.length})</button>
    </div>
    {entries.length === 0 ? <p className={styles.clean}>No exceptions found. This check can’t verify the lead details or a follow-up.</p> :
      <table className={styles.table} aria-label={all ? 'All lead IDs' : 'Flagged lead IDs'}>
        <thead><tr><th scope="col">Lead ID</th><th scope="col">Finding</th><th scope="col">Meta / log</th><th scope="col">Delay</th><th scope="col">What to check</th></tr></thead>
        <tbody>{entries.slice(page*10, page*10+10).map(row =>
          <tr key={row.id}>
            <th scope="row">{row.id}</th>
            <td><span className={styles.finding}><i style={{backgroundColor: colors[row.status]}}/>{row.status}</span></td>
            <td><span>Meta / log </span>{row.source} / {row.destination}</td>
            <td><span>Delay </span>{row.delay === null ? '—' : row.delay > 0 && row.delay < 0.1 ? '<0.1 min' : Number(row.delay.toFixed(2)) + ' min'}</td>
            <td>{actions[row.status]}</td>
          </tr>)}</tbody>
      </table>}
    {pages > 1 && <div className={styles.pages}>
      <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
      <span role="status">{page + 1} of {pages}</span>
      <button type="button" disabled={page + 1 === pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>}
    <p className={styles.hint}>{sample && 'Two absent IDs are offset by two extra rows for ML-0042. '}Check the underlying logs before replaying any lead. Import CSV IDs as text to preserve long numbers and leading zeros.</p>
  </>;
}

function pickColumns(file: Input['file'], dest: boolean): Input {
  const fields = file.headers.map(h => h.toLowerCase().replace(/[\s-]+/g, '_'));
  const id = ['lead_id', 'leadgen_id', 'meta_lead_id', 'facebook_lead_id', 'submission_id', ...(dest ? [] : ['id'])]
    .map(key => fields.indexOf(key)).find(i => i >= 0) ?? -1;
  const time = fields.findIndex(h => (dest ? ['received_at', 'received_time', 'delivered_at'] : ['created_time', 'created_at', 'submitted_at']).includes(h));
  return {file, id, time};
}

function FilePicker({ dest, input, change }: { dest: boolean; input: Input | null; change: (input: Input | null) => void }) {
  const [message, setMessage] = useState('');
  const version = useRef(0);
  const label = dest ? 'Destination log' : 'Meta leads';
  async function read(file?: File) {
    const id = ++version.current;
    change(null);
    if (!file) { setMessage(''); return; }
    setMessage('Reading file…');
    try {
      if (file.size > 5 * 1024 * 1024) throw Error('Choose a file under 5 MB.');
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (version.current !== id) return;
      const encoding = bytes[0] === 255 && bytes[1] === 254 ? 'utf-16le' : bytes[0] === 254 && bytes[1] === 255 ? 'utf-16be' : 'utf-8';
      let raw: string;
      try { raw = new TextDecoder(encoding, {fatal: true}).decode(bytes); }
      catch { throw Error('Save the file as UTF-8 CSV and try again.'); }
      const data = parseFile(raw);
      if (!dest && !data.rows.length) throw Error('Add at least one Meta lead below the header.');
      change(pickColumns(data, dest));
      setMessage('');
    } catch (error) {
      if (version.current === id) setMessage(error instanceof Error ? error.message : 'Check the file format.');
    }
  }
  return <div className={styles.picker}>
    <label>{label}<input type="file" accept=".csv,.tsv,.txt" onChange={e => read(e.target.files?.[0])}/></label>
    {message && <p role="alert">{message}</p>}
    {input && <>
      <p role="status">{input.file.rows.length} data {input.file.rows.length === 1 ? 'row' : 'rows'}</p>
      {(['id','time'] as const).map(key => <label key={key}>
        {key === 'id' ? 'Lead ID column' : dest ? 'Arrival time' : 'Submission time'}
        <select aria-label={label + (key === 'id' ? ' ID column' : ' time column')} value={input[key]} onChange={e => change({...input, [key]: Number(e.target.value)})}>
          <option value={-1}>{key === 'id' ? 'Select a column' : 'Skip timing'}</option>
          {input.file.headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
        </select>
      </label>)}
    </>}
    <button type="button" className="text-link" onClick={() => download(dest ? exampleTarget : exampleSource, dest ? 'sample-log.csv' : 'sample-meta.csv')}><Arrow/> Download {dest ? 'log' : 'Meta'} example</button>
  </div>;
}

function Compare({ show }: {show: (result: Result | null, limit: number | null) => void}) {
  const [source, setSource] = useState<Input | null>(null);
  const [dest, setDest] = useState<Input | null>(null);
  const [minutes, setMinutes] = useState('15');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const time = source && dest && source.time >= 0 && dest.time >= 0;
  function invalidate() { show(null, null); setError(''); }
  function run() {
    try {
      if (!source || !dest) throw Error('Choose a Meta export and a destination log first.');
      if (source.id < 0 || dest.id < 0) throw Error('Select the original Meta lead ID in both files.');
      if ((source.time < 0) !== (dest.time < 0)) throw Error('Select times in both files or choose “Skip timing” in both.');
      if (time && (!Number.isInteger(Number(minutes)) || Number(minutes) < 1 || Number(minutes) > 10080)) throw Error('Choose a whole number of minutes between 1 and 10,080.');
      if (!dest.file.rows.length && !confirmed) throw Error('Confirm that the destination log has no events.');
      show(audit(source, dest, time ? Number(minutes) : 15), time ? Number(minutes) : null);
    } catch(e) { setError(e instanceof Error ? e.message : 'Review both files.'); }
  }
  return <>
    <h2>Compare your files</h2>
    <p>Use one form and the same time window. Keep only the original Meta lead ID and optional timestamps. Remove names, emails, phone numbers and other personal details first.</p>
    <p className={styles.hint}>CSV or TSV with column headers · Up to 10,000 rows and 5 MB per file · No uploads</p>
    <div className={styles.inputs}>
      <FilePicker dest={false} input={source} change={data => {invalidate();setSource(data);setConfirmed(false);}}/>
      <FilePicker dest input={dest} change={data => {invalidate();setDest(data);setConfirmed(false);}}/>
    </div>
    <p className={styles.hint}>Match IDs exactly, including any prefix. Use timestamps with a time zone, such as 2026-12-14T09:00:00Z, or skip timing on both sides.</p>
    {time && <label className={styles.minutes}>Flag delays over <input type="number" min="1" max="10080" value={minutes} onChange={e => {invalidate();setMinutes(e.target.value);}}/> minutes</label>}
    {dest?.file.rows.length === 0 && <label className={styles.confirm}><input type="checkbox" checked={confirmed} onChange={e => {invalidate();setConfirmed(e.target.checked);}}/> I checked the export and confirmed zero destination events.</label>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    <button type="button" className="btn" onClick={run}>Run audit <span aria-hidden="true">↓</span></button>
  </>;
}

export default function AuditTool() {
  const [editing, setEditing] = useState(false);
  const [report, setReport] = useState<{result: Result; limit: number | null} | null>(null);
  const workspace = useRef<HTMLElement>(null);
  const resultArea = useRef<HTMLDivElement>(null);
  function focus(el: HTMLElement | null) {
    el?.focus({preventScroll:true});
    el?.scrollIntoView({block:'start',behavior:'instant'});
  }
  function toggle() {
    setReport(null);
    setEditing(!editing);
    requestAnimationFrame(() => focus(workspace.current));
  }
  return <>
    <header className={styles.hero}>
      <div>
        <p className={styles.overline}>Free browser tool</p>
        <h1>Meta Lead <br/>Delivery <em>Audit</em></h1>
        <p className={styles.lead}>See which Meta Instant Form leads reached your CRM or Google Sheet, which arrived late and which are missing.</p>
        <div className={styles.buttons}>
          <button type="button" className="btn" onClick={() => editing ? focus(workspace.current) : toggle()}><Arrow up/> Check my files</button>
          <a href="#investigation" className="text-link">$99 investigation <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      <Summary editing={editing}/>
    </header>
    <section id="report" className={styles.workspace} ref={workspace} tabIndex={-1} aria-label={editing ? 'Compare your files' : 'Sample report'}>
      {editing ? <>
        <button type="button" className={'text-link ' + styles.reset} onClick={toggle}>Clear files &amp; show sample</button>
        <Compare show={(result, limit) => {
          setReport(result ? {result,limit} : null);
          if (result) requestAnimationFrame(() => focus(resultArea.current));
        }}/>
        {report && <div className={styles.generated} ref={resultArea} tabIndex={-1} role="region" aria-label="Your audit report"><Report {...report} sample={false}/></div>}
      </> : <Report result={example} sample limit={15}/>}
    </section>
    <noscript>Enable JavaScript to compare files. You can still download the fictional sample PDF.</noscript>
  </>;
}
