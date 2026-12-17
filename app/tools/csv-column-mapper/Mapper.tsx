'use client';

import { useState } from 'react';
import { track } from '@/app/components/Analytics';
import { fields, mapHeaders, planCSV, planIssue, samples, type Mapping, type Field } from '@/lib/column-mapper';
import styles from './mapper.module.css';

function download(plan: Mapping[]) {
  const blob = new Blob([planCSV(plan)], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'crm-mapping-plan.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  track('tool_export');
}

export default function Mapper() {
  const [input, setInput] = useState(samples['Two emails']);
  const [plan, setPlan] = useState<Mapping[]>(() => mapHeaders(samples['Two emails']));
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const issue = planIssue(plan);
  const pending = plan.filter(item => item.field === 'Review').length;
  const hasRecordID = plan.some(item => item.field === 'Record ID');

  function edit(value: string) {
    setInput(value);
    setVerified(false);
    setError('');
    setPlan([]);
  }

  function run(value: string) {
    edit(value);
    try {
      setPlan(mapHeaders(value));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Check the row and try again.');
      return;
    }
    track('tool_run');
  }

  function choose(index: number, field: Field) {
    setVerified(false);
    setPlan(plan.map((item, i) => index === i ? { ...item, field } : item));
  }

  return <section aria-label="Map contact columns" className={styles.panel}>
    <div className={styles.input}>
      <div className={styles.bar}>
        <h2><label htmlFor="mapper-row">Header row</label></h2>
        <span className={styles.local}>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <rect x="4" y="8" width="12" height="10" rx="2" /><path d="M6.5 8V5a3.5 3.5 0 0 1 7 0v3M10 12v2" />
          </svg>Stays in this browser
        </span>
      </div>
      <p id="mapper-help">Paste one row of English column names, separated by commas or tabs. Up to 64 columns. Leave out contact data.</p>
      <textarea id="mapper-row" rows={4} value={input} aria-describedby="mapper-help" aria-invalid={Boolean(error)}
        autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="First name,Last name,Email"
        onChange={event => edit(event.target.value)} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={() => run(input)}>Map headers <span aria-hidden="true">→</span></button>
        <button type="button" onClick={() => edit('')}>Clear</button>
      </div>
      <div className={styles.examples}>
        <h3>Try an example</h3>
        <div className={styles.actions}>
          {Object.entries(samples).map(([name, value]) =>
            <button key={name} type="button" aria-pressed={input === value} onClick={() => run(value)}>{name}</button>)}
        </div>
      </div>
      <noscript>Enable JavaScript to edit this example and download your plan.</noscript>
    </div>
    <div className={styles.results}>
      <div className={styles.bar}>
        <h2>Mapping plan</h2>
        <span role="status" className={styles.summary}>
          {plan.length > 0 && (pending ? pending + ' to review' : issue ? 'Check choices' : plan.length + ' columns')}
        </span>
      </div>
      {plan.length ? <>
        <ol className={styles.columns}>
          {plan.map(({ header, field, reason }, i) => {
            const id = 'mapper-field-' + i;
            return <li key={i}>
              <label htmlFor={id}><span>{i + 1}</span>{header || 'Blank header'}</label>
              <select id={id} aria-describedby={reason ? id + '-note' : undefined} value={field}
                onChange={event => choose(i, event.target.value as Field)}>
                <option>Review</option>
                {fields.map(value => <option key={value} disabled={!header && value !== 'Skip'}>{value}</option>)}
              </select>
              {reason && <p className={field === 'Review' ? styles.flag : ''} id={id + '-note'}>{reason}</p>}
            </li>;
          })}
        </ol>
        {hasRecordID && <p className={styles.flag}>Only use a Record ID exported from the same destination CRM account and object.</p>}
        <p role="status">{issue}</p>
        {!issue && <label className={styles.verify}>
          <input type="checkbox" checked={verified} onChange={event => setVerified(event.target.checked)} />
          I checked the choices against the source and intended CRM fields.
        </label>}
        <div className={styles.actions}>
          <button type="button" disabled={!verified || !!issue} className={styles.primary} onClick={() => download(plan)}>
            Download plan <span aria-hidden="true">↓</span>
          </button>
          <span>CSV · Headers and choices only</span>
        </div>
      </> : <p role="status">Map the headers to see your suggestions here.</p>}
    </div>
  </section>;
}
