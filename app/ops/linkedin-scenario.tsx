'use client';

import { useId, useState } from 'react';
import type { LinkedInDemo } from '../../lib/ops/linkedin-types';
import { evaluateDemo } from '../../lib/ops/linkedin-demo';
import './linkedin-scenario.css';

export default function Scenario({ demo }: { demo: LinkedInDemo }) {
  const id = useId();
  const [values, setValues] = useState(() => demo.fields.map(field => field.sample));
  const [failedLabels, setFailedLabels] = useState<string[]>();
  const [prompt, setPrompt] = useState('Edit the sample or run it as shown.');
  const hold = !!failedLabels?.length;

  function run() {
    // Use field labels to identify failures even when two checks share the same explanation.
    const fields = demo.fields.map(field => ({ ...field, issue: field.label }));
    setFailedLabels(evaluateDemo({ ...demo, fields }, values));
  }

  function change(next: string[], message: string) {
    setValues(next);
    setFailedLabels(undefined);
    setPrompt(message);
  }

  return (
    <section className="li-sample li-scenario" aria-label="Interactive demo">
      <div className="aq-eyebrow">Interactive demo · Sample data</div>
      <h4>{demo.title}</h4>
      <p>{demo.intro}</p>
      <p>Use fictional data only. Checks run in this browser. Your test inputs stay here and reset on reopen.</p>
      <div className="li-scenario-fields">
        {demo.fields.map((field, i) => (
          <div key={field.label}>
            <label htmlFor={id + '-field-' + i}>{field.label}</label>
            <input id={id + '-field-' + i} type="text" maxLength={200} autoComplete="off" spellCheck={false}
              aria-describedby={id + '-rule-' + i} aria-invalid={failedLabels?.includes(field.label)}
              value={values[i]} onChange={event => {
                const next = [...values];
                next[i] = event.target.value;
                change(next, 'Run the demo to check your changes.');
              }} />
            <small id={id + '-rule-' + i}>
              {field.rule === 'equals' ? 'Expected value · ' + field.expected :
                field.rule === 'match' ? 'Must match ' + field.expected : 'Required'}
            </small>
          </div>
        ))}
      </div>
      <div className="li-buttons">
        <button type="button" className="aq-primary" onClick={run}>Run demo</button>
        <button type="button" onClick={() => change(demo.fields.map(field => field.exception),
          'Exception loaded. Run the demo to see which checks fail.')}>Try exception</button>
        <button type="button" className="aq-link" onClick={() => change(demo.fields.map(field => field.sample),
          'Example restored. Run the demo to check it again.')}>Reset example</button>
      </div>
      <div role="status" aria-atomic="true">
        {failedLabels === undefined ? <small className="li-scenario-prompt">{prompt}</small> : (
          <div className="li-outcome" data-hold={hold}>
            <div className="li-scenario-result">
              <strong>{hold ? 'On hold for human review' : 'Ready for human review'}</strong>
              <span>{demo.fields.length - failedLabels.length} of {demo.fields.length} checks passed</span>
            </div>
            <p><strong>Reviewer</strong> · {demo.reviewer}</p>
            <p>{hold ? demo.holdStep : demo.nextStep}</p>
            <dl className="li-scenario-checks">
              {demo.fields.map((field, i) => {
                const failed = failedLabels.includes(field.label);
                return (
                  <div key={field.label} data-failed={failed}>
                    <dt>{field.label}</dt>
                    <dd>{values[i].trim() || 'Missing'}</dd>
                    <dd className="li-scenario-verdict">{failed ? 'Check' : 'Pass'}</dd>
                    {failed && <dd className="li-scenario-reason">{field.issue}</dd>}
                  </div>
                );
              })}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
