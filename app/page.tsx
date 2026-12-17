import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { getPostBySlug } from '@/lib/posts';
import { site } from '@/lib/site';
import Catalog from './components/Catalog';
import WorkflowPreview from './components/WorkflowPreview';

const title = 'BuildZn | AI Tools & Automation for Small Teams';
const description = 'Map CSV columns with AI, check invoice batches and find missing leads. Try free browser tools and explore one-time downloads for your business.';
export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical: site.url },
  openGraph: { title, description, url: site.url, images: ['/opengraph-image'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
};

const reading = [
  ['hubspot-import-blank-column-header', 'CRM', 'mapper'],
  ['find-duplicate-invoices-in-excel', 'Invoices', 'invoice'],
  ['meta-leads-not-showing-in-crm', 'Lead tracking', 'leads'],
];

export default function Home() {
  return <main id="main-content" className="wrap storefront">
    <section className="shop-hero" aria-labelledby="store-title">
      <div>
        <h1 id="store-title">Small tools for<br/><em>busy teams.</em></h1>
        <p>Map CSV columns with AI, check invoices and track missing leads. Free browser tools and one-time downloads.</p>
        <div className="shop-actions">
          <a className="btn" href="#catalog">Browse products <span aria-hidden="true">↓</span></a>
          <Link className="btn secondary" href="/tools">Try free tools <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <Image src="/shop/pilot.svg" alt="" width={620} height={405} unoptimized loading="eager" fetchPriority="high"/>
    </section>
    <Catalog/>
    <section className="store-reading">
      <div><h2>Practical guides</h2><Link href="/blog" className="text-link">All guides →</Link></div>
      {reading.map(([slug, topic, art]) => {
        const post = getPostBySlug(slug);
        return post && <Link key={slug} href={'/blog/' + slug}>
          <span className={'art-' + art}><Image src={'/shop/' + art + '.svg'} alt="" width={100} height={54} unoptimized/></span>
          <div><small>{topic} · {post.readTime}</small><h3>{post.title}</h3></div><span aria-hidden="true">↗</span>
        </Link>;
      })}
    </section>
    <section className="custom" id="contact">
      <div id="portfolio"><h2>Need a custom workflow?</h2>
        <p>Try a sample with fictional records, or talk to Umair about connecting the tools you already use.</p>
        <div className="shop-actions"><Link className="btn" href="/services">Explore services</Link><WorkflowPreview/></div>
      </div>
      <div id="studio-services">
        <Link href="/services/workflow-automation">Workflow automation ↗</Link>
        <Link href="/services/ai-product-development">AI product development ↗</Link>
        <Link href="/services/ai-mvp-development">AI MVP development ↗</Link>
        <Link href="/services/ai-product-rescue">AI product rescue ↗</Link>
        <Link href="/services/maintenance-support">Maintenance and support ↗</Link>
      </div>
    </section>
  </main>;
}
