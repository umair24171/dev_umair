import Link from 'next/link';
import type { Metadata } from 'next';
import { site } from '@/lib/site';
import PageContext from '../components/PageContext';
import Catalog from '../components/Catalog';

const title = 'Free tools for CSV mapping and lead delivery checks';
const description = 'Match CSV headers to CRM fields with AI, compare form submissions with your tracker or audit Meta lead delivery. Run all three in your browser without an account.';
const url = site.url + '/tools';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ['/opengraph-image'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
};

export default function Tools() {
  return <main id="main-content" className="wrap storefront">
    <PageContext path="/tools" name="Free tools" type="CollectionPage"/>
    <header className="shelf-title">
      <h1>Free tools</h1>
      <p>Use an example or bring your own data. These tools run in your browser without an account.</p>
    </header>
    <Catalog free/>
    <section className="custom">
      <div><h2>Checking a whole batch?</h2><p>Try eight fictional records in each sample report. Filter the results and see what the offline tools catch.</p></div>
      <div>
        <Link href="/products/crm-import-preflight#sample-report">CRM Import Preflight · $19 ↗</Link>
        <Link href="/products/invoice-batch-checker#sample-report">Invoice Batch Checker · $29 ↗</Link>
      </div>
    </section>
  </main>;
}
