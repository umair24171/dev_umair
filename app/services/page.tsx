import type { Metadata } from 'next';
import Link from 'next/link';
import { StudioPage, StudioCallout } from '@/app/components/StudioPage';
import { DiagonalArrow, stages, StageArt } from '@/app/components/ServiceStages';
import { services, faqs, site } from '@/lib/site';
import styles from './services.module.css';

const title = 'AI product development and automation services';
const description = 'Explore AI product development, MVPs, agents, integrations, product rescue, automation repair and ongoing support with Umair Bilal.';
const url = site.url + '/services';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, type: 'website', images: ['/opengraph-image'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
};

export default function Services() {
  const schema = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: title,
    itemListElement: services.map(({ name, slug }, i) => ({ '@type': 'ListItem', position: i + 1, name, url: url + '/' + slug })),
  };
  return <StudioPage>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}/>
    <header className={styles.opening}>
      <div>
        <p className="kicker">Custom work</p>
        <h1>Software for<br/><em>your team.</em></h1>
      </div>
      <div>
        <p>Need something beyond the <Link className="text-link" href="/products">ready-made tools</Link>? I can connect your systems, build a new app or fix a workflow that keeps breaking.</p>
        <div className="st-actions"><Link className="btn" href="/contact">Discuss a project <DiagonalArrow /></Link><Link href="/pricing" className="btn secondary">See pricing</Link></div>
      </div>
    </header>
    {stages.map(stage => <section className={styles.group} id={stage.key} key={stage.key} aria-labelledby={stage.key + '-title'}>
      <div className={styles.groupLabel}><StageArt stage={stage.key} /><h2 id={stage.key + '-title'}>{stage.title}</h2></div>
      <div>
        {stage.slugs.map(slug => {
          const item = services.find(service => service.slug === slug)!;
          return <Link key={slug} href={'/services/' + slug} className={styles.row}>
            <div><h3>{item.name}</h3><p>{item.description}</p></div>
            <span className={styles.arrow}><DiagonalArrow /></span>
          </Link>;
        })}
        {stage.key === 'launch' && <p className={styles.aside}>Delivering a project for a client? <Link className="st-textlink" href="/services/ai-product-development#agency">See white-label development</Link></p>}
      </div>
    </section>)}
    <section className={styles.group} aria-labelledby="service-questions">
      <div className={styles.groupLabel}><h2 id="service-questions">Before you start</h2></div>
      <div className={styles.faq}>{faqs.filter(item => item.href?.startsWith('/services/')).map(item =>
        <details key={item.question}><summary>{item.question}</summary>
          <p>{item.answer}</p><Link href={item.href!} className="st-textlink">{item.linkText}</Link>
        </details>)}</div>
    </section>
    <StudioCallout title="Try a working example." summary="Sort a lead, check an invoice or review a support reply using sample data in your browser." href="/work?type=demo" action="Explore demos"/>
  </StudioPage>;
}
