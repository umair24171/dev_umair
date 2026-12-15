import type { Metadata } from 'next';
import Link from 'next/link';
import { StudioPage, StudioIntro, StudioPhoto, StudioCallout } from '@/app/components/StudioPage';
import { services } from '@/lib/site';
export const metadata: Metadata = {
  "title": "AI agents & automation services",
  "description": "Workflow automation, AI agents, API integrations and automation repair from BuildZn. Concrete deliverables and review boundaries for business operations.",
  "alternates": {
    "canonical": "https://www.buildzn.com/services"
  },
  "openGraph": {
    "title": "AI agents & automation services | BuildZn",
    "description": "Workflow automation, AI agents, API integrations and automation repair from BuildZn. Concrete deliverables and review boundaries for business operations.",
    "url": "https://www.buildzn.com/services",
    "type": "website",
    "images": [
      {
        "url": "/opengraph-image",
        "width": 1200,
        "height": 630,
        "alt": "BuildZn: AI agents and business automation"
      }
    ]
  },
  "twitter": {
    "card": "summary_large_image",
    "title": "AI agents & automation services | BuildZn",
    "description": "Workflow automation, AI agents, API integrations and automation repair from BuildZn. Concrete deliverables and review boundaries for business operations.",
    "images": [
      "/opengraph-image"
    ]
  }
};
export default function Services() {
  return <StudioPage>
    <div className="st-split st-opening">
      <StudioIntro label="Services" title={<>Automate the work <em>you repeat.</em></>} summary="Choose one task, one owner and a result your team can check."/>
      <StudioPhoto src="/home-studio/workflow-planning.webp" alt="A hand maps an inquiry workflow on a glass board." title="Workflow planning" caption="Intake to review"/>
    </div>
    <section className="st-offerings" aria-label="Services">
      {services.map(service => <Link key={service.slug} className="st-offering" href={`/services/${service.slug}`}>
        <div><h2>{service.name}</h2><p>{service.description}</p></div>
      </Link>)}
    </section>
    <StudioCallout title="Start with one inquiry." summary="Scope one intake source, one destination and a reviewer who owns the first reply." href="/pricing#inquiry-pilot" action="Explore the pilot"/>
  </StudioPage>;
}
