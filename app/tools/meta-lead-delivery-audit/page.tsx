import type { Metadata } from 'next';
import Link from 'next/link';
import PageContext from '@/app/components/PageContext';
import { site } from '@/lib/site';
import AuditTool from './AuditTool';
import styles from './audit.module.css';

const path = '/tools/meta-lead-delivery-audit';
const url = site.url + path;
const title = 'Meta Lead Delivery Audit for CRM and Google Sheets';
const description = 'Compare Meta Instant Form leads with your CRM or Google Sheets event log for free. See a sample report or request a $99 investigation of one delivery issue.';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ['/opengraph-image'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
};

export default function AuditPage() {
  return <main id="main-content" className={'wrap ' + styles.page}>
    <PageContext path={path} name="Meta Lead Delivery Audit" parent={{ name: 'Products', path: '/products' }}/>
    <AuditTool/>
    <section id="investigation" className={styles.offer} aria-labelledby="investigate-title">
      <div>
        <p className={styles.overline}>Personal investigation</p>
        <h2 id="investigate-title">Where did that <em>lead go?</em></h2>
        <p>I’ll trace one submission from a Meta Instant Form to one CRM or Google Sheet. You’ll get a written timeline, the last confirmed step and a safe next check, even if the logs can’t establish a cause.</p>
        <p className={styles.minor}>Includes up to 90 minutes of read-only review. I’ll confirm the scope and access with you first. Repairs and ongoing checks are quoted separately.</p>
      </div>
      <div className={styles.quote}>
        <p><strong>$99</strong> USD per investigation</p>
        <Link className="btn" href="/contact?service=automation-repair&offer=meta-lead-audit">Request investigation <span aria-hidden="true">↗</span></Link>
        <p className={styles.minor}>No payment to inquire. Describe the issue without lead details or passwords. Your files stay here.</p>
      </div>
    </section>
    <section className={styles.services} aria-label="Related services">
      <div>
        <h3><Link href="/services/automation-repair">Automation repair <span aria-hidden="true">↗</span></Link></h3>
        <p>Already found the break? Get the handoff fixed and test that a retry won’t create another record.</p>
      </div>
      <div>
        <h3><Link href="/services/automation-repair#monthly-maintenance">Monthly maintenance <span aria-hidden="true">↗</span></Link></h3>
        <p>Agree on a monthly check, a person to review exceptions and a recovery plan for missed leads.</p>
      </div>
    </section>
    <section className={styles.questions}>
      <h2>Reading the <em>report</em></h2>
      <div>
        <details><summary>Which files should I compare?</summary>
          <p>Use one form, one destination and the same time window. Keep only eligible events and remove test rows. Use the original Meta lead ID in both files, stored as text. Keep any prefix, capitalization and leading zeros consistent. A contact list that merges repeat inquiries can’t verify each delivery.</p>
          <p>For just two lists of IDs, try the <Link href="/tools/form-delivery-check">Form Delivery Check</Link>.</p>
        </details>
        <details><summary>Does a missing ID mean I lost a lead?</summary>
          <p>It means the ID is absent from the destination export. Check the time zone, processing queue, export filters and any approved exclusions. A repeated row might be a retry or a duplicated export. Inspect the actual destination before replaying anything.</p>
        </details>
        <details><summary>How do I check for delays?</summary>
          <p>Use the submission time and the time the destination first logged the event. Both need a time zone. An event is late only if its delay exceeds your chosen limit. A missing, invalid or earlier arrival time needs review. The audit can’t confirm whether someone replied to a lead.</p>
        </details>
        <details><summary>Who can see my data?</summary>
          <p>The comparison runs in this browser without connecting to Meta or your CRM. Use files containing only IDs and optional timestamps. Clear your files when you finish. Downloaded reports include IDs, so store them securely. An investigation request does not attach your report or files.</p>
        </details>
      </div>
    </section>
  </main>;
}
