'use client';

import { useState } from 'react';
import { compare, reportCsv, type Report } from './compare';
import styles from './check.module.css';

const example = { form: 'submission_id\nA\nB\nC', tracker: 'submission_id\nA\nB\nB' };

function download(report: Report) {
  const blob = new Blob([reportCsv(report)], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'delivery-check.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

function Results({ report }: { report: Report }) {
  const { rows, exceptions, formCount, trackerCount } = report;
  const summary = exceptions === 0 ? 'All IDs match once' : exceptions === 1 ? '1 ID to review' : exceptions + ' IDs to review';
  return <div className={styles.results}>
    <div className={styles.bar}>
      <div role="status">
        <h2>{summary}</h2>
        <p>{formCount} form {formCount === 1 ? 'row' : 'rows'} · {trackerCount} tracker {trackerCount === 1 ? 'row' : 'rows'}</p>
      </div>
      <button type="button" className="text-link" onClick={() => download(report)}>Download CSV <span aria-hidden="true">↓</span></button>
    </div>
    <div className={styles.table} tabIndex={rows.length > 6 ? 0 : undefined} role="region" aria-label="Delivery report">
      <table aria-label="Form and tracker matches">
        <thead><tr><th scope="col">ID</th><th scope="col">Form</th><th scope="col">Tracker</th><th scope="col">Finding</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <th scope="row">{row.id}</th><td>{row.left}</td><td>{row.right}</td>
          <td><span className={row.finding === 'One match' ? styles.match : styles.flag}>{row.finding}</span></td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className={styles.hint}>{exceptions ? 'Check timestamps, filters and destination records before retrying a submission.' : 'Each ID appears once on both sides. Check field values and ownership separately.'}</p>
  </div>;
}

export default function DeliveryCheck() {
  const [lists, setLists] = useState(example);
  const [report, setReport] = useState<ReturnType<typeof compare> | null>(() => compare(example.form, example.tracker));
  const isExample = lists.form === example.form && lists.tracker === example.tracker;
  const isLate = lists.form === example.form && lists.tracker === example.tracker + '\nC';
  function loadExample(late: boolean) {
    const next = { ...example, tracker: example.tracker + (late ? '\nC' : '') };
    setLists(next);
    setReport(compare(next.form, next.tracker));
  }
  return <section className={styles.check} aria-label="Compare submission IDs">
    <div className={styles.bar}>
      <p className={styles.mode}>{isExample || isLate ? 'Fictional example' : 'Your comparison'}</p>
      <span className={styles.private}>
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="4" y="8" width="12" height="10" rx="2" /><path d="M6.5 8V5.5a3.5 3.5 0 0 1 7 0V8M10 12v2" /></svg>
        IDs stay in your browser
      </span>
    </div>
    <div className={styles.inputs}>
      {(['form', 'tracker'] as const).map(key => <div key={key}>
        <label htmlFor={key}>{key === 'form' ? 'Form submissions' : 'Tracker events'}</label>
        <textarea id={key} value={lists[key]} rows={4} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
          aria-describedby="instructions" placeholder="One submission ID per line"
          onChange={event => { setLists({ ...lists, [key]: event.target.value }); setReport(null); }} />
      </div>)}
    </div>
    <p id="instructions" className={styles.hint}>Paste anonymized IDs only, one per line, up to 1,000 per list. The <code>submission_id</code> header is optional. Leave out names, email addresses and passwords.</p>
    <div className={styles.actions}>
      <button type="button" className="btn" onClick={() => setReport(compare(lists.form, lists.tracker))}>Compare IDs</button>
      {isExample && <button type="button" className="btn secondary" onClick={() => loadExample(true)}>Simulate late C</button>}
      <button type="button" className="text-link" onClick={() => loadExample(false)}>Reset example</button>
      <button type="button" className={styles.clear} onClick={() => { setLists({ form: '', tracker: '' }); setReport(null); }}>Clear lists</button>
    </div>
    {report?.state === 'ready' && <Results report={report} />}
    {report?.state === 'confirm' && <div className={styles.message}>
      <p role="status">The tracker list is empty. Have you checked the export and allowed time for delivery?</p>
      <button type="button" className="text-link" onClick={() => setReport(compare(lists.form, lists.tracker, true))}>Confirm zero tracker events</button>
    </div>}
    {report?.state === 'error' && <p role="alert" className={styles.message}>{report.message}</p>}
    {!report && <p role="status" className={styles.hint}>Compare IDs to generate a new report.</p>}
    <noscript>Enable JavaScript to compare IDs and download a report. The example shown is fictional.</noscript>
  </section>;
}
