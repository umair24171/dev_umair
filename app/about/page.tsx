import type { Metadata } from 'next';
import Link from 'next/link';
import { StudioPage, StudioIntro, StudioPhoto, StudioCallout } from '@/app/components/StudioPage';
import PageContext from '@/app/components/PageContext';
import { processSteps, site } from '@/lib/site';
export const metadata: Metadata = {
  "title": "About Umair Bilal, creator of BuildZn",
  "description": "Meet the developer behind BuildZn’s AI tools, offline utilities and practical guides for small teams.",
  "alternates": {
    "canonical": "https://www.buildzn.com/about"
  },
  "openGraph": {
    "title": "About Umair Bilal, creator of BuildZn | BuildZn",
    "description": "Meet the developer behind BuildZn’s AI tools, offline utilities and practical guides for small teams.",
    "url": "https://www.buildzn.com/about",
    "type": "website",
    "images": [
      {
        "url": "/opengraph-image",
        "width": 1200,
        "height": 630,
        "alt": "BuildZn: AI product and automation"
      }
    ]
  },
  "twitter": {
    "card": "summary_large_image",
    "title": "About Umair Bilal, creator of BuildZn | BuildZn",
    "description": "Meet the developer behind BuildZn’s AI tools, offline utilities and practical guides for small teams.",
    "images": [
      "/opengraph-image"
    ]
  }
};
export default function About() {
  return <StudioPage>
    <PageContext path="/about" name="About" type="AboutPage"/>
    <div className="st-split st-opening"><StudioIntro label="About BuildZn" title={<>Meet <em>Umair Bilal.</em></>} summary="I build small tools for people who check invoices, import contacts and trace missing leads. I also design custom automations."/>
      <StudioPhoto src="/umair-bilal.webp" alt="Umair Bilal, the independent developer behind BuildZn." title="Umair Bilal" caption="Pakistan · Working worldwide"/>
    </div>
    <div className="st-detail"><section><p className="kicker">Behind the tools</p><h2>Try the tools I build.</h2>
      <p>Start with a <Link className="text-link" href="/tools">free browser tool</Link> or test the sample reports for my <Link className="text-link" href="/products">offline downloads</Link>. I show the inputs, results and limits so you can decide what works for you.</p>
      <p>I built the inquiry, support and invoice workflows you can run here. Each uses fictional inputs so you can inspect its outputs and see where approval belongs.</p>
      <div className="st-actions"><Link className="btn secondary" href="/work">Explore the work</Link><Link className="btn secondary" href="/evidence">Portfolio evidence</Link></div>
    </section><aside className="st-paper"><p className="st-caption">Working together</p><ol className="st-process">
      {processSteps.map(step => <li key={step.title}><b>{step.title}</b><span>{step.text}</span></li>)}
    </ol></aside></div>
    <section className="st-reading st-acceptance"><h2>Public implementation record</h2><p>These dated source records make specific contributions inspectable. They document public software work, not client endorsements or measured business outcomes.</p><ul><li>On October 6, 2026, the BuildZn repository recorded the intake, support and document-review workflow logic and its explicit authorship: <a className="text-link" href="https://github.com/umair24171/dev_umair/blob/5aa7d572894d1a364cc951bc5453f7a3de9d9184/lib/demos.ts">inspect the sample workflow implementation</a>.</li><li>On October 1, 2026, the editorial pipeline revision added retrieved-citation matching and bounded review resumes: <a className="text-link" href="https://github.com/umair24171/dev_umair/commit/6c06c9f4d2b08b35eca40913655d59dfc1749926">inspect the recorded change</a>. This is publishing-support software; a review result does not establish search performance.</li></ul></section>
    <StudioCallout title="What are you building?" summary="Tell me who will use it, what should work and where you need help." href={site.contact} action="Discuss a project"/>
  </StudioPage>;
}
