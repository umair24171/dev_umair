import type { Metadata } from 'next';
import Link from 'next/link';
import { StudioPage, StudioIntro, StudioPhoto, StudioCallout } from '@/app/components/StudioPage';
import PageContext from '@/app/components/PageContext';
import { processSteps, site } from '@/lib/site';
export const metadata: Metadata = {
  "title": "About the AI product and automation studio",
  "description": "BuildZn is Umair Bilal’s independent AI product and automation studio. From early prototypes to production releases and ongoing support.",
  "alternates": {
    "canonical": "https://www.buildzn.com/about"
  },
  "openGraph": {
    "title": "About the AI product and automation studio | BuildZn",
    "description": "BuildZn is Umair Bilal’s independent AI product and automation studio. From early prototypes to production releases and ongoing support.",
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
    "title": "About the AI product and automation studio | BuildZn",
    "description": "BuildZn is Umair Bilal’s independent AI product and automation studio. From early prototypes to production releases and ongoing support.",
    "images": [
      "/opengraph-image"
    ]
  }
};
export default function About() {
  return <StudioPage>
    <PageContext path="/about" name="About" type="AboutPage"/>
    <div className="st-split st-opening"><StudioIntro label="About the studio" title={<>Meet <em>Umair Bilal.</em></>} summary="I design, build and maintain AI products, agents and automations for founders, agencies and operations teams."/>
      <StudioPhoto src="/umair-bilal.webp" alt="Umair Bilal, the independent developer behind BuildZn." title="Umair Bilal" caption="Pakistan · Working worldwide"/>
    </div>
    <div className="st-detail"><section><p className="kicker">Independent studio</p><h2>You work directly with the developer.</h2>
      <p>Bring a new idea or show me where an existing app gets stuck. We’ll walk through a task your users need to finish, agree on how to test it and plan the first release.</p>
      <p>I built the inquiry, support and invoice workflows you can run here. Each uses fictional inputs so you can inspect its outputs and see where approval belongs.</p>
      <div className="st-actions"><Link className="btn secondary" href="/work">Explore the work</Link><Link className="btn secondary" href="/evidence">Portfolio evidence</Link></div>
    </section><aside className="st-paper"><p className="st-caption">Working together</p><ol className="st-process">
      {processSteps.map(step => <li key={step.title}><b>{step.title}</b><span>{step.text}</span></li>)}
    </ol></aside></div>
    <section className="st-reading st-acceptance"><h2>Public implementation record</h2><p>These dated source records make specific contributions inspectable. They document public software work, not client endorsements or measured business outcomes.</p><ul><li>On October 6, 2026, the BuildZn repository recorded the intake, support and document-review workflow logic and its explicit authorship: <a className="text-link" href="https://github.com/umair24171/dev_umair/blob/5aa7d572894d1a364cc951bc5453f7a3de9d9184/lib/demos.ts">inspect the sample workflow implementation</a>.</li><li>On October 1, 2026, the editorial pipeline revision added retrieved-citation matching and bounded review resumes: <a className="text-link" href="https://github.com/umair24171/dev_umair/commit/6c06c9f4d2b08b35eca40913655d59dfc1749926">inspect the recorded change</a>. This is publishing-support software; a review result does not establish search performance.</li></ul></section>
    <StudioCallout title="What are you building?" summary="Tell me who will use it, what should work and where you need help." href={site.contact} action="Discuss a project"/>
  </StudioPage>;
}
