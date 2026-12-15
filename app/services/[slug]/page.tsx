import { StudioPage, StudioIntro } from '@/app/components/StudioPage';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { services, site, projects, demoServices } from '@/lib/site';
import { serviceExamples } from '@/lib/service-examples';
import PageContext from '@/app/components/PageContext';
import TrackedLink from '@/app/components/TrackedLink';
const servicePresentation: Record<string, { title: string; stages: string[] }> = {
  'workflow-automation': { title: 'Move the work forward.', stages: ['Capture the request', 'Check required fields', 'Route to its owner'] },
  'ai-agents': { title: 'Give an assistant a clear job.', stages: ['Read the request', 'Find approved material', 'Prepare a draft'] },
  'api-integrations': { title: 'Keep records in step.', stages: ['Map the fields', 'Validate the change', 'Sync the record'] },
  'automation-repair': { title: 'Find the step that failed.', stages: ['Inspect the failure', 'Test the repair', 'Document recovery'] },
};
export function generateStaticParams() { return services.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const service = services.find(s => s.slug === slug);
  return service ? { title: service.name, description: service.description, alternates: { canonical: `${site.url}/services/${slug}` }, openGraph: { title: `${service.name} | BuildZn`, description: service.description, url: `${site.url}/services/${slug}`, type: 'website', images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'BuildZn: AI agents and business automation' }] }, twitter: { card: 'summary_large_image', title: service.name + ' | BuildZn', description: service.description, images: ['/opengraph-image'] } } : {};
}
export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const service = services.find(s => s.slug === slug); if (!service) notFound();
  const example = serviceExamples[slug];
  const examples = projects.filter(project => demoServices[project.slug]?.includes(slug));
  const schema = { '@context': 'https://schema.org', '@type': 'Service', name: service.name, description: service.description, url: `${site.url}/services/${slug}`, provider: { '@id': `${site.url}/#organization` }, areaServed: 'Worldwide' };
  const presentation = servicePresentation[slug];
  return <StudioPage>
    <PageContext path={`/services/${slug}`} name={service.name} parent={{ name: 'Services', path: '/services' }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}/>
    <div className="st-split">
      <StudioIntro label={service.name} title={presentation?.title || service.short} summary={service.description}>
        <div className="st-actions"><TrackedLink href={`${site.contact}?service=${slug}`} location={slug} className="btn">Discuss your workflow</TrackedLink></div>
      </StudioIntro>
      {presentation && <aside className="st-instrument"><p className="st-caption">Workflow sequence</p><ol className="st-flow">
        {presentation.stages.map(stage => <li key={stage}><span aria-hidden="true" className="st-dot"/>{stage}</li>)}
      </ol></aside>}
    </div>
    <div className="st-detail">
      <section><p className="kicker">The starting point</p><h2>Where the work gets stuck</h2><p>{service.problem}</p><p>{service.audience}</p>
        <h2>What we can scope</h2><ul className="st-list">{service.deliverables.map(item => <li key={item}>{item}</li>)}</ul>
        {examples.length > 0 ? <section><h3>Try a relevant workflow</h3><div className="st-actions">{examples.map(project =>
          <Link className="btn secondary" href={`/work/${project.slug}`} key={project.slug}>{project.name}</Link>
        )}</div></section> : <Link className="st-textlink" href="/work">Explore the work</Link>}
      </section>
      <aside className="st-paper"><p className="st-caption">Discovery notes</p><h3>Bring these details</h3>
        <ul className="st-list">{service.questions.map(question => <li key={question}>{question}</li>)}</ul>
        <h3>Before implementation</h3><p>{service.boundaries}</p><p>The proposal defines milestones, price, acceptance criteria, ownership and support.</p>
        <Link href="/pricing" className="st-textlink">How pricing works</Link>
      </aside>
    </div>
    <section id="acceptance-example" aria-label={`Illustrative scope: ${example.title}`} className="st-reading st-acceptance"><p className="kicker">Acceptance example</p><h2>{example.title}</h2>
      <h3>Input</h3><p>{example.input}</p><h3>Work and output</h3><p>{example.work}</p><p>{example.output}</p>
      <h3>Acceptance and failure checks</h3><ul className="st-list">{example.checks.map(check => <li key={check}>{check}</li>)}</ul>
      <h3>Outside this example</h3><p>{example.exclusion}</p><p>{example.note}</p>
      <TrackedLink href={example.href} className="st-textlink" location={`service-evidence-${slug}`}>{example.anchor}</TrackedLink>
    </section>
  </StudioPage>;
}
