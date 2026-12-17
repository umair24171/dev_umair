'use client';
import { useRef, useState } from 'react';
import { services, site } from '@/lib/site';
import Image from 'next/image';
import Link from 'next/link';
import './StudioPage.css';
import { analyticsService } from '@/lib/analytics';
import { track } from './Analytics';

const auditMessage = 'I’m interested in the $99 Meta Lead Delivery Audit investigation. Please confirm the scope and next steps.';

const projectPrompts: Record<string, { question: string; emphasis: string; lead: string; help: string; example: string }> = {
  'ai-product-development': {
    question: 'What should we', emphasis: 'build?',
    lead: 'Tell me who will use your product and what they should be able to do with it.',
    help: 'Describe one task from start to finish. Mention any designs, code or tools you already have.',
    example: 'Our support team needs a workspace that finds relevant policies and drafts replies for review.',
  },
  'ai-mvp-development': {
    question: 'What do you want to', emphasis: 'test?',
    lead: 'Let’s pick the smallest version of your idea that someone can use and give you feedback on.',
    help: 'Who will try the first version? What would you like to learn from them?',
    example: 'I want five agencies to try an assistant that turns a client call into a project brief.',
  },
  'ai-product-rescue': {
    question: 'Where are you', emphasis: 'stuck?',
    lead: 'Tell me what works today, what breaks and how that affects the people who use your product.',
    help: 'Describe the last step that worked, what you expected next and what happened instead.',
    example: 'The app works on my laptop, but a file upload fails each time I test it on the server.',
  },
  'maintenance-support': {
    question: 'What needs', emphasis: 'ongoing care?',
    lead: 'Tell me about the product or workflow your team relies on and what you want me to look after.',
    help: 'Which issues should I watch for? Include any hours when you need someone to respond.',
    example: 'We need help checking reply quality and tracking model costs after each update.',
  },
};
const workflowPrompts: Record<string, string> = {
  'workflow-automation': 'What starts the task, which tools are involved and who checks the result?',
  'ai-agents': 'What should the assistant read or prepare? Which decisions need a person’s approval?',
  'api-integrations': 'Which systems need to share data? Describe one record and where it should go.',
  'automation-repair': 'What stopped working? Describe the last successful run and any error you saw.',
};

export default function ContactForm({ initialProjectType = '', metaLeadAudit = false, standalone = false }: { initialProjectType?: string; metaLeadAudit?: boolean; standalone?: boolean }) {
  const [projectType, setProjectType] = useState(initialProjectType);
  const [message, setMessage] = useState(metaLeadAudit ? auditMessage : '');
  const slug = services.find(service => service.name === projectType)?.slug ?? '';
  const audit = metaLeadAudit && slug === 'automation-repair';
  const prompt = projectPrompts[slug];
  // Keep the original brief category when the visitor asks for help choosing a service.
  const workflow = Boolean(workflowPrompts[slug || analyticsService(initialProjectType)]);
  const whatsapp = new URL(site.whatsapp);
  if (slug) whatsapp.searchParams.set('text', 'Hi Umair, I’d like to discuss ' + (audit ? 'the Meta Lead Delivery Audit' : projectType) + '.');

  function changeService(value: string) {
    if (audit && message === auditMessage && value !== projectType) setMessage('');
    setProjectType(value);
  }

  const [state,setState]=useState({succeeded:false,submitting:false,errors:'',ownerNotification:''});
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();const form=event.currentTarget;setState({succeeded:false,submitting:true,errors:'',ownerNotification:''});
    try {
      const data=Object.fromEntries(new FormData(form));
      const response=await fetch('/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Please try again.');
      track('form_submit', { service: analyticsService(String(data.projectType || '')) });
      setState({succeeded:true,submitting:false,errors:'',ownerNotification:result.ownerNotification||'uncertain'});
    } catch(error) { setState({succeeded:false,submitting:false,errors:error instanceof Error?error.message:'Please try again.',ownerNotification:''}); }
  }
  const started = useRef(false);
  function start(event: React.FocusEvent<HTMLFormElement>) {
    if (!started.current) {
      const selected=event.currentTarget.elements.namedItem('projectType') as HTMLSelectElement | null;
      track('form_start', { service: analyticsService(selected?.value || '') }); started.current=true;
    }
  }
  return <section id="contact" className={standalone ? "st-contact" : "wrap st-wrap"}><div className="st-contact-layout"><div className="st-intro">
    <p className="kicker">{audit ? 'Meta Lead Delivery Audit' : slug ? projectType : 'Contact'}</p>
    {audit ? <>
      <h1>Where did the <em>lead go?</em></h1>
      <p className="st-lead">Ask about the $99 investigation for one Meta form and one destination. I’ll confirm the scope with you before work starts. Sending this inquiry is free.</p>
    </> : <>
      {standalone ? <h1>{prompt?.question ?? 'What are you'} <em>{prompt?.emphasis ?? 'working on?'}</em></h1> : <h2>What are you working on?</h2>}
      <p className="st-lead">{prompt?.lead ?? (workflow
        ? 'Tell me how the work gets done today and what you want to change. A few sentences are enough.'
        : 'Bring a product idea, a prototype or a task your team repeats. I’ll help you decide what to build, fix or support first.')}</p>
    </>}
    {!slug && standalone && <p style={{marginTop:16}}>For a license request, choose a <Link className="text-link" href="/products">product</Link>. For download help, <a className="text-link" href={'mailto:' + site.email}>email Umair</a> with the product name.</p>}
    <div className="st-contact-note"><div className="st-person"><Image src="/umair-bilal.webp" width={54} height={54} unoptimized alt=""/><div><strong>Umair Bilal</strong><span>BuildZn · {site.timezone}</span></div></div>
    <p className="contact-next"><strong>What happens next</strong><br/>I’ll read your brief and reply by email with questions or a suggested first step. We can arrange a call from there.</p>
    {site.replyTime && <p className="field-help">Reply time: {site.replyTime}</p>}
    <a className="text-link" href={whatsapp.href} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_click')}>Prefer WhatsApp? Start a conversation </a>
    {site.bookingUrl && <a className="text-link" href={site.bookingUrl} target="_blank" rel="noopener noreferrer" onClick={() => track('booking_click')}>Book a call </a>}
    <a className="st-textlink contact-email" href={`mailto:${site.email}`}>{site.email}</a>
  </div></div><div className="st-form-panel">
    {state.succeeded ? <div className="form-success" role="status"><span aria-hidden="true">✓</span><h3>Your brief was accepted.</h3><p>Your inquiry was saved in my private workspace for review. I will reply personally to the email you entered. No automatic visitor receipt is sent yet. This confirmation does not add you to a sales sequence.</p><p>{state.ownerNotification === 'accepted' ? 'The email service accepted an owner notification for me.' : 'Owner email notification could not be confirmed. Your saved brief is still available for review; you can also contact me directly.'}</p><a className="text-link" href={`mailto:${site.email}`}>For a direct email conversation: {site.email}</a></div> : <form onSubmit={submit} onFocus={start}>
      <h2>Share your {workflow ? 'workflow' : 'project'} brief</h2>
      {process.env.NEXT_PUBLIC_STUDIO_LOCAL_DEMO === '1' && <p className="field-help">Local preview · Messages won’t be delivered.</p>}
      <div className="st-form-pair"><div><label htmlFor="contact-name">Name</label><input id="contact-name" name="name" autoComplete="name" required maxLength={120} placeholder="Your name"/></div><div><label htmlFor="contact-email">Email</label><input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@company.com" /></div></div>
      <label htmlFor="contact-type">What kind of work do you need?</label>
      <select id="contact-type" name="projectType" value={projectType} onChange={event => changeService(event.target.value)} required>
        <option value="" disabled>Select a service</option>
        {services.map(service => <option key={service.slug} value={service.name}>{service.name}</option>)}
        <option value="Something else">Not sure yet. Help me choose.</option>
      </select>
      <label htmlFor="contact-message">{workflow ? 'Workflow brief' : 'Project brief'}</label>
      <p id="brief-help" className="field-help" aria-live="polite">{audit
        ? 'Name the destination and describe what you noticed. Leave out lead IDs, customer details, files and credentials.'
        : <>{prompt?.help ?? workflowPrompts[slug] ?? 'Who is this for and what would a good result look like?'} Leave out credentials and confidential records.</>}</p>
      <textarea id="contact-message" name="message" required rows={5} minLength={10} maxLength={5000} aria-describedby="brief-help"
        placeholder={prompt?.example ?? 'A few details are enough to start…'} value={message} onChange={event => setMessage(event.target.value)}/>
      <details className="contact-extras"><summary>Budget and referral details <span className="optional">(optional)</span></summary><div><label htmlFor="contact-source">How did you find BuildZn? <span className="optional">(optional)</span></label><select id="contact-source" name="source" defaultValue="direct"><option value="direct">Direct / not sure</option><option value="search">Search</option><option value="referral">Referral</option><option value="social">Social post</option></select><label htmlFor="contact-budget">Budget range <span className="optional">(optional)</span></label><select id="contact-budget" name="budget" defaultValue=""><option value="">Not decided yet</option><option>Under $1,000</option><option>$1,000–$3,000</option><option>$3,000–$10,000</option><option>$10,000+</option></select></div></details>
      <div className="honeypot" aria-hidden="true"><label htmlFor="website-field">Leave this field empty</label><input id="website-field" name="_gotcha" tabIndex={-1} autoComplete="off"/></div>
      {state.errors && <p className="form-error" role="alert">Your brief could not be sent. {state.errors} Check the fields and try again, or <a href={`mailto:${site.email}`}>email me directly</a>. Your details remain in the form.</p>}
      <button type="submit" className="btn form-submit" disabled={state.submitting}>{state.submitting ? 'Sending your brief…' : workflow ? 'Send workflow brief' : 'Send project brief'}</button>
      <p className="field-help">You will see a confirmation here after your brief is saved. An automatic email receipt is not available yet. No sales sequence follows.</p><p className="privacy-note">I use your details to respond to this inquiry. <a href="/security">Read about security and data handling</a>. <a href="/privacy">Read the privacy policy</a>.</p>
    </form>}
  </div></div></section>;
}
