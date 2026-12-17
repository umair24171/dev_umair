import type { Metadata } from 'next';
import Link from 'next/link';
import PageContext from '@/app/components/PageContext';
import { products } from '@/lib/products';
import { site } from '@/lib/site';
import Mapper from './Mapper';
import styles from './mapper.module.css';

const preflight = products.find(product => product.slug === 'crm-import-preflight')!;
const path = '/tools/csv-column-mapper';
const url = site.url + path;
const title = 'Free AI CSV Column Mapper for CRM Imports';
const description = 'Match English CSV headers to CRM fields in your browser. Review duplicate columns, email choices and record IDs, then download a mapping plan for free.';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ['/opengraph-image'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
};

export default function ColumnMapperPage() {
  return <main id="main-content" className="wrap">
    <div className={styles.page}>
      <PageContext path={path} name="AI CSV Column Mapper" parent={{ name: 'Free tools', path: '/tools' }} />
      <header className={styles.intro}>
        <h1>AI CSV Column Mapper</h1>
        <p>Match your CSV headers to common CRM fields. Review the suggestions and download a free mapping plan before you import.</p>
      </header>
      <Mapper />
      <section className={styles.next} aria-labelledby="next-step">
        <div>
          <h2 id="next-step">Ready to check the contact rows?</h2>
          <p>CRM Import Preflight compares two CSVs offline. Flag repeated emails and conflicting record IDs before adding contacts. ${preflight.price} once.</p>
          <Link href="/products/crm-import-preflight#sample">Try the CRM Import Preflight sample <span aria-hidden="true">→</span></Link>
          <h2 className={styles.examplesTitle}>Follow the examples</h2>
          <Link href="/blog/hubspot-import-multiple-email-addresses">Map two emails to one HubSpot contact →</Link><br/>
          <Link href="/blog/hubspot-import-blank-column-header">Fix a blank header in a changed export →</Link>
        </div>
        <div>
          <h2>How the suggestions work</h2>
          <p>BuildZn trained a small classifier on 110 example headers in English. It compares words and groups of three characters to suggest a field. Separate rules flag blank headers, repeated names and IDs for review.</p>
          <p>It can guess wrong. Check each column against your source and CRM. The plan lists your choices and leaves your file and CRM unchanged.</p>
          <Link href="/blog/check-csv-before-hubspot-import">How to check a CSV before a HubSpot import <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </div>
  </main>;
}
