import type { Metadata } from 'next';
import Link from 'next/link';
import PageContext from '@/app/components/PageContext';
import { site } from '@/lib/site';
import DeliveryCheck from './DeliveryCheck';
import styles from './check.module.css';

const path = '/tools/form-delivery-check';
const title = 'Free Form Delivery Check for missing or repeated leads';
const description = 'Compare form submission IDs with your CRM event log. Spot missing and repeated IDs and download a CSV report. Your lists stay in your browser.';
const url = site.url + path;
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ['/opengraph-image'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
};

export default function FormDeliveryCheckPage() {
  return <main id="main-content" className={'wrap ' + styles.page}>
    <PageContext path={path} name="Form Delivery Check" parent={{ name: 'Products', path: '/products' }} />
    <header className={styles.intro}>
      <p className="kicker">Free tool · No sign-up</p>
      <h1>Form Delivery <em>Check</em></h1>
      <p>Did every inquiry reach your CRM exactly once? Compare submission IDs to find gaps that matching row counts can hide.</p>
    </header>
    <DeliveryCheck />
    <section className={styles.notes}>
      <h2>How to read <em>the results</em></h2>
      <div>
        <h3>Use the same event ID on both sides</h3>
        <p>Choose one form and the same time window and time zone. Exclude tests and filtered requests. A person can submit twice, so compare individual events using the original submission ID. A contact list alone can’t verify delivery.</p>
        <h3>Check the logs before retrying</h3>
        <p>A missing ID may still be queued. Two tracker entries may reflect a retry or a duplicated export. Check timestamps and destination records before replaying a request. This tool can’t change your CRM or confirm a reply was sent.</p>
        <h3>Keep the original formatting</h3>
        <p>IDs are case-sensitive. Start with a letter or number and use up to 80 characters. Periods, underscores, colons and hyphens are allowed. When you open the report in a spreadsheet, import the ID column as text to preserve leading zeros.</p>
      </div>
    </section>
    <section className={styles.help}>
      <h2>Need help tracing <em>a gap?</em></h2>
      <p>For a missing inquiry, I can trace the last confirmed step. For recurring issues, we can agree on regular checks and a recovery plan. A description of the issue is enough to start. Leave out customer data and credentials.</p>
      <p>Running lead ads? See the free sample report in the <Link className="text-link" href="/tools/meta-lead-delivery-audit">Meta Lead Delivery Audit</Link> and decide if a $99 investigation would help.</p>
      <div className={styles.actions}>
        <Link href="/services/automation-repair" className="btn">Automation repair <span aria-hidden="true">↗</span></Link>
        <Link href="/services/automation-repair#monthly-maintenance" className="btn secondary">Monthly maintenance <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
    <section className={styles.guides}>
      <h2>Related <em>guides</em></h2>
      <Link href="/blog/n8n-success-missing-lead">n8n says Success. Why is a lead missing from my CRM? <span aria-hidden="true">↗</span></Link>
      <Link href="/blog/hubspot-import-missing-company-associations">Why did HubSpot import contacts without linking their companies? <span aria-hidden="true">↗</span></Link>
    </section>
  </main>;
}
