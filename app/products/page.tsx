import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { site } from '@/lib/site';
import { products } from '@/lib/products';
import { checkoutConfig } from '@/lib/store/checkout';
import styles from './products.module.css';

const title = 'Offline CSV tools for invoices and CRM imports';
const description = 'Check a batch of invoices or compare contacts before a CRM import. Inspect sample reports, download example files and order an offline tool from BuildZn.';
const url = site.url + '/products';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ['/products/invoice-batch-checker.webp'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/products/invoice-batch-checker.webp'] },
};

export default function Products() {
  const schema = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: title,
    itemListElement: products.map((item, index) => ({
      '@type': 'ListItem', position: index + 1, name: item.name, url: url + '/' + item.slug,
    })),
  };
  return <main id="main-content" className={'wrap ' + styles.store}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <header className={styles.intro}>
      <p className="kicker">BuildZn products</p>
      <h1>Check your files <em>offline.</em></h1>
      <p>Catch errors before an invoice review or a CRM import. Open the tool in your browser and keep your CSVs on your computer.</p>
    </header>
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
      <h2>What comes <em>with it?</em></h2>
      <div><p>Each ZIP includes the offline browser tool, sample CSV files and a guide. Buy once for internal use at one business. No account or subscription is required.</p>
      {checkoutConfig() ? <p>Choose a tool and pay through Paddle. Once payment is confirmed, download the ZIP on the product page. Keep a backup of your copy.</p>
        : <p>Choose a product, check its sample report and request a license. Umair will email payment instructions and send the ZIP after payment.</p>}
      <p><Link className="text-link" href="/product-terms">License terms</Link> · <Link className="text-link" href="/refunds">Refunds</Link></p>
      <Link className="text-link" href="/contact?service=workflow-automation">Need a custom workflow? Talk to Umair ↗</Link></div>
    </section>
  </main>;
}
