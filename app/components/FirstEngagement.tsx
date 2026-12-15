import Link from 'next/link';
import { site } from '@/lib/site';

export default function FirstEngagement() {
  return <section id="inquiry-pilot" className="st-pilot" aria-labelledby="pilot-heading">
    <div className="st-pilot-intro">
      <p className="kicker">First engagement</p><h2 id="pilot-heading">Start with an inquiry workflow pilot.</h2>
      <p>For a service business that copies incoming requests into a tracker and writes each first reply by hand. Scope one intake source, one agreed destination and a named human reviewer.</p>
      {site.pilotPrice && <p><strong>Inquiry pilot:</strong> {site.pilotPrice}</p>}
      {site.discoveryFee && <p><strong>Fixed discovery fee:</strong> {site.discoveryFee}</p>}
      <p className="field-help">The final fee depends on the agreed scope. Provider usage and subscriptions are listed separately.</p>
      <Link href="/contact?service=workflow-automation" className="btn">Discuss an inquiry pilot</Link>
      <Link href="/work/inquiry-assistant" className="st-textlink">Try the inquiry workflow</Link>
    </div>
    <div className="st-pilot-scope">
      <h3>Deliverables to agree</h3>
      <ul className="st-list">
        <li>A map of the input, required fields, owner and approval points.</li>
        <li>One intake-to-record workflow with validation and duplicate handling.</li>
        <li>An editable reply draft for human approval; no unattended sending.</li>
        <li>Tests for complete, incomplete, duplicate and failed requests.</li>
        <li>Source or workflow access, operating notes and a handover walkthrough.</li>
      </ul>
      <h3>Outside this starting scope</h3>
      <p>Bulk outreach, additional channels or integrations, historic data migration, ongoing monitoring and tool subscriptions. Any additions require a separate agreement.</p>
      <p className="field-help">Feasibility, final deliverables, fee and timing are agreed after reviewing your tools and a representative input. If intake is not your bottleneck, I can scope a focused investigation of one other workflow instead.</p>
      <p><Link href="/samples/inquiry-pilot-scope">See a scope and acceptance document</Link></p>
      <p><Link href="/samples/inquiry-pilot-operating-notes">See the operating notes</Link></p>
    </div>
  </section>;
}
