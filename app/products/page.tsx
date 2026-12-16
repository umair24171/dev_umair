import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { site } from '@/lib/site';
import { products } from '@/lib/products';
import { checkoutConfig } from '@/lib/store/checkout';
import styles from './products.module.css';

const title = 'Form delivery, invoice and CRM import tools';
const description = 'Check form deliveries, see a sample Meta Lead Delivery Audit, or preview offline tools for invoice batches and CRM imports.';
const url = site.url + '/products';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ['/products/invoice-batch-checker.webp'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/products/invoice-batch-checker.webp'] },
};

export default function Products() {
  const schema = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: title,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Form Delivery Check', url: site.url + '/tools/form-delivery-check' },
      { '@type': 'ListItem', position: 2, name: 'Meta Lead Delivery Audit', url: site.url + '/tools/meta-lead-delivery-audit' },
      ...products.map((item, index) => ({
        '@type': 'ListItem', position: index + 3, name: item.name, url: url + '/' + item.slug,
      })),
    ],
  };
  return <main id="main-content" className={'wrap ' + styles.store}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <header className={styles.intro}>
      <p className="kicker">BuildZn products</p>
      <h1>Check your <em>data.</em></h1>
      <p>Find missing inquiries, duplicate invoices and CRM import conflicts. Your records stay in your browser.</p>
    </header>
    <section className={styles.freeTool} aria-labelledby="free-checker">
      <div>
        <p className="kicker">Free browser tool</p>
        <h2 id="free-checker">Form Delivery Check</h2>
        <p>Three submissions and three CRM entries can still hide a missing inquiry. Compare the IDs to see which ones arrived twice or never appeared.</p>
        <Link className="btn" href="/tools/form-delivery-check">Try the free checker <span aria-hidden="true">↗</span></Link>
      </div>
      <div className={styles.idExample} aria-hidden="true">
        <div>Form <span>A</span><span>B</span><span>C</span></div>
        <div>Tracker <span>A</span><span>B</span><span>B</span></div>
        <p>B appears twice&nbsp; · &nbsp;C is missing</p>
      </div>
    </section>
    <section className={styles.leadAudit} aria-labelledby="lead-audit">
      <div>
        <h2 id="lead-audit">Meta Lead Delivery <em>Audit</em></h2>
        <p>See which Meta leads arrived late, appeared twice or never showed up in your export. Request a $99 investigation if you need help tracing a gap.</p>
      </div>
      <Link className="btn secondary" href="/tools/meta-lead-delivery-audit" aria-label="View free sample report for the Meta Lead Delivery Audit">View free sample report <span aria-hidden="true">↗</span></Link>
    </section>
    <div className={styles.grid}>
      {products.map(product => <article className={styles.card} key={product.slug}>
        <div className={styles.cover}>
          <Image src={'/products/' + product.slug + '.webp'} alt="" width={1440} height={900} sizes="(max-width: 740px) 92vw, 44vw" priority />
        </div>
        <div className={styles.category}><span>{product.category}</span><span><strong>${product.price}</strong> USD once</span></div>
        <h2><Link href={'/products/' + product.slug}>{product.name}<span aria-hidden="true"> ↗</span></Link></h2>
        <p>{product.summary}</p>
      </article>)}
    </div>
    <section className={styles.buying}>
      <h2>Inside the <em>paid tools.</em></h2>
      <div><p>Each ZIP includes the offline browser tool, sample CSV files and a guide. Buy once for internal use at one business. No account or subscription is required.</p>
      {checkoutConfig() ? <p>Choose a tool and pay through Paddle. Once payment is confirmed, download the ZIP on the product page. Keep a backup of your copy.</p>
        : <p>Choose a paid tool, check its sample report and request a license. Umair will email payment instructions and send the ZIP after payment.</p>}
      <p><Link className="text-link" href="/product-terms">License terms</Link> · <Link className="text-link" href="/refunds">Refunds</Link></p>
      <Link className="text-link" href="/contact?service=workflow-automation">Need a custom workflow? Talk to Umair ↗</Link></div>
    </section>
  </main>;
}
