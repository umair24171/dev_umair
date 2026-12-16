import { StudioPage, StudioIntro } from '@/app/components/StudioPage';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { services, site, projects, demoServices } from '@/lib/site';
import { serviceExamples } from '@/lib/service-examples';
import PageContext from '@/app/components/PageContext';
import TrackedLink from '@/app/components/TrackedLink';
import { stages, StageArt, DiagonalArrow } from '@/app/components/ServiceStages';
import styles from '../services.module.css';

const servicePresentation: Record<string, { title: string; emphasis: string; steps: string[]; action?: string }> = {
  'ai-product-development': { title: 'From idea to', emphasis: 'live product.', steps: ['Design the core experience', 'Build and test the app', 'Deploy and hand over'], action: 'Discuss a product' },
  'ai-mvp-development': { title: 'Test your idea with', emphasis: 'real users.', steps: ['Choose one task', 'Release a working MVP', 'Review user feedback'], action: 'Plan an MVP' },
  'ai-product-rescue': { title: 'Get a stalled app', emphasis: 'ready to ship.', steps: ['Reproduce the issue', 'Prioritize and test fixes', 'Verify a release candidate'], action: 'Review my app' },
  'maintenance-support': { title: 'Keep your product', emphasis: 'running well.', steps: ['Set the quality baseline', 'Monitor failures and costs', 'Test fixes and report back'], action: 'Discuss support' },
  'workflow-automation': { title: 'Move the work', emphasis: 'forward.', steps: ['Capture the request', 'Check required fields', 'Route to its owner'] },
  'ai-agents': { title: 'Give an assistant', emphasis: 'a clear job.', steps: ['Read the request', 'Find approved material', 'Prepare a draft'] },
  'api-integrations': { title: 'Keep records', emphasis: 'in step.', steps: ['Map the fields', 'Validate the change', 'Sync the record'] },
  'automation-repair': { title: 'Find the step', emphasis: 'that failed.', steps: ['Inspect the failure', 'Test the repair', 'Document recovery'] },
};
export function generateStaticParams() { return services.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const service = services.find(s => s.slug === slug);
  return service ? { title: service.name, description: service.description, alternates: { canonical: `${site.url}/services/${slug}` }, openGraph: { title: `${service.name} | BuildZn`, description: service.description, url: `${site.url}/services/${slug}`, type: 'website', images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'BuildZn: AI product and automation studio' }] }, twitter: { card: 'summary_large_image', title: service.name + ' | BuildZn', description: service.description, images: ['/opengraph-image'] } } : {};
}
export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const service = services.find(s => s.slug === slug); if (!service) notFound();
  const example = serviceExamples[slug];
  const examples = projects.filter(project => demoServices[project.slug]?.includes(slug));
  const schema = { '@context': 'https://schema.org', '@type': 'Service', name: service.name, description: service.description, url: `${site.url}/services/${slug}`, provider: { '@id': `${site.url}/#organization` }, areaServed: 'Worldwide' };
  const presentation = servicePresentation[slug];
  const stage = stages.find(item => item.slugs.includes(slug))!;
  return <StudioPage>
    <PageContext path={`/services/${slug}`} name={service.name} parent={{ name: 'Services', path: '/services' }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}/>
    <div className={'st-split ' + styles.detail}>
      <StudioIntro label={service.name} title={<>{presentation.title} <em>{presentation.emphasis}</em></>} summary={service.description}>
        <div className="st-actions">
          <TrackedLink href={site.contact + '?service=' + slug} location={slug} className="btn">{presentation.action ?? 'Discuss your workflow'}<DiagonalArrow /></TrackedLink>
          {slug === 'automation-repair' ? <Link href="#monthly-maintenance" className="btn secondary">Monthly maintenance</Link>
            : <Link href="#acceptance-example" className="btn secondary">See an example</Link>}
        </div>
      </StudioIntro>
      <aside className={styles.sequence} aria-label="Project steps">
        <div className={styles.sequenceHeader}><p>{stage.title}</p><StageArt stage={stage.key}/></div>
        <ol>{presentation.steps.map((step, i) => <li key={step}><span aria-hidden="true">0{i+1}</span>{step}</li>)}</ol>
      </aside>
    </div>
    <div className="st-detail">
      <section><p className="kicker">The starting point</p><h2>{presentation.action ? 'When this helps' : 'Where the work gets stuck'}</h2><p>{service.problem}</p><p>{service.audience}</p>
        <h2>What you get</h2><ul className="st-list">{service.deliverables.map(item => <li key={item}>{item}</li>)}</ul>
        {slug === 'automation-repair' && <section>
          <h3>Check a missing inquiry</h3>
          <p>Try the free <Link className="st-textlink" href="/tools/form-delivery-check">Form Delivery Check</Link> to compare submission IDs with your tracker. Equal totals can hide a repeated inquiry and a missing one.</p>
          <p>For Meta lead ads, see the <Link className="st-textlink" href="/tools/meta-lead-delivery-audit">Meta Lead Delivery Audit</Link>. The sample report is free. A $99 investigation covers one form and one destination.</p>
          <p>See how to <Link className="st-textlink" href="/blog/n8n-success-missing-lead">trace a missing lead after a successful n8n run</Link> or <Link className="st-textlink" href="/blog/hubspot-import-missing-company-associations">check missing company links after a HubSpot import</Link>.</p>
        </section>}
        {slug === 'ai-product-development' && <section className={styles.agency} id="agency">
          <h3>White-label development for agencies</h3>
          <p>You manage the client relationship. I build and test the app under your brand and prepare the release notes and handover for your team. We agree on client contact, confidentiality, code ownership and support before work begins.</p>
          <Link className="st-textlink" href="/contact?service=ai-product-development">Discuss an agency project</Link>
        </section>}
        {examples.length > 0 ? <section><h3>Try a relevant workflow</h3><div className="st-actions">{examples.map(project =>
          <Link className="btn secondary" href={`/work/${project.slug}`} key={project.slug}>{project.name}</Link>
        )}</div></section> : <Link className="st-textlink" href="/work">Explore the work</Link>}
      </section>
      <aside className="st-paper"><p className="st-caption">Discovery notes</p><h3>What I’ll ask you</h3>
        <ul className="st-list">{service.questions.map(question => <li key={question}>{question}</li>)}</ul>
        <h3>Before work starts</h3><p>{service.boundaries}</p><p>The proposal defines milestones, price, acceptance criteria, ownership and support.</p>
        <Link href="/pricing" className="st-textlink">How pricing works</Link>
      </aside>
    </div>
    {slug === 'automation-repair' && <section id="monthly-maintenance" className="st-pilot" aria-labelledby="maintenance-heading">
      <div className="st-pilot-intro">
        <p className="kicker">Ongoing support</p>
        <h2 id="maintenance-heading">Monthly maintenance</h2>
        <p>If a missed inquiry could go unnoticed, I can check one workflow each month and show your team which records need attention.</p>
        <p className="field-help">Tell me which tools you use and what should happen after each submission. Leave out credentials and customer records.</p>
        <TrackedLink href={`${site.contact}?service=automation-repair`} className="btn" location="monthly-maintenance">Discuss monthly maintenance</TrackedLink>
      </div>
      <div className="st-pilot-scope">
        <h3>What a monthly check can include</h3>
        <ul className="st-list">
          <li>Review alerts and compare source and destination records where both share a reliable ID.</li>
          <li>Run an agreed test with sample data and verify the result in the destination.</li>
          <li>Report open issues, gaps in the logs and who will follow up.</li>
        </ul>
        <p>We agree on the fee, coverage hours, response times and included fixes before support starts. I quote larger changes separately.</p>
      </div>
    </section>}
    <section id="acceptance-example" aria-label={`Illustrative scope: ${example.title}`} className="st-reading st-acceptance"><p className="kicker">Acceptance example</p><h2>{example.title}</h2>
      <h3>Input</h3><p>{example.input}</p><h3>Work and output</h3><p>{example.work}</p><p>{example.output}</p>
      <h3>Acceptance and failure checks</h3><ul className="st-list">{example.checks.map(check => <li key={check}>{check}</li>)}</ul>
      <h3>Outside this example</h3><p>{example.exclusion}</p><p>{example.note}</p>
      <TrackedLink href={example.href} className="st-textlink" location={`service-evidence-${slug}`}>{example.anchor}</TrackedLink>
    </section>
    <nav className={styles.next} aria-label="Project options">
      <Link className="btn" href={site.contact + '?service=' + slug}>{presentation.action ?? 'Discuss this project'} <DiagonalArrow /></Link>
      <Link className="text-link" href="/services">All services</Link>
      {slug !== 'maintenance-support' && <Link className="text-link" href="/services/maintenance-support">Maintenance &amp; support</Link>}
    </nav>
  </StudioPage>;
}
