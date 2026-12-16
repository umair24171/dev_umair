'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useRef, useState, type PointerEvent } from 'react';
import DemoWorkbench from './DemoWorkbench';

const workflows = [
  { slug: 'inquiry-assistant', name: 'Lead intake', title: 'Organize new leads', text: 'Turn a form submission into a lead record and a reply you can edit.' },
  { slug: 'support-assistant', name: 'Support', title: 'Answer support questions', text: 'Find the right policy and flag questions that need a person.' },
  { slug: 'document-processing', name: 'Invoices', title: 'Check an invoice', text: 'Catch a mismatched total before it reaches your spreadsheet.' },
];

function drift(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const scene = event.currentTarget;
  const rect = scene.getBoundingClientRect();
  scene.style.setProperty('--drift-x', ((event.clientX - rect.left) / rect.width - .5) * 1.15 + '%');
  scene.style.setProperty('--drift-y', ((event.clientY - rect.top) / rect.height - .5) * 1.15 + '%');
}

export default function HomeHero() {
  const modal = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  const [visited, setVisited] = useState<number[]>([]);

  function choose(index: number) {
    setActive(index);
    setVisited(previous => previous.includes(index) ? previous : [...previous, index]);
    modal.current?.scrollTo(0, 0);
  }

  function preview(index: number) {
    choose(index);
    modal.current?.showModal();
  }

  return <>
    <section className="sky" aria-labelledby="hero-title" onPointerMove={drift}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty('--drift-x');
        currentTarget.style.removeProperty('--drift-y');
      }}>
      <picture className="sky-scene">
        <source media="(max-width:580px)" srcSet="/flight/flight-portrait.webp" />
        <Image src="/flight/flight.webp" width={1817} height={866} alt="" unoptimized fetchPriority="high" loading="eager" />
      </picture>
      <div className="wrap sky-in">
        <div className="hero-copy">
          <h1 id="hero-title">Put busywork<br /><em>on autopilot.</em></h1>
          <p>Custom AI agents that organize leads, draft support replies and check invoices for your team.</p>
          <div className="hero-actions">
            <button className="btn" aria-haspopup="dialog" onClick={() => preview(0)}>
              <i className="play" aria-hidden="true" />Try a demo
            </button>
            <Link className="btn secondary" href="/work">Explore work</Link>
          </div>
        </div>
      </div>
    </section>
    <section className="wrap chosen" id="portfolio">
      <div className="headline">
        <h2>What can you <em>automate?</em></h2>
        <Link className="text-link" href="/services">All services</Link>
      </div>
      <div className="workflow-grid">
        {workflows.map((item, index) => <article className="workflow-card" key={item.slug}>
          <button className="demo-cover" aria-haspopup="dialog" onClick={() => preview(index)}
            aria-label={'Try the ' + item.name.toLowerCase() + ' demo'}>
            <span className={'object object-' + index} />
            <span className="round-play" aria-hidden="true"><i className="play" /></span>
          </button>
          <div className="demo-caption">
            <h3><Link href={'/work/' + item.slug}>{item.title}</Link></h3>
            <p>{item.text}</p>
          </div>
        </article>)}
      </div>
      <div className="workflow-links">
        <Link href="/services/workflow-automation">
          <span>Workflow Automation <span aria-hidden="true">→</span></span>
          Connect your apps and automate repetitive tasks.
        </Link>
        <Link href="/tools/meta-lead-delivery-audit">
          <span>Meta Lead Delivery Audit <span aria-hidden="true">→</span></span>
          Compare Meta leads with your CRM or Google Sheets for free.
        </Link>
      </div>
    </section>
    <dialog ref={modal} id="sample" aria-labelledby="preview-title"
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) modal.current?.close();
      }}>
      <div className="dialog-head">
        <h2 id="preview-title">Try a workflow</h2>
        <button className="close" aria-label="Close demo" onClick={() => modal.current?.close()} />
      </div>
      <div className="selector" role="group" aria-label="Choose a workflow">
        {workflows.map((item, index) => <button key={item.slug} aria-pressed={active === index}
          onClick={() => choose(index)}>{item.name}</button>)}
      </div>
      <div id="demo-stage" className="work-content">
        {visited.map(index => <div key={index} hidden={index !== active}>
          <DemoWorkbench slug={workflows[index].slug} />
        </div>)}
      </div>
      <Link href={'/work/' + workflows[active].slug} className="text-link" onClick={() => modal.current?.close()}>
        Read the case study
      </Link>
    </dialog>
  </>;
}
