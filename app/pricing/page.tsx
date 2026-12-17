import { StudioPage, StudioIntro } from '@/app/components/StudioPage';
import type { Metadata } from 'next';
import FirstEngagement from '../components/FirstEngagement';
import Link from 'next/link';
import { site } from '@/lib/site';

import styles from './budgets.module.css';

const budgets = [
  { heading: 'Project estimates', entries: [
    ['AI consultation', '$99–$249', 'ai-product-development'],
    ['Prototype', '$299–$699', 'ai-mvp-development'],
    ['AI MVP development', '$1,000–$3,000', 'ai-mvp-development'],
    ['AI product development', '$3,000–$10,000+', 'ai-product-development'],
    ['AI product rescue', '$499–$2,500', 'ai-product-rescue'],
  ] },
  { heading: 'Monthly estimates', entries: [
    ['Maintenance & support', '$199–$799', 'maintenance-support'],
    ['Development partnership', '$1,500–$4,000', 'ai-product-development#agency'],
  ] },
];
const title = 'Custom software and automation pricing';
const description = 'Estimate a budget for an AI prototype, MVP, full release or monthly support. Review an example automation project and see which costs are separate.';
export const metadata: Metadata = {
  title, description, alternates: { canonical: site.url + '/pricing' },
  openGraph: { title, description, url: site.url + '/pricing', images: [{ url: '/pricing/opengraph-image', width: 1200, height: 630, alt: 'BuildZn AI product and automation pricing' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/pricing/opengraph-image'] },
};
export default function Pricing() {
  return <StudioPage>
    <div className={styles.opening}>
      <StudioIntro label="Custom work" title={<>Plan your <em>budget.</em></>} summary="Use these ranges to plan a project. I’ll review what you need, then send a written quote with deliverables, dates and costs.">
        <p style={{marginTop:15}}><Link className="text-link" href="/products">See one-time tool prices →</Link></p>
        <div className="st-actions">
          <Link href="/contact" className="btn">Request an estimate</Link>
          <Link href="#inquiry-pilot" className="btn secondary">Automation pilot</Link>
        </div>
      </StudioIntro>
      <section className={styles.rows} aria-label="Example budgets in US dollars">
        {budgets.map(group => <div key={group.heading}>
          <h2>{group.heading}</h2>
          {group.entries.map(([name, price, slug]) => <Link key={name} href={'/services/' + slug}>{name} <span>{price}</span></Link>)}
        </div>)}
        <p>Estimates in USD. Hosting, model usage and third-party subscriptions are separate. I quote agents, integrations and workflow automation after reviewing your systems.</p>
      </section>
    </div>
    <FirstEngagement/>
    <article className="st-reading st-longform">
      <h2>Need a ready-made tool?</h2>
      <p>For recurring CSV checks, <Link href="/products">browse the offline tools</Link>. Each has a one-time price and a sample report you can inspect before ordering.</p>
      <h2>Start with discovery</h2><p>A consultation helps narrow down the first release. A prototype lets you explore an idea with sample data. An MVP puts one working feature in front of early users. If you already have code, I can review it before recommending a repair or a rebuild.</p>
      <h2>What determines the build scope</h2><ul>
        <li>The number of systems and the API access available on your plans.</li>
        <li>Data quality, volume, validation and duplicate handling.</li>
        <li>AI retrieval, tool permissions, evaluation examples and review steps.</li>
        <li>Security requirements, exception handling, logging and recovery.</li>
        <li>Migration, deployment, documentation and handover.</li>
      </ul>
      <h2>What the proposal includes</h2><p>Deliverables, exclusions, account dependencies, acceptance checks, milestones, payment terms and a price. I discuss changes to the workflow or connected systems before further work starts.</p>
      <h2>Operating costs are separate</h2><p>Model API calls, automation platform subscriptions, hosting, databases, messaging and provider fees may continue after delivery. I identify the required accounts and estimate usage under an agreed workload. You own your business accounts. Access and plan limits can affect what is feasible.</p>
      <h2>Data and account access</h2><p>I agree the data, providers, permissions and review points before implementation. <Link href="/security">Read how I handle data and access</Link> before sharing business records.</p>
      <h2>Repair and ongoing support</h2>
      <p><Link href="/services/automation-repair">Automation repair</Link> starts with logs and a reproducible failure. I may quote the investigation and the fix separately. The proposal defines any included defect-support period.</p>
      <p>For help after launch, compare <Link href="/services/maintenance-support">product support</Link> with <Link href="/services/automation-repair#monthly-maintenance">monthly workflow checks</Link>. We agree on monitoring, incident response and included fixes separately from the original build. New features require their own scope.</p>
      <h2>Measure usefulness without guaranteed savings</h2><p>Choose a baseline and an evaluation method together. Handling time, error rates, review effort and provider costs can help assess a workflow. I do not promise guaranteed income, cost savings or universal AI accuracy.</p>
      <p><Link href="/evidence">See what the portfolio evidence shows</Link>.</p>
      <Link href="/contact" className="btn">Discuss a project</Link>
    </article>
  </StudioPage>;
}
