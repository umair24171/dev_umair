'use client';

import { useState } from 'react';
import type { LinkedInDraft as Draft, LinkedInLead } from '../../lib/ops/linkedin-types';
import {
  answerSupport, createInquiryLead, extractInvoice, inquirySamples,
  invoiceSamples, parseInquiry, validateInvoice,
} from '../../lib/demos';
import Scenario from './linkedin-scenario';
import './linkedin-proof.css';

type Props = { person: LinkedInLead; save: (draft: Draft) => Promise<boolean>; busy: boolean };

const workflows = {
  leads: {
    name: 'Inquiry intake',
    question: 'Could the team spot missing details before a new inquiry enters the sales pipeline?',
    scope: 'BuildZn would map one intake form to a review queue. Each entry would show the request, the tools involved and a suggested reply. A team member would decide how to respond.',
    test: 'A complete request produces one draft. Removing the email address holds the request and shows which detail is missing.',
    ask: 'Which fields does your team need before it can scope a new inquiry?',
    sample: inquirySamples.complete, exception: inquirySamples.incomplete, alternate: 'Try missing fields',
  },
  documents: {
    name: 'Invoice review',
    question: 'Can we catch inconsistent totals before an invoice reaches the finance team?',
    scope: 'BuildZn would start with one text invoice format. A reviewer would see the supplier, invoice number and amounts alongside checks for missing fields and arithmetic errors.',
    test: 'A sample invoice passes when the subtotal and tax add up to the stated total. Changing that total flags the discrepancy and holds the invoice for correction.',
    ask: 'Which invoice format and validation rules should the pilot cover first?',
    sample: invoiceSamples.valid, exception: invoiceSamples.mismatch, alternate: 'Try a mismatch',
  },
  support: {
    name: 'Support replies',
    question: 'Which routine questions could the team answer directly from a trusted policy?',
    scope: 'BuildZn would map a small set of recurring questions to approved policy excerpts. Each reply would show its source for review. Questions outside that set would go to a person.',
    test: 'A question about delivery times returns a draft with a source. A question about a missing promotion goes to a reviewer without a guessed answer.',
    ask: 'Which policy and recurring question would be most useful for a first test?',
    sample: 'How long does shipping take?', exception: 'Why did my promotion disappear?', alternate: 'Try an unknown question',
  },
};
type Service = keyof typeof workflows;

function suggest(person: LinkedInLead): Service {
  const saved = person.draft?.service;
  if (saved === 'leads' || saved === 'documents' || saved === 'support') return saved;
  const role = person.headline;
  if (/\b(finance|cfo|accounting|bookkeep\w*|accounts payable|invoic\w*)\b/i.test(role)) return 'documents';
  if (/\b(support|help\s?desk|customer (success|care|experience|service))\b/i.test(role)) return 'support';
  return 'leads';
}

function proposalFor(person: LinkedInLead, service: Service, context: string) {
  const item = workflows[service];
  const target = [person.name, person.company].filter(Boolean).join(' · ');
  return [
    item.name + ' pilot\nPrepared for ' + target,
    context.trim(),
    item.question + '\n' + item.scope,
    'How to test the idea\n' + item.test,
    'To confirm with ' + (person.company || 'your team') + '\n' + item.ask,
  ].filter(Boolean).join('\n\n');
}

function evaluateSample(service: Service, input: string) {
  if (service === 'documents') {
    const invoice = extractInvoice(input);
    const errors = validateInvoice(invoice);
    return errors.length
      ? { hold: true, title: 'Check the invoice', detail: errors.join(' ') }
      : { hold: false, title: 'Totals match', detail: [invoice.invoice, invoice.supplier, invoice.currency + ' ' + invoice.total].join(' · ') };
  }
  if (service === 'support') {
    const reply = answerSupport(input);
    const [source] = reply.sources;
    return {
      hold: !source,
      title: source ? source.id + ' · ' + source.title : 'Human review needed',
      detail: reply.answer,
    };
  }
  const parsed = parseInquiry(input);
  const lead = createInquiryLead(parsed);
  return lead
    ? { hold: false, title: 'One reply ready for review', detail: lead.draft }
    : { hold: true, title: 'Missing information', detail: parsed.missing.join(' · ') };
}

function SampleDemo({ service, target, context }: { service: Service; target: string; context: string }) {
  const spec = workflows[service];
  const [input, setInput] = useState(spec.sample);
  const [output, setOutput] = useState<ReturnType<typeof evaluateSample>>();
  function change(value: string) {
    setInput(value);
    setOutput(undefined);
  }
  return (
    <section className="li-sample" aria-label="Interactive demo">
      <div className="aq-eyebrow">Interactive demo · Sample data</div>
      <h4>{spec.name} for {target}</h4>
      {context.trim() && <p><strong>Focus</strong> · {context.trim()}</p>}
      <p>Edit the example or try an exception. This runs locally. Saving keeps the workflow and resets sample data on reopening.</p>
      <label>
        {service === 'support' ? 'Sample question' : service === 'documents' ? 'Sample invoice' : 'Sample inquiry'}
        <textarea rows={service === 'support' ? 2 : 7} maxLength={1500} value={input}
          spellCheck={false} autoComplete="off" onChange={e => change(e.target.value)} />
      </label>
      <div className="li-buttons">
        <button type="button" disabled={!input.trim()} onClick={() => setOutput(evaluateSample(service, input))}>Run demo</button>
        <button type="button" onClick={() => change(spec.exception)}>{spec.alternate}</button>
        <button type="button" className="aq-link" onClick={() => change(spec.sample)}>Reset example</button>
      </div>
      <div role="status">
        {output && (
          <div className="li-outcome" data-hold={output.hold}>
            <strong>{output.title}</strong>
            <p>{output.detail}</p>
          </div>
        )}
      </div>
    </section>
  );
}

function PilotEditor({ person, save, busy }: Props) {
  const original = person.draft!;
  const [draft, setDraft] = useState(original);
  const [status, setStatus] = useState('');
  const demo = draft.demo!;
  const dirty = JSON.stringify(draft) !== JSON.stringify(original);
  function update(part: Partial<Draft>) {
    setStatus('');
    setDraft({ ...draft, ...part });
  }
  function preset(index: number, kind: 'sample' | 'exception', value: string) {
    const fields = demo.fields.map((field, i) => i === index ? { ...field, [kind]: value } : field);
    update({ demo: { ...demo, fields } });
  }
  return (
    <section className="li-proof" aria-label="Proposal and demo" data-dirty={dirty}>
      <h3>Proposal &amp; demo</h3>
      <p>Private draft for {person.name}. Prices and timelines are estimates for review.</p>
      {person.reviewRequired && <p className="aq-warn" role="status">Profile changed. Recheck the scope, sources and sample cases.</p>}
      <fieldset disabled={busy}>
        <label>Proposal draft
          <textarea rows={14} maxLength={2400} value={draft.proposal} spellCheck={false}
            autoComplete="off" onChange={e => update({ proposal: e.target.value })} />
        </label>
        <details>
          <summary>Edit context and demo presets</summary>
          <label>Verified context<textarea rows={4} maxLength={400} autoComplete="off"
            value={draft.context} onChange={e => update({ context: e.target.value })} /></label>
          <small>Use fictional examples. The sample must pass every check. At least one exception check must fail. Editing these presets resets the test below.</small>
          {demo.fields.map((field, i) => <div key={field.label} className="li-scenario-fields">
            {(['sample', 'exception'] as const).map(kind =>
              <label key={kind}>{field.label} · {kind}
                <input maxLength={200} value={field[kind]} autoComplete="off" onChange={e => preset(i, kind, e.target.value)} />
              </label>)}
          </div>)}
        </details>
        <div className="li-buttons">
          <button type="button" className="aq-primary" disabled={busy || !draft.proposal.trim() || (!dirty && !person.reviewRequired)}
            onClick={async () => {
              setStatus('');
              if (await save(draft)) setStatus('Draft and demo saved privately.');
              else setStatus('Could not save. Review the warning above.');
            }}>{person.reviewRequired ? 'Save reviewed draft' : 'Save draft'}</button>
          {dirty && <button type="button" onClick={() => update(original)}>Revert edits</button>}
          <small role="status">{status || (dirty ? 'Unsaved edits' : 'Private draft')}</small>
        </div>
      </fieldset>
      <Scenario key={JSON.stringify(demo.fields)} demo={demo} />
    </section>
  );
}

function Editor({ person, save, busy }: Props) {
  const [service, setService] = useState<Service>(() => suggest(person));
  const [context, setContext] = useState(person.draft?.context || '');
  const [draft, setDraft] = useState<Draft | undefined>(person.draft);
  const [previous, setPrevious] = useState<Draft>();
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const disabled = busy || saving;
  const stale = draft && (draft.service !== service || draft.context !== context.trim());
  const unsaved = draft && (stale || draft.proposal.trim() !== person.draft?.proposal ||
    draft.context !== person.draft?.context || draft.service !== person.draft?.service);
  const dirty = !!unsaved || context.trim() !== (person.draft?.context || '') || service !== suggest(person);

  function generate() {
    setPrevious(draft);
    setDraft({ service, context: context.trim(), proposal: proposalFor(person, service, context) });
    setStatus('');
  }
  async function persist() {
    if (!draft || disabled || stale || !draft.proposal.trim()) return;
    setSaving(true);
    setStatus('');
    const value = { ...draft, proposal: draft.proposal.trim() };
    try {
      if (await save(value)) {
        setDraft(value);
        setPrevious(undefined);
        setStatus('Draft saved privately.');
      } else setStatus('Could not save. Your edits are still here.');
    } catch {
      setStatus('Could not save. Your edits are still here.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="li-proof" aria-label="Proposal and demo" data-dirty={dirty}>
      <h3>Proposal &amp; demo</h3>
      <p>Choose a pilot to explore with {person.name}. The proposal uses a local template. Nothing is sent.</p>
      {person.reviewRequired && <p className="aq-warn" role="status">
        The profile changed after this draft was saved. Review the name, company and scope before saving it again.
      </p>}
      <fieldset disabled={disabled}>
        <label>Workflow
          <select value={service} onChange={e => { setService(e.target.value as Service); setStatus(''); }}>
            {Object.entries(workflows).map(([key, spec]) => <option key={key} value={key}>{spec.name}</option>)}
          </select>
        </label>
        <label>Verified context for the proposal (optional)
          <textarea value={context} rows={3} maxLength={400} autoComplete="off" spellCheck={false}
            placeholder="Add a specific public detail in your own words. It will appear in the proposal."
            onChange={e => { setContext(e.target.value); setStatus(''); }} />
        </label>
        <div className="li-buttons">
          <button type="button" className={draft ? '' : 'aq-primary'} onClick={generate}>
            {draft ? 'Regenerate proposal' : 'Generate proposal'}
          </button>
          {previous && <button type="button" className="aq-link" onClick={() => {
            setDraft(previous);
            setContext(previous.context);
            setService(previous.service as Service);
            setPrevious(undefined);
            setStatus('');
          }}>Undo regeneration</button>}
        </div>
        {draft && (
          <>
            {stale && <p className="aq-warn" role="status">Your inputs changed. Regenerate to replace the text below or keep your wording for the updated demo.</p>}
            <label>Proposal draft
              <textarea rows={13} maxLength={2400} value={draft.proposal} autoComplete="off" spellCheck={false}
                onChange={e => { setDraft({ ...draft, proposal: e.target.value }); setStatus(''); }} />
            </label>
            <div className="li-buttons">
              {stale && <button type="button" onClick={() => setDraft({ ...draft, service, context: context.trim() })}>Keep my wording</button>}
              <button type="button" className="aq-primary" onClick={persist}
                disabled={disabled || !!stale || (!unsaved && !person.reviewRequired) || !draft.proposal.trim()}>
                {saving ? 'Saving…' : person.reviewRequired ? 'Save reviewed draft' : 'Save draft'}
              </button>
              <small role="status">{status || (unsaved ? 'Unsaved edits' : 'Private draft')}</small>
            </div>
          </>
        )}
      </fieldset>
      <SampleDemo key={service} service={service} target={person.company || person.name} context={context} />
    </section>
  );
}

export default function LinkedInProof(props: Props) {
  if (props.person.draft?.demo) {
    return <PilotEditor key={props.person.id + JSON.stringify(props.person.draft)} {...props} />;
  }
  return <Editor key={props.person.id} {...props} />;
}
