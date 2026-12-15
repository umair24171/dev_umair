import { CaseHeader, CaseSection, SourceLink } from '../CaseLayout';
import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { projects, site, demoServices, services } from '@/lib/site';
import DemoWorkbench from '@/app/components/DemoWorkbench';
import { getAllPosts, getPostBySlug } from '@/lib/posts';
export function generateStaticParams() { return projects.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{slug: string}> }): Promise<Metadata> {
  const { slug } = await params; const p = projects.find(p => p.slug === slug);
  const title = p ? `${p.name}: ${p.kind === 'demo' ? 'built by BuildZn' : 'technical case study'}` : '';
  return p ? { title, description: p.summary, alternates: { canonical: `${site.url}/work/${slug}` }, openGraph: { title, description: p.summary, url: `${site.url}/work/${slug}`, images: [{ url: p.image, width: p.imageWidth, height: p.imageHeight, alt: p.imageAlt }] }, twitter: { card: 'summary_large_image', title, description: p.summary, images: [p.image] } } : {};
}
export default async function Project({ params }: { params: Promise<{slug: string}> }) {
  const { slug } = await params; const p = projects.find(p => p.slug === slug); if (!p) notFound();
  const related = getAllPosts().filter(post => getPostBySlug(post.slug)?.content.includes(`/work/${slug}`)).slice(0,3);
  const demo = p.kind === 'demo';
  return <main id="main-content" className="wrap work-content">
    <CaseHeader name={p.name} label={p.label} summary={p.summary} stack={p.stack} />
    {demo ? <>
      <DemoWorkbench slug={slug} />
      <CaseSection title="Designed and built by BuildZn.">
        <p>{p.proof}</p>
        <Link className="work-reference" href="#implementation-evidence">Inspect the source and tests</Link>
        {slug === 'document-processing' &&
          <a className="work-reference" href="/demos/document-processing-output.json" download>Download reviewed sample</a>}
      </CaseSection>
    </> : <CaseSection title="Technical walkthrough" className="case-workbench">
      <p>{p.proof}</p>
      <div className="case-console">
        <div>{p.sourceFile}</div>
        <pre><code>{p.sourceExcerpt}</code></pre>
      </div>
      <p>Selected implementation lines. The source links below show the full implementation.</p>
    </CaseSection>}
    <CaseSection title="The problem"><p>{p.problem}</p></CaseSection>
    <CaseSection title="How it works">
      <ol className="case-steps">{p.features.map(step => <li key={step}>{step}</li>)}</ol>
    </CaseSection>
    <CaseSection title="Technical scope"><p>{p.scope}</p></CaseSection>
    <CaseSection title="Design decision"><p>{p.decision}</p></CaseSection>
    <CaseSection title="Implementation limits"><p>{p.limitations}</p></CaseSection>
    <CaseSection title="Inspect the evidence" id="implementation-evidence">
      <div className="case-sources">
        {p.sources.map(source => <SourceLink key={source.url} href={source.url}>{source.title}</SourceLink>)}
      </div>
      <figure className="demo-capture">
        <Image src={p.image} alt={p.imageAlt} width={p.imageWidth} height={p.imageHeight}
          sizes="(max-width:600px) 100vw, 740px" />
        <figcaption>{p.capture} Captured {p.capturedAt}.</figcaption>
      </figure>
    </CaseSection>
    {related.length > 0 && <CaseSection title="Related engineering notes">
      {related.map(post => <Link className="work-reference" key={post.slug} href={'/blog/' + post.slug}>{post.title}</Link>)}
    </CaseSection>}
    <CaseSection title="Related services">
      {(demoServices[slug] || []).map(service =>
        <Link className="work-reference" key={service} href={'/services/' + service}>
          {services.find(item => item.slug === service)?.name}
        </Link>)}
      <Link href={site.contact} className="button">Discuss your workflow</Link>
    </CaseSection>
  </main>;
}
