import Link from 'next/link';
import type { Metadata } from 'next';
import { site } from '@/lib/site';
import { catalog } from '@/lib/catalog';
import { checkoutConfig } from '@/lib/store/checkout';
import Catalog from '../components/Catalog';
import PageContext from '../components/PageContext';

const title = 'CSV, invoice and lead tracking tools';
const description = 'Compare free browser tools and offline downloads for checking invoices, mapping CSV columns, preparing CRM imports and finding missing leads.';
const url = site.url + '/products';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ['/products/invoice-batch-checker.webp'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/products/invoice-batch-checker.webp'] },
};

export default function Products() {
  const schema = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: title,
    itemListElement: catalog.map(({ href, name }, i) => ({
      '@type': 'ListItem', position: i + 1, name, url: site.url + href,
    })),
  };
  return <main id="main-content" className="wrap storefront">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <PageContext path="/products" name="Products" type="CollectionPage"/>
    <header className="shelf-title">
      <h1>All products</h1>
      <p>Try a free tool or explore a sample report before you order. Your files stay on your device.</p>
    </header>
    <Catalog/>
    <section className="custom">
      <div><h2>Inside each download</h2><p>Each ZIP includes the offline browser tool, sample CSV files and a guide. Buy once for internal use at one business.</p>
        {checkoutConfig() ? <p>Pay through Paddle and download the ZIP after payment confirmation.</p>
          : <p>Request a license and Umair will email payment instructions. You’ll get the ZIP by email after payment.</p>}</div>
      <div>
        <Link href="/product-terms">License terms ↗</Link>
        <Link href="/refunds">Refunds ↗</Link>
        <Link href="/contact?service=workflow-automation">Need a custom workflow? ↗</Link>
      </div>
    </section>
  </main>;
}
